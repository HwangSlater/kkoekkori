// 받은 답을 Supabase 에 넣는다. 같은 답을 다시 넣어도 겹치지 않아서 끊기면 그대로 다시 돌리면 된다.
// 사용: node scripts/load_answers.mjs <답 폴더> <키 파일>
//   fetch_answers.mjs 가 만든 <주>-<종류>.json 가운데 최근 4주를 최신 주부터 넣는다. 이름 목록도 이 답들로 새로 만들므로 파일 하나만 줄 수는 없다
//   답 파일: { "week": "2026-12-20", "rows": [{ slug, ai, kind, question, body, names }] }
//   키 파일: URL=, SECRET_KEY= 줄이 있는 글 파일. 저장소 밖에 둔다
import { readFileSync, statSync } from 'node:fs';
import { readAnswers } from './answers.mjs';
import { words } from './nicknames.mjs';
import { enrich, sounds, spellings } from './spellings.mjs';

const BATCH = 100, WAIT_MS = 30000, FINISH_MS = 65000, TRIES = 3; // FINISH_MS: 한 주를 켜면서 색인을 정리하는 데는 더 오래 기다린다
const [, , source, keyFile] = process.argv;
if (!source || !keyFile) { console.error('사용: node scripts/load_answers.mjs <답 폴더> <키 파일>'); process.exit(1); }
if (!statSync(source, { throwIfNoEntry: false })?.isDirectory()) { console.error('답 파일이 모두 있는 폴더를 적어 주세요. 일부만 넣으면 이름 목록이 그만큼만 남아요'); process.exit(1); }

const env = Object.fromEntries(readFileSync(keyFile, 'utf8').split(/\r?\n/).map((l) => l.match(/^\s*(\w+)\s*=\s*(.*?)\s*$/)).filter(Boolean).map((m) => [m[1], m[2]]));
if (!env.URL || !env.SECRET_KEY) { console.error('키 파일에 URL 과 SECRET_KEY 를 적어 주세요'); process.exit(1); }
{ const to = new URL(env.URL); if (to.protocol !== 'https:' && to.hostname !== 'localhost') { console.error('비밀 키를 보내므로 URL 은 https 로 시작해야 해요'); process.exit(1); } }

const rpc = async (name, body, wait = WAIT_MS) => {
  const headers = { apikey: env.SECRET_KEY, 'Content-Type': 'application/json' };
  if (env.SECRET_KEY.startsWith('eyJ')) headers.Authorization = `Bearer ${env.SECRET_KEY}`; // 예전 꼴의 키
  const res = await fetch(`${env.URL.replace(/\/+$/, '')}/rest/v1/rpc/${name}`, { method: 'POST', headers, body: JSON.stringify(body), redirect: 'error', signal: AbortSignal.timeout(wait) }); // 다른 주소로 넘기면 키가 따라가므로 멈춘다
  if (!res.ok) throw new Error(`${name} ${res.status} ${(await res.text()).slice(0, 200)}`);
  return res.json();
};

// 주마다 모아 넣고, 한 주를 다 넣은 뒤에만 그 주를 켠다
const weeks = readAnswers(source);
// 한글과 영문 표기를 묶어 둔다(타이거 JK = Tiger JK). 네 주를 함께 봐야 짝을 많이 찾는다
const every = weeks.flatMap((w) => w.rows), { same, homonyms, chains, tools, nicknames } = words(every, source), groups = spellings(every, same); console.log('같은 이름의 표기 묶음', groups.length);
// 따로 셀 이름과 세지 않을 이름은 답보다 먼저 넣는다. 답을 켜자마자 바르게 세도록
console.log('이름이 같은 것이 여럿, 체인, 추천으로 세지 않을 이름, 줄임말', JSON.stringify(await rpc('load_words', { p_homonyms: homonyms, p_tools: tools, p_nicknames: nicknames, p_chains: chains })));
for (const w of weeks) w.rows = enrich(w.rows, groups);
for (const { week, rows } of weeks) {
  for (let i = 0; i < rows.length; i += BATCH) {
    await rpc('load_answers', { p_week: week, p_rows: rows.slice(i, i + BATCH) });
    if (i % (BATCH * 5) === 0 || i + BATCH >= rows.length) console.log(`${week} ${Math.min(i + BATCH, rows.length)} / ${rows.length}`);
  }
  // 색인 정리는 끊겨도 한 데까지 남으므로 다시 부르면 이어서 한다
  for (let n = 1; ; n += 1) try { console.log(week, '질문 수', await rpc('finish_week', { p_week: week }, FINISH_MS)); break; } catch (e) { if (n === TRIES || !/57014|timeout/i.test(e.message)) throw e; console.log('색인을 정리하는 중이에요'); }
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
