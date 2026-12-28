// 첫 화면의 수풀에 숨길 이름을 고른다: 사람들은 위키백과에서 찾아보는데 AI 6곳의 답변에는 한 번도 안 적힌 섬, 산, 밴드, 영화.
// 사용: node scripts/fetch_hidden.mjs <답 폴더>   fetch_wiki.mjs 다음에 돌린다. 문서의 소개와 열린 횟수는 <답 폴더>/wiki-more.json 에 적어 두고 다시 쓴다(처음에는 10분쯤). 결과는 <답 폴더>/hidden.json 이고, build_pages.mjs 가 사이트에 싣는다
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { readAnswers } from './answers.mjs';
import { enrich, spellings, tidy } from './spellings.mjs';
import { firstOf, wikiGet } from './wiki_api.mjs';
import { GROUPS, nameOf } from './wiki_groups.mjs';

const [, , source] = process.argv;
if (!source) { console.error('사용: node scripts/fetch_hidden.mjs <답 폴더>'); process.exit(1); }
const MORE = join(source, 'wiki-more.json'), OUT = join(source, 'hidden.json'), PAGE = 'https://ko.wikipedia.org/wiki/'; // lint:allow url 위키백과 문서 주소
const AT_ONCE = 20, DAYS = 60, KEEP = 700; // 한 번에 물어보는 문서 수, 열린 횟수를 세는 날 수(위키백과가 주는 가장 긴 기간), 적어 두는 소개 글의 길이

const lists = JSON.parse(readFileSync(join(source, 'wiki-list.json'), 'utf8')), raw = readAnswers(source), every = raw.flatMap((w) => w.rows), rows = enrich(every, spellings(every)), text = rows.map((r) => tidy(r.body)).join('\n');
const said = (name) => !tidy(name) || text.includes(tidy(name)); // 다른 말 속에 글자만 들어 있어도 나온 것으로 본다

// ── 답에 한 번도 안 적힌 이름 ───────────────────────────
const quiet = Object.entries(GROUPS).map(([kind, { only }]) => {
  const names = new Map(); for (const title of lists[kind]) { const name = nameOf(title, only); if (name && !said(name)) names.set(tidy(name), [...(names.get(tidy(name)) ?? []), { title, name }]); }
  return [kind, [...names.values()].filter((l) => l.length === 1).flat(), names.size]; // 이름이 같은 문서가 둘 이상이면 어느 것인지 헷갈리므로 싣지 않는다
});

// ── 문서의 소개와 열린 횟수 ─────────────────────────────
const more = existsSync(MORE) ? JSON.parse(readFileSync(MORE, 'utf8')) : {}, left = quiet.flatMap(([, l]) => l.map((x) => x.title)).filter((t) => !(t in more));
console.log('숨은 이름', quiet.map(([k, , n]) => `${k} ${n}`).join(', '), '/ 물어볼 문서', left.length);
for (let i = 0; i < left.length; i += AT_ONCE) {
  const part = left.slice(i, i + AT_ONCE), pages = new Map(); let next = {}, hops = [];
  do {
    const r = await wikiGet({ action: 'query', titles: part.join('|'), redirects: 1, prop: 'extracts|description|pageprops|pageviews|categories|redirects', exintro: 1, explaintext: 1, exlimit: AT_ONCE, ppprop: 'disambiguation', pvipdays: DAYS, cllimit: 500, clshow: '!hidden', rdlimit: 500, ...next }); next = r.continue;
    hops = [...(r.query.normalized ?? []), ...(r.query.redirects ?? [])];
    for (const p of r.query.pages) { const was = pages.get(p.title) ?? { cats: [], also: [] }; pages.set(p.title, { text: p.extract?.slice(0, KEEP) ?? was.text, about: p.description ?? was.about, many: Boolean(p.pageprops) || was.many, views: p.pageviews && Object.values(p.pageviews).some((v) => v !== null) ? { n: Object.values(p.pageviews).reduce((a, b) => a + (b ?? 0), 0), to: Object.keys(p.pageviews).at(-1) } : was.views, cats: [...was.cats, ...(p.categories ?? []).map((c) => c.title.slice(3))], also: [...was.also, ...(p.redirects ?? []).map((c) => c.title)] }); }
  } while (next);
  for (const t of part) { let at = t; for (const h of hops) if (h.from === at) at = h.to; more[t] = { ...(pages.get(at) ?? {}), title: at }; }
  writeFileSync(MORE, JSON.stringify(more)); console.log(`${Math.min(i + AT_ONCE, left.length)}/${left.length}`); // 끊겨도 받은 문서는 남는다
}

// ── 고르기 ──────────────────────────────────────────────
const LEAST = 30, MOST = 120, SHORT = 45, LONG = 120, LATIN = 3; // 60일 동안 적어도 이만큼 열린 문서만, 종류마다 많이 열린 순서로 이만큼. 소개가 SHORT 보다 짧으면 다음 문장까지 싣되 LONG 을 넘기지 않는다. LATIN 은 다른 표기로 볼 로마자의 가장 짧은 길이
const plain = (title) => title.replace(/ \([^)]*\)$/, '');
const tell = (text) => { const one = firstOf(text); if (!one || one.length > LONG) return ''; const rest = text.replace(/\[[^\]]*\]/g, '').replace(/\s+/g, ' ').replace(/\s*\([^()]*\)/g, '').trim().slice(one.length), two = one.length < SHORT ? firstOf(rest) : ''; return two && one.length + two.length < LONG ? `${one} ${two}` : one; };
const PAIRS = ['()', '[]', '《》', '〈〉', '‘’', '“”'], whole = (text) => PAIRS.every(([a, b]) => text.split(a).length === text.split(b).length) && text.split('"').length % 2 === 1; // 괄호나 따옴표가 짝이 안 맞으면 문서가 잘못 적힌 것이라 싣지 않는다
// 다른 표기로 나온 이름은 숨은 이름이 아니다: 그 문서로 넘어가는 제목들과, 소개 첫머리 괄호 안의 로마자 이름(Broken Valentine)
const otherWays = (d) => [...d.also.map(plain), ...((d.text ?? '').slice(0, LONG).match(/\(([^)]*)\)/)?.[1].match(/[A-Za-z][A-Za-z0-9 .'&!-]+/g) ?? [])].filter((x) => tidy(x).length >= LATIN);
const result = { week: raw[0].week, asked: new Set(rows.map((r) => r.slug)).size, until: { to: '', days: DAYS }, groups: {} };
for (const [kind, list, hidden] of quiet) {
  const { kinds, not, drop, bare, ask } = GROUPS[kind], why = { 넘어감: 0, '뺄 문서': 0, '다른 표기로 나옴': 0, '소개 없음': 0, '덜 열림': 0 }, good = [];
  for (const { title, name } of list) {
    const d = more[title], text = d.many ? '' : tell(d.text ?? '');
    if (tidy(plain(d.title)) !== tidy(name)) why.넘어감 += 1;
    else if (drop.includes(name) || not.test(`${d.cats.join(' ')} ${(d.text ?? '').slice(0, KEEP)}`)) why['뺄 문서'] += 1;
    else if (otherWays(d).some(said)) why['다른 표기로 나옴'] += 1;
    else if (!text || !whole(text) || bare?.test(text)) why['소개 없음'] += 1;
    else if ((d.views?.n ?? 0) < LEAST) why['덜 열림'] += 1;
    else { good.push([name, text, d.views.n, ...(d.title === name ? [] : [d.title])]); if (d.views.to > result.until.to) result.until.to = d.views.to; }
  }
  const asks = rows.filter((r) => kinds.includes(r.kind)), one = asks.find((r) => ask.test(r.question)) ?? asks[0];
  result.groups[kind] = { hidden, span: raw.filter((w) => w.rows.some((r) => r.kind === kinds[0])).length, ask: [one.question, one.slug], names: good.sort((a, b) => b[2] - a[2]).slice(0, MOST) };
  console.log(kind, `한 번도 안 나온 이름 ${hidden}개 중 싣는 이름 ${result.groups[kind].names.length}개 /`, Object.entries(why).map(([k, n]) => `${k} ${n}`).join(', '));
}
writeFileSync(OUT, JSON.stringify(result, null, 1));
