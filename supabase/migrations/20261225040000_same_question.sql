-- 이름이 나왔을 때 같은 질문에 AI 마다 뭐라고 했는지(says)와, 주마다 누가 추천했는지(weeks)를 함께 돌려준다
--   이야기로 보여 줄 질문 하나를 골라 그 질문의 답만 견준다. 질문이 다르면 「지난번에는 빠졌다」 같은 말이 틀릴 수 있다
-- 여러 번 실행해도 된다

-- 「### 노션 (Notion)」처럼 이름만 적고 설명을 아랫줄에 쓴 답에서 그 설명 한 줄을 가져온다. head 는 이름 앞, tail 은 이름 뒤의 글
--   바로 아랫줄이 같은 목록의 다음 이름이거나, 다른 소제목이거나, 주소와 가격 같은 정보면 가져오지 않는다
create or replace function private.under(head text, tail text) returns text
language plpgsql immutable strict parallel safe set search_path = '' as $$
declare
  mark constant text := '^(#+|[-*•]|\d+[.)])(?=\s)';
  v_next text[]; v_line text; v_head text := regexp_replace(head, '^.*\n', ''); v_own text; v_mark text; v_deep boolean;
begin
  if regexp_replace(split_part(tail, E'\n', 1), '\([^()]*\)', '', 'g') ~ '[가-힣A-Za-z0-9]' then return null; end if; -- 같은 줄에 설명이 있다
  v_next := regexp_match(tail, '^[^\n]*\n(?:[ \t]*\n)?([ \t]*)([^\s][^\n]*)');
  if v_next is null or v_next[2] ~ '^(#|\||---|>|\d+[.)]\s)' then return null; end if;
  v_own := substring(ltrim(v_head) from mark); v_mark := substring(v_next[2] from mark); v_deep := length(v_next[1]) > length(substring(v_head from '^[ \t]*'));
  if not v_deep and (v_mark = v_own or (v_mark is null and v_own ~ '^[-*•]')) then return null; end if;
  v_line := regexp_replace(private.plain(v_next[2]), '^[-•\s.]+', '');
  if v_line ~ '^(위치|주소|가격|요금|영업|운영|전화|감독|출연|주연|저자|작가|지은이|글|장르|평점|개봉|링크|출처|대표|메뉴|아티스트|가수|발매|개발|플랫폼|난이도|코스|소요)' then return null; end if;
  v_line := btrim(regexp_replace(v_line, '^(?:핵심 |주요 )?(?:특징(?: 및 [가-힣]+(?: [가-힣]+)?)?|추천 ?이유|추천 ?포인트|추천|장점|이유|설명|소개|한 ?줄 ?평|줄거리|내용(?: 요약)?|분위기|포인트)\s*[:：.]\s*', ''));
  return case when length(v_line) > 12 then v_line end;
end $$;
revoke all on function private.under(text, text) from public, anon, authenticated;

drop function if exists private.judge(text, text); -- 돌려주는 칸이 늘어서 새로 만든다
create function private.judge(p_key text, p_kind text)
returns table (week date, kind text, asked int, spots int, sure boolean, question text, before text, hit text, after text, said_on date, seen date[], span int, slug text, said_by text, ais text[], says jsonb, weeks jsonb)
language plpgsql stable security definer set search_path = '' as $$
declare
  letter constant text := '가-힣A-Za-z0-9';
  particle constant text := '은|는|이|가|을|를|의|도|와|과|에|로|으로|만|나|이나|랑|이랑|하고|에서|에게|까지|부터|처럼|보다|마다|에서는|에서도|에는|에도|에게는|로는|으로는|와는|과는|와의|과의|에서의|만의|이고|이며|이란|이라|라고|이라고|라는|이라는|요|이요|예요|이에요|입니다|였습니다|이었습니다';
  -- 짧은 말은 문장 속에서 다른 뜻으로도 자주 쓰인다. 이름으로 쓴 답이 다섯에 하나는 되어야 나머지 답도 그 이름으로 본다
  --   실제 답에서 성심당은 42%, 버닝은 86%, 하루는 1%, 사랑은 0% 였다
  named_share constant numeric := 0.2;
  topics constant int := 6;  -- 견주어 볼 질문 수
  talkers constant int := 3; -- 문장을 보여 줄 AI 수
  unsure constant text := '^[^\n.!?]{0,80}(이번 검색에서(는)? 다루지 않|확인한 내용이 아니)'; -- 「…은 이번 검색에서 다루지 않아서 확인한 내용이 아니에요」는 추천이 아니다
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
  ), topic as materialized (
    -- 이야기로 보여 줄 만한 질문 몇 개: 가장 최근 주에 많은 AI 가 그 이름을 추천한 것부터. 이 질문들의 답은 아래에서 빠짐없이 읽는다
    select h.slug from hit h group by h.slug order by count(*) filter (where h.named and h.week = v_last.week) desc, count(*) filter (where h.named) desc, count(*) desc, h.slug limit topics
  ), near as materialized (
    select r.*, r.nth <= v_set.per_ai as base, case when r.body ~ '[À-ž]' then private.unaccent(r.body) else r.body end as flat from (
      select a.week, a.slug, a.ai, a.kind, a.question, a.body, a.names, p.named,
        row_number() over (partition by a.week, a.ai order by p.named desc, strpos(a.body, ' ' || p_key) > 0 desc, a.slug) as nth
      from pick p join private.answers a on a.week = p.week and a.slug = p.slug and a.ai = p.ai where p.nth <= v_set.per_ai * 3 or p.slug in (select t.slug from topic t)
    ) r where r.nth <= v_set.per_ai or r.slug in (select t.slug from topic t)
  ), spot as materialized (
    select n.*, regexp_instr(n.flat, v_name, 1, 1, 0, 'i') as pos from near n
  ), at as materialized (
    select t.*, t.named or t.flat ~* v_title or (not v_short and coalesce(private.tidy(regexp_substr(t.flat, v_alias, 1, 1, 'i', 1)) = any (t.names), false)) as marked
    from spot t where (t.named or t.pos > 0) and (t.pos = 0 or substr(t.flat, t.pos, 160) !~ unsure)
  ), said as (
    select t.* from at t, (select count(*) as n, count(*) filter (where m.marked) as named from at m where m.base) c
    where t.marked or not v_short or c.named = 0 or c.named >= c.n * named_share
  ), few as (
    select s.* from said s where s.slug in (select t.slug from topic t) or not exists (select 1 from said x join topic t on t.slug = x.slug) limit 200
  ), cut as (
    select f.*, f.pos > 0 as shown, substr(f.body, f.pos, w.len) as word,
      substr(f.body, f.pos + w.len, 200) ~ '^[^\[\]\n]{12,}\]' as cited, -- 출처로 단 글의 제목에 나온 이름. 제목은 [ ] 안에 있다
      private.plain(regexp_replace(left(f.body, f.pos - 1), '^.*\n', '')) as pre,
      case when u.line is null then here.line else rtrim(here.line, ' :：.') || ': ' || u.line end as post
    from few f, lateral (select length(regexp_substr(f.flat, v_name, 1, 1, 'i')) as len) w,
      lateral (select private.plain(split_part(substr(f.body, f.pos + w.len), E'\n', 1)) as line) here,
      lateral (select case when f.pos > 0 then private.under(left(f.body, f.pos - 1), substr(f.body, f.pos + w.len, 900)) end as line) u
  ), said_line as (
    -- 앞은 같은 문장만, 뒤는 문장 하나까지만. good 은 「인터스텔라 (Interstellar, 2014)」처럼 이름만 있거나 출처 글의 제목이 아니고 읽을 말이 있는 줄
    select c.*, c.shown and c.marked and not c.cited and length(regexp_replace(o.pre || o.post, '\([^()]*\)', '', 'g')) > 12 as good, case when c.shown then jsonb_build_array(
      case when length(c.pre) > 60 then '…' else '' end || o.pre, private.plain(c.word),
      case when length(o.post) > 120 then left(o.post, 120) || '…' else rtrim(o.post) end) end as line
    from cut c, lateral (select coalesce(regexp_substr(c.post, '^.{20,}?[.!?](?=\s|$)'), c.post) as post, right(regexp_replace(ltrim(c.pre, ' -•'), '^.*[.!?]\s+', ''), 60) as pre) o
  ), one_topic as (
    -- 질문 하나를 고른다: 가장 최근 주에 읽을 만한 말을 한 AI 가 많은 것. 보여 줄 만큼 있으면 그 이름을 추천 항목으로 꼽은 AI 가 많은 것
    select l.slug from said_line l group by l.slug
    order by least(count(*) filter (where l.good and l.week = v_last.week), talkers) desc, bool_or(l.good) desc, count(*) filter (where l.named and l.week = v_last.week) desc, count(*) filter (where l.good) desc, count(*) filter (where l.shown) desc, max(l.week) desc, l.slug limit 1
  ), mine as (
    select l.*, row_number() over (partition by l.ai order by l.good desc, l.shown desc, l.week desc) as turn from said_line l where l.slug = (select o.slug from one_topic o)
  ), best as (
    select m.* from mine m order by m.good desc, m.shown desc, m.week desc, m.ai limit 1
  )
  select v_last.week, coalesce(p_kind, b.kind),
    coalesce((select sum(x.value::int)::int from jsonb_each_text(v_last.asked) x where p_kind is null or x.key = any (v_kinds)), 0),
    (select count(distinct s.ai)::int from said s),
    char_length(p_key) >= 2 and (coalesce((select bool_or(s.marked) from said s), false) or char_length(p_key) >= 6),
    b.question,
    b.line ->> 0, b.line ->> 1, b.line ->> 2,
    b.week,
    -- 언제 나왔는지는 보여 주는 문장과 같은 종류의 답으로만 센다. 종류마다 모인 주 수가 달라서 섞으면 「2주 내내」 같은 말이 틀린다
    (select array_agg(distinct s.week order by s.week desc) from said s where s.kind = b.kind),
    -- 나왔으면 그 종류를 물어본 주 수, 안 나왔으면 가장 오래 물어본 종류의 주 수
    coalesce((v_last.spans ->> b.kind)::int, (select max(x.value::int) from jsonb_each_text(v_last.spans) x where p_kind is null or x.key = any (v_kinds)), 1),
    b.slug, b.ai, (select array_agg(distinct s.ai order by s.ai) from said s),
    -- 같은 질문에 AI 마다 뭐라고 했는지. AI 마다 하나씩, 최근 것부터. 이름만 있는 줄은 다른 문장이 없을 때만 보인다
    (select jsonb_agg(jsonb_build_object('ai', x.ai, 'on', x.week, 'line', x.line) order by x.good desc, x.week desc, x.ai)
      from (select m.* from mine m where m.turn = 1 and m.shown and (m.good or not b.good) order by m.good desc, m.week desc, m.ai limit case when b.good then talkers else 1 end) x),
    -- 같은 질문에 주마다 누가 답했고(all) 그중 누가 추천했는지(ais). 답을 받지 않은 주와 AI 는 「추천하지 않았다」와 섞이지 않게 뺀다
    (select jsonb_agg(jsonb_build_object('on', w.week, 'ais', w.ais, 'all', w.everyone) order by w.week desc) from (
      select a.week, coalesce(jsonb_agg(a.ai order by a.ai) filter (where exists (select 1 from mine m where m.week = a.week and m.ai = a.ai)), '[]') as ais, jsonb_agg(a.ai order by a.ai) as everyone
      from private.answers a where a.week = any (v_weeks) and a.slug = b.slug group by a.week) w)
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
    'sure', j.sure, 'ais', coalesce(to_jsonb(j.ais), '[]'), 'question', j.question, 'slug', j.slug, 'said_by', j.said_by, 'said_on', j.said_on, 'says', coalesce(j.says, '[]'), 'weeks', coalesce(j.weeks, '[]'), 'line', case when j.hit is not null then jsonb_build_array(j.before, j.hit, j.after) end);
end $$;
