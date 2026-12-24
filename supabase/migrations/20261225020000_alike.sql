-- 답에 없는 표기로 찾은 이름을, 비슷하게 읽히는 이름과 이어 준다(타이거 제이케이 → Tiger JK).
-- 화면이 자음의 차례(site/sound.js)를 보내면 차례가 같은 이름을 몇 개 돌려주고, 얼마나 비슷한지는 화면이 잰다.
-- 여러 번 실행해도 된다

create table if not exists private.sounds (
  name text primary key,
  hangul boolean not null,  -- 한글이 든 이름인지
  keys text[] not null
);
alter table private.sounds enable row level security;
create index if not exists sounds_keys on private.sounds using gin (keys);
revoke all on private.sounds from public, anon, authenticated;

-- 이름 목록을 새로 넣는다. 첫 묶음에서 옛 목록을 비운다
create or replace function public.load_sounds(p_rows jsonb, p_first boolean default false) returns int
language plpgsql security definer set search_path = '' as $$
declare v_n int;
begin
  if p_first then delete from private.sounds where true; end if;
  insert into private.sounds (name, hangul, keys)
    select r.name, r.name ~ '[가-힣]', r.keys from jsonb_to_recordset(p_rows) as r(name text, keys text[])
    on conflict (name) do update set hangul = excluded.hangul, keys = excluded.keys;
  get diagnostics v_n = row_count;
  return v_n;
end $$;
revoke all on function public.load_sounds(jsonb, boolean) from public, anon, authenticated;
grant execute on function public.load_sounds(jsonb, boolean) to service_role;

-- 한글로 찾았으면 영문 이름을, 영문으로 찾았으면 한글 이름을 돌려준다. 길이가 비슷한 것부터 40개까지
create or replace function public.alike(p_keys text[], p_hangul boolean, p_length int) returns text[]
language plpgsql security definer set search_path = '' as $$
begin
  if coalesce(cardinality(p_keys), 0) not between 1 and 96 or exists (select 1 from unnest(p_keys) k where k is null or k !~ '^[a-z0-9]{2,60}$') then
    raise sqlstate 'PT400' using message = '이름을 다시 입력해 주세요';
  end if;
  perform private.count_hit();
  return coalesce((select array_agg(x.name) from (
    select s.name from private.sounds s where s.keys && p_keys and s.hangul <> coalesce(p_hangul, true)
    order by abs(char_length(s.name) - coalesce(p_length, 0)), s.name limit 40
  ) x), '{}');
end $$;
revoke all on function public.alike(text[], boolean, int) from public;
grant execute on function public.alike(text[], boolean, int) to anon, authenticated;
