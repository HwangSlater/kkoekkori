// 이번 주 답을 GenRank API 에서 받는다. 질문 하나마다 저장하므로 끊기면 같은 명령을 다시 돌리면 이어 받는다.
// 사용: node scripts/fetch_answers.mjs <API 키 파일> <저장할 폴더(저장소 밖)> [종류 …]
//   종류를 안 적으면 supabase/kinds.json 의 모든 종류를 받는다. 끝나면 <폴더>/<주>-<종류>.json 을 load_answers.mjs 에 준다
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const API = process.env.GENRANK_API ?? 'https://www.genrank.com/api/v2'; // lint:allow url 공개된 API 주소의 기본값, 환경 변수로 바꿀 수 있다
const BATCH = 25, PAGE = 200, WAIT_MS = 60000, SPARE = 20, TRIES = 4, SECOND = 1000;
const AI = [['GPT', 'ChatGPT'], ['Claude', 'Claude'], ['Gemini', 'Gemini'], ['Google AI Ov', '구글'], ['Naver AI Tab', '네이버탭'], ['Naver AI Br', '네이버브리핑']];

const [, , keyFile, dir, ...only] = process.argv;
if (!keyFile || !dir) { console.error('사용: node scripts/fetch_answers.mjs <API 키 파일> <저장할 폴더> [종류 …]'); process.exit(1); }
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
    if (!Number.isNaN(head('x-quota-remaining'))) left = Math.min(head('x-quota-remaining'), head('x-quota-month-remaining') || Infinity);
    if (res.ok) {
      const body = await res.json();
      if (head('x-ratelimit-remaining') === 0) await sleep(Math.max(0, head('x-ratelimit-reset') * SECOND - Date.now()) + SECOND);
      return body;
    }
    const why = res.failed ?? (await res.json().catch(() => ({}))), wait = head('retry-after');
    if (why.code === 'QUOTA_EXCEEDED') throw new Error(`한도를 다 썼어요. ${why.retry_at ?? '자정'} 뒤에 다시 돌려 주세요`);
    if (i >= TRIES || (res.status && res.status !== 429 && res.status < 500)) throw new Error(`${path} ${res.status} ${why.code ?? why}`);
    await sleep((wait || i * 5) * SECOND + SECOND);
  }
};

// ── 어떤 질문을 받을지 ──────────────────────────────────
const lists = {};
const questions = async (cat) => {
  if (lists[cat]) return lists[cat];
  const all = [];
  for (;;) { const { questions: page } = await get(`/categories/${cat}/questions`, { limit: PAGE, offset: all.length }); all.push(...page); if (page.length < PAGE) break; }
  return (lists[cat] = all);
};
const slugsOf = async ({ from = [], match, skip, regions }) => {
  if (regions) {
    lists.regions ??= (await get('/regions')).regions;
    return regions.flatMap((leaf) => lists.regions.filter((r) => r.leaves.some((l) => l.key === leaf)).map((r) => `${leaf}--${r.slug}`));
  }
  const all = []; for (const cat of from) all.push(...await questions(cat));
  return [...new Set(all.filter((q) => q.status === 'active' && new RegExp(match).test(q.slug) && !(skip && new RegExp(skip).test(q.slug))).map((q) => q.slug))];
};

// ── 답 한 벌을 표에 넣을 꼴로 ───────────────────────────
const rowsOf = ({ question, models, responses, entities = [] }, kind) => {
  const model = Object.fromEntries(models.map((m) => [m.model_id, m.name])), name = Object.fromEntries(entities.map((e) => [e.id, e.name]));
  return responses.flatMap((r) => {
    const ai = AI.find(([head]) => model[r.model_id]?.startsWith(head))?.[1];
    if (!ai || !r.response_text?.trim()) return [];
    return [{ slug: question.slug, ai, kind, question: question.text, body: r.response_text, names: r.entities.map((e) => e.name ?? name[e.id]).filter(Boolean) }];
  });
};

// 전국 질문과 지역 질문은 따로 잰다. 필요한 측정이 모두 끝난 가장 최근 주를 쓴다
const day = (r) => r.week_start.slice(0, 10), scopes = [...new Set(wanted.map((k) => (kinds[k].regions ? 'regional' : 'national')))];
const runs = []; for (const scope of scopes) runs.push(...(await get('/runs', { weeks: 3, scope })).runs.filter((r) => r.scope === scope));
const week = [...new Set(runs.map(day))].sort().reverse().find((w) => scopes.every((s) => runs.some((r) => day(r) === w && r.scope === s && r.status === 'completed')));
if (!week) throw new Error('측정이 끝난 주가 없어요');
const store = join(dir, week); mkdirSync(store, { recursive: true });
const fileOf = (slug) => join(store, `${slug}.json`);
for (const kind of wanted) {
  const slugs = await slugsOf(kinds[kind]), todo = slugs.filter((s) => !existsSync(fileOf(s))), gone = [];
  console.log(week, kind, `질문 ${slugs.length}개, 받을 것 ${todo.length}개, 오늘 남은 양 ${left}`);
  for (let i = 0; i < todo.length; i += BATCH) {
    const part = todo.slice(i, i + BATCH);
    if (left < part.length + SPARE) throw new Error(`오늘 남은 양이 ${left}개라 멈춰요. 내일 같은 명령을 다시 돌려 주세요`);
    const { results, missing } = await get('/questions/results', { slugs: part.join(',') });
    results.forEach((r) => { if (r.week_start && day(r) === week) writeFileSync(fileOf(r.question.slug), JSON.stringify(r)); else gone.push(r.question.slug); }); gone.push(...missing);
    console.log(`  ${Math.min(i + BATCH, todo.length)} / ${todo.length}, 남은 양 ${left}`);
  }
  const got = slugs.filter((s) => existsSync(fileOf(s))).map((s) => JSON.parse(readFileSync(fileOf(s), 'utf8')));
  const rows = got.flatMap((r) => rowsOf(r, kind)); writeFileSync(join(dir, `${week}-${kind}.json`), JSON.stringify({ week, rows }));
  console.log(`  ${kind}: 이번 주 질문 ${got.length}개, 답 ${rows.length}개${gone.length ? `, 답이 없는 질문 ${gone.length}개` : ''}`);
}
