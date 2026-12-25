// 추천된 이름마다 한국어 위키백과에서 두 가지를 받는다: 줄임말과 다른 이름(넘겨주기 문서: 나혼렙 → 나 혼자만 레벨업), 영어 제목(Solo Leveling).
// 답에 없는 줄임말로 찾으면 화면이 원래 이름으로 되묻는다. 고르는 일은 nicknames.mjs 가 한다
// 「벌새」 문서는 새 이야기고 영화는 「벌새 (2018년 영화)」에 있다. 작품 이름은 이렇게 괄호가 붙은 문서도 받는다
// 사용: node scripts/fetch_nicknames.mjs <답 폴더>   결과는 <답 폴더>/wiki-names.json. 한 번 물어본 이름은 다시 묻지 않아서, 끊기면 그대로 다시 돌리면 된다(처음에는 두세 시간)
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { readAnswers, trimmed } from './answers.mjs';
import { tidy } from './spellings.mjs';
import { wikiGet } from './wiki_api.mjs';

globalThis.window = {}; await import('../site/kinds.js'); const { KINDS } = globalThis.window;
const [, , source] = process.argv;
if (!source) { console.error('사용: node scripts/fetch_nicknames.mjs <답 폴더>'); process.exit(1); }
const AT_ONCE = 50, TALKED = 2, SHOPS = new Set(['카페', '맛집']), CHAIN = 4; // 한 번에 묻는 이름 수, 이만큼의 AI 가 말한 이름만 묻는다. 가게는 이름이 알려진 곳만, 작품은 한 곳만 말했어도 묻는다
const WORKS = { 책: ['소설', '책'], 영화: ['영화'], 음악: ['음반', '노래', '밴드', '가수', '음악 그룹'], 게임: ['비디오 게임', '게임'], 만화: ['만화', '웹툰', '애니메이션'], 방송: ['드라마', '텔레비전 프로그램', '방송 프로그램'] }, SAME = '동음이의'; // 문서 제목의 괄호에 적히는 말
const BAD = /[#<>[\]|{}_\n]|^[:/.]|^.{1}$|^.{61,}$/u; // 문서 제목으로 물을 수 없는 이름
const OUT = join(source, 'wiki-names.json');

const names = new Map(); // 다듬은 이름 → { name, ais, kinds }
for (const { rows } of readAnswers(source)) for (const r of rows) for (const n of r.names) {
  const { core } = trimmed(n, r.kind), k = tidy(core); if (k.length < 2 || BAD.test(core) || !KINDS[r.kind]?.wiki) continue;
  const x = names.get(k) ?? { name: core, ais: new Set(), kinds: new Set() }; x.kinds.add(r.kind); x.ais.add(r.ai); names.set(k, x);
}
const rare = (x) => ([...x.kinds].some((k) => WORKS[k]) ? 1 : [...x.kinds].every((k) => SHOPS.has(k)) ? CHAIN : TALKED);
const wanted = [...names.values()].filter((x) => x.ais.size >= rare(x)), bare = (title) => title.replace(/\s*\([^()]*\)$/, '').trim();
const kept = existsSync(OUT) ? JSON.parse(readFileSync(OUT, 'utf8')) : {}, save = () => writeFileSync(OUT, JSON.stringify(kept));

// 문서 제목 → { 없는지, 동음이의 문서인지, 한 줄 설명, 영어 제목, 넘겨주기, (links 를 물었으면) 이어진 문서 }
const ask = async (titles, prop) => {
  const moves = new Map(), pages = new Map(); let next = {};
  do {
    const r = await wikiGet({ action: 'query', titles: titles.join('|'), redirects: 1, prop, lllang: 'en', lllimit: 'max', rdnamespace: 0, rdlimit: 'max', rdprop: 'title', plnamespace: 0, pllimit: 'max', ppprop: 'disambiguation', ...next }), q = r.query ?? {}; next = r.continue;
    for (const step of [...(q.normalized ?? []), ...(q.redirects ?? [])]) moves.set(step.from, step.to);
    for (const p of q.pages ?? []) { const x = pages.get(p.title) ?? { from: [], links: [] }; pages.set(p.title, { missing: x.missing || p.missing, many: x.many || Boolean(p.pageprops), about: p.description ?? x.about ?? '', en: p.langlinks?.[0]?.title ?? x.en ?? '', from: [...x.from, ...(p.redirects ?? []).map((f) => f.title)], links: [...x.links, ...(p.links ?? []).map((f) => f.title)] }); }
  } while (next);
  return (name) => { let title = name.normalize('NFC'); for (let n = 0; n < 3 && moves.has(title); n += 1) title = moves.get(title); return { title, ...pages.get(title) }; };
};
const each = async (word, list, work) => { console.log(`${word} ${list.length}개`); for (let i = 0; i < list.length; i += AT_ONCE) { await work(list.slice(i, i + AT_ONCE)); save(); if (i % (AT_ONCE * 10) === 0) console.log(`${Math.min(i + AT_ONCE, list.length)} / ${list.length}`); } };
const PAGE = 'description|langlinks|redirects|pageprops', keep = (name, p) => { kept[name] = !p.from || p.missing ? null : p.many ? { title: p.title, many: true } : { title: p.title, about: p.about, en: p.en, from: p.from }; };
// 문서가 없는 이름이 더 많아서, 있는지만 먼저 묻고(한 번이면 된다) 있는 것만 자세히 묻는다(넘겨주기가 많으면 여러 번 이어 받는다)
const fetchAll = async (word, titles) => {
  const real = []; await each(word, titles.filter((t) => !(t in kept)), async (part) => { const pageOf = await ask(part, 'pageprops'); for (const title of part) { const p = pageOf(title); if (p.from && !p.missing && !p.many) real.push(title); else keep(title, p); } });
  await each(`${word} 가운데 문서가 있는 것`, real, async (part) => { const pageOf = await ask(part, PAGE); for (const title of part) keep(title, pageOf(title)); });
};
await fetchAll('이름', wanted.map((x) => x.name));

// 같은 이름의 다른 문서만 있는 작품: 동음이의 문서에 이어진 것과, 괄호에 흔한 말을 붙인 제목을 찾아본다
const works = wanted.filter((x) => { const p = kept[x.name], kinds = [...x.kinds].filter((k) => WORKS[k]); return p && kinds.length && (p.many || !kinds.some((k) => KINDS[k].wiki.test(`${p.title} ${p.about}`))); }), saysOf = (x) => [...x.kinds].flatMap((k) => WORKS[k] ?? []);
const listed = works.map((x) => [x, kept[x.name].many ? kept[x.name].title : `${x.name} (${SAME})`]).filter(([x]) => !(`${x.name} (${SAME})` in kept));
await each('동음이의 문서', listed, async (part) => { const pageOf = await ask(part.map(([, title]) => title), 'links|pageprops'); for (const [x, title] of part) kept[`${x.name} (${SAME})`] = { title, many: true, works: (pageOf(title).links ?? []).filter((t) => tidy(bare(t)) === tidy(x.name) && saysOf(x).some((w) => t.endsWith(`${w})`))) }; });
const titles = [...new Set(works.flatMap((x) => [...(kept[`${x.name} (${SAME})`]?.works ?? []), ...saysOf(x).map((w) => `${x.name} (${w})`)]))].filter((t) => !BAD.test(t));
await fetchAll('괄호가 붙은 제목', titles);
console.log('문서가 있는 이름', Object.values(kept).filter((p) => p && !p.many).length);
