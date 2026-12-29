// 캐릭터가 살아 있는 모습: 돌아가며 하는 작은 몸짓, 바람, 마우스 따라 보기, 누르면 하는 반응.
// 그림 속 조각을 늘 움직이면 매 장면 다시 칠하느라 화면이 끊긴다. 그래서 한 번에 한둘만 짧게 움직이고 쉰다
window.Life = (() => {
  const { make, paint } = window.Art, { page, $, $$, calm, again } = window.Shell;
  const stage = $('.stage'), hills = $('.hills');
  const rand = (list) => list[Math.floor(Math.random() * list.length)];
  const once = (el, cls, ms) => { el.classList.add(cls); setTimeout(() => el.classList.remove(cls), ms); };

  // ── 돌아가며 하는 몸짓 ─────────────────────────────────
  const GAP_MS = 480, SMALL_PX = 60, BLINK = ['do-blink', 260], BLINK_RATE = 0.55;
  const EAR = ['do-ear', 900], TAIL = ['do-tail', 1300], NOD = ['do-nod', 1600], LOOK = ['do-look', 1700];
  const HABITS = { puppy: [EAR, TAIL, NOD, LOOK], cat: [EAR, TAIL, LOOK], capybara: [EAR, NOD], hamster: [EAR, NOD, LOOK], panda: [EAR, NOD, LOOK], seal: [TAIL, NOD, LOOK], kko: [['do-flap', 700], LOOK], thing: [['do-wag', 900], ['do-peek', 950]] };
  const LIVE = ':is(.beast, .kko, .thing):not(.cert *, .found *, .brand *, .is-out *)';
  const nameOf = (svg) => Object.keys(HABITS).find((k) => svg.classList.contains(k));
  const mix = (list) => { for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; } return list; };
  const inView = (el) => { const r = el.getBoundingClientRect(); return r.width > SMALL_PX && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth; };
  const beat = () => {
    const busy = document.hidden || page.dataset.state === 'seek' || page.classList.contains('typing'), top = $('dialog[open]') ?? page;
    const svg = busy ? null : mix($$(LIVE, top)).find(inView);
    if (svg) once(svg, ...(Math.random() < BLINK_RATE ? BLINK : rand(HABITS[nameOf(svg)])));
    setTimeout(beat, (GAP_MS + Math.random() * GAP_MS) * (page.classList.contains('easy') ? 3 : 1));
  };

  // ── 바람이 왼쪽에서 오른쪽으로 한 번씩 지나간다 ────────
  const GUST_MS = 2600, CALM_MS = 6500, SWEEP_S = 0.9;
  const wind = () => {
    if (!document.hidden && !stage.classList.contains('off') && !page.classList.contains('easy')) once(hills, 'gust', GUST_MS);
    setTimeout(wind, CALM_MS + Math.random() * CALM_MS);
  };

  // ── 장면이 바뀔 때 자리를 옮기는 것들 ──────────────────
  // 먼저 새 자리에 놓고 옛 자리에서 미끄러져 오게 그린다. 자리 계산은 앞뒤로 한 번씩만 한다.
  // transform 이 아니라 translate 로 옮긴다. 늘 도는 움직임(transform)과 겹치면 그 뒤로 매 장면 다시 계산하게 된다
  const MOVERS = '.hills, .sun, .b3, .actor', SHIFT = { duration: 500, easing: 'cubic-bezier(.3, .8, .3, 1)' };
  const shift = (change) => {
    if (calm || !stage?.offsetHeight) { change(); return; } // 이름 찾기의 첫 모습에는 언덕이 없다
    const els = $$(MOVERS, stage), at = (el) => [el.offsetLeft, el.offsetTop], from = els.map(at); change();
    const to = els.map(at);
    els.forEach((el, i) => { const x = from[i][0] - to[i][0], y = from[i][1] - to[i][1]; if (x || y) el.animate([{ translate: `${x}px ${y}px` }, { translate: '0px 0px' }], SHIFT); });
    // 무대가 낮아질 때 아래 바닥이 먼저 올라와 친구들의 발치를 덮지 않게, 바닥도 언덕을 따라 옮긴다
    const h = els.indexOf(hills), drop = h < 0 ? 0 : from[h][1] - to[h][1], ground = $('.ground');
    if (drop > 0 && ground) { stage.classList.add('moving'); ground.animate([{ translate: `0px ${drop}px` }, { translate: '0px 0px' }], SHIFT).onfinish = () => stage.classList.remove('moving'); }
  };

  // ── 누르면 하는 반응. 할 말은 누를 때마다 바뀐다 ───────
  const ACT_MS = 1900, PUFFS = 6, STAGGER_MS = 110, SHOUT_MS = 700;
  const SAY = {
    puppy: ['멍! 불렀어요?', '킁킁, 이 냄새는…', '금방 찾아올게요!'],
    cat: ['반가워요, 탐정이에요', '흠, 수상한데요', '단서를 찾았어요'],
    capybara: ['귤 하나 드실래요?', '천천히 찾아도 돼요', '급할 거 없어요'],
    hamster: ['꼼꼼히 적고 있어요', '이것도 단서일까요?', '한 줄도 안 놓쳤어요'],
    panda: ['잠깐만요, 냠냠', '배고프면 못 찾아요', '대나무숲엔 없었어요'],
    seal: ['짝짝짝!', '바다 쪽은 제가 볼게요', '수영은 자신 있어요'],
    kko: ['쉿, 비밀이에요!', '저 못 본 걸로 해 주세요', '여기 있다고 말하면 안 돼요'],
  };
  const SHAPE = {
    heart: '<path d="M12 21C4 15 1 10 3 6C5 2 10 2 12 6C14 2 19 2 21 6C23 10 20 15 12 21Z"/>', star: '<path d="M12 2L15 9L22 9.500L16.500 14L18.500 21L12 17L5.500 21L7.500 14L2 9.500L9 9Z"/>',
    leaf: '<path d="M3 21C2 9 9 2 21 3C22 15 15 22 3 21Z"/>', note: '<path d="M9 3L20 1V16A3.500 3 0 1 1 17.500 13V6L11.500 7V19A3.500 3 0 1 1 9 16Z"/>', drop: '<path d="M12 2C18 10 20 13 20 16A8 7 0 0 1 4 16C4 13 6 10 12 2Z"/>', dot: '<circle cx="12" cy="12" r="8"/>',
  };
  const PUFF = { puppy: 'heart', cat: 'star', capybara: 'dot', hamster: 'star', panda: 'leaf', seal: 'drop', kko: 'leaf', thing: 'star' }, OF_THING = { 음악: 'note', 공연: 'note', 카페: 'heart', 맛집: 'heart', 라면: 'heart', 치킨: 'heart', 물건: 'heart', 인형: 'heart', 강아지: 'heart', 고양이: 'heart', 식물: 'leaf', 섬: 'leaf', 샴푸: 'drop', 음료: 'drop', 가전: 'drop' }; // 물건은 종류마다 다른 것이 나온다
  const MOODS = ['glad', 'tease', 'oops']; // 물건을 거듭 누르면 표정이 차례로 바뀐다
  const turnOf = {}, met = new Set();

  const puff = (box, kind) => {
    const bag = make('span', '', `puffs is-${kind}`);
    bag.append(...Array.from({ length: PUFFS }, (_, i) => { const p = make('i'); p.style.setProperty('--a', `${-150 + i * 24}deg`); paint(p, `<svg viewBox="0 0 24 24">${SHAPE[kind]}</svg>`); return p; }));
    box.append(bag); setTimeout(() => bag.remove(), ACT_MS);
  };
  const act = (box, words) => {
    const svg = $('.beast, .kko, .thing', box), name = nameOf(svg), say = $('.say', box);
    if (words !== null && say) { say.textContent = words ?? SAY[name][(turnOf[name] = (turnOf[name] ?? -1) + 1) % SAY[name].length]; if (box.matches('.nut')) box.style.setProperty('--from', `${new DOMMatrixReadOnly(getComputedStyle(box).transform).m42}px`); again(box, 'poke'); }
    // 움직임을 줄인 사람에게도 직접 누른 반응은 보여 준다. 얼마나 작게 할지는 life.css 가 정한다
    if (name === 'thing') svg.dataset.mood = MOODS[words === null ? 0 : (turnOf[box.dataset.thing] = (turnOf[box.dataset.thing] ?? -1) + 1) % MOODS.length];
    again(svg, 'act'); $$('.puffs', box).forEach((x) => x.remove()); puff(box, OF_THING[box.dataset.thing] ?? PUFF[name]);
    clearTimeout(box.acting); box.acting = setTimeout(() => { box.classList.remove('poke'); svg.classList.remove('act'); }, ACT_MS);
    return name;
  };
  // 여섯을 다 누르면 모두 뛰고 꾀꼬리가 튀어나온다
  const party = () => {
    met.clear(); once(page, 'party', ACT_MS * 2);
    $$('.actor', stage).forEach((el, i) => setTimeout(() => act(el, null), i * STAGGER_MS)); act($('.nut'), '앗, 들켰다!');
  };
  document.addEventListener('click', (e) => {
    const box = e.target.closest('.nut, .b3, [data-animal], [data-thing], .tell-nut'); if (!box || box.closest('button, a, .cert, .found') || page.dataset.state === 'seek') return;
    const name = act(box.matches('.b3') ? $('.nut') : box, box.dataset.say);
    if (!box.matches('.actor')) return;
    met.add(name); if (met.size === $$('.actor', stage).length) setTimeout(party, SHOUT_MS);
  });

  // ── 마우스 쪽을 본다. 언덕 네 겹은 겹째로 옮기고, 눈은 세 방향으로만 바꿔 다시 칠하는 일을 줄인다 ──
  const follow = () => {
    const EVERY_MS = 70, TILT = 7, EYE_X = 2.6, EYE_Y = 1.6, THIRD = 0.34;
    const layers = $$('.depth', stage).map((el) => [el, Number(el.dataset.move)]), eyes = stage.getElementsByClassName('eyes'); let last = null, seen = '';
    const third = (v) => (v > THIRD ? 1 : v < -THIRD ? -1 : 0);
    const look = () => {
      const { x, y } = last, mx = x / innerWidth * 2 - 1, my = y / innerHeight * 2 - 1, to = `${third(mx) * EYE_X}px ${third(my) * EYE_Y}px`; last = null;
      if (stage.classList.contains('off')) return;
      layers.forEach(([el, far]) => { el.style.transform = `translate3d(${(mx * far).toFixed(1)}px, 0, 0)`; });
      if (to !== seen) { seen = to; [...eyes].forEach((el) => { el.style.translate = to; }); }
    };
    stage.classList.add('can-follow');
    addEventListener('pointermove', (e) => {
      if (!last) setTimeout(look, EVERY_MS); last = { x: e.clientX, y: e.clientY };
      const cert = e.target.closest?.('.cert'); if (!cert) return;
      const r = cert.getBoundingClientRect(); cert.style.transform = `perspective(900px) rotateX(${((0.5 - (e.clientY - r.top) / r.height) * TILT).toFixed(1)}deg) rotateY(${(((e.clientX - r.left) / r.width - 0.5) * TILT).toFixed(1)}deg)`;
    }, { passive: true });
    document.addEventListener('pointerout', (e) => { const c = e.target.closest?.('.cert'); if (c && !c.contains(e.relatedTarget)) c.style.transform = ''; });
  };

  if (!calm) {
    setTimeout(beat, GAP_MS * 2);
    if (stage) {
      $$('.tree, .flower, .grass, .sign', stage).forEach((el) => el.style.setProperty('--gd', `${((parseFloat(el.style.getPropertyValue('--x')) || 38) / 100 * SWEEP_S).toFixed(2)}s`));
      setTimeout(wind, CALM_MS / 2);
      new IntersectionObserver(([x]) => { stage.classList.toggle('off', !x.isIntersecting); }).observe(stage);
      if (matchMedia('(pointer: fine)').matches) follow();
    }
  }
  return { shift, act, party };
})();
