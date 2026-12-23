// 한 주의 답을 Supabase 에 넣는다. 같은 답을 다시 넣어도 겹치지 않아서 끊기면 그대로 다시 돌리면 된다.
// 사용: node scripts/load_answers.mjs <답 파일.json> <키 파일>
//   답 파일: { "week": "2026-12-20", "rows": [{ slug, ai, kind, question, body, names }] }
//   키 파일: URL=, SECRET_KEY= 줄이 있는 글 파일. 저장소 밖에 둔다
import { readFileSync } from 'node:fs';

const BATCH = 100, WAIT_MS = 30000;
const [, , dataFile, keyFile] = process.argv;
if (!dataFile || !keyFile) { console.error('사용: node scripts/load_answers.mjs <답 파일.json> <키 파일>'); process.exit(1); }

const env = Object.fromEntries(readFileSync(keyFile, 'utf8').split(/\r?\n/).map((l) => l.match(/^\s*(\w+)\s*=\s*(.*?)\s*$/)).filter(Boolean).map((m) => [m[1], m[2]]));
if (!env.URL || !env.SECRET_KEY) { console.error('키 파일에 URL 과 SECRET_KEY 를 적어 주세요'); process.exit(1); }

const rpc = async (name, body) => {
  const headers = { apikey: env.SECRET_KEY, 'Content-Type': 'application/json' };
  if (env.SECRET_KEY.startsWith('eyJ')) headers.Authorization = `Bearer ${env.SECRET_KEY}`; // 예전 꼴의 키
  const res = await fetch(`${env.URL.replace(/\/+$/, '')}/rest/v1/rpc/${name}`, { method: 'POST', headers, body: JSON.stringify(body), signal: AbortSignal.timeout(WAIT_MS) });
  if (!res.ok) throw new Error(`${name} ${res.status} ${(await res.text()).slice(0, 200)}`);
  return res.json();
};

const { week, rows } = JSON.parse(readFileSync(dataFile, 'utf8'));
for (let i = 0; i < rows.length; i += BATCH) {
  await rpc('load_answers', { p_week: week, p_rows: rows.slice(i, i + BATCH) });
  console.log(`${Math.min(i + BATCH, rows.length)} / ${rows.length}`);
}
console.log(week, '질문 수', await rpc('finish_week', { p_week: week }));
