-- 이번 주 답에서만 찾던 것을 최근 4주로 넓힌다. AI 가 매주 다르게 답해서 한 주만 보면 많은 이름이 빠진다
--   spots 는 그동안 한 번이라도 추천한 AI 가 몇 곳인지, seen 은 나온 주, span 은 그 종류를 몇 주 물어봤는지, said_on 은 보여 주는 문장이 나온 주

alter table private.settings
  add column span int not null default 4 check (span between 1 and 12), -- 최근 몇 주에서 찾을지
  add column per_ai int not null default 40;                            -- 한 주에 AI 한 곳의 답을 몇 개까지 견줄지. 「추천」처럼 거의 모든 답에 있는 말이 오래 걸리지 않게 한다
alter table private.weeks add column spans jsonb not null default '{}'; -- 종류마다 몇 주의 답이 있는지
comment on column private.weeks.asked is '종류마다 질문이 몇 개였는지. 최근 몇 주를 통틀어 겹치지 않게 센다';

drop function private.judge(text, text);
create function private.judge(p_key text, p_kind text)
returns table (week date, kind text, asked int, spots int, sure boolean, question text, before text, hit text, after text, said_on date, seen date[], span int)
language plpgsql stable security definer set search_path = '' as $$
declare
  letter constant text := '가-힣A-Za-z0-9';
  particle constant text := '은|는|이|가|을|를|의|도|와|과|에|로|으로|만|나|이나|랑|이랑|에서|까지|부터|처럼|보다|라는|이라는|입니다|예요|이에요';
  v_kinds text[] := private.together(p_kind); v_name text; v_last private.weeks; v_weeks date[]; v_set private.settings;
begin
  select * into v_set from private.settings;
  select * into v_last from private.weeks w where w.ready order by w.week desc limit 1;
  if v_last.week is null then raise sqlstate 'PT503' using message = '아직 답이 준비되지 않았어요'; end if;
  select array_agg(w.week) into v_weeks from private.weeks w where w.ready and w.week > v_last.week - 7 * v_set.span;
  -- 글자 사이에 띄어쓰기나 부호가 끼어도 찾고, 다른 낱말의 한 토막이면 넘어간다. p_key 에는 글자와 숫자만 있다
  v_name := format('(?<![%s])%s(?=$|[^%s]|(?:%s)(?:$|[^%s]))', letter,
    array_to_string(regexp_split_to_array(p_key, ''), format('[^%s]{0,3}', letter)), letter, particle, letter);
  return query
  with near as materialized (
    select r.* from (
      select a.week, a.ai, a.kind, a.question, a.body, a.names,
        row_number() over (partition by a.week, a.ai order by p_key = any(a.names) desc, a.slug) as nth
      from private.answers a
      where a.week = any (v_weeks) and (p_kind is null or a.kind = any (v_kinds)) and strpos(a.norm, p_key) > 0
    ) r where r.nth <= v_set.per_ai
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
    select s.* from said s order by s.marked desc, length(s.post) > 12 desc, s.week desc, s.ai, s.question limit 1
  )
  select v_last.week, coalesce(p_kind, b.kind),
    coalesce((select sum(x.value::int)::int from jsonb_each_text(v_last.asked) x where p_kind is null or x.key = any (v_kinds)), 0),
    (select count(distinct s.ai)::int from said s),
    char_length(p_key) >= 2 and (coalesce((select bool_or(s.marked) from said s), false) or char_length(p_key) >= 6),
    b.question,
    -- 앞은 같은 문장만, 뒤는 문장 하나까지만
    case when length(b.pre) > 60 then '…' else '' end || right(regexp_replace(ltrim(b.pre, ' -•'), '^.*[.!?]\s+', ''), 60),
    private.plain(b.word),
    case when length(b.post) > 120 then left(b.post, 120) || '…' else rtrim(b.post) end,
    b.week,
    (select array_agg(distinct s.week order by s.week desc) from said s),
    -- 나왔으면 나온 종류를 물어본 주 수, 안 나왔으면 가장 오래 물어본 종류의 주 수
    coalesce((select max((v_last.spans ->> s.kind)::int) from said s), (select max(x.value::int) from jsonb_each_text(v_last.spans) x where p_kind is null or x.key = any (v_kinds)), 1)
  from (select 1) one left join best b on true;
end $$;
revoke all on function private.judge(text, text) from public, anon, authenticated;

create or replace function public.look(p_name text, p_kind text default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_key text := private.check_input(p_name, p_kind); j record;
begin
  perform private.count_hit();
  select * into j from private.judge(v_key, p_kind);
  return jsonb_build_object('name', btrim(p_name), 'kind', j.kind, 'week', j.week, 'asked', j.asked, 'spots', j.spots, 'span', j.span, 'seen', coalesce(to_jsonb(j.seen), '[]'),
    'sure', j.sure, 'question', j.question, 'said_on', j.said_on, 'line', case when j.spots > 0 then jsonb_build_array(j.before, j.hit, j.after) end);
end $$;

-- 다 넣었으면 이 주를 쓰기 시작하고, 찾는 범위보다 오래된 답은 지운다. 지난 주를 나중에 넣어도 된다
create or replace function public.finish_week(p_week date) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_last date; v_asked jsonb; v_spans jsonb;
begin
  if not exists (select 1 from private.answers a where a.week = p_week) then raise exception '% 주의 답이 없어요', p_week; end if;
  update private.weeks set ready = true where week = p_week;
  select max(w.week) into v_last from private.weeks w where w.ready;
  delete from private.weeks w where w.week <= v_last - 7 * (select s.span from private.settings s);
  select jsonb_object_agg(k.kind, k.n), jsonb_object_agg(k.kind, k.weeks) into v_asked, v_spans
    from (select a.kind, count(distinct a.slug) n, count(distinct a.week) weeks from private.answers a join private.weeks w on w.week = a.week and w.ready group by a.kind) k;
  update private.weeks set asked = v_asked, spans = v_spans where week = v_last;
  return v_asked;
end $$;

-- 이미 들어 있는 답으로 한 번 다시 센다
select public.finish_week(w.week) from private.weeks w where w.ready order by w.week desc limit 1;
