-- 마지막으로 가린 것들
--   1. 카페와 맛집 답에서 「프릳츠 원두를 사용한」, 「‘팔선’ 출신 셰프」처럼 다른 가게를 소개하는 데 쓴 이름은 그 지역의 가게로 세지 않는다
--   2. 실시간 현황에 올릴 수 없는 주소와 연락처의 꼴을 더하고, 글자 사이에 숫자를 끼운 말도 거른다
--   3. 비슷한 이름 찾기도 모두 합친 한도에 넣고, 올리기도 찾기만큼 기다린다
-- 여러 번 실행해도 된다

-- 올릴 수 있는 이름인지. 보이지 않는 글자를 끼워 넣은 주소(「a.<안 보이는 글자>com」)도 거르게 화면에 보일 글자로 본다
create or replace function private.allowed(p_name text, p_key text) returns boolean
language sql stable security definer set search_path = '' as $$
  select v.name <> '' and length(regexp_replace(v.name, '\D', '', 'g')) < 7
    and v.name !~ '@|https?:|www\.|youtu\.be|[a-z0-9가-힣-]\.(com|net|org|kr|jp|cn|tw|us|uk|eu|de|fr|ru|io|me|co|gg|ly|tv|to|ai|cc|la|pw|tk|fm|be|app|dev|link|shop|store|site|xyz|info|biz|top|club|vip|pro|live|online|page|blog|cafe|website|space|today|world|wiki|bet|game|games|casino|porn|sex|xxx|cam|chat|win|fun|icu|zip|cloud|tech|studio|asia|art|run|one|pub|bar|kim|ink|im|my|gl|sh|한국|닷컴)([^a-z가-힣]|$)'
    and lower(p_name) !~ '@|https?:' -- 화면에 보일 글자에서는 @ 가 빠진다
    and v.name !~ '[a-z0-9가-힣-] ?\. ?(com|net|org|kr|me|닷컴)([^a-z가-힣]|$)| 닷컴|(카톡|카카오톡|오픈채팅|텔레그램) ?(id|아이디)?[ :.]*[a-z_.-]*[0-9][a-z0-9_.-]{2,}'
    and p_key !~ '^[ㄱ-ㅎㅏ-ㅣ]+$'
    and not exists (select 1 from private.blocked b where v.name ~ b.pattern or lower(p_name) ~ b.pattern or p_key ~ b.pattern
      or regexp_replace(v.name, '(?<=[가-힣])[0-9 ]+(?=[가-힣])', '', 'g') ~ b.pattern) -- 글자 사이에 숫자를 끼운 말
  from (select lower(private.shown(p_name)) as name) v
$$;

revoke all on function private.allowed(text, text) from public, anon, authenticated;

create or replace function public.alike(p_keys text[], p_hangul boolean, p_length int) returns text[]
language plpgsql security definer set search_path = '' as $$
begin
  if coalesce(cardinality(p_keys), 0) not between 1 and 96 or exists (select 1 from unnest(p_keys) k where k is null or k !~ '^[a-z0-9]{2,60}$') then
    raise sqlstate 'PT400' using message = '이름을 다시 입력해 주세요';
  end if;
  perform private.count_hit();
  perform private.count_all();
  return coalesce((select array_agg(x.name) from (
    select s.name from private.sounds s where s.keys && p_keys and s.hangul <> coalesce(p_hangul, true)
    order by abs(char_length(s.name) - coalesce(p_length, 0)), s.name limit 40
  ) x), '{}');
end $$;
revoke all on function public.alike(text[], boolean, int) from public;
grant execute on function public.alike(text[], boolean, int) to anon, authenticated;

alter function public.brag(text, boolean, uuid) set statement_timeout = '6s';

-- ── 찾기 ────────────────────────────────────────────────

create or replace function private.judge(p_key text, p_kind text, p_city text default null)
returns table (week date, kind text, asked int, spots int, sure boolean, question text, before text, hit text, after text, said_on date, seen date[], span int, slug text, said_by text, ais text[], named int, says jsonb, weeks jsonb, also jsonb, kin jsonb, city text, place text, last date, checked jsonb)
language plpgsql stable security definer set search_path = '' as $$
declare
  letter constant text := '가-힣A-Za-z0-9';
  particle constant text := '은|는|이|가|을|를|의|도|와|과|에|로|으로|만|나|이나|랑|이랑|하고|에서|에게|까지|부터|처럼|보다|마다|에서는|에서도|에는|에도|에게는|로는|으로는|와는|과는|와의|과의|에서의|만의|이고|이며|이란|이라|라고|이라고|라는|이라는|요|이요|예요|이에요|입니다|였습니다|이었습니다';
  -- 짧은 말은 문장 속에서 다른 뜻으로도 자주 쓰인다. 이름으로 쓴 답이 다섯에 하나는 되어야 나머지 답도 그 이름으로 본다
  --   실제 답에서 성심당은 42%, 버닝은 86%, 하루는 1%, 사랑은 0% 였다
  named_share constant numeric := 0.2;
  topics constant int := 6;  -- 견주어 볼 질문 수
  talkers constant int := 3; -- 문장을 보여 줄 AI 수
  others constant int := 6;  -- 함께 알려 줄 다른 질문 수
  beside constant text := '^\s*(다음으로|보다|처럼|만큼|[와과] 달리|대신|말고)'; -- 「카카오톡 다음으로 많이 쓰이는」은 다른 것을 말하는 문장이다
  unsure constant text := '^[^\n.!?]{0,80}(이번 검색에서(는)? 다루지 않|확인한 내용이 아니|가수가 아닌)'; -- 「…은 이번 검색에서 다루지 않아서 확인한 내용이 아니에요」나 「김유정(2위)처럼 가수가 아닌 인물」은 추천이 아니다
  glued constant text := '([다요][.!?])(?=[가-힣])'; -- 「손꼽힙니다.선유도」처럼 띄어 쓰지 않은 문장
  loose constant text := '([가-힣]) (은|을|를|과)(?= )'; -- 「물짜장 과 군만두」처럼 떨어진 조사
  dull constant text := '평균적|아쉬[운웠]|단점|추천하지 않'; -- 추천한 까닭으로 보여 주기에는 어색한 문장
  aside constant text := '\s*(?:\([^()\n]{1,40}\)\s*)?';
  unended constant text := '(다면|으?려면|때는|에서는?|[가-힣』」》〉>)] 등)[\s.:]*$'; -- 「눈꽃 풍경을 편하게 보고 싶다면」처럼 말이 끝나지 않은 소제목, 「『데미안』, 『동물농장』 등」처럼 이름만 늘어놓은 줄
  ended constant text := '(다|요|음|함|임|됨|까|죠|네|짐|움)[\s.!?)”’"'']*$';
  own_line constant int := 20; -- 이름 앞에 글자가 이만큼 넘게 있으면 그 이름을 설명하는 줄이 아니라 문장 속이다
  listed constant text := '[,、]|(곡|작|작품|영화|노래|앨범|메뉴)\s*[:：]'; -- 「들어볼 곡: 〈일탈〉, 〈스물다섯, 스물하나〉」의 아랫줄은 다음 밴드 이야기다
  about constant text := '^([:：.—–-]|(은|는|이|가)\s)';
  borrowed constant text := '[\s''"’”*_]*(의\s*)?((커피|스페셜티|로스팅)\s*)*(원두|납품|출신)'; -- 「프릳츠 원두를 사용한 커피」, 「신라호텔 ‘팔선’ 출신 셰프」는 다른 가게를 소개하는 말이다
  closing constant text := '^[\s』」》〉>)\]"''”’*]*(\([^()]{1,60}\))?[\s』」》〉>)"''”’]*';
  made constant text[] := array['책', '영화', '음악', '게임', '만화', '방송']; -- 만든 사람을 작품 옆에 적는 종류
  v_short boolean := char_length(p_key) <= 3 or p_key ~ '^[0-9]+$';
  v_apart boolean := exists (select 1 from private.homonyms h where h.key = p_key); v_skip text[] := (select t.kinds from private.tools t where t.key = p_key);
  v_chain boolean := exists (select 1 from private.chains c where c.key = p_key);
  v_kinds text[] := private.band(p_kind, v_apart); v_seek text[]; v_core text; v_name text; v_title text; v_item text; v_digits text; v_alias text; v_maker text; v_last private.weeks; v_weeks date[]; v_set private.settings;
begin
  select * into v_set from private.settings;
  select * into v_last from private.weeks w where w.ready order by w.week desc limit 1;
  if v_last.week is null then raise sqlstate 'PT503' using message = '추천 답변을 준비하고 있어요. 잠시 후 다시 찾아보세요'; end if;
  -- 찾아볼 종류. 빼는 종류가 없으면 비워 두어 모든 종류에서 찾는다
  v_seek := case when v_skip is not null then array(select k from unnest(coalesce(v_kinds, (select array_agg(x.key) from jsonb_each(v_last.asked) x))) k where k <> all (v_skip)) else v_kinds end;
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
  -- 작품을 묻지 않은 질문에서 《 》나 따옴표 안의 이름은 거의 「넷플릭스 《흑백요리사》 출연」, 「영화 '극한직업'으로 유명해진」처럼 다른 것을 소개하는 말이다. 목록의 첫머리에 적힌 것만 추천으로 본다. 굵은 글씨는 문장 속에서도 추천한 것에 쓰인다
  v_item := format('(?:^|\n)[^가-힣A-Za-z\n]{0,14}[『「《〈<]\s*%s%s[』」》〉>]', v_core, aside)
    || case when v_short then '' else format('|(?:^|\n)[^가-힣A-Za-z\n]{0,14}["''“‘[]\s*%1$s%2$s[:：]?\s*["''”’\]]|\*\*\s*%1$s%2$s[:：]?\s*\*\*', v_core, aside) end;
  v_digits := format('[『「《〈<]\s*(%s)%s[』」》〉>]', v_core, aside);
  v_alias := format('(?<![%s])%s\s*\(([^()]{1,40})\)', letter, v_core);
  -- 작품 옆에 적힌 만든 사람: 「『소년이 온다』 — 한강」, 「최은영 『쇼코의 미소』」, 「(김영하 저)」, 「배우 송강호」.
  -- GenRank 는 작품만 이름으로 뽑는 일이 많아서, 짧은 이름이어도 이 자리에 자주 있으면 그 사람으로 본다. 「》 — 친구의 죽음을」처럼 글이 이어지면 아니다
  v_maker := format('[』」》〉>*]\s*(?:\([^()\n]{1,40}\)\s*)?[-–—:,·(]\s*\*{0,2}%s\s*(?:$|[\n:.,)(*|·]|저|지음|글|작가|감독)', v_core)
    || format('|(?<![%1$s])%2$s\*{0,2}%3$s(?:[,:·–—-]|의|작가의?|감독의?)?\s*\*{0,2}[『「《〈<]', letter, v_core, aside)
    || format('|\(%2$s(?:\)|,| 저| 지음| 글| 작가| 감독)|(?<![%1$s])%2$s (?:작가|소설가|시인|감독|주연|출연)|(?:작가|소설가|시인|감독|배우|가수) %2$s(?![%1$s])', letter, v_core);
  return query
  -- 답은 압축되어 있어 본문을 펴는 일이 가장 느리다. 어느 답인지만 먼저 추리고(private.places), 그중 몇 개만 펴서 줄을 세운다
  with hit as materialized (
    select p.week, p.slug, p.ai, p.named from private.places(p_key, v_weeks, v_seek) p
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
    -- 숫자뿐인 이름은 제목 부호 안에 있는 자리를 먼저 본다. 「『뉴로맨서』(윌리엄 깁슨, 1984), 『1984』(조지 오웰)」에서 출간 연도를 짚지 않게
    -- 작품 이름이 「강철의 연금술사」, 「나의 소녀시대」처럼 더 긴 제목의 끝에 든 자리는 다른 작품이다. 「빅터 프랭클의 죽음의 수용소에서」처럼 긴 이름은 그대로 센다. 그런 제목이 나온 답에서는 다른 자리에 따로 적힌 것만 본다
    select n.*, coalesce(case when p_key ~ '^[0-9]+$' then nullif(regexp_instr(n.flat, v_digits, 1, 1, 0, 'i', 1), 0) end,
      regexp_instr(n.flat, case when char_length(p_key) <= 5 and not n.named and n.kind = any (made) and exists (select 1 from unnest(n.names) x where right(x, char_length(p_key) + 1) = '의' || p_key) then '(?<!의\s*)' else '' end || v_name, 1, 1, 0, 'i')) as pos from near n
  ), at as materialized (
    select t.*, t.named or t.flat ~* case when t.kind = any (made) then v_title else v_item end or (not v_short and coalesce(private.tidy(regexp_substr(t.flat, v_alias, 1, 1, 'i', 1)) = any (t.names), false)) as marked,
      -- 물건은 「코스알엑스 멜라14 세럼」처럼 브랜드와 제품을 붙여 말한다. 브랜드 이름으로 찾아도 되묻지 않는다. 책 「아몬드」보다 「아몬드 브리즈」가 앞서지 않게 순서에는 넣지 않는다
      t.kind = '물건' and char_length(p_key) > 2 and exists (select 1 from unnest(t.names) x where starts_with(x, p_key)) as brand,
      v_short and t.kind = any (made) and t.flat ~* v_maker as maker
    from spot t where (t.named or t.pos > 0) and (t.pos = 0 or substr(t.flat, t.pos, 160) !~ unsure)
      and not (case when t.kind in ('카페', '맛집') and t.pos > 0 and substr(t.flat, t.pos, 80) ~* ('^' || v_core || borrowed) then regexp_replace(t.flat, v_core || borrowed, ' ', 'gi') !~* v_name else false end)
  ), told as materialized (
    -- 짧은 이름은 함께 세는 종류의 묶음마다 따로 본다(여행지에서 「제주」는 섬 이름이지만 서비스에서는 「제주 렌터카」의 앞 글자다)
    -- 도시마다 나누면 답이 몇 개 안 되어 비율을 믿기 어렵다. 비율은 모든 도시를 합쳐서 본다
    -- 비율이 넘어도 작품을 묻는 종류에서는, 그 종류에서 한 번도 이름으로 쓰지 않은 말은 뺀다(영화 「마더」를 찾는데 노래 질문의 「마더」까지 세지 않게). 인물 질문에서 꼽은 세 글자 이름은 다른 뜻일 일이 드물어 모두 센다
    -- 지역을 묻지 않은 질문(「국밥 맛집 추천해 줘」)에 나온 가게는, 그 이름이 한 도시에서만 나왔으면 그 도시의 가게로 본다
    select t.week, t.slug, t.ai, t.kind, t.question, t.body, t.named, t.base, t.flat, t.pos, t.marked, t.brand, t.maker and t.made_by >= t.every * named_share as maker,
      case when t.town = '' and t.kind in ('카페', '맛집') and t.town_first = t.town_last then t.town_first else t.town end as city
    from (
      select m.*, count(*) filter (where m.base) over w as n, count(*) filter (where m.base and m.marked) over w as called, count(*) filter (where m.marked or m.brand) over (partition by m.kind) as own,
        count(*) filter (where m.maker) over w as made_by, count(*) over w as every, count(*) filter (where m.marked and m.kind = '인물') over w as person,
        min(nullif(m.town, '')) filter (where m.marked) over w as town_first, max(nullif(m.town, '')) filter (where m.marked) over w as town_last
      from (select x.*, case when v_chain then '' else private.city(x.kind, x.slug) end as town from at x) m window w as (partition by private.band(m.kind, v_apart))
    ) t
    -- 어디서 보고 예약하는지로도 적히는 이름은 다른 종류에서도 추천 항목으로 꼽은 답만 센다(VPN 답의 「프라임 비디오 같은 서비스」는 세지 않는다)
    where (v_skip is null or t.marked) and (t.marked or t.brand or (t.maker and t.made_by >= t.every * named_share) or not v_short or t.called = 0 or (t.person > 0 and p_key ~ '^[가-힣]{3}$')
      or (t.called >= t.n * named_share and (t.own > 0 or not t.kind = any (made))))
  ), side as materialized (
    -- 함께 세는 종류와 도시의 묶음마다 추천한 AI. 추천 항목으로 꼽은 AI(sure_ais)가 가장 많은 묶음을 보인다. 수가 같으면 나온 AI, 한 질문에서 함께 꼽은 AI(peak)가 많은 쪽
    select x.kinds, x.city, count(distinct x.ai) filter (where x.marked) as sure_ais, count(distinct x.ai) as ais, max(p.peak) as peak, count(*) filter (where x.marked) as times
    from (select private.band(t.kind, v_apart) as kinds, t.city, t.slug, t.ai, t.marked from told t) x join (select t.slug, count(distinct t.ai) filter (where t.marked) as peak from told t group by t.slug) p on p.slug = x.slug
    group by x.kinds, x.city
  ), main as materialized (
    -- 고른 도시(p_city)가 있으면 그 도시의 것
    select x.kinds, x.city from side x order by x.city is not distinct from p_city desc, x.sure_ais desc, x.ais desc, x.peak desc, x.times desc, x.kinds, x.city limit 1
  ), said as materialized (
    select t.* from told t where t.kind = any ((select m.kinds from main m)::text[]) and t.city = (select m.city from main m)
  ), few as (
    select s.* from said s where s.slug in (select t.slug from topic t) or not exists (select 1 from said x join topic t on t.slug = x.slug) limit 200
  ), cut as materialized (
    -- 아래 셋을 materialized 로 두어 한 단계씩 끝낸다. Postgres 는 정규식을 서른두 개까지만 기억해서, 한꺼번에 돌리면 줄마다 다시 만드느라 두 배로 느리다
    select f.*, f.pos > 0 as shown, substr(f.body, f.pos, w.len) as word,
      substr(f.body, f.pos + w.len, 200) ~ '^[^\[\]\n]{12,}\]' as cited, -- 출처로 단 글의 제목에 나온 이름. 제목은 [ ] 안에 있다
      regexp_replace(regexp_replace(private.plain(raw.pre), glued, '\1 ', 'g'), loose, '\1\2', 'g') as pre,
      regexp_replace(regexp_replace(case when u.line is null then here.line else rtrim(here.line, ' :：.') || ': ' || u.line end, glued, '\1 ', 'g'), loose, '\1\2', 'g') as post
    from few f, lateral (select length(regexp_substr(f.flat, v_name, 1, 1, 'i')) as len) w,
      lateral (select regexp_replace(left(f.body, f.pos - 1), '^.*\n', '') as pre, split_part(substr(f.body, f.pos + w.len), E'\n', 1) as post) had,
      -- 표의 한 줄이면 칸을 이어 붙이지 않는다. 이름 뒤 칸에 설명이 있으면 앞 칸은 버리고 「딥 워크: 산만한 환경에서도 …」처럼, 없으면 「마케팅 입문: 마케팅이다」처럼 적는다
      lateral (select case when had.pre ~ '^\s*\|' then regexp_replace(regexp_replace(regexp_replace(regexp_replace(had.post, '[\s|]+$', ''), '([.!?])\s*\|[\s|]*', '\1 ', 'g'), '\s*\|[\s|]*', ': '), '\s*\|[\s|]*', ', ', 'g') else had.post end as post) line_end,
      lateral (select line_end.post, case when had.pre !~ '^\s*\|' then had.pre when length(line_end.post) > 14 then regexp_replace(had.pre, '^.*\|\s*', '') else regexp_replace(regexp_replace(had.pre, '^[\s|]*(\d+위?\s*\|\s*)?', ''), '\s*\|[\s|]*', ': ', 'g') end as pre) raw,
      lateral (select private.plain(raw.post) as line) here,
      lateral (select case when f.pos > 0 and length(regexp_replace(had.pre, '[^가-힣A-Za-z]', '', 'g')) <= own_line and had.pre !~ listed then private.under(left(f.body, f.pos - 1), substr(f.body, f.pos + w.len, 900)) end as line) u
  ), tidied as materialized (
    -- 앞은 같은 문장만(길면 낱말 앞에서 자른다), 뒤는 문장 하나까지만. 「카더가든 .」「『 파과』」처럼 부호와 떨어진 자리는 붙인다
    select c.*, regexp_replace(regexp_replace(regexp_replace(case when length(o.pre) > 60 then '…' || regexp_replace(right(o.pre, 60), '^\S*\s+', '') else o.pre end, '([『「《〈<(‘“])\s+$', '\1'), '^\s*[·,]\s*', ''), '\s+·\s*', '·', 'g') as lead, regexp_replace(o.post, '^\s+(?=[.,!?』」》〉>)’”])', '') as tail
    from cut c, lateral (select coalesce(regexp_substr(c.post, '^.{20,}?[.!?](?=\s|$)'), c.post) as post, regexp_replace(ltrim(c.pre, ' -•'), '^.*[.!?]\s+', '') as pre) o
  ), said_line as materialized (
    -- good 은 읽을 만한 줄: 「인터스텔라 (Interstellar, 2014)」처럼 이름만 있거나, 출처 글의 제목이거나, 거의 영어이거나, GenRank 의 순위를 옮긴 줄은 아니다
    select c.*, c.shown and (c.marked or c.maker) and not c.cited and c.tail !~ beside and (c.lead || c.tail) !~* 'genrank' and (c.lead || c.tail) !~ dull and n.ko > 0 and n.ko * 2 >= n.en and length(regexp_replace(c.lead || c.tail, '\([^()]*\)', '', 'g')) > 12
      -- 말이 끝나지 않은 줄도 뺀다: 「…보고 싶다면」, 「…완성도 면에서 제주도」, 「…어렵지만, 어린 왕자: 어린 왕자 (…)」, 책 제목이 윗줄에 있는 「(정세랑): …」
      and (c.lead || c.tail) !~ unended and not (btrim(c.lead) <> '' and btrim(c.tail, ' .:') = '') and not starts_with(ltrim(c.tail, ' :'), private.plain(c.word)) and btrim(c.lead) <> '('
      -- 문장 속에 있는데 말이 끝나지 않았거나(「…대표적으로 경복궁·창덕궁과 인사동」), 여는 부호만 있는 줄도 뺀다
      and (length(w.lead) <= own_line or c.lead ~ '^[^:：]{1,14}[:：]' or c.tail ~ ended or length(c.tail) > 120)
      and (length(c.tail) > 120 or c.lead ~ '^…' or length(regexp_replace(c.lead || c.word || c.tail, '[^〈《『「]', '', 'g')) <= length(regexp_replace(c.lead || c.word || c.tail, '[^〉》』」]', '', 'g'))) as good,
      -- 그 이름을 두고 한 말인지: 3 은 「성심당을 추천해요」, 2 는 「성심당: …」, 「성심당은 …」, 1 은 그 이름을 들어 다른 것을 말한 문장일 수 있다
      case when w.lead ~ '[(（]$' or w.rest ~ '^\s*(계열|처럼|같은|보다|기준)' then 1 when w.rest ~ ('^(을|를)[^.!?]{0,40}(추천|꼽)') then 3 when length(w.lead) <= own_line and c.lead !~ '[,、(（]' and w.rest ~ about and length(w.rest) > 12 then 2 else 1 end as fit,
      case when c.shown then jsonb_build_array(c.lead, private.plain(c.word), case when length(c.tail) > 120 then regexp_replace(left(c.tail, 120), '\s+\S*$', '') || '…' else rtrim(c.tail) end) end as line
    from tidied c, lateral (select length(regexp_replace(c.lead || c.tail, '[^가-힣]', '', 'g')) as ko, length(regexp_replace(c.lead || c.tail, '[^A-Za-z]', '', 'g')) as en) n,
      lateral (select regexp_replace(c.lead, '[^가-힣A-Za-z(（]', '', 'g') as lead, regexp_replace(c.tail, closing, '') as rest) w
  ), one_topic as (
    -- 질문 하나를 고른다: 가장 최근 주에 그 이름을 두고 말한 AI 가 많은 것, 읽을 만한 말을 한 AI 가 많은 것. 보여 줄 만큼 있으면 그 이름을 추천 항목으로 꼽은 AI 가 많은 것
    select l.slug from said_line l group by l.slug
    order by least(count(*) filter (where l.good and l.fit > 1 and l.week = v_last.week), talkers) desc, least(count(*) filter (where l.good and l.week = v_last.week), talkers) desc, bool_or(l.good) desc, count(*) filter (where l.named and l.week = v_last.week) desc, count(*) filter (where l.good) desc, count(*) filter (where l.shown) desc, max(l.week) desc, l.slug limit 1
  ), mine as (
    select l.*, row_number() over (partition by l.ai order by l.good desc, l.fit > 1 desc, l.shown desc, l.week desc) as turn from said_line l where l.slug = (select o.slug from one_topic o)
  ), best as (
    select m.* from mine m order by m.good desc, m.fit > 1 desc, m.shown desc, m.week desc, m.fit desc, m.ai limit 1
  )
  select v_last.week, coalesce(p_kind, b.kind),
    coalesce((select sum(x.value::int)::int from jsonb_each_text(v_last.asked) x where p_kind is null or x.key = any (v_kinds)), 0),
    (select count(distinct s.ai)::int from said s),
    -- 이름으로 다룬 답이 없어도 긴 이름이거나, 세 글자 이름을 두 곳 넘게 작품 옆에 적었으면(손원평) 되묻지 않는다
    char_length(p_key) >= 2 and (coalesce((select bool_or(s.marked or s.brand) from said s), false) or (char_length(p_key) >= 6 and not v_apart) -- Kingdom 은 「Kingdom Come」의 앞 낱말일 수도 있다
      or (p_key ~ '^[가-힣]{3}$' and (select count(distinct s.ai) from said s where s.maker) >= 2)),
    b.question,
    b.line ->> 0, b.line ->> 1, b.line ->> 2,
    b.week,
    -- 언제 나왔는지는 보여 주는 문장과 같은 종류의 답으로만 센다. 종류마다 모인 주 수가 달라서 섞으면 「2주 내내」 같은 말이 틀린다
    (select array_agg(distinct s.week order by s.week desc) from said s where s.kind = b.kind),
    -- 나왔으면 센 답의 종류를 물어본 주 수(만화와 그 영화처럼 함께 센 것이 있으면 긴 쪽), 안 나왔으면 가장 오래 물어본 종류의 주 수
    coalesce((select max((v_last.spans ->> k.kind)::int) from (select distinct s.kind from said s) k), (select max(x.value::int) from jsonb_each_text(v_last.spans) x where p_kind is null or x.key = any (v_kinds)), 1),
    b.slug, b.ai, (select array_agg(distinct s.ai order by s.ai) from said s),
    -- 추천 항목으로 꼽은 AI 수. 나온 AI 수보다 적으면 나머지는 문장에서 이름만 말한 것이다
    (select count(distinct s.ai)::int from said s where s.marked or s.brand),
    -- 같은 질문에 AI 마다 뭐라고 했는지. AI 마다 하나씩, 최근 것부터. 이름만 있는 줄은 다른 문장이 없을 때만 보인다
    (select jsonb_agg(jsonb_build_object('ai', x.ai, 'on', x.week, 'line', x.line) order by x.good desc, x.fit > 1 desc, x.week desc, x.fit desc, x.ai)
      from (select m.* from mine m where m.turn = 1 and m.shown and (m.good or not b.good) order by m.good desc, m.fit > 1 desc, m.week desc, m.fit desc, m.ai limit case when b.good then talkers else 1 end) x),
    -- 같은 질문에 주마다 누가 답했고(all) 그중 누가 추천했는지(ais). 답을 받지 않은 주와 AI 는 「추천하지 않았다」와 섞이지 않게 뺀다
    (select jsonb_agg(jsonb_build_object('on', w.week, 'ais', w.ais, 'all', w.everyone) order by w.week desc) from (
      select a.week, coalesce(jsonb_agg(a.ai order by a.ai) filter (where exists (select 1 from mine m where m.week = a.week and m.ai = a.ai)), '[]') as ais, jsonb_agg(a.ai order by a.ai) as everyone
      from private.answers a where a.week = any (v_weeks) and a.slug = b.slug group by a.week) w),
    -- 이름이 나온 다른 질문. 센 AI 는 모두 어느 질문에서 나왔는지 볼 수 있게, 위의 질문에 안 나온 AI 마다 질문 하나씩을 먼저 싣는다. 나머지는 추천 항목으로 꼽은 질문만
    (select jsonb_agg(jsonb_build_object('question', q.question, 'slug', q.slug, 'ais', q.ais, 'on', q.week)) from (
      select s.slug, max(s.question) as question, max(s.week) as week, to_jsonb(array_agg(distinct s.ai order by s.ai)) as ais
      from (select x.*, not exists (select 1 from mine m where m.ai = x.ai) and row_number() over (partition by x.ai order by x.marked desc, x.week desc, x.slug) = 1 as first from said x where x.slug <> b.slug) s
      group by s.slug having bool_or(s.first or s.marked)
      order by bool_or(s.first) desc, count(distinct s.ai) filter (where not exists (select 1 from mine m where m.ai = s.ai)) desc, count(distinct s.ai) desc, max(s.week) desc, s.slug limit others) q),
    -- 글자가 같은 다른 것: 종류와 도시의 묶음마다 어느 AI 가 추천했는지. 눌러서 그쪽을 찾았을 때와 수가 같게 센다
    (select jsonb_agg(jsonb_build_object('kind', k.kind, 'kinds', k.kinds, 'city', nullif(k.city, ''), 'place', k.place, 'ais', k.ais) order by jsonb_array_length(k.ais) desc, k.kind, k.city) from (
      select private.band(t.kind, v_apart) as kinds, t.city, coalesce(mode() within group (order by t.kind) filter (where t.marked), mode() within group (order by t.kind)) as kind, to_jsonb(array_agg(distinct t.ai order by t.ai)) as ais,
        case when t.city <> '' then case when count(distinct nullif(split_part(t.slug, '--', 2), '')) > 1 then coalesce(private.city_name(t.city), min(split_part(t.question, ' ', 1)) filter (where t.slug like '%--%')) else min(split_part(t.question, ' ', 1)) filter (where t.slug like '%--%') end end as place
      from told t where not (t.kind = any ((select m.kinds from main m)::text[]) and t.city = (select m.city from main m)) group by private.band(t.kind, v_apart), t.city having (bool_or(t.marked) or count(distinct t.ai) filter (where t.maker) >= 2) and not (t.city = '' and bool_or(t.kind in ('카페', '맛집')))) k),
    (select nullif(max(s.city), '') from said s),
    (select case when max(s.city) <> '' then case when count(distinct nullif(split_part(s.slug, '--', 2), '')) > 1 then coalesce(private.city_name(max(s.city)), min(split_part(s.question, ' ', 1)) filter (where s.slug like '%--%')) else min(split_part(s.question, ' ', 1)) filter (where s.slug like '%--%') end end from said s),
    (select max(s.week) from said s),
    -- 종류마다 확인한 질문 수와 주 수
    (select jsonb_object_agg(x.key, jsonb_build_array(x.value::int, coalesce((v_last.spans ->> x.key)::int, 1))) from jsonb_each_text(v_last.asked) x)
  from (select 1) one left join best b on true;
end $$;
revoke all on function private.judge(text, text, text) from public, anon, authenticated;
