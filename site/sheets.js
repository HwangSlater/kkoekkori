// 휴대폰의 「서비스 소개」 창. 첫 장은 틀(template)에서, 나머지는 컴퓨터용 구역의 글과 그림을 그대로 옮겨 담아 한 곳에서만 고친다. 키 작은 휴대폰에서도 단추까지 보이게 긴 글(.long)은 뺀다
(() => {
  const { make, fill } = window.Art, { page, $, $$, calm } = window.Shell;
  const talk = $('.talk'), pages = $('.talk-pages'), dots = $('.talk-dots'), next = $('.talk-next');

  const leaf = (from) => { const p = make('div', '', 'talk-page'), top = make('div', '', 'talk-art'), say = make('div', '', 'talk-say'), art = $('.duo-art', from).cloneNode(true); art.classList.remove('off'); art.classList.add('seen'); top.append(art); say.append(...$$('h2, p:not(.long)', $('.duo-text', from)).map((x) => x.cloneNode(true))); p.append(top, say); return p; };
  const fillTalk = () => {
    const first = $('template', talk).content.cloneNode(true); fill(first);
    pages.replaceChildren(first, ...$$('main > .duo').map(leaf)); dots.replaceChildren(...$$('.talk-page', pages).map(() => make('i')));
  };
  const at = () => Math.round(pages.scrollLeft / Math.max(pages.clientWidth, 1));
  const MOVE_MS = 700; let want = 0, moved = -MOVE_MS;   // 넘어가는 중에 또 누르면 보이는 장이 아니라 가던 장에서 센다
  const mark = () => { const i = at(); [...dots.children].forEach((d, k) => d.classList.toggle('on', k === i)); next.textContent = i === dots.children.length - 1 ? '수풀 들춰 보기' : '다음'; };
  pages.addEventListener('scroll', mark, { passive: true });
  next.addEventListener('click', () => {
    const from = performance.now() - moved < MOVE_MS ? want : at();
    if (from < dots.children.length - 1) { want = from + 1; moved = performance.now(); pages.scrollTo({ left: want * pages.clientWidth, behavior: calm ? 'auto' : 'smooth' }); return; }
    talk.close(); $('.cta [data-rustle]').click();
  });

  $('[data-open=talk]').addEventListener('click', () => { fillTalk(); talk.showModal(); pages.scrollLeft = 0; moved = -MOVE_MS; mark(); next.focus({ preventScroll: true }); });
  // 닫으면 옮겨 담은 그림을 치워 움직임을 멈춘다
  talk.addEventListener('close', () => { page.append($('.toast')); pages.replaceChildren(); });
})();
