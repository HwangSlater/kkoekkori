// 추천된 이름마다 한국어 위키백과에서 두 가지를 받는다: 줄임말과 다른 이름(넘겨주기 문서: 나혼렙 → 나 혼자만 레벨업), 영어 제목(Solo Leveling).
// 답에 없는 줄임말로 찾으면 화면이 원래 이름으로 되묻는다. 고르는 일은 nicknames.mjs 가 한다
// 사용: node scripts/fetch_nicknames.mjs <답 폴더>   결과는 <답 폴더>/wiki-names.json. 한 번 물어본 이름은 다시 묻지 않아서, 끊기면 그대로 다시 돌리면 된다(처음에는 30분쯤)
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { readAnswers, trimmed } from './answers.mjs';
import { tidy } from './spellings.mjs';
import { wikiGet } from './wiki_api.mjs';

globalThis.window = {}; await import('../site/kinds.js'); const { KINDS } = globalThis.window;
const [, , source] = process.argv;
if (!source) { console.error('사용: node scripts/fetch_nicknames.mjs <답 폴더>'); process.exit(1); }
const AT_ONCE = 50, TALKED = 2, SHOPS = new Set(['카페', '맛집']), CHAIN = 4; // 한 번에 묻는 이름 수, 이만큼의 AI 가 말한 이름만 묻는다. 가게는 이름이 알려진 곳만
const BAD = /[#<>[\]|{}_\n]|^[:/.]|^.{1}$|^.{61,}$/u; // 문서 제목으로 물을 수 없는 이름
const OUT = join(source, 'wiki-names.json');

const names = new Map(); // 다듬은 이름 → { name, ais, kinds }
for (const { rows } of readAnswers(source)) for (const r of rows) for (const n of r.names) {
  const { core } = trimmed(n, r.kind), k = tidy(core); if (k.length < 2 || BAD.test(core) || !KINDS[r.kind]?.wiki) continue;
  const x = names.get(k) ?? { name: core, ais: new Set(), kinds: new Set() }; x.kinds.add(r.kind); x.ais.add(r.ai); names.set(k, x);
}
const wanted = [...names.values()].filter((x) => x.ais.size >= ([...x.kinds].every((k) => SHOPS.has(k)) ? CHAIN : TALKED)).map((x) => x.name);
const kept = existsSync(OUT) ? JSON.parse(readFileSync(OUT, 'utf8')) : {}, left = wanted.filter((n) => !(n in kept));
console.log(`이름 ${wanted.length}개 중 물어볼 것 ${left.length}개`);

for (let i = 0; i < left.length; i += AT_ONCE) {
  const part = left.slice(i, i + AT_ONCE), moves = new Map(), pages = new Map(); let next = {};
  do {
    const r = await wikiGet({ action: 'query', titles: part.join('|'), redirects: 1, prop: 'description|langlinks|redirects|pageprops', lllang: 'en', lllimit: 'max', rdnamespace: 0, rdlimit: 'max', rdprop: 'title', ppprop: 'disambiguation', ...next }), q = r.query ?? {}; next = r.continue;
    for (const step of [...(q.normalized ?? []), ...(q.redirects ?? [])]) moves.set(step.from, step.to);
    for (const p of q.pages ?? []) { const x = pages.get(p.title) ?? { from: [] }; pages.set(p.title, { missing: x.missing || p.missing, many: x.many || Boolean(p.pageprops), about: p.description ?? x.about ?? '', en: p.langlinks?.[0]?.title ?? x.en ?? '', from: [...x.from, ...(p.redirects ?? []).map((f) => f.title)] }); }
  } while (next);
  for (const name of part) { let title = name.normalize('NFC'); for (let n = 0; n < 3 && moves.has(title); n += 1) title = moves.get(title); const p = pages.get(title); kept[name] = !p || p.missing ? null : p.many ? { title, many: true } : { title, about: p.about, en: p.en, from: p.from }; }
  writeFileSync(OUT, JSON.stringify(kept)); if (i % (AT_ONCE * 10) === 0) console.log(`${i + part.length} / ${left.length}`);
}
console.log('문서가 있는 이름', Object.values(kept).filter(Boolean).length);
