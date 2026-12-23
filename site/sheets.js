// 휴대폰에서 아래 구역 대신 여는 창. 글과 그림은 컴퓨터용 구역의 것을 그대로 옮겨 담아 한 곳에서만 고친다
(() => {
  const { make } = window.Art, { page, $, $$, calm } = window.Shell;
  const talk = $('.talk'), looks = $('.looks'), pages = $('.talk-pages'), dots = $('.talk-dots'), next = $('.talk-next');
  const copy = (el) => { const c = el.cloneNode(true); [c, ...$$('.watch, .off', c)].forEach((x) => { x.classList.remove('off'); x.classList.add('seen'); }); return c; };

  // 설명 한 장: 구역의 그림과 제목, 글
  const leaf = (art, text) => { const p = make('div', '', 'talk-page'), top = make('div', '', 'talk-art'), say = make('div', '', 'talk-say'); top.append(copy(art)); say.append(...text.map(copy)); p.append(top, say); return p; };
  const fillTalk = () => {
    const list = ['.tell', '.duo:not(.flip)', '.duo.flip'].map((s) => { const from = $(`main > ${s}`); return leaf($('.tell-nut, .duo-art', from), $$('h2, p', $('.duo-text', from) ?? from)); });
    pages.replaceChildren(...list); dots.replaceChildren(...list.map(() => make('i')));
  };
  const at = () => Math.round(pages.scrollLeft / Math.max(pages.clientWidth, 1));
  const MOVE_MS = 700; let want = 0, moved = -MOVE_MS;   // 넘어가는 중에 또 누르면 보이는 장이 아니라 가던 장에서 센다
  const mark = () => { const i = at(); [...dots.children].forEach((d, k) => d.classList.toggle('on', k === i)); next.textContent = i === dots.children.length - 1 ? '지금 찾아보기' : '다음'; };
  pages.addEventListener('scroll', mark, { passive: true });
  next.addEventListener('click', () => {
    const from = performance.now() - moved < MOVE_MS ? want : at();
    if (from < dots.children.length - 1) { want = from + 1; moved = performance.now(); pages.scrollTo({ left: want * pages.clientWidth, behavior: calm ? 'auto' : 'smooth' }); return; }
    talk.close(); $('#q').focus();
  });

  const OPEN = {
    talk: () => { fillTalk(); talk.showModal(); pages.scrollLeft = 0; moved = -MOVE_MS; mark(); next.focus({ preventScroll: true }); },
    crowd: () => { $('.looks-in').replaceChildren(copy($('main > .others')), copy($('main > .hide'))); looks.showModal(); },
  };
  $$('[data-open]').forEach((b) => b.addEventListener('click', () => OPEN[b.dataset.open]()));
  // 창 안의 이름을 누르면 창을 닫고 찾는다(찾기는 app.js). 닫으면 옮겨 담은 그림을 치워 움직임을 멈춘다
  looks.addEventListener('click', (e) => { if (e.target.closest('[data-pick]')) looks.close(); });
  [talk, looks].forEach((d) => d.addEventListener('close', () => { page.append($('.toast')); pages.replaceChildren(); $('.looks-in').replaceChildren(); }));
})();
