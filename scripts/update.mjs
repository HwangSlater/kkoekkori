// 새 주의 답을 받아서 넣고 쪽과 그림까지 새로 만드는 일을 차례로 한다. 도중에 끊기거나 하루 한도가 차면 같은 명령으로 이어서 한다
// 사용: node scripts/update.mjs <API 키 파일> <저장할 폴더> <DB 키 파일>
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const PORT = 8123, SITE = `http://localhost:${PORT}`; // 그림을 찍는 동안만 띄우는 사이트
const [, , apiKey, folder, dbKey] = process.argv;
if (!dbKey) { console.error('사용: node scripts/update.mjs <API 키 파일> <저장할 폴더> <DB 키 파일>'); process.exit(1); }

const start = (script, args) => spawn(process.execPath, [fileURLToPath(new URL(script, import.meta.url)), ...args], { stdio: 'inherit' });
const step = (say, script, ...args) => new Promise((done, stop) => {
  console.log(`\n${say}`);
  start(script, args).once('exit', (code) => (code ? stop(new Error(`${say} 단계에서 멈췄어요. 위의 안내를 보고 같은 명령으로 다시 돌려 주세요`)) : done()));
});

let site;
try {
  await step('답 받기', 'fetch_answers.mjs', apiKey, folder); // 한도가 차서 덜 받았으면 여기서 멈춘다. 덜 받은 주는 넣지 않는다
  await step('줄임말과 영어 제목 받기', 'fetch_nicknames.mjs', folder);
  await step('답 넣기', 'load_answers.mjs', folder, dbKey);
  await step('위키백과의 이름과 비교하기', 'fetch_wiki.mjs', folder);
  await step('수풀에 숨길 이름 고르기', 'fetch_hidden.mjs', folder);
  await step('쪽 만들기', 'build_pages.mjs', folder, '--again');
  site = start('serve.mjs', [String(PORT)]);
  await step('게시판 그림', 'news_front.mjs', `${SITE}/news`, fileURLToPath(new URL('../site/news-front.webp', import.meta.url)));
  await step('링크 미리보기 그림', 'og_pages.mjs', SITE);
  console.log('\n다 됐어요. 화면을 살펴본 다음 배포해 주세요');
} catch (e) { console.error(`\n${e.message}`); process.exitCode = 1; } finally { site?.kill(); }
