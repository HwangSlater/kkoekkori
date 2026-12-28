-- 보안 점검(12-28)에서 찾은 느슨한 한도와 정리를 고친다
--   1. 오래 걸려 끊긴 찾기도 횟수에 넣는다. 전에는 끊기면서 세던 것까지 되돌아갔다
--   2. 같은 접속 주소의 요청이 몰려도 앞의 것을 오래 기다리지 않는다
--   3. 이름은 길이부터 본다
--   4. 실시간 현황에 하루에 올라가는 수를 모두 합쳐서도 막는다
--   5. 같은 접속 주소의 다른 기기가 남이 올린 이름의 기한을 늘리지 못한다. 답의 표기로 바꾼 이름도 다시 거른다
--   6. 로그인 기능이 없으므로 로그인한 사람(authenticated)의 권한을 뺀다
--   7. 다른 사이트가 방문자의 브라우저로 이름을 올리지 못한다. 허락할 주소를 settings.sites 에 적었을 때만 본다
-- 여러 번 실행해도 된다

alter table private.settings add column if not exists all_brags_per_day int not null default 3000; -- 모두 합쳐 하루에 올릴 수 있는 수
alter table private.settings add column if not exists sites text[] not null default '{}'; -- 올리기를 받을 사이트 주소(https://…). 비어 있으면 가리지 않는다. 이 컴퓨터(localhost)는 늘 받는다

-- ── 부르는 횟수 ─────────────────────────────────────────

create or replace function private.count_hit() returns void
language plpgsql security definer set search_path = '' set lock_timeout = '2s' as $$
declare v_minute timestamptz := date_trunc('minute', now()); v_mine int; v_total int; v_limit private.settings;
begin
  select * into v_limit from private.settings;
  begin
    insert into private.hits as h (who_hash, minute) values (private.who(), v_minute)
      on conflict (who_hash, minute) do update set n = h.n + 1 returning h.n into v_mine;
  exception when lock_not_available then
    raise sqlstate 'PT503' using message = '앞의 찾기가 아직 끝나지 않았어요. 잠시 후 다시 찾아보세요';
  end;
  select h.n into v_total from private.hits h where h.who_hash = '\x00' and h.minute = v_minute;
  if v_mine > v_limit.per_minute or v_total >= v_limit.all_per_minute then
    raise sqlstate 'PT429' using message = '너무 빨리 찾고 있어요. 잠시 후 다시 찾아보세요';
  end if;
end $$;

-- 지난 자랑은 다른 요청이 잡고 있으면 건너뛰고 다음에 지운다. 서로 기다리다 멈추지 않게 하려는 것이다
create or replace function private.count_all() returns void
language plpgsql security definer set search_path = '' as $$
declare v_minute timestamptz := date_trunc('minute', now()); v_total int;
begin
  insert into private.hits as h (who_hash, minute) values ('\x00', v_minute)
    on conflict (who_hash, minute) do update set n = h.n + 1 returning h.n into v_total;
  if v_total = 1 then
    delete from private.hits h where h.minute < v_minute - interval '10 minutes';
    delete from private.brags b where b.id in (select x.id from private.brags x where x.created_at < now() - (select s.fresh from private.settings s) for update skip locked);
    delete from private.brag_days d where d.ctid in (select x.ctid from private.brag_days x where x.day < (now() at time zone 'Asia/Seoul')::date for update skip locked);
  end if;
end $$;

create or replace function private.check_input(p_name text, p_kind text) returns text
language plpgsql immutable set search_path = '' as $$
declare v_key text;
begin
  if char_length(p_name) <= 40 then v_key := private.tidy(p_name); end if;
  if coalesce(v_key, '') = '' then raise sqlstate 'PT400' using message = '이름은 한글이나 영문, 숫자로 40자까지 입력해 주세요'; end if;
  if p_kind is not null and not p_kind = any (private.kinds()) then raise sqlstate 'PT400' using message = '없는 종류예요'; end if;
  return v_key;
end $$;

-- ── 바깥에 여는 함수 ────────────────────────────────────

create or replace function public.look(p_name text, p_kind text default null, p_town text default null) returns jsonb
language plpgsql security definer set search_path = '' set statement_timeout = '6s' as $$
declare v_key text := private.check_input(p_name, p_kind); j record; v_late boolean := false;
begin
  perform private.count_hit();
  if p_town !~ '^[a-z0-9-]{1,40}$' then raise sqlstate 'PT400' using message = '지역을 다시 골라 주세요'; end if;
  begin
    select * into j from private.judge(v_key, p_kind, private.city('카페', '--' || p_town));
  exception when query_canceled then v_late := true; -- 오류로 끝내면 센 횟수까지 되돌아가므로, 센 채로 알려만 준다
  end;
  perform private.count_all();
  if v_late then
    perform set_config('response.status', '503', true);
    return jsonb_build_object('code', 'PT503', 'message', '찾는 데 오래 걸리고 있어요. 잠시 후 다시 찾아보세요');
  end if;
  -- line 이 없으면 이름은 추천됐지만 답에 적힌 글자가 다른 것이다
  return jsonb_build_object('name', btrim(p_name), 'kind', j.kind, 'week', j.week, 'asked', j.asked, 'spots', j.spots, 'span', j.span, 'seen', coalesce(to_jsonb(j.seen), '[]'),
    'sure', j.sure, 'ais', coalesce(to_jsonb(j.ais), '[]'), 'named', j.named, 'question', j.question, 'slug', j.slug, 'said_by', j.said_by, 'said_on', j.said_on, 'says', coalesce(j.says, '[]'), 'weeks', coalesce(j.weeks, '[]'), 'also', coalesce(j.also, '[]'), 'kin', coalesce(j.kin, '[]'), 'kinds', private.band(j.kind, exists (select 1 from private.homonyms h where h.key = v_key)), 'aka', (select n.name from private.nicknames n where n.key = v_key), 'city', j.city, 'place', j.place, 'last', j.last, 'checked', j.checked, 'line', case when j.hit is not null then jsonb_build_array(j.before, j.hit, j.after) end);
end $$;

create or replace function public.alike(p_keys text[], p_hangul boolean, p_length int) returns text[]
language plpgsql security definer set search_path = '' as $$
declare v_length int := least(greatest(coalesce(p_length, 0), 0), 40); v_names text[];
begin
  if coalesce(cardinality(p_keys), 0) not between 1 and 96 or exists (select 1 from unnest(p_keys) k where k is null or k !~ '^[a-z0-9]{2,60}$') then
    raise sqlstate 'PT400' using message = '이름을 다시 입력해 주세요';
  end if;
  perform private.count_hit();
  select array_agg(x.name) into v_names from (
    select s.name from private.sounds s where s.keys && p_keys and s.hangul <> coalesce(p_hangul, true)
    order by abs(char_length(s.name) - v_length), s.name limit 40
  ) x;
  perform private.count_all();
  return coalesce(v_names, '{}');
end $$;

create or replace function public.brag(p_name text, p_not_mine boolean default false, p_pass uuid default null) returns jsonb
language plpgsql security definer set search_path = '' set statement_timeout = '6s' as $$
declare
  v_key text := private.check_input(p_name, null); v_name text := private.shown(p_name); v_who bytea := private.who(); v_today date := (now() at time zone 'Asia/Seoul')::date;
  v_pass uuid := coalesce(p_pass, gen_random_uuid()); v_set private.settings; v_new boolean; v_late boolean := false; b private.brags; j record;
  v_from text := nullif(current_setting('request.headers', true), '')::json ->> 'origin'; -- 어느 사이트에서 보냈는지는 브라우저가 적는다
begin
  perform private.count_hit();
  if not private.allowed(p_name, v_key) then raise sqlstate 'PT422' using message = '이 이름은 올릴 수 없어요. 전화번호나 주소, 욕설이 들어 있는지 확인해 주세요'; end if;
  select * into v_set from private.settings;
  if v_from is not null and cardinality(v_set.sites) > 0 and v_from <> all (v_set.sites) and v_from !~ '^http://localhost(:[0-9]+)?$' then raise sqlstate 'PT403' using message = '이 사이트에서는 올릴 수 없어요'; end if;
  delete from private.brags x where x.who_hash = v_who and x.created_at < now() - v_set.fresh;
  select * into b from private.brags x where x.key = v_key and x.who_hash = v_who;
  v_new := b.id is null;
  if v_new then
    if (select count(*) from private.brags x where x.created_at > now() - interval '1 day') >= v_set.all_brags_per_day then raise sqlstate 'PT429' using message = '오늘은 올라온 이름이 많아 더 올릴 수 없어요. 내일 다시 올려 주세요'; end if;
    insert into private.brag_days as d (who_hash, day) values (v_who, v_today) on conflict (who_hash, day) do update set n = d.n + 1 where d.n < v_set.brags_per_day;
    if not found then raise sqlstate 'PT429' using message = format('하루에 %s개까지 올릴 수 있어요. 내일 다시 올려 주세요', v_set.brags_per_day); end if;
  end if;
  begin
    select * into j from private.judge(v_key, null);
  exception when query_canceled then v_late := true; -- 찾기와 같다. 올리지 못했으므로 하루에 올리는 수는 되돌린다
  end;
  if v_late then
    if v_new then update private.brag_days d set n = d.n - 1 where d.who_hash = v_who and d.day = v_today; end if;
    perform private.count_all();
    perform set_config('response.status', '503', true);
    return jsonb_build_object('code', 'PT503', 'message', '올리는 데 오래 걸리고 있어요. 잠시 후 다시 눌러 주세요');
  end if;
  if j.spots > 0 and j.sure then v_name := coalesce(nullif(left(private.shown(j.hit), 40), ''), v_name); end if; -- 답에 나온 이름은 답에 적힌 대로
  if not private.allowed(v_name, v_key) then v_name := private.shown(p_name); end if; -- 답의 표기에 점이 붙어 주소가 되면 적은 그대로 올린다
  if v_new or b.week <> j.week or b.spots <> j.spots then
    insert into private.brags as x (week, kind, key, name, spots, no, who_hash, pass)
      values (j.week, case when j.spots > 0 then j.kind end, v_key, v_name, j.spots, case when j.spots = 0 then coalesce(b.no, nextval('private.cert_no')::int) end, v_who, v_pass)
      on conflict (key, who_hash) do update set week = excluded.week, kind = excluded.kind, name = excluded.name, spots = excluded.spots, no = excluded.no,
        created_at = case when x.pass = excluded.pass then now() else x.created_at end -- 올린 기기가 다시 누를 때만 기한을 새로 잡는다
      returning * into b;
  end if;
  perform private.count_all();
  -- 열쇠는 올린 기기에만 돌려준다. 같은 접속 주소의 다른 사람이 먼저 올린 것이면 비워 둔다
  return jsonb_build_object('no', b.no, 'pass', case when b.pass = v_pass then b.pass end, 'people', (select count(*) from private.brags x where x.key = v_key and x.created_at > now() - v_set.fresh));
end $$;

-- ── 권한 ────────────────────────────────────────────────

revoke all on function public.look(text, text, text), public.alike(text[], boolean, int), public.brag(text, boolean, uuid), public.unbrag(text, uuid), public.trend() from public, authenticated;
grant execute on function public.look(text, text, text), public.alike(text[], boolean, int), public.brag(text, boolean, uuid), public.unbrag(text, uuid), public.trend() to anon;
