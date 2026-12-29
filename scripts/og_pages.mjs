// 이름별, 지역별, 질문별 쪽의 링크를 보냈을 때 뜨는 그림(site/og/)을 찍고, 그 쪽에 적어 넣는다. 그림에는 결과를 적지 않아서 새 주가 와도 다시 찍지 않는다
// 사용: node scripts/og_pages.mjs <사이트 주소> [--all]   그림이 없는 쪽만 찍는다. --all 은 모두 다시. --part=1/2, --part=2/2 처럼 나눠 함께 돌릴 수 있다. 끊기면 다시 돌려 이어서 찍는다
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { sleep, withBrowser } from './browser.mjs';

const WIDTH = 1200, HEIGHT = 630, SCALE = 2 / 3, QUALITY = 82, SETTLE_MS = 250; // 그림은 800x420 으로 줄여 담는다
const PALS = ['cat', 'puppy', 'seal', 'panda', 'hamster', 'capybara'];
const STYLE = `.top,.sheet-top .ask,.name-go,.sheet-top~*,.foot{display:none!important}.sheet-top{height:${HEIGHT}px;padding-top:76px!important;box-sizing:border-box}.sheet-top h1{font-size:var(--big,88px)!important;line-height:1.24!important}.sheet-top h1 span{display:block}.sheet-top .lead{display:none!important}`
  + '.kind-art{position:absolute!important;left:50%;bottom:0;margin:0!important;translate:-50% 0;gap:44px!important}.kind-art>span{padding-bottom:26px!important}.kind-art::before{width:1500px!important;height:190px!important}.cloud{top:auto!important}.cloud:nth-of-type(1){left:56px!important;right:auto!important;top:268px!important}.cloud:nth-of-type(2){right:28px!important;left:auto!important;top:300px!important}.pal{width:204px!important}.kind-thing{width:226px!important}';

const [, , address, ...flags] = process.argv; if (!address) { console.error('사용: node scripts/og_pages.mjs <사이트 주소> [--all]'); process.exit(1); }
const site = new URL('../site/', import.meta.url), folder = new URL('og/', site); mkdirSync(folder, { recursive: true });
const pages = ['name', 'town', 'question'].flatMap((dir) => readdirSync(new URL(`${dir}/`, site)).filter((f) => f.endsWith('.html')).map((f) => ({ dir, name: f.slice(0, -5) }))).map((p) => ({ ...p, image: `og/${p.dir}-${p.name}.jpg`, html: `${p.dir}/${p.name}.html` }));
const [part, parts] = (flags.find((f) => f.startsWith('--part='))?.slice('--part='.length) ?? '1/1').split('/').map(Number);
const left = pages.filter((p, i) => i % parts === part - 1 && (flags.includes('--all') || !existsSync(new URL(p.image, site))));
if (left.length) await withBrowser({ width: WIDTH, height: HEIGHT }, async ({ open, run, shoot }) => {
  for (const [i, p] of left.entries()) {
    await open(new URL(`${p.dir}/${encodeURIComponent(p.name)}`, `${address.replace(/\/$/, '')}/`).href, "window.Art && document.querySelector('.kind-art svg')", STYLE);
    // 이름 쪽은 제목에서 결과를 빼고, 동물은 어느 AI 가 추천했는지와 상관없이 둘을 세운다. 긴 이름은 두 줄 안에 들어갈 만큼 줄인다
    await run(`{
      const h = document.querySelector('h1'), art = document.querySelector('.kind-art'), pals = ${JSON.stringify([PALS[i % PALS.length], PALS[(i + 3) % PALS.length]])};
      if (${p.dir === 'name'}) { const s = document.createElement('span'); s.textContent = 'AI에게도 들켰을까요?'; h.replaceChildren(h.querySelector('span'), s); }
      art.querySelectorAll('.pal').forEach((x) => x.remove()); const stand = (k) => { const s = document.createElement('span'); s.className = 'pal'; s.dataset.animal = k; return s; }; art.prepend(stand(pals[0])); art.append(stand(pals[1])); Art.fill(art);
      let big = 88; if (${p.dir === 'question'}) { h.style.cssText = 'max-width:1040px;margin-inline:auto;text-wrap:balance'; while (big > 40 && h.getBoundingClientRect().height > big * 1.24 * 2 + 4) { big -= 4; document.body.style.setProperty('--big', big + 'px'); } }
      while (big > 48 && [...h.children].some((x) => { const r = document.createRange(); r.selectNodeContents(x); return r.getBoundingClientRect().width > 1000 || r.getClientRects().length > 1; })) { big -= 4; document.body.style.setProperty('--big', big + 'px'); }
    }`); await sleep(SETTLE_MS);
    writeFileSync(new URL(p.image, site), await shoot({ format: 'jpeg', quality: QUALITY, clip: { x: 0, y: 0, width: WIDTH, height: HEIGHT, scale: SCALE } }));
    if (i % 20 === 19 || i === left.length - 1) console.log(`${i + 1}/${left.length}`, p.name); // 한 장씩 바로 적으므로 끊겨도 찍은 것은 남는다
  }
});
let changed = 0;
for (const p of pages) { const at = new URL(p.html, site), html = readFileSync(at, 'utf8'), next = html.replace(/(<meta property="og:image" content="https?:\/\/[^/]+\/)[^"]*/, (_, head) => head + encodeURI(p.image)); if (existsSync(new URL(p.image, site)) && next !== html) { writeFileSync(at, next); changed += 1; } }
console.log('그림', pages.filter((p) => existsSync(new URL(p.image, site))).length, '/', pages.length, '새로 적은 쪽', changed);
