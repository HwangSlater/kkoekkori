-- 자랑하기와 실시간 현황
-- 원칙
--   1. 찾기만 한 이름은 어디에도 저장하지 않는다. 「자랑하기」를 누른 이름만 private.brags 에 적고 그대로 공개한다.
--   2. 화면이 보낸 판정은 믿지 않고 서버가 다시 찾아본 결과를 적는다.
--   3. 올린 이름은 정한 날(settings.fresh)이 지나면 지운다.
--   4. 올리면 안 되는 말은 private.blocked 에 둔다. 목록은 저장소에 두지 않고 DB 에 바로 넣는다.

alter table private.settings
  add column fresh interval not null default '7 days', -- 올린 이름이 보이는 동안
  add column brags_per_day int not null default 30;    -- 한 사람이 하루에 올릴 수 있는 수

create table private.brags (
  id bigint generated always as identity primary key,
  week date not null,
  kind text,
  key text not null,                                   -- 글자만 남긴 이름. 띄어쓰기가 달라도 같은 이름으로 센다
  name text not null check (char_length(name) between 1 and 40),
  spots int not null check (spots between 0 and 6),
  no int,                                              -- 안 들킨 이름의 증서 번호
  pass uuid not null default gen_random_uuid(),        -- 올린 기기에만 알려 준다. 접속 주소가 바뀌어도 내릴 수 있게
  who_hash bytea not null,
  created_at timestamptz not null default now(),
  unique (key, who_hash)
);
create index brags_new on private.brags (created_at);
create index brags_who on private.brags (who_hash);
create sequence private.cert_no as int;

create table private.blocked (pattern text primary key); -- 소문자로 바꾼 이름과 견주는 정규식

alter table private.brags enable row level security;
alter table private.blocked enable row level security;
revoke all on private.brags, private.blocked, private.cert_no from public, anon, authenticated;

-- ── 안에서만 쓰는 함수 ──────────────────────────────────

-- 화면에 보일 이름. 보이지 않는 글자나 글자 방향을 바꾸는 글자는 뺀다
create function private.shown(s text) returns text
language sql immutable strict parallel safe set search_path = '' as $$
  select btrim(regexp_replace(regexp_replace(normalize(s, NFC), '[^가-힣ㄱ-ㅎㅏ-ㅣa-zA-ZÀ-ÖØ-öø-ÿ0-9一-龥ぁ-んァ-ヶー .,!?&''’:·+~()-]', '', 'g'), ' +', ' ', 'g'))
$$;

-- 올릴 수 있는 이름인지. 연락처와 주소, 뜻 없는 자음과 모음, 막아 둔 말을 거른다
create function private.allowed(p_name text, p_key text) returns boolean
language sql stable security definer set search_path = '' as $$
  select length(regexp_replace(p_name, '\D', '', 'g')) < 7
    and lower(p_name) !~ '@|https?:|www\.|[a-z0-9-]\.(com|net|org|kr|jp|cn|io|me|co|gg|ly|tv|to|app|dev|link|shop|site|store|xyz|info|biz|top|club)([^a-z]|$)'
    and p_key !~ '^[ㄱ-ㅎㅏ-ㅣ]+$'
    and not exists (select 1 from private.blocked b where lower(p_name) ~ b.pattern or p_key ~ b.pattern)
$$;

-- 운영자가 쓴다: 막을 말을 더하고, 이미 올라온 것도 지운다. 예) select private.block('^굴업도$')
create function private.block(p_pattern text) returns int
language plpgsql security definer set search_path = '' as $$
declare v_n int;
begin
  insert into private.blocked (pattern) values (p_pattern) on conflict do nothing;
  delete from private.brags b where not private.allowed(b.name, b.key);
  get diagnostics v_n = row_count;
  return v_n;
end $$;

revoke all on function private.shown(text), private.allowed(text, text), private.block(text) from public, anon, authenticated;

-- ── 바깥에 여는 함수 ────────────────────────────────────

-- 올리기
create function public.brag(p_name text, p_not_mine boolean default false) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_key text := private.check_input(p_name, null); v_name text := private.shown(p_name); v_who bytea := private.who();
  v_set private.settings; v_spots int; b private.brags; j record;
begin
  perform private.count_hit();
  if not private.allowed(p_name, v_key) then raise sqlstate 'PT422' using message = '이 이름은 올릴 수 없어요'; end if;
  select * into v_set from private.settings;
  delete from private.brags x where x.created_at < now() - v_set.fresh;
  select * into b from private.brags x where x.key = v_key and x.who_hash = v_who;
  if b.id is null and (select count(*) from private.brags x where x.who_hash = v_who and x.created_at > now() - interval '1 day') >= v_set.brags_per_day then
    raise sqlstate 'PT429' using message = '오늘은 더 올릴 수 없어요';
  end if;
  select * into j from private.judge(v_key, null);
  v_spots := case when p_not_mine and not j.sure then 0 else j.spots end;
  if v_spots > 0 and j.sure then v_name := left(private.shown(j.hit), 40); end if; -- 답에 나온 이름은 답에 적힌 대로
  if b.id is null or b.week <> j.week or b.spots <> v_spots then
    insert into private.brags as x (week, kind, key, name, spots, no, who_hash)
      values (j.week, case when v_spots > 0 then j.kind end, v_key, v_name, v_spots, case when v_spots = 0 then coalesce(b.no, nextval('private.cert_no')::int) end, v_who)
      on conflict (key, who_hash) do update set week = excluded.week, kind = excluded.kind, name = excluded.name, spots = excluded.spots, no = excluded.no, created_at = now()
      returning * into b;
  end if;
  return jsonb_build_object('no', b.no, 'pass', b.pass, 'people', (select count(*) from private.brags x where x.key = v_key));
end $$;

-- 내리기. 같은 곳에서 왔거나, 올릴 때 받은 pass 가 있으면 내 것이다
create function public.unbrag(p_name text, p_pass uuid default null) returns boolean
language plpgsql security definer set search_path = '' as $$
declare v_key text := private.check_input(p_name, null);
begin
  perform private.count_hit();
  delete from private.brags x where x.key = v_key and (x.pass = p_pass or (p_pass is null and x.who_hash = private.who()));
  return found;
end $$;

-- 실시간 현황: 많이 올라온 순서, 같으면 최근 것부터. 읽기만 하므로 횟수를 세지 않는다.
-- 같은 이름을 다르게 적었으면 많이 쓴 쪽, 같으면 덜 띄어 쓴 쪽(글자가 빈칸보다 뒤라서 거꾸로 늘어놓는다)
create function public.trend() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('name', t.name, 'spots', t.spots, 'people', t.people, 'ago', extract(epoch from now() - t.last)::int) order by t.people desc, t.last desc), '[]')
  from (
    select mode() within group (order by x.name collate "C" desc) as name, mode() within group (order by x.spots) as spots, count(*)::int as people, max(x.created_at) as last
    from private.brags x where x.created_at > now() - (select s.fresh from private.settings s)
    group by x.key order by people desc, last desc limit 10
  ) t
$$;

revoke all on function public.brag(text, boolean), public.unbrag(text, uuid), public.trend() from public, anon, authenticated;
grant execute on function public.brag(text, boolean), public.unbrag(text, uuid), public.trend() to anon, authenticated;
