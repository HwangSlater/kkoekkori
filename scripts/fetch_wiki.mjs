// 한국어 위키백과의 분류에 든 이름과 받은 답을 견준다. 문서가 있는 한국의 섬 가운데 AI 6곳이 추천한 섬은 몇인지 세고, 답에 한 번도 안 적힌 이름을 골라 build_pages.mjs 가 섬과 산·음악·영화 쪽, 첫 화면, 꾀꼬리 소식에 싣는다.
// 사용: node scripts/fetch_wiki.mjs <답 폴더> [--fresh]   분류에 든 이름은 <답 폴더>/wiki-list.json 에 적어 두고 다시 쓴다(--fresh 는 새로 받기, 10분쯤). 결과는 <답 폴더>/wiki.json
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { readAnswers, trimmed } from './answers.mjs';
import { enrich, spellings, tidy } from './spellings.mjs';
import { wikiGet as get } from './wiki_api.mjs';
import { GROUPS, nameOf } from './wiki_groups.mjs';

const [, , source, ...flags] = process.argv;
if (!source) { console.error('사용: node scripts/fetch_wiki.mjs <답 폴더> [--fresh]'); process.exit(1); }
const SHOWN = 8; // 종류마다 싣는 이름 수
const LIST = join(source, 'wiki-list.json'), OUT = join(source, 'wiki.json');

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
  const names = new Map(lists[kind].map((t) => nameOf(t, only)).filter((n) => tidy(n)).map((n) => [tidy(n), n])), known = namesIn(kinds), found = [...names].filter(([k]) => known.has(k));
  // 다른 말 속에 글자만 들어 있어도 나온 것으로 본다. 숨었다고 잘못 말하지 않게 한다
  const hidden = show.filter((n) => names.has(tidy(n)) && !text.includes(tidy(n))), out = show.filter((n) => !hidden.includes(n));
  result.groups[kind] = { word, total: names.size, found: found.length, hidden: hidden.slice(0, SHOWN), span: raw.filter((w) => w.rows.some((r) => r.kind === kinds[0])).length };
  console.log(kind, `${word} ${names.size}개 중 추천한 것 ${found.length}개 / 싣는 이름`, hidden.slice(0, SHOWN).join(', '), out.length ? `/ 나왔거나 분류에 없는 이름 ${out.join(', ')}` : ''); console.log('  추천한 것', found.map(([, n]) => n).join(' '));
}
writeFileSync(OUT, JSON.stringify(result, null, 1));
