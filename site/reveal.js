// 첫 화면과 이름 찾기가 함께 쓰는 것: 제목 글자 앉히기, 증서 견본, 보일 때 한 번 움직이기
window.Reveal = (() => {
  const { make, paint, leaves } = window.Art, { page, $, $$, calm } = window.Shell, { certificate } = window.Cards;
  paint($('.leaves'), leaves(16));
  // 제목을 글자마다 나눠, 페이지를 처음 열 때 한 번만 하나씩 앉힌다(landed 에서 끝낸다). 읽어 주는 기기에는 원래 문장이 간다
  const h = $('h1'), text = h.textContent.trim(), landed = () => h.classList.remove('landing');
  h.setAttribute('aria-label', text); h.replaceChildren(...text.split(' ').flatMap((word, w, all) => { const at = all.slice(0, w).join('').length, box = make('span', '', 'word'); box.append(...[...word].map((c, i) => { const s = make('span', c); s.setAttribute('aria-hidden', 'true'); s.style.setProperty('--i', at + i); return s; })); return [box, ' ']; }));

  // 증서 소개: 아직 안 나온 이름으로 만든 증서. 이름과 날짜는 새 답을 넣을 때마다 build_pages.mjs 가 HTML 에 적는다
  $$('.proof-cert').forEach((el) => { const { name, week, span, asked } = el.dataset; certificate(el, { name, week, span: +span, asked: +asked, spots: 0 }); });

  if (!calm && 'IntersectionObserver' in window) {
    page.classList.add('can-watch');
    if (page.dataset.state === 'home') { h.classList.add('landing'); h.addEventListener('animationend', (e) => { if (e.target === h.lastElementChild.lastElementChild) landed(); }); }
    const seen = new IntersectionObserver((list) => list.forEach((x) => { if (x.isIntersecting || x.boundingClientRect.bottom < 0) { x.target.classList.add('seen'); seen.unobserve(x.target); } }), { rootMargin: '0px 0px -18% 0px' });
    $$('.watch, .rail').forEach((el) => seen.observe(el));
  }
  // 화면 밖으로 나간 그림은 멈춘다
  const rest = new IntersectionObserver((list) => list.forEach((x) => x.target.classList.toggle('off', !x.isIntersecting)));
  $$('.duo-art').forEach((el) => rest.observe(el));
  return { landed };
})();
