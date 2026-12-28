// 한국어 위키백과의 분류에 든 이름과 받은 답을 견준다. 문서가 있는 한국의 섬 가운데 AI 6곳이 추천한 섬은 몇인지 세고, 답에 한 번도 안 적힌 이름을 골라 build_pages.mjs 가 섬과 산·음악·영화 쪽, 첫 화면, 꾀꼬리 소식에 싣는다.
// 사용: node scripts/fetch_wiki.mjs <답 폴더> [--fresh]   분류에 든 이름은 <답 폴더>/wiki-list.json 에 적어 두고 다시 쓴다(--fresh 는 새로 받기, 10분쯤). 결과는 <답 폴더>/wiki.json
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { readAnswers, trimmed } from './answers.mjs';
import { enrich, spellings, tidy } from './spellings.mjs';
import { wikiGet as get } from './wiki_api.mjs';

const [, , source, ...flags] = process.argv;
if (!source) { console.error('사용: node scripts/fetch_wiki.mjs <답 폴더> [--fresh]'); process.exit(1); }
const SHOWN = 8; // 종류마다 싣는 이름 수
const LIST = join(source, 'wiki-list.json'), OUT = join(source, 'wiki.json');

// roots 는 살펴볼 분류, deep 은 하위 분류로 내려가는 깊이, skip 은 들어가지 않을 분류, only 는 이름의 꼴, kinds 는 추천으로 세는 질문의 종류.
// show 는 실을 만한 이름을 고른 순서. 이 가운데 답에 한 번도 안 적힌 것만 앞에서부터 싣는다
const GROUPS = {
  섬: { word: '한국의 섬', roots: ['대한민국의 시도별 섬'], deep: 2, skip: ['여의도'], only: /[도섬]$/, kinds: ['섬', '여행지'], show: ['손죽도', '생일도', '소안도', '소청도', '대이작도', '여서도', '장봉도', '차귀도', '방축도', '가조도', '추봉도', '거금도', '칠천도', '세어도', '매박섬'] },
  음악: { word: '한국의 록·인디 밴드', roots: ['대한민국의 록 밴드', '대한민국의 인디 밴드'], deep: 0, kinds: ['음악', '인물'], show: ['안녕바다', '3호선 버터플라이', '구남과여라이딩스텔라', '눈뜨고코베인', '좋아서 하는 밴드', '브로큰 발렌타인', '무키무키만만수', '9와 숫자들', '서울전자음악단', '줄리아 하트', '로다운 30', '크랜필드', '티어라이너', '딕펑스', '재주소년'] },
  산: { word: '한국의 산', roots: ['대한민국의 시도별 산'], deep: 2, only: /(산|봉|악|오름)$/, kinds: ['섬', '여행지'], show: ['두타산', '운악산', '화왕산', '토함산', '민주지산', '선운산', '다랑쉬오름', '가리왕산', '대야산', '팔영산', '따라비오름', '주흘산', '천마산', '백약이오름', '황매산'] },
  영화: { word: '한국 로맨스 영화', roots: ['대한민국의 로맨스 영화'], deep: 0, kinds: ['영화'], show: ['와니와 준하', '파이란', '유열의 음악앨범', '김종욱 찾기', '연풍연가', '창밖은 겨울', '오래된 정원', '시라노; 연애조작단', '너는 내 운명', '메이드 인 루프탑', '카페 느와르', '좋아해줘', '모던 보이', '춘몽'] },
};
const NOT_ONE = /목록|시리즈$|(군도|열도|[^형]제도)$|^서해 5도$/; // 이름 하나가 아니라 여럿을 묶은 문서

const members = async (cat, deep, skip, seen = new Set(skip)) => {
  if (seen.has(cat)) return []; seen.add(cat); const out = []; let next = {};
  do {
    const r = await get({ action: 'query', list: 'categorymembers', cmtitle: `분류:${cat}`, cmtype: deep ? 'page|subcat' : 'page', cmlimit: 500, ...next }); next = r.continue;
    for (const m of r.query.categorymembers) { if (m.ns === 14) out.push(...await members(m.title.slice(3), deep - 1, skip, seen)); else if (m.ns === 0) out.push(m.title); }
  } while (next);
  return out;
};

const lists = existsSync(LIST) && !flags.includes('--fresh') ? JSON.parse(readFileSync(LIST, 'utf8')) : {};
for (const [kind, { roots, deep, skip = [] }] of Object.entries(GROUPS)) {
  if (lists[kind]) continue; const titles = new Set(); for (const r of roots) (await members(r, deep, skip)).forEach((t) => titles.add(t));
  lists[kind] = [...titles]; writeFileSync(LIST, JSON.stringify(lists)); console.log(kind, '문서', titles.size); // 끊겨도 받은 종류는 남는다
}

// ── 답과 견주기 ──────────────────────────────────────────
const raw = readAnswers(source), every = raw.flatMap((w) => w.rows), rows = enrich(every, spellings(every)), text = rows.map((r) => tidy(r.body)).join('\n');
const namesIn = (kinds) => new Set(rows.filter((r) => kinds.includes(r.kind)).flatMap((r) => r.names.flatMap((n) => { const { bare, core } = trimmed(n, r.kind); return [n, bare, core].map(tidy); })));
const result = { week: raw[0].week, groups: {} };
for (const [kind, { word, only, kinds, show }] of Object.entries(GROUPS)) {
  const names = new Map(lists[kind].map((t) => t.replace(/ \([^)]*\)$/, '')).filter((n) => !NOT_ONE.test(n) && (!only || only.test(n)) && tidy(n)).map((n) => [tidy(n), n])), known = namesIn(kinds), found = [...names].filter(([k]) => known.has(k));
  // 다른 말 속에 글자만 들어 있어도 나온 것으로 본다. 숨었다고 잘못 말하지 않게 한다
  const hidden = show.filter((n) => names.has(tidy(n)) && !text.includes(tidy(n))), out = show.filter((n) => !hidden.includes(n));
  result.groups[kind] = { word, total: names.size, found: found.length, hidden: hidden.slice(0, SHOWN), span: raw.filter((w) => w.rows.some((r) => r.kind === kinds[0])).length };
  console.log(kind, `${word} ${names.size}개 중 추천한 것 ${found.length}개 / 싣는 이름`, hidden.slice(0, SHOWN).join(', '), out.length ? `/ 나왔거나 분류에 없는 이름 ${out.join(', ')}` : ''); console.log('  추천한 것', found.map(([, n]) => n).join(' '));
}
writeFileSync(OUT, JSON.stringify(result, null, 1));
