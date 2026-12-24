// 첫 화면 게시판에 붙는 그림(site/news-front.webp)을 꾀꼬리 소식의 첫 면으로 다시 찍는다. 소식이 바뀔 때마다 돌린다
// 사용: node scripts/news_front.mjs <소식 주소> <나올 파일>   예: node scripts/news_front.mjs http://localhost:8000/news site/news-front.webp
import { writeFileSync } from 'node:fs';
import { sleep, withBrowser } from './browser.mjs';

const WIDTH = 900, HEIGHT = 1400, SCALE = 0.8, QUALITY = 84, SETTLE_MS = 700; // 그림 크기와 선명도, 스타일을 더한 뒤 자리 잡는 시간
// 메뉴와 아래 묶음은 빼고 첫 면만 남긴다
const ONLY_FRONT = '.top,.foot,.wanted,.news-ask,.briefs>p,.brief-ask{display:none!important}.gazette{padding:22px 34px 20px!important}.briefs{padding-top:16px!important}.lead-story{padding:20px 0 22px!important}html{overflow:hidden}';

const [, , url, out] = process.argv; if (!url || !out) { console.error('사용: node scripts/news_front.mjs <소식 주소> <나올 파일>'); process.exit(1); }
await withBrowser({ width: WIDTH, height: HEIGHT }, async ({ open, run, shoot }) => {
  await open(url, "window.Trend && document.querySelector('.gazette')", ONLY_FRONT); await sleep(SETTLE_MS);
  const clip = await run("(() => { const r = document.querySelector('.gazette').getBoundingClientRect(); return { x: r.x, y: r.y + scrollY, width: r.width, height: r.height }; })()");
  writeFileSync(out, await shoot({ format: 'webp', quality: QUALITY, captureBeyondViewport: true, clip: { ...clip, scale: SCALE } })); console.log(out, `${Math.round(clip.width * SCALE)}x${Math.round(clip.height * SCALE)}`);
});
