-- 판정을 더 엄하게, 찾기는 서로 기다리지 않게
--   1. 흔한 말이 「들킴」으로 굳지 않게 한다. 답이 이름으로 다룬 경우(GenRank 가 뽑은 이름, 제목 부호로 감싼 말)만 확실하다고 본다.
--   2. 답에서 뽑힌 이름인데 본문 글자가 다르면(The Matrix 와 매트릭스) 문장 없이 질문만 보여 준다.
--   3. 링크 주소 속 글자는 세지 않고, 강세 글자는 떼고 견준다(Beyoncé = beyonce).
--   4. 모두가 쓰는 횟수 칸은 맨 끝에 잠깐만 잡는다. 앞에서 잡으면 찾기가 한 줄로 선다.
--   5. 지난주보다 눈에 띄게 덜 받은 주는 켜지 않는다.

-- ── 글자 다듬기 ─────────────────────────────────────────

-- 강세를 뗀다. 글자 수가 그대로라서 자리(regexp_instr)도 그대로 쓸 수 있다
create function private.unaccent(s text) returns text
language sql immutable strict parallel safe set search_path = '' as $$
  select translate(s, 'ÀÁÂÃÄÅàáâãäåĀāÇçČčÈÉÊËèéêëĒēĚěÌÍÎÏìíîïĪīÑñŃńÒÓÔÕÖØòóôõöøŌōŘřŠšÙÚÛÜùúûüŪūŮůÝýÿŽž',
                      'AAAAAAaaaaaaAaCcCcEEEEeeeeEeEeIIIIiiiiIiNnNnOOOOOOooooooOoRrSsUUUUuuuuUuUuYyyZz')
$$;

create or replace function private.tidy(s text) returns text
language sql immutable strict parallel safe set search_path = '' as $$
  select lower(regexp_replace(private.unaccent(normalize(s, NFC)), '[^가-힣ㄱ-ㅎㅏ-ㅣa-zA-Z0-9一-龥ぁ-んァ-ヶ]', '', 'g'))
$$;

-- 답에서 링크 주소를 뺀다. 넣을 때 한 번만 한다
create function private.bare(s text) returns text
language sql immutable strict parallel safe set search_path = '' as $$
  select regexp_replace(regexp_replace(regexp_replace(normalize(s, NFC),
    '\]\(https?://[^)\s]*\)', ']', 'g'), 'https?://[^\s)\]]+', '', 'g'),
    '\(\s*(?:[a-z0-9-]+\.)+[a-z]{2,}(?:/[^\s)]*)?\s*\)', '', 'g')
$$;
revoke all on function private.unaccent(text), private.bare(text) from public, anon, authenticated;

create or replace function public.load_answers(p_week date, p_rows jsonb) returns int
language plpgsql security definer set search_path = '' as $$
declare v_n int;
begin
  insert into private.weeks (week) values (p_week) on conflict do nothing;
  insert into private.answers (week, slug, ai, kind, question, body, names)
    select p_week, r.slug, r.ai, r.kind, r.question, private.bare(r.body), coalesce((select array_agg(distinct private.tidy(n)) from unnest(r.names) n), '{}')
    from jsonb_to_recordset(p_rows) as r(slug text, ai text, kind text, question text, body text, names text[])
    on conflict (week, slug, ai) do update set kind = excluded.kind, question = excluded.question, body = excluded.body, names = excluded.names;
  get diagnostics v_n = row_count;
  return v_n;
end $$;
update private.answers set body = private.bare(body); -- norm 도 함께 다시 만들어진다

-- ── 찾기 ────────────────────────────────────────────────

create or replace function private.judge(p_key text, p_kind text)
returns table (week date, kind text, asked int, spots int, sure boolean, question text, before text, hit text, after text, said_on date, seen date[], span int)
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
  with near as materialized (
    select r.*, case when r.body ~ '[À-ž]' then private.unaccent(r.body) else r.body end as flat from (
      select a.week, a.ai, a.kind, a.question, a.body, a.names, p_key = any (a.names) as named,
        row_number() over (partition by a.week, a.ai order by p_key = any (a.names) desc, strpos(a.body, ' ' || p_key) > 0 desc, a.slug) as nth
      from private.answers a
      where a.week = any (v_weeks) and (p_kind is null or a.kind = any (v_kinds)) and (strpos(a.norm, p_key) > 0 or p_key = any (a.names))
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
    (select array_agg(distinct s.week order by s.week desc) from said s),
    -- 나왔으면 나온 종류를 물어본 주 수, 안 나왔으면 가장 오래 물어본 종류의 주 수
    coalesce((select max((v_last.spans ->> s.kind)::int) from said s), (select max(x.value::int) from jsonb_each_text(v_last.spans) x where p_kind is null or x.key = any (v_kinds)), 1)
  from (select 1) one left join best b on true;
end $$;

-- ── 부르는 횟수 ─────────────────────────────────────────

-- 시작할 때: 내 횟수를 세고, 모두의 횟수는 읽기만 한다. 너무 잦으면 429
create or replace function private.count_hit() returns void
language plpgsql security definer set search_path = '' as $$
declare v_minute timestamptz := date_trunc('minute', now()); v_mine int; v_total int; v_limit private.settings;
begin
  select * into v_limit from private.settings;
  insert into private.hits as h (who_hash, minute) values (private.who(), v_minute)
    on conflict (who_hash, minute) do update set n = h.n + 1 returning h.n into v_mine;
  select h.n into v_total from private.hits h where h.who_hash = '\x00' and h.minute = v_minute;
  if v_mine > v_limit.per_minute or v_total >= v_limit.all_per_minute then
    raise sqlstate 'PT429' using message = '너무 빨리 찾고 있어요. 잠시 후 다시 찾아보세요';
  end if;
end $$;

-- 끝날 때: 모두의 횟수를 하나 올린다. 1분에 한 번은 지난 횟수와 기한이 지난 자랑을 지운다
create function private.count_all() returns void
language plpgsql security definer set search_path = '' as $$
declare v_minute timestamptz := date_trunc('minute', now()); v_total int;
begin
  insert into private.hits as h (who_hash, minute) values ('\x00', v_minute)
    on conflict (who_hash, minute) do update set n = h.n + 1 returning h.n into v_total;
  if v_total = 1 then
    delete from private.hits h where h.minute < v_minute - interval '10 minutes';
    delete from private.brags b where b.created_at < now() - (select s.fresh from private.settings s);
  end if;
end $$;
revoke all on function private.count_all() from public, anon, authenticated;

create or replace function private.check_input(p_name text, p_kind text) returns text
language plpgsql immutable set search_path = '' as $$
declare v_key text := private.tidy(coalesce(p_name, ''));
begin
  if v_key = '' or char_length(p_name) > 40 then raise sqlstate 'PT400' using message = '이름은 한글이나 영문, 숫자로 40자까지 입력해 주세요'; end if;
  if p_kind is not null and not p_kind = any (private.kinds()) then raise sqlstate 'PT400' using message = '없는 종류예요'; end if;
  return v_key;
end $$;

-- ── 바깥에 여는 함수 ────────────────────────────────────

create or replace function public.look(p_name text, p_kind text default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_key text := private.check_input(p_name, p_kind); j record;
begin
  perform private.count_hit();
  select * into j from private.judge(v_key, p_kind);
  perform private.count_all();
  -- line 이 없으면 이름은 추천됐지만 답에 적힌 글자가 다른 것이다
  return jsonb_build_object('name', btrim(p_name), 'kind', j.kind, 'week', j.week, 'asked', j.asked, 'spots', j.spots, 'span', j.span, 'seen', coalesce(to_jsonb(j.seen), '[]'),
    'sure', j.sure, 'question', j.question, 'said_on', j.said_on, 'line', case when j.hit is not null then jsonb_build_array(j.before, j.hit, j.after) end);
end $$;

create or replace function private.shown(s text) returns text
language sql immutable strict parallel safe set search_path = '' as $$
  select btrim(regexp_replace(regexp_replace(normalize(s, NFC), '[^가-힣ㄱ-ㅎㅏ-ㅣa-zA-ZÀ-ÖØ-öø-ÿ0-9一-龥ぁ-んァ-ヶー .,!?&''’:·+~()/#%*$-]', '', 'g'), ' +', ' ', 'g'))
$$;

create or replace function public.brag(p_name text, p_not_mine boolean default false) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_key text := private.check_input(p_name, null); v_name text := private.shown(p_name); v_who bytea := private.who();
  v_set private.settings; v_spots int; v_mine boolean; b private.brags; j record;
begin
  perform private.count_hit();
  if not private.allowed(p_name, v_key) then raise sqlstate 'PT422' using message = '이 이름은 올릴 수 없어요. 전화번호나 주소, 욕설이 들어 있는지 확인해 주세요'; end if;
  select * into v_set from private.settings;
  delete from private.brags x where x.who_hash = v_who and x.created_at < now() - v_set.fresh;
  select * into b from private.brags x where x.key = v_key and x.who_hash = v_who;
  v_mine := b.id is null; -- 같은 접속 주소의 다른 사람이 이미 올렸으면 그 사람의 열쇠를 알려 주지 않는다
  if v_mine and (select count(*) from private.brags x where x.who_hash = v_who and x.created_at > now() - interval '1 day') >= v_set.brags_per_day then
    raise sqlstate 'PT429' using message = format('하루에 %s개까지 올릴 수 있어요. 내일 다시 올려 주세요', v_set.brags_per_day);
  end if;
  select * into j from private.judge(v_key, null);
  v_spots := case when p_not_mine and not j.sure then 0 else j.spots end;
  if v_spots > 0 and j.sure then v_name := coalesce(nullif(left(private.shown(j.hit), 40), ''), v_name); end if; -- 답에 나온 이름은 답에 적힌 대로
  if b.id is null or b.week <> j.week or b.spots <> v_spots then
    insert into private.brags as x (week, kind, key, name, spots, no, who_hash)
      values (j.week, case when v_spots > 0 then j.kind end, v_key, v_name, v_spots, case when v_spots = 0 then coalesce(b.no, nextval('private.cert_no')::int) end, v_who)
      on conflict (key, who_hash) do update set week = excluded.week, kind = excluded.kind, name = excluded.name, spots = excluded.spots, no = excluded.no, created_at = now()
      returning * into b;
  end if;
  perform private.count_all();
  return jsonb_build_object('no', b.no, 'pass', case when v_mine then b.pass end, 'people', (select count(*) from private.brags x where x.key = v_key and x.created_at > now() - v_set.fresh));
end $$;

create or replace function public.unbrag(p_name text, p_pass uuid default null) returns boolean
language plpgsql security definer set search_path = '' as $$
declare v_key text := private.check_input(p_name, null); v_gone boolean;
begin
  perform private.count_hit();
  delete from private.brags x where x.key = v_key and (x.pass = p_pass or (p_pass is null and x.who_hash = private.who()));
  v_gone := found;
  perform private.count_all();
  return v_gone;
end $$;

-- 판정은 가장 최근 주에 올린 사람들의 것을 보여 준다. 새 주가 오면 지난주 판정이 남아 있을 수 있어서다
create or replace function public.trend() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('name', t.name, 'spots', t.spots, 'people', t.people, 'ago', extract(epoch from now() - t.last)::int) order by t.people desc, t.last desc), '[]')
  from (
    select mode() within group (order by x.name collate "C" desc) as name, mode() within group (order by x.spots) filter (where x.week = x.newest) as spots, count(*)::int as people, max(x.created_at) as last
    from (select b.*, max(b.week) over (partition by b.key) as newest from private.brags b where b.created_at > now() - (select s.fresh from private.settings s)) x
    group by x.key order by people desc, last desc limit 10
  ) t
$$;

-- ── 답 넣기 ─────────────────────────────────────────────

create or replace function public.finish_week(p_week date) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_last date; v_asked jsonb; v_spans jsonb; v_few text;
begin
  if not exists (select 1 from private.answers a where a.week = p_week) then raise exception '% 주의 답이 없어요', p_week; end if;
  -- 새 주를 켤 때는 종류마다 질문 수를 지난주와 견준다. 받다 만 주를 켜면 안 들킨 이름이 갑자기 늘어난다
  select max(w.week) into v_last from private.weeks w where w.ready;
  if p_week > v_last then
    select string_agg(format('%s %s개(지난주 %s개)', o.kind, coalesce(n.n, 0), o.n), ', ') into v_few
      from (select a.kind, count(distinct a.slug) n from private.answers a where a.week = v_last group by a.kind) o
      left join (select a.kind, count(distinct a.slug) n from private.answers a where a.week = p_week group by a.kind) n using (kind)
      where coalesce(n.n, 0) < o.n * 0.8;
    if v_few is not null then raise exception '% 주의 답이 덜 들어왔어요: %', p_week, v_few; end if;
  end if;
  update private.weeks set ready = true where week = p_week;
  select max(w.week) into v_last from private.weeks w where w.ready;
  delete from private.weeks w where w.week <= v_last - 7 * (select s.span from private.settings s);
  select jsonb_object_agg(k.kind, k.n), jsonb_object_agg(k.kind, k.weeks) into v_asked, v_spans
    from (select a.kind, count(distinct a.slug) n, count(distinct a.week) weeks from private.answers a join private.weeks w on w.week = a.week and w.ready group by a.kind) k;
  update private.weeks set asked = v_asked, spans = v_spans where week = v_last;
  return v_asked;
end $$;
