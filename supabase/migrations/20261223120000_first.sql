-- 못 찾겠다 꾀꼬리: 이번 주 답, 사람들이 찾은 결과, 바깥에 여는 함수 셋
-- 원칙
--   1. 표는 모두 private 에 둔다. 바깥(anon)은 public 함수 셋(look, keep, feed)만 부를 수 있다.
--   2. 답 원문은 내보내지 않는다. 찾은 문장 하나만 내보낸다.
--   3. 안 들킨 이름은 글자를 저장하지 않는다. 글자 수와, 같은 이름인지 견줄 때만 쓰는 소금 친 해시를 남긴다.

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

-- ── 표 ──────────────────────────────────────────────────

-- 글자만 남긴다. 띄어쓰기, 문장 부호, 대소문자가 달라도 같은 이름으로 본다
create function private.tidy(s text) returns text
language sql immutable strict parallel safe set search_path = '' as $$
  select lower(regexp_replace(normalize(s, NFC), '[^가-힣ㄱ-ㅎㅏ-ㅣa-zA-Z0-9一-龥ぁ-んァ-ヶ]', '', 'g'))
$$;

create table private.settings (
  one boolean primary key default true check (one),
  salt text not null default gen_random_uuid()::text || gen_random_uuid()::text,
  per_minute int not null default 30,      -- 한 사람이 1분에 부를 수 있는 횟수
  all_per_minute int not null default 1200 -- 모두 합쳐 1분에 부를 수 있는 횟수
);
insert into private.settings default values;

create table private.weeks (
  week date primary key,
  ready boolean not null default false,    -- 다 넣은 뒤에만 켠다. 넣다가 끊기면 지난 주 답으로 계속 돈다
  asked jsonb not null default '{}'        -- 종류마다 질문이 몇 개였는지
);

create table private.answers (
  week date not null references private.weeks on delete cascade,
  slug text not null,
  ai text not null,
  kind text not null check (kind in ('책', '영화', '음악', '섬', '카페')),
  question text not null,
  body text not null,
  names text[] not null default '{}',      -- GenRank 가 답에서 뽑은 이름(글자만 남긴 꼴)
  norm text generated always as (private.tidy(body)) stored,
  primary key (week, slug, ai)
);
create index answers_kind on private.answers (week, kind);

create table private.finds (
  id bigint generated always as identity primary key,
  week date not null,
  kind text,
  len int not null check (len between 1 and 40),
  spots int not null check (spots between 0 and 6),
  name text check (name is null or spots > 0), -- 들킨 이름만 적는다. AI 답에 이미 나온 말이다
  key_hash bytea not null,
  who_hash bytea not null,
  created_at timestamptz not null default now(),
  unique (week, key_hash, who_hash)
);
create index finds_key on private.finds (key_hash);
create index finds_safe on private.finds (id) where spots = 0;

create table private.hits (
  who_hash bytea not null,
  minute timestamptz not null,
  n int not null default 1,
  primary key (who_hash, minute)
);

alter table private.settings enable row level security;
alter table private.weeks enable row level security;
alter table private.answers enable row level security;
alter table private.finds enable row level security;
alter table private.hits enable row level security;
revoke all on all tables in schema private from public, anon, authenticated;

-- ── 안에서만 쓰는 함수 ──────────────────────────────────

create function private.hashed(s text) returns bytea
language sql stable security definer set search_path = '' as $$
  select sha256(convert_to(t.salt || s, 'UTF8')) from private.settings t
$$;

-- 누가 불렀는지는 주소의 해시로만 구분한다. x-forwarded-for 의 맨 앞은 부르는 쪽이 꾸밀 수 있어서 cf-connecting-ip 를 먼저 본다
create function private.who() returns bytea
language sql stable security definer set search_path = '' as $$
  select private.hashed('who:' || coalesce(h.v ->> 'cf-connecting-ip', split_part(h.v ->> 'x-forwarded-for', ',', 1), ''))
  from (select nullif(current_setting('request.headers', true), '')::json as v) h
$$;

-- 너무 자주 부르면 429
create function private.count_hit() returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_minute timestamptz := date_trunc('minute', now());
  v_all bytea := '\x00';
  v_mine int; v_total int; v_limit private.settings;
begin
  select * into v_limit from private.settings;
  insert into private.hits as h (who_hash, minute) values (private.who(), v_minute)
    on conflict (who_hash, minute) do update set n = h.n + 1 returning h.n into v_mine;
  insert into private.hits as h (who_hash, minute) values (v_all, v_minute)
    on conflict (who_hash, minute) do update set n = h.n + 1 returning h.n into v_total;
  if v_mine > v_limit.per_minute or v_total > v_limit.all_per_minute then
    raise sqlstate 'PT429' using message = '잠시 뒤에 다시 찾아 주세요';
  end if;
  if v_total = 1 then delete from private.hits where minute < v_minute - interval '10 minutes'; end if;
end $$;

create function private.check_input(p_name text, p_kind text) returns text
language plpgsql immutable set search_path = '' as $$
declare v_key text := private.tidy(coalesce(p_name, ''));
begin
  if v_key = '' or char_length(p_name) > 40 then raise sqlstate 'PT400' using message = '이름을 확인해 주세요'; end if;
  if p_kind is not null and p_kind not in ('책', '영화', '음악', '섬', '카페') then raise sqlstate 'PT400' using message = '종류를 확인해 주세요'; end if;
  return v_key;
end $$;

-- 답에 섞인 꾸밈 기호와 링크 주소를 뗀다
create function private.plain(s text) returns text
language sql immutable strict parallel safe set search_path = '' as $$
  select regexp_replace(regexp_replace(regexp_replace(regexp_replace(regexp_replace(s,
    '\]\([^)]*\)?', '', 'g'), 'https?://\S+', '', 'g'),
    '\[\d+\]|[*#`_|\[\]☀-➿🀀-🫿️]', '', 'g'),
    '\s*\((?:[a-z0-9-]+\.)+[a-z]{2,}\)?', '', 'g'), '\s+', ' ', 'g')
$$;

-- 이름 하나를 이번 주 답에서 찾는다
create function private.judge(p_key text, p_kind text)
returns table (week date, kind text, asked int, spots int, sure boolean, question text, before text, hit text, after text)
language plpgsql stable security definer set search_path = '' as $$
declare
  letter constant text := '가-힣A-Za-z0-9';
  particle constant text := '은|는|이|가|을|를|의|도|와|과|에|로|으로|만|나|이나|랑|이랑|에서|까지|부터|처럼|보다|라는|이라는|입니다|예요|이에요';
  v_name text; v_week date; v_asked jsonb;
begin
  select w.week, w.asked into v_week, v_asked from private.weeks w where w.ready order by w.week desc limit 1;
  if v_week is null then raise sqlstate 'PT503' using message = '아직 답이 준비되지 않았어요'; end if;
  -- 글자 사이에 띄어쓰기나 부호가 끼어도 찾고, 다른 낱말의 한 토막이면 넘어간다. p_key 에는 글자와 숫자만 있다
  v_name := format('(?<![%s])%s(?=$|[^%s]|(?:%s)(?:$|[^%s]))', letter,
    array_to_string(regexp_split_to_array(p_key, ''), format('[^%s]{0,3}', letter)), letter, particle, letter);
  return query
  with near as materialized (
    select a.ai, a.kind, a.question, a.body, a.names from private.answers a
    where a.week = v_week and (p_kind is null or a.kind = p_kind) and strpos(a.norm, p_key) > 0
  ), at as (
    select n.*, regexp_instr(n.body, v_name, 1, 1, 0, 'i') as pos, regexp_substr(n.body, v_name, 1, 1, 'i') as word,
      p_key = any(n.names) or n.body ~* ('[『「《〈<\[(*"''“‘]\s*' || v_name) as marked
    from near n where n.body ~* v_name
  ), said as (
    select t.*,
      private.plain(regexp_replace(left(t.body, t.pos - 1), '^.*\n', '')) as pre,
      private.plain(split_part(substr(t.body, t.pos + length(t.word)), E'\n', 1)) as post
    from at t
  ), best as (
    select s.* from said s order by s.marked desc, length(s.post) > 12 desc, s.ai, s.question limit 1
  )
  select v_week, coalesce(p_kind, b.kind),
    case when p_kind is null then (select sum(x.value::int)::int from jsonb_each_text(v_asked) x) else coalesce((v_asked ->> p_kind)::int, 0) end,
    (select count(distinct s.ai)::int from said s),
    char_length(p_key) >= 2 and (coalesce((select bool_or(s.marked) from said s), false) or char_length(p_key) >= 6),
    b.question,
    -- 앞은 같은 문장만, 뒤는 문장 하나까지만
    case when length(b.pre) > 60 then '…' else '' end || right(regexp_replace(ltrim(b.pre, ' -•'), '^.*[.!?]\s+', ''), 60),
    private.plain(b.word),
    case when length(b.post) > 120 then left(b.post, 120) || '…' else rtrim(b.post) end
  from (select 1) one left join best b on true;
end $$;

revoke all on all functions in schema private from public, anon, authenticated;

-- ── 바깥에 여는 함수 셋 ─────────────────────────────────

-- 찾기
create function public.look(p_name text, p_kind text default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_key text := private.check_input(p_name, p_kind); j record;
begin
  perform private.count_hit();
  select * into j from private.judge(v_key, p_kind);
  return jsonb_build_object('name', btrim(p_name), 'kind', j.kind, 'week', j.week, 'asked', j.asked, 'spots', j.spots,
    'sure', j.sure, 'question', j.question, 'line', case when j.spots > 0 then jsonb_build_array(j.before, j.hit, j.after) end);
end $$;

-- 남기기. 화면이 보낸 판정은 믿지 않고 다시 찾는다
create function public.keep(p_name text, p_kind text default null, p_not_mine boolean default false) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_key text := private.check_input(p_name, p_kind); v_hash bytea; v_who bytea := private.who(); v_spots int; v_id bigint; j record;
begin
  perform private.count_hit();
  select * into j from private.judge(v_key, p_kind);
  v_hash := private.hashed('key:' || v_key);
  v_spots := case when p_not_mine and not j.sure then 0 else j.spots end;
  insert into private.finds (week, kind, len, spots, name, key_hash, who_hash)
    values (j.week, j.kind, least(char_length(v_key), 40), v_spots, case when v_spots > 0 and j.sure then left(j.hit, 40) end, v_hash, v_who)
    on conflict (week, key_hash, who_hash) do nothing;
  select f.id, f.spots into v_id, v_spots from private.finds f where f.week = j.week and f.key_hash = v_hash and f.who_hash = v_who;
  return jsonb_build_object(
    'no', case when v_spots = 0 then (select count(*) from private.finds f where f.spots = 0 and f.id <= v_id) end,
    'same', (select count(distinct f.who_hash) from private.finds f where f.key_hash = v_hash and f.who_hash <> v_who));
end $$;

-- 다른 사람들 소식. 안 들킨 이름은 글자 수만 나간다
create function public.feed() returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform private.count_hit();
  return jsonb_build_object(
    'items', coalesce((select jsonb_agg(jsonb_strip_nulls(jsonb_build_object('kind', r.kind, 'len', r.len, 'spots', r.spots, 'name', r.name)) order by r.id desc)
      from (select f.id, f.kind, f.len, f.spots, f.name from private.finds f order by f.id desc limit 24) r), '[]'),
    'total', (select count(*) from private.finds),
    'safe', (select count(*) from private.finds f where f.spots = 0));
end $$;

-- ── 답 넣기(비밀 키로만) ────────────────────────────────

create function public.load_answers(p_week date, p_rows jsonb) returns int
language plpgsql security definer set search_path = '' as $$
declare v_n int;
begin
  insert into private.weeks (week) values (p_week) on conflict do nothing;
  insert into private.answers (week, slug, ai, kind, question, body, names)
    select p_week, r.slug, r.ai, r.kind, r.question, r.body, coalesce((select array_agg(private.tidy(n)) from unnest(r.names) n), '{}')
    from jsonb_to_recordset(p_rows) as r(slug text, ai text, kind text, question text, body text, names text[])
    on conflict (week, slug, ai) do update set kind = excluded.kind, question = excluded.question, body = excluded.body, names = excluded.names;
  get diagnostics v_n = row_count;
  return v_n;
end $$;

-- 다 넣었으면 이 주로 바꾸고, 두 주 지난 답은 지운다
create function public.finish_week(p_week date) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_asked jsonb;
begin
  select jsonb_object_agg(k.kind, k.n) into v_asked from (select a.kind, count(distinct a.slug) n from private.answers a where a.week = p_week group by a.kind) k;
  if v_asked is null then raise exception '% 주의 답이 없어요', p_week; end if;
  update private.weeks set ready = true, asked = v_asked where week = p_week;
  delete from private.weeks where week < p_week - 14;
  return v_asked;
end $$;

revoke all on function public.look(text, text), public.keep(text, text, boolean), public.feed(), public.load_answers(date, jsonb), public.finish_week(date) from public, anon, authenticated;
grant execute on function public.look(text, text), public.keep(text, text, boolean), public.feed() to anon, authenticated;
grant execute on function public.load_answers(date, jsonb), public.finish_week(date) to service_role;
