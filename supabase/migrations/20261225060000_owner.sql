-- 실시간 현황에 올린 이름의 주인과 판정을 서버가 정한다
--   1. 내리기는 올린 기기에 준 열쇠(pass)가 있어야 한다. 접속 주소가 같은 다른 사람(학교, 회사, 집)이 내릴 수 없게 한다
--   2. 판정은 서버가 찾아본 그대로 적는다. p_not_mine 은 예전 화면이 보내던 값이라 받기만 하고 쓰지 않는다
-- 여러 번 실행해도 된다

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
  v_spots := j.spots;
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
  delete from private.brags x where x.key = v_key and x.pass = p_pass;
  v_gone := found;
  perform private.count_all();
  return v_gone;
end $$;
