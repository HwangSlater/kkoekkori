-- 1. 어느 AI 가 말했는지와, 어느 질문의 답인지를 함께 돌려준다
--   ais 는 그 이름을 추천한 AI, said_by 는 보여 주는 문장을 말한 AI, slug 는 GenRank 질문 쪽의 주소(genrank.com/ko-kr/q/<slug>)
-- 2. GenRank 가 묻는 전국 질문을 모두 담을 수 있게 종류를 넓힌다. 답이 다섯 배로 늘어도 찾는 시간이 덜 늘게 한다
-- 여러 번 실행해도 된다

-- 종류 목록. supabase/kinds.json 과 같아야 한다
create or replace function private.kinds() returns text[]
language sql immutable parallel safe set search_path = '' as $$
  select array['책', '영화', '음악', '섬', '카페', '맛집', '게임', '만화', '방송', '인물', '여행지', '물건', '앱', '그 밖', '서비스']
$$;
update private.settings set per_ai = 20; -- 흔한 말은 한 주에 AI 마다 스무 개까지만 견준다

drop function if exists private.judge(text, text); -- 돌려주는 칸이 늘어서 새로 만든다
create function private.judge(p_key text, p_kind text)
returns table (week date, kind text, asked int, spots int, sure boolean, question text, before text, hit text, after text, said_on date, seen date[], span int, slug text, said_by text, ais text[])
language plpgsql stable security definer set search_path = '' as $$
declare
  letter constant text := '가-힣A-Za-z0-9';
  particle constant text := '은|는|이|가|을|를|의|도|와|과|에|로|으로|만|나|이나|랑|이랑|하고|에서|에게|까지|부터|처럼|보다|마다|에서는|에서도|에는|에도|에게는|로는|으로는|와는|과는|와의|과의|에서의|만의|이고|이며|이란|이라|라고|이라고|라는|이라는|요|이요|예요|이에요|입니다|였습니다|이었습니다';
  -- 짧은 말은 문장 속에서 다른 뜻으로도 자주 쓰인다. 이름으로 쓴 답이 다섯에 하나는 되어야 나머지 답도 그 이름으로 본다
  --   실제 답에서 성심당은 42%, 버닝은 86%, 하루는 1%, 사랑은 0% 였다
  named_share constant numeric := 0.2;
  aside constant text := '\s*(?:\([^()\n]{1,40}\)\s*)?';
  v_short boolean := char_length(p_key) <= 3 or p_key ~ '^[0-9]+$';
  v_kinds text[] := private.together(p_kind); v_core text; v_name text; v_title text; v_alias text; v_last private.weeks; v_weeks date[]; v_set private.settings;
begin
  select * into v_set from private.settings;
  select * into v_last from private.weeks w where w.ready order by w.week desc limit 1;
  if v_last.week is null then raise sqlstate 'PT503' using message = '추천 답변을 준비하고 있어요. 잠시 후 다시 찾아보세요'; end if;
  select array_agg(w.week) into v_weeks from private.weeks w where w.ready and w.week > v_last.week - 7 * v_set.span;
  -- 글자 사이에 띄어쓰기나 부호가 끼어도 찾고, 다른 낱말의 한 토막이면 넘어간다. p_key 에는 글자와 숫자만 있다
  v_core := array_to_string(regexp_split_to_array(p_key, ''), format('[^%s]{0,3}', letter));
  v_name := format('(?<![%s])%s(?=$|[^%s]|(?:%s%s)(?:$|[^%s]))', letter, v_core, letter,
    case when v_short then '' else '점(?:' || particle || ')?|' end, particle, letter); -- 「어니언 성수점」
  -- 이름으로 다룬 답: GenRank 가 뽑은 이름이거나, 「실리카겔 (Silica Gel)」처럼 뽑은 이름이 바로 뒤 괄호에 있거나,
  -- 여는 부호와 닫는 부호 사이에 이름만 있을 때. 「아몬드(손원평)」처럼 괄호 설명은 붙어도 된다.
  -- 굵은 글씨와 따옴표는 「분위기」 같은 소제목에도 쓰여서 짧은 말에는 치지 않는다
  v_title := format('[『「《〈<]\s*%s%s[』」》〉>]', v_core, aside)
    || case when v_short then '' else format('|(?:\*\*|\[|["''“‘])\s*%s%s[:：]?\s*(?:\*\*|\]|["''”’])', v_core, aside) end;
  v_alias := format('(?<![%s])%s\s*\(([^()]{1,40})\)', letter, v_core);
  return query
  -- 답은 압축되어 있어 본문을 펴는 일이 가장 느리다. 어느 답인지만 먼저 추리고, 그중 몇 개만 펴서 줄을 세운다
  -- 한 글자 이름은 거의 모든 답에 들어 있어서, 이름으로 다룬 답과 「비(정지훈)」처럼 괄호 설명이 붙은 답만 본다
  with hit as materialized (
    select a.week, a.slug, a.ai, p_key = any (a.names) as named from private.answers a
    where a.week = any (v_weeks) and (p_kind is null or a.kind = any (v_kinds)) and (p_key = any (a.names)
      or case when char_length(p_key) > 1 then strpos(a.norm, p_key) > 0 else strpos(a.body, p_key || '(') > 0 or strpos(a.body, p_key || ' (') > 0 end)
  ), pick as materialized (
    select h.*, row_number() over (partition by h.week, h.ai order by h.named desc, md5(h.slug)) as nth from hit h
  ), near as materialized (
    select r.*, case when r.body ~ '[À-ž]' then private.unaccent(r.body) else r.body end as flat from (
      select a.week, a.slug, a.ai, a.kind, a.question, a.body, a.names, p.named,
        row_number() over (partition by a.week, a.ai order by p.named desc, strpos(a.body, ' ' || p_key) > 0 desc, a.slug) as nth
      from pick p join private.answers a on a.week = p.week and a.slug = p.slug and a.ai = p.ai where p.nth <= v_set.per_ai * 3
    ) r where r.nth <= v_set.per_ai
  ), spot as materialized (
    select n.*, regexp_instr(n.flat, v_name, 1, 1, 0, 'i') as pos from near n
  ), at as materialized (
    select t.*, t.named or t.flat ~* v_title or (not v_short and coalesce(private.tidy(regexp_substr(t.flat, v_alias, 1, 1, 'i', 1)) = any (t.names), false)) as marked
    from spot t where t.named or t.pos > 0
  ), said as (
    select t.* from at t, (select count(*) as n, count(*) filter (where m.marked) as named from at m) c
    where t.marked or not v_short or c.named = 0 or c.named >= c.n * named_share
  ), few as (
    select s.* from said s order by s.pos > 0 desc, s.marked desc, s.week desc, s.ai, s.question limit 40
  ), cut as (
    select f.*, f.pos > 0 as shown, substr(f.body, f.pos, w.len) as word,
      private.plain(regexp_replace(left(f.body, f.pos - 1), '^.*\n', '')) as pre,
      private.plain(split_part(substr(f.body, f.pos + w.len), E'\n', 1)) as post
    from few f, lateral (select length(regexp_substr(f.flat, v_name, 1, 1, 'i')) as len) w
  ), best as (
    select s.* from cut s order by s.shown desc, s.marked desc, length(s.post) > 12 desc, s.week desc, s.ai, s.question limit 1
  )
  select v_last.week, coalesce(p_kind, b.kind),
    coalesce((select sum(x.value::int)::int from jsonb_each_text(v_last.asked) x where p_kind is null or x.key = any (v_kinds)), 0),
    (select count(distinct s.ai)::int from said s),
    char_length(p_key) >= 2 and (coalesce((select bool_or(s.marked) from said s), false) or char_length(p_key) >= 6),
    b.question,
    -- 앞은 같은 문장만, 뒤는 문장 하나까지만
    case when b.shown then case when length(b.pre) > 60 then '…' else '' end || right(regexp_replace(ltrim(b.pre, ' -•'), '^.*[.!?]\s+', ''), 60) end,
    case when b.shown then private.plain(b.word) end,
    case when b.shown then case when length(b.post) > 120 then left(b.post, 120) || '…' else rtrim(b.post) end end,
    b.week,
    -- 언제 나왔는지는 보여 주는 문장과 같은 종류의 답으로만 센다. 종류마다 모인 주 수가 달라서 섞으면 「2주 내내」 같은 말이 틀린다
    (select array_agg(distinct s.week order by s.week desc) from said s where s.kind = b.kind),
    -- 나왔으면 그 종류를 물어본 주 수, 안 나왔으면 가장 오래 물어본 종류의 주 수
    coalesce((v_last.spans ->> b.kind)::int, (select max(x.value::int) from jsonb_each_text(v_last.spans) x where p_kind is null or x.key = any (v_kinds)), 1),
    b.slug, b.ai, (select array_agg(distinct s.ai order by s.ai) from said s)
  from (select 1) one left join best b on true;
end $$;
revoke all on function private.judge(text, text) from public, anon, authenticated;

create or replace function public.look(p_name text, p_kind text default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_key text := private.check_input(p_name, p_kind); j record;
begin
  perform private.count_hit();
  select * into j from private.judge(v_key, p_kind);
  perform private.count_all();
  -- line 이 없으면 이름은 추천됐지만 답에 적힌 글자가 다른 것이다
  return jsonb_build_object('name', btrim(p_name), 'kind', j.kind, 'week', j.week, 'asked', j.asked, 'spots', j.spots, 'span', j.span, 'seen', coalesce(to_jsonb(j.seen), '[]'),
    'sure', j.sure, 'ais', coalesce(to_jsonb(j.ais), '[]'), 'question', j.question, 'slug', j.slug, 'said_by', j.said_by, 'said_on', j.said_on, 'line', case when j.hit is not null then jsonb_build_array(j.before, j.hit, j.after) end);
end $$;
