// 만드는 쪽이 모두 함께 쓰는 틀: 사이트 파일 읽고 쓰기, 머리와 바닥글, 찾는 칸이 있는 쪽의 짜임. build_pages.mjs 와 town_pages.mjs 가 쓴다
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { html } from './news_page.mjs';

export const site = new URL('../site/', import.meta.url), read = (f) => readFileSync(new URL(f, site), 'utf8');
// 배포한 곳에서는 .html 없이 연다. 링크도 그렇게 적어야 한 번 더 옮겨 가지 않는다
const short = (page) => page.replace(/href="(\/?)([\w가-힣/-]+)\.html(#[^"]*)?"/g, (_, root, file, at = '') => `href="${file === 'index' ? root || './' : root + file}${at}"`);
export const write = (f, text) => writeFileSync(new URL(f, site), f.endsWith('.html') ? short(text) : text);
export const HOME = read('index.html').match(/<link rel="canonical" href="([^"]+)">/)[1]; // 배포 주소는 첫 페이지에 적힌 것을 쓴다
export const count = (n) => n.toLocaleString('ko-KR');
export const korean = (iso) => { const [y, m, d] = iso.split('-').map(Number); return `${y}년 ${m}월 ${d}일`; };

// ── 쪽의 틀 ───────────────────────────────────────────────
// 머리, 바닥글, 스크립트는 이용 방법(how.html)에서 가져온다. css 는 그 쪽에만 더 읽는 스타일, js 는 그 쪽에서 대신 읽는 스크립트
// 이름별·지역별·질문별 쪽은 og_pages.mjs 가 찍어 둔 제 그림이 있으면 그것을 쓴다
const ogOf = (file) => { const own = `og/${file.replace('/', '-')}.jpg`; return existsSync(new URL(own, site)) ? encodeURI(own) : null; };
export const frame = ({ file, title, about, share = title, image = file, cls, state = 'page', css = [], js, main }) => {
  const how = read('how.html'), url = `${HOME}${encodeURI(file)}`, foot = how.match(/ {2}<footer class="foot"[\s\S]*?<\/footer>/)[0];
  const styles = [...[...how.matchAll(/<link rel="stylesheet" href="[^"]+">/g)].map((m) => m[0]), ...css.map((f) => `<link rel="stylesheet" href="${f}">`)].join('\n');
  const page = `<!doctype html>
<!-- scripts/build_pages.mjs 가 만든 쪽이다. 고치려면 그 스크립트를 고치고 다시 돌린다 -->
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
${how.match(/<meta name="theme-color"[^>]*>/)[0]}
<title>${title}</title>
<meta name="description" content="${about}">
<meta property="og:type" content="website">
<meta property="og:title" content="${share}">
<meta property="og:description" content="${about}">
<meta property="og:image" content="${HOME}${ogOf(file) ?? `og-${image}.png`}">
<meta property="og:url" content="${url}">
<meta name="twitter:card" content="summary_large_image">
<link rel="canonical" href="${url}">
<link rel="icon" href="icon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="icon-180.png">
${styles}
</head>
<body>
<div class="page ${cls}" data-state="${state}">
  <header class="top" data-base="1">
    <a class="brand" href="index.html"><span class="brand-nut" data-nut></span>못 찾겠다 꾀꼬리!</a>
    <nav aria-label="메뉴"><a href="find.html" class="how find-link"><i data-icon="search"></i><span>이름 찾기</span></a><a href="how.html" class="how"><i data-icon="help"></i><span>이용 방법</span></a></nav>
  </header>

${main}
${foot}
  <div class="toast" role="status" aria-live="polite"></div>
</div>
${(js ?? [...[...how.matchAll(/<script src="([^"]+)"><\/script>/g)].map((m) => m[1]), 'away.js']).map((f) => `<script src="${f}"></script>`).join('\n')}
</body>
</html>
`;
  return file.includes('/') ? page.replace(/(href|src)="(?!https?:|\/|#)/g, '$1="/') : page; // 폴더 안의 쪽은 주소를 맨 위에서부터 적는다
};

// 종류별 쪽과 지역별 쪽이 함께 쓰는 짜임: 제목과 찾는 칸, 세어 본 것, 질문 목록, 이어서 볼 곳
const LONG = 18; // 「<span>수성구에서 나만 아는 집,」처럼 쉼표까지가 이보다 길면 휴대폰에서 글자를 줄여 한 줄에 넣는다
export const landing = ({ file, title, about, image, h1, small = h1.indexOf(',') > LONG, lead, ask, hint, pals, thing, sense = thing, facts, hidden = '', among = '', asked, more }) => frame({ file, title, about, image, cls: 'p-kind', main: `  <main>
    <section class="sheet-top">
      <i class="cloud" data-prop="cloud" aria-hidden="true"></i><i class="cloud" data-prop="sleepy" aria-hidden="true"></i>
      <h1${small ? ' class="long"' : ''}>${h1}</h1>
      <p class="lead">${lead}</p>
      <form class="ask" data-away data-sense="${sense}" method="dialog" novalidate>
        <label for="q">${ask}</label>
        <div class="field"><input id="q" name="q" maxlength="40" autocomplete="off" enterkeyhint="search" placeholder="${hint}"><button type="submit"><i data-icon="search"></i>찾아보기</button></div>
        <p class="hint" role="status" aria-live="polite"></p>
      </form>
      <div class="kind-art" aria-hidden="true"><span class="pal" data-animal="${pals[0]}"></span><span class="kind-thing" data-thing="${thing}"></span><span class="pal" data-animal="${pals[1]}"></span></div>
    </section>
    <section class="kind-facts">
      ${facts}
    </section>${among && `\n    ${among}`}${hidden && `\n    ${hidden}`}
    <section class="kind-asked">
      ${asked}
    </section>
    ${more}
  </main>` });
export const moreLinks = (title, list, label) => `<nav class="kind-more" aria-label="${label}">
      <h2>${title}</h2>
      <p>${list.map(([href, name]) => `<a class="plain" href="${href}">${html(name)}</a>`).join('')}</p>
    </nav>`;
