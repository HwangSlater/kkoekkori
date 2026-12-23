-- 종류에 맛집을 더한다. 종류 목록은 이제 private.kinds() 한 곳에만 둔다.
-- 카페와 맛집은 AI 답에서 서로 섞여 나온다. 어느 쪽을 골라도 두 종류의 답을 함께 찾는다

create function private.kinds() returns text[]
language sql immutable parallel safe set search_path = '' as $$
  select array['책', '영화', '음악', '섬', '카페', '맛집']
$$;

-- 함께 찾을 종류
create function private.together(p_kind text) returns text[]
language sql immutable parallel safe set search_path = '' as $$
  select case when p_kind in ('카페', '맛집') then array['카페', '맛집'] else array[p_kind] end
$$;
revoke all on function private.kinds(), private.together(text) from public, anon, authenticated;

alter table private.answers drop constraint answers_kind_check;
alter table private.answers add constraint answers_kind_check check (kind = any (private.kinds()));

create or replace function private.check_input(p_name text, p_kind text) returns text
language plpgsql immutable set search_path = '' as $$
declare v_key text := private.tidy(coalesce(p_name, ''));
begin
  if v_key = '' or char_length(p_name) > 40 then raise sqlstate 'PT400' using message = '이름을 확인해 주세요'; end if;
  if p_kind is not null and not p_kind = any (private.kinds()) then raise sqlstate 'PT400' using message = '종류를 확인해 주세요'; end if;
  return v_key;
end $$;

-- 이름 하나를 이번 주 답에서 찾는다. 앞의 것과 다른 곳은 v_kinds 뿐이다
create or replace function private.judge(p_key text, p_kind text)
returns table (week date, kind text, asked int, spots int, sure boolean, question text, before text, hit text, after text)
language plpgsql stable security definer set search_path = '' as $$
declare
  letter constant text := '가-힣A-Za-z0-9';
  particle constant text := '은|는|이|가|을|를|의|도|와|과|에|로|으로|만|나|이나|랑|이랑|에서|까지|부터|처럼|보다|라는|이라는|입니다|예요|이에요';
  v_kinds text[] := private.together(p_kind); v_name text; v_week date; v_asked jsonb;
begin
  select w.week, w.asked into v_week, v_asked from private.weeks w where w.ready order by w.week desc limit 1;
  if v_week is null then raise sqlstate 'PT503' using message = '아직 답이 준비되지 않았어요'; end if;
  -- 글자 사이에 띄어쓰기나 부호가 끼어도 찾고, 다른 낱말의 한 토막이면 넘어간다. p_key 에는 글자와 숫자만 있다
  v_name := format('(?<![%s])%s(?=$|[^%s]|(?:%s)(?:$|[^%s]))', letter,
    array_to_string(regexp_split_to_array(p_key, ''), format('[^%s]{0,3}', letter)), letter, particle, letter);
  return query
  with near as materialized (
    select a.ai, a.kind, a.question, a.body, a.names from private.answers a
    where a.week = v_week and (p_kind is null or a.kind = any (v_kinds)) and strpos(a.norm, p_key) > 0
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
    coalesce((select sum(x.value::int)::int from jsonb_each_text(v_asked) x where p_kind is null or x.key = any (v_kinds)), 0),
    (select count(distinct s.ai)::int from said s),
    char_length(p_key) >= 2 and (coalesce((select bool_or(s.marked) from said s), false) or char_length(p_key) >= 6),
    b.question,
    -- 앞은 같은 문장만, 뒤는 문장 하나까지만
    case when length(b.pre) > 60 then '…' else '' end || right(regexp_replace(ltrim(b.pre, ' -•'), '^.*[.!?]\s+', ''), 60),
    private.plain(b.word),
    case when length(b.post) > 120 then left(b.post, 120) || '…' else rtrim(b.post) end
  from (select 1) one left join best b on true;
end $$;
