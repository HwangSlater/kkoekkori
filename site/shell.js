// 모든 쪽이 함께 쓰는 것: 그림 채우기, 머리의 담은 수, 알림 한 줄
window.Shell = (() => {
  const { make, paint, icon, fill } = window.Art, { Mine } = window;
  const TOAST_MS = 2600, UNDO_MS = 6000;
  const page = document.querySelector('.page');
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const again = (el, cls) => { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };

  const button = (text, cls, act, art) => {
    const b = make('button', '', cls); b.type = 'button'; b.dataset.act = act;
    if (art) { const i = make('i'); paint(i, icon(art)); b.append(i); }
    b.append(text); return b;
  };

  // 되돌릴 일이 있으면 단추를 붙이고 조금 더 오래 둔다
  let timer;
  const toast = (text, undo) => {
    const t = $('.toast'); ($('dialog[open]') ?? page).append(t); t.replaceChildren(make('span', text));
    const hide = () => t.classList.remove('on');
    if (undo) { const b = button('되돌리기', 'toast-undo', 'undo', 'undo'); b.addEventListener('click', (e) => { e.stopPropagation(); hide(); undo(); }); t.append(b); }
    t.classList.add('on'); clearTimeout(timer); timer = setTimeout(hide, undo ? UNDO_MS : TOAST_MS);
  };

  const count = (moved) => { const n = $('.mine-count'), size = Mine.list().length; if (!n) return; const grew = moved && String(size) !== n.textContent; n.hidden = !size; n.textContent = size || ''; if (grew) again(n, 'up'); };

  fill(); count();
  // 아이폰 사파리는 이 줄이 있어야 누르는 동안의 모양(:active)을 보여 준다
  document.addEventListener('touchstart', () => {}, { passive: true });
  { const FROM = 24, see = () => page.classList.toggle('scrolled', Math.max(scrollY, page.scrollTop) > FROM); [window, page].forEach((el) => el.addEventListener('scroll', see, { passive: true })); see(); }
  // 그림을 다 읽은 뒤 화면이 그려지는 간격을 재서 느린 기기면 잔움직임을 쉬게 한다(scene.css 의 .easy)
  if (!calm) {
    const WAIT_MS = 3500, FRAMES = 60, SLOW_MS = 22, AWAY_MS = 300;
    let n = 0, from, last;
    const see = (now) => {
      if (!last || now - last > AWAY_MS) { from = now; n = 0; } // 다른 탭에 가 있던 동안은 세지 않는다
      last = now;
      if (n++ < FRAMES) requestAnimationFrame(see); else page.classList.toggle('easy', (now - from) / FRAMES > SLOW_MS);
    };
    setTimeout(() => requestAnimationFrame(see), WAIT_MS);
  }
  return { page, $, $$, calm, toast, again, button, count };
})();
