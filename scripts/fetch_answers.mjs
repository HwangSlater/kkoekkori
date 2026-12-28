// 최근 몇 주의 답을 GenRank API 에서 받는다. 질문 하나마다 저장하므로 끊기면 같은 명령을 다시 돌리면 이어 받는다.
// 사용: node scripts/fetch_answers.mjs <API 키 파일> <저장할 폴더(저장소 밖)> [--weeks=4] [종류 …]
//   종류를 안 적으면 supabase/kinds.json 의 모든 종류를, --weeks 를 안 적으면 가장 최근 한 주만 받는다.
//   끝나면 <폴더>/<주>-<종류>.json 을 load_answers.mjs 에 준다
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { trimmed } from './answers.mjs';

const API = process.env.GENRANK_API ?? 'https://www.genrank.com/api/v2'; // lint:allow url 공개된 API 주소의 기본값, 환경 변수로 바꿀 수 있다
const BATCH = 25, PAGE = 200, WAIT_MS = 60000, SPARE = 20, TRIES = 4, SECOND = 1000, WEEK_MS = 7 * 86400 * SECOND, NOT_FOUND = 404;
const AI = [['GPT', 'ChatGPT'], ['Claude', 'Claude'], ['Gemini', 'Gemini'], ['Google AI Ov', '구글'], ['Naver AI Tab', '네이버탭'], ['Naver AI Br', '네이버브리핑']];

const PLAIN = /^[a-z0-9-]+$/; // 질문과 지역의 주소는 파일 이름이 되므로 영문, 숫자, 줄표만 받는다

const args = process.argv.slice(2), span = Number(args.find((a) => a.startsWith('--weeks='))?.split('=')[1] ?? 1);
const [keyFile, dir, ...only] = args.filter((a) => !a.startsWith('--'));
if (!keyFile || !dir || !(span >= 1)) { console.error('사용: node scripts/fetch_answers.mjs <API 키 파일> <저장할 폴더> [--weeks=4] [종류 …]'); process.exit(1); }
const key = readFileSync(keyFile, 'utf8').replace(/^\uFEFF/, '').trim();
const kinds = JSON.parse(readFileSync(new URL('../supabase/kinds.json', import.meta.url), 'utf8'));
const wanted = only.length ? only : Object.keys(kinds);
const strange = wanted.filter((k) => !kinds[k]); if (strange.length) { console.error('없는 종류:', strange.join(', ')); process.exit(1); }
const sleep = (ms) => new Promise((r) => { setTimeout(r, ms); });

let left = Infinity; // 오늘 남은 양
const get = async (path, query = {}) => {
  for (let i = 1; ; i += 1) {
    const res = await fetch(`${API}${path}?${new URLSearchParams({ language: 'ko', ...query })}`, { headers: { Authorization: `Bearer ${key}` }, signal: AbortSignal.timeout(WAIT_MS) }).catch((e) => ({ ok: false, status: 0, failed: e.message }));
    const head = (name) => Number(res.headers?.get(name) ?? NaN);
    { const quota = [head('x-quota-remaining'), head('x-quota-month-remaining')].filter((n) => !Number.isNaN(n)); if (quota.length) left = Math.min(...quota); }
    if (res.ok) {
      const body = await res.json();
      if (head('x-ratelimit-remaining') === 0) await sleep(Math.max(0, head('x-ratelimit-reset') * SECOND - Date.now()) + SECOND);
      return body;
    }
    const why = res.failed ?? (await res.json().catch(() => ({}))), wait = head('retry-after');
    if (why.code === 'QUOTA_EXCEEDED') throw new Error(`한도를 다 썼어요. ${why.retry_at ?? '자정'} 뒤에 다시 돌려 주세요`);
    if (res.status === NOT_FOUND && query.week) return null; // 그 주에는 묻지 않은 질문
    if (i >= TRIES || (res.status && res.status !== 429 && res.status < 500)) throw new Error(`${path} ${res.status} ${why.code ?? why}`);
    await sleep((wait || i * 5) * SECOND + SECOND);
  }
};

// ── 어떤 질문을 받을지 ──────────────────────────────────
const lists = {}, depth = {}; // depth: 지역 질문을 몇 주째 재고 있는지
const questions = async (cat) => {
  if (lists[cat]) return lists[cat];
  const all = [];
  for (;;) { const { questions: page } = await get(`/categories/${cat}/questions`, { limit: PAGE, offset: all.length }); all.push(...page); if (page.length < PAGE) break; }
  return (lists[cat] = all.map(({ slug, status }) => ({ slug, status })).filter((q) => PLAIN.test(q.slug)));
};
const slugsOf = async ({ from = [], match, skip, regions, also = [] }) => { // also: 다른 분류에 있지만 이 종류를 묻는 질문
  if (regions) {
    lists.regions ??= (await get('/regions')).regions.map(({ slug, leaves }) => ({ slug, leaves })).filter((r) => PLAIN.test(r.slug));
    return [...regions.flatMap((leaf) => lists.regions.flatMap((r) => r.leaves.filter((l) => l.key === leaf).map((l) => {
      const slug = `${leaf}--${r.slug}`; depth[slug] = l.weeks_measured; return slug;
    }))), ...also];
  }
  const all = []; for (const cat of from) all.push(...await questions(cat));
  return [...new Set(all.filter((q) => q.status === 'active' && new RegExp(match).test(q.slug) && !(skip && new RegExp(skip).test(q.slug))).map((q) => q.slug).concat(also))];
};

// ── 답 한 벌을 표에 넣을 꼴로 ───────────────────────────
// 이름은 답에 적힌 것과 설명을 뗀 것을 함께 적는다
const called = (name, kind) => { const { bare, core } = trimmed(name, kind); return [...new Set([name, bare, core])].filter(Boolean); };
const rowsOf = ({ question, models, responses, entities = [] }, kind) => {
  const model = Object.fromEntries(models.map((m) => [m.model_id, m.name])), name = Object.fromEntries(entities.map((e) => [e.id, e.name]));
  return responses.flatMap((r) => {
    const ai = AI.find(([head]) => model[r.model_id]?.startsWith(head))?.[1];
    if (!ai || !r.response_text?.trim()) return [];
    return [{ slug: question.slug, ai, kind, question: question.text, body: r.response_text, names: r.entities.map((e) => e.name ?? name[e.id]).filter(Boolean).flatMap((n) => called(n, kind)) }];
  });
};

// 전국 질문과 지역 질문은 따로 잰다. 필요한 측정이 모두 끝난 가장 최근 주를 쓴다
const day = (r) => r.week_start.slice(0, 10), scopes = [...new Set(wanted.map((k) => (kinds[k].regions ? 'regional' : 'national')))];
const runs = []; for (const scope of scopes) runs.push(...(await get('/runs', { weeks: 3, scope })).runs.filter((r) => r.scope === scope));
const week = [...new Set(runs.map(day))].sort().reverse().find((w) => scopes.every((s) => runs.some((r) => day(r) === w && r.scope === s && r.status === 'completed')));
if (!week) throw new Error('측정이 끝난 주가 없어요');
const weeks = Array.from({ length: span }, (_, n) => new Date(Date.parse(week) - n * WEEK_MS).toISOString().slice(0, 10));
const fileOf = (w, slug) => { if (!PLAIN.test(slug)) throw new Error('질문 주소가 이상해서 저장하지 않았어요'); return join(dir, w, `${slug}.json`); }, saved = (w, slug) => existsSync(fileOf(w, slug));
// 쓰다가 끊겨도 반쪽 파일이 남지 않게 다 쓴 뒤에 제 이름을 붙인다
const write = (file, body) => { writeFileSync(`${file}.part`, JSON.stringify(body)); renameSync(`${file}.part`, file); };
const save = (w, slug, body) => write(fileOf(w, slug), body);
const spend = (n) => { if (left < n + SPARE) throw new Error(`오늘 남은 양이 ${left}개라 멈춰요. 내일 같은 명령을 다시 돌려 주세요`); };

const latest = async (todo) => {
  for (let i = 0; i < todo.length; i += BATCH) {
    const part = todo.slice(i, i + BATCH); spend(part.length);
    const { results } = await get('/questions/results', { slugs: part.join(',') });
    results.forEach((r) => { if (r.week_start && day(r) === week && part.includes(r.question.slug)) save(week, r.question.slug, r); });
    console.log(`  ${Math.min(i + BATCH, todo.length)} / ${todo.length}, 남은 양 ${left}`);
  }
};
// 묶음 호출은 늘 최신 주만 주므로 지난 주는 질문마다 부른다. 그 주에 묻지 않은 질문은 null 로 적어 두고 다시 부르지 않는다
const past = async (w, todo) => {
  for (const [i, slug] of todo.entries()) {
    spend(1);
    const r = await get(`/questions/${slug}/results`, { week: w }); save(w, slug, r && day(r) === w ? r : null);
    if ((i + 1) % BATCH === 0 || i + 1 === todo.length) console.log(`  ${i + 1} / ${todo.length}, 남은 양 ${left}`);
  }
};
const pack = (w, kind, slugs) => {
  const got = slugs.filter((s) => saved(w, s)).map((s) => JSON.parse(readFileSync(fileOf(w, s), 'utf8'))).filter(Boolean), rows = got.flatMap((r) => rowsOf(r, kind));
  write(join(dir, `${w}-${kind}.json`), { week: w, rows });
  console.log(`  ${w} ${kind}: 질문 ${got.length}개, 답 ${rows.length}개`);
};

// 질문 목록은 주마다 한 번만 받아 둔다. 목록을 받는 것도 한도에서 빠진다.
// 질문 하나는 kinds.json 에서 먼저 맞는 종류에만 넣는다. 그래서 받을 종류보다 앞에 적힌 종류도 함께 나눠 본다
mkdirSync(dir, { recursive: true });
const listFile = join(dir, `lists-${week}.json`); if (existsSync(listFile)) Object.assign(lists, JSON.parse(readFileSync(listFile, 'utf8')));
const slugs = {}, taken = new Set(), order = Object.keys(kinds);
for (const kind of order.slice(0, Math.max(...wanted.map((k) => order.indexOf(k))) + 1)) { slugs[kind] = (await slugsOf(kinds[kind])).filter((s) => !taken.has(s)); slugs[kind].forEach((s) => taken.add(s)); }
write(listFile, lists);
let stopped = null; // 한도가 모자라 멈추면 받은 데까지만 묶는다
for (const [n, w] of weeks.entries()) {
  mkdirSync(join(dir, w), { recursive: true });
  for (const kind of wanted) {
    const todo = slugs[kind].filter((s) => !saved(w, s) && n < (depth[s] ?? Infinity));
    console.log(w, kind, `질문 ${slugs[kind].length}개, 받을 것 ${todo.length}개, 오늘 남은 양 ${left}`);
    if (!stopped) await (n ? past(w, todo) : latest(todo)).catch((e) => { stopped = e; });
    pack(w, kind, slugs[kind]);
  }
}
if (stopped) { console.error(stopped.message); process.exit(1); }
