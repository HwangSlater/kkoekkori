// 받은 답을 Supabase 에 넣는다. 같은 답을 다시 넣어도 겹치지 않아서 끊기면 그대로 다시 돌리면 된다.
// 사용: node scripts/load_answers.mjs <답 폴더나 파일> <키 파일>
//   폴더를 주면 fetch_answers.mjs 가 만든 <주>-<종류>.json 가운데 최근 4주를 최신 주부터 넣는다
//   답 파일: { "week": "2026-12-20", "rows": [{ slug, ai, kind, question, body, names }] }
//   키 파일: URL=, SECRET_KEY= 줄이 있는 글 파일. 저장소 밖에 둔다
import { readFileSync } from 'node:fs';
import { readAnswers } from './answers.mjs';
import { enrich, sounds, spellings } from './spellings.mjs';

const BATCH = 100, WAIT_MS = 30000;
const [, , source, keyFile] = process.argv;
if (!source || !keyFile) { console.error('사용: node scripts/load_answers.mjs <답 폴더나 파일> <키 파일>'); process.exit(1); }

const env = Object.fromEntries(readFileSync(keyFile, 'utf8').split(/\r?\n/).map((l) => l.match(/^\s*(\w+)\s*=\s*(.*?)\s*$/)).filter(Boolean).map((m) => [m[1], m[2]]));
if (!env.URL || !env.SECRET_KEY) { console.error('키 파일에 URL 과 SECRET_KEY 를 적어 주세요'); process.exit(1); }

const rpc = async (name, body) => {
  const headers = { apikey: env.SECRET_KEY, 'Content-Type': 'application/json' };
  if (env.SECRET_KEY.startsWith('eyJ')) headers.Authorization = `Bearer ${env.SECRET_KEY}`; // 예전 꼴의 키
  const res = await fetch(`${env.URL.replace(/\/+$/, '')}/rest/v1/rpc/${name}`, { method: 'POST', headers, body: JSON.stringify(body), signal: AbortSignal.timeout(WAIT_MS) });
  if (!res.ok) throw new Error(`${name} ${res.status} ${(await res.text()).slice(0, 200)}`);
  return res.json();
};

// 주마다 모아 넣고, 한 주를 다 넣은 뒤에만 그 주를 켠다
const weeks = readAnswers(source);
// 한글과 영문 표기를 묶어 둔다(타이거 JK = Tiger JK). 네 주를 함께 봐야 짝을 많이 찾는다
const groups = spellings(weeks.flatMap((w) => w.rows)); console.log('같은 이름의 표기 묶음', groups.length);
for (const w of weeks) w.rows = enrich(w.rows, groups);
for (const { week, rows } of weeks) {
  for (let i = 0; i < rows.length; i += BATCH) {
    await rpc('load_answers', { p_week: week, p_rows: rows.slice(i, i + BATCH) });
    if (i % (BATCH * 5) === 0 || i + BATCH >= rows.length) console.log(`${week} ${Math.min(i + BATCH, rows.length)} / ${rows.length}`);
  }
  console.log(week, '질문 수', await rpc('finish_week', { p_week: week }));
}
// 답에 없는 표기로 찾았을 때 되물을 이름 목록
const heard = sounds(weeks.flatMap((w) => w.rows)), PART = 1000;
try {
  for (let i = 0; i < heard.length; i += PART) await rpc('load_sounds', { p_rows: heard.slice(i, i + PART), p_first: i === 0 });
  console.log('소리로 찾을 이름', heard.length);
} catch (e) {
  console.error(`답은 다 넣었는데 되물을 이름을 못 넣었어요. DB 에 마이그레이션을 모두 적용한 뒤 다시 돌려 주세요: ${e.message}`);
  process.exitCode = 1;
}
