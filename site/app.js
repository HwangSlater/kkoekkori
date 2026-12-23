// 첫 페이지의 흐름: 적기 → 찾기 → 결과 → 다른 것 찾기
(() => {
  const { paint, make, leaves, letters } = window.Art, { ORDER, UNSEEN, num, eun, eul, levelText, certificate, caught, spot } = window.Cards, { Db, Share, SAMPLE, Trend, Life } = window;
  const { page, $, $$, calm, toast, again, button } = window.Shell;

  const SEEK_MS = calm ? 700 : 3300;   // 여섯이 한 바퀴 뒤지고 돌아오는 시간
  const HINT_MS = 3200;                // 적는 칸의 보기가 바뀌는 간격
  const KINDS = ['책', '영화', '음악', '섬', '카페', '맛집'], FIRST = '굴업도';
  const SEEK_SAY = { panda: '여긴 없어요', cat: '수풀에도 없네요', puppy: '저쪽일까요?' };
  const SHOUT = ['못 찾겠다 꾀꼬리!', '어, 여기 있다!', '여기 있네!', '찾았다!'];
  const LOST = '연결이 원활하지 않아요. 인터넷을 확인하고 다시 시도해 주세요', SORRY = { 422: '이 이름은 올릴 수 없어요', 400: '이름은 한글, 영문, 숫자로 입력해 주세요', 429: '요청이 너무 많아요. 잠시 후 다시 시도해 주세요', 503: '이번 주 추천을 모으고 있어요. 잠시 후 다시 시도해 주세요' };

  paint($('.leaves'), leaves(16));
  // 제목을 글자마다 나눠 하나씩 앉힌다. 읽어 주는 기기에는 원래 문장이 간다
  { const h = $('h1'), text = h.textContent; h.setAttribute('aria-label', text); h.replaceChildren(...text.split(' ').flatMap((word, w, all) => { const at = all.slice(0, w).join('').length; return [...[...word].map((c, i) => { const s = make('span', c); s.setAttribute('aria-hidden', 'true'); s.style.setProperty('--i', at + i); return s; }), ' ']; })); }

  // ── 흐름 ───────────────────────────────────────────────
  let turn = 0, now = null;
  const NEAR = ['near', ...ORDER.map((_, j) => `n${j}`)], away = () => ORDER.forEach((k) => $(`.a-${k}`).classList.remove(...NEAR)); // 꾀꼬리 곁에 돋보기를 들고 온 친구를 제자리로
  const go = (state) => { page.dataset.state = state; page.classList.remove('typing'); if (state === 'home') away(); }, move = (state) => Life.shift(() => go(state));
  const top = () => { const how = { top: 0, behavior: calm ? 'auto' : 'smooth' }; page.scrollTo(how); scrollTo(how); };
  const wait = (ms) => new Promise((r) => { setTimeout(r, ms); });
  const acts = (...list) => { const d = make('div', '', 'acts'); d.append(...list); return d; };

  const hintOf = (name) => `예: ${name}`;

  // ── 자랑하기: 고른 결과만 다른 사람들에게 이름 그대로 올린다 ──
  const boast = (d) => {
    const safe = d.spots === 0, box = make('div', '', 'boast'), up = d.up;
    const title = up ? '다른 사람들에게 보이고 있어요' : safe ? '자랑하시겠어요?' : '이 결과도 올릴까요?';
    const it = `‘${d.name}’${eul(d.name).at(-1)}`, note = up ? (up.people > 1 ? `나까지 ${up.people}명이 ${it} 올렸어요` : `${it} 가장 먼저 올렸어요`) : `다른 사람들에게 ‘${d.name}’ 이름이 그대로 보여요`;
    const row = make('div', '', 'acts');
    row.append(up ? button('내리기', 'plain', 'unbrag', 'undo') : button(safe ? '자랑하기' : '결과 올리기', 'solid', 'brag', 'horn'), button('공유하기', up ? 'solid' : 'plain', 'share', 'share'));
    box.append(make('p', title, 'boast-title'), make('p', note, 'boast-note'), row); return box;
  };
  const post = async (work, fail) => {
    const d = now, b = $('.boast .acts button'); if (!d || b.disabled) return; b.disabled = true;
    try {
      d.up = await work(d); Trend.load(d.up && d.name); if (now !== d) return;
      $('.boast').replaceWith(boast(d)); again($('.boast'), 'pop-in');
      if (d.spots === 0) $('.card-wrap .cert-no').textContent = d.up?.no ? `제 ${d.up.no}호` : UNSEEN;
    }
    catch (e) { b.disabled = false; toast(SORRY[e.status] ?? fail); }
  };

  const show = (d) => {
    const safe = d.spots === 0, unsure = !safe && d.sure === false, box = $('.card-wrap');
    now = d; d.up = Db.upOf(d);
    $('.shout').textContent = unsure ? '혹시 이건가요?' : SHOUT[Math.min(d.spots, SHOUT.length - 1)];
    $('.verdict').replaceChildren(...(unsure ? ['같은 글자가 있는 답변을 찾았어요'] : safe ? [make('span', `${eul(d.name)} 찾아봤지만`), ' ', make('span', `${ORDER.length}곳 모두 못 찾았어요`)] : [make('span', eun(d.name)), ' ', make('span', levelText(d.spots))]));
    (safe ? certificate : caught)(box, d);
    if (unsure) box.append(acts(button('맞아요', 'solid', 'yes', 'check'), button('아니에요', 'plain', 'no', 'close')));
    else box.append(boast(d));
    Trend.next($('.next-list'), d.name);
    Life.shift(() => { ORDER.forEach((k, i) => { const a = $(`.a-${k}`); a.classList.remove(...NEAR); a.style.setProperty('--n', i); if (i < d.spots) a.classList.add('near', `n${i}`); }); go(safe ? 'safe' : 'caught'); });
    $('.verdict').focus({ preventScroll: true });
  };

  const seek = async (name, kind, fail) => {
    const mine = ++turn;
    $('.seek-name').textContent = `${name} 찾는 중`;
    Object.entries(SEEK_SAY).forEach(([k, t]) => { $(`.a-${k} .say`).textContent = t; });
    move('seek'); top();
    try { const [d] = await Promise.all([Db.look(name, kind), wait(SEEK_MS)]); if (mine === turn) show(d); }
    catch (e) { if (mine === turn) { go('home'); fail(SORRY[e.status] ?? LOST); } }
  };
  const home = () => { turn++; now = null; move('home'); top(); };

  // ── 이름 적는 칸 ───────────────────────────────────────
  $$('.ask').forEach((f) => {
    const box = $('input[name=q]', f), hint = $('.hint', f);
    const say = (text) => { hint.textContent = text; box.setAttribute('aria-invalid', 'true'); again(f, 'nudge'); box.focus(); };
    f.addEventListener('submit', async (e) => {
      e.preventDefault();
      const v = box.value.trim().normalize('NFC');
      if (!v) { say('이름을 입력해 주세요'); return; }
      if (!Db.live && !(await Db.look(v))) { say(`지금은 체험판이라 ${Db.known.join(', ')}만 찾을 수 있어요`); return; }
      hint.textContent = ''; box.removeAttribute('aria-invalid'); box.blur(); box.value = '';
      seek(v, null, (text) => { const first = $('.p-home .ask'), q = $('#q'); q.value = v; $('.hint', first).textContent = text; q.setAttribute('aria-invalid', 'true'); });
    });
    box.addEventListener('input', () => { if (box.hasAttribute('aria-invalid')) { box.removeAttribute('aria-invalid'); hint.textContent = ''; } });
    box.addEventListener('focus', () => page.dataset.state === 'home' && page.classList.add('typing'));
    box.addEventListener('blur', () => page.classList.remove('typing'));
  });
  // 비어 있는 적는 칸에는 찾아볼 만한 이름을 돌아가며 보여 준다
  { const names = Db.known, boxes = $$('.ask input[name=q]'); let i = 0; const put = () => { boxes.forEach((b) => { b.placeholder = hintOf(names[i % names.length]); }); i += 1; }; put(); setInterval(() => { if (!document.hidden && !boxes.includes(document.activeElement)) put(); }, HINT_MS); }

  // ── 누르기 ─────────────────────────────────────────────
  const DO = {
    share: () => Share.open(now, toast),
    yes: () => show({ ...now, sure: true }),
    no: () => show({ ...now, spots: 0, sure: true, notMine: true }),
    brag: () => post((d) => Db.brag(d), '올리지 못했어요. 잠시 후 다시 시도해 주세요'),
    unbrag: () => post((d) => Db.unbrag(d), '내리지 못했어요. 잠시 후 다시 시도해 주세요'),
  };
  document.addEventListener('click', (e) => {
    const at = (s) => e.target.closest(s);
    if (at('[data-pick]')) { const n = at('[data-pick]').dataset.pick; seek(n, null, toast); return; }
    if (at('[data-act]')) { DO[at('[data-act]').dataset.act](); return; }
    if (at('[data-do=close]') || e.target.matches('dialog')) { at('dialog').close(); return; }
    if (at('[data-home]')) { e.preventDefault(); home(); return; }
    if (at('[data-write]')) { top(); $('#q').focus({ preventScroll: true }); return; }
  });
  $('.share').addEventListener('close', () => page.append($('.toast')));

  // ── 옆으로 넘기기 ──────────────────────────────────────
  $('.rail').append(...Db.known.map((k) => spot(k, Db.kindOf(k))));
  const rail = $('.rail'), turns = $$('[data-turn]');
  const mark = () => turns.forEach((b) => { b.disabled = +b.dataset.turn < 0 ? rail.scrollLeft < 8 : rail.scrollLeft > rail.scrollWidth - rail.clientWidth - 8; });
  turns.forEach((b) => b.addEventListener('click', () => rail.scrollBy({ left: +b.dataset.turn * rail.firstElementChild.offsetWidth * 2, behavior: calm ? 'auto' : 'smooth' })));
  rail.addEventListener('scroll', mark, { passive: true }); mark();

  // 증서 소개: 이름을 가린 모습
  certificate($('.proof-cert'), { name: FIRST, week: SAMPLE.week, ...SAMPLE.names[FIRST] });

  // ── 보일 때 한 번 움직이기 ─────────────────────────────
  if (!calm && 'IntersectionObserver' in window) {
    page.classList.add('can-watch');
    const seen = new IntersectionObserver((list) => list.forEach((x) => { if (x.isIntersecting || x.boundingClientRect.bottom < 0) { x.target.classList.add('seen'); seen.unobserve(x.target); } }), { rootMargin: '0px 0px -18% 0px' });
    [...$$('.watch'), rail].forEach((el) => seen.observe(el));
  }
  // 화면 밖으로 나간 그림은 멈춘다
  const rest = new IntersectionObserver((list) => list.forEach((x) => x.target.classList.toggle('off', !x.isIntersecting)));
  $$('.duo-art, .tell-nut, .rail, .last').forEach((el) => rest.observe(el));

  // ── 받은 링크 ──────────────────────────────────────────
  const from = new URLSearchParams(location.search);
  { const f = Number(from.get('f') ?? NaN), n = Number(from.get('n')), k = from.get('k');
    if (Number.isInteger(f) && f >= 0 && f <= ORDER.length && n > 0 && n <= 40) {
      const what = `친구만 아는 ${num(n)} 글자 ${KINDS.includes(k) ? k : '이름'}`, p = $('.from');
      p.textContent = f ? `${what}, AI ${f}곳에 들켰대요` : `${what}, AI ${ORDER.length}곳 모두 못 찾았대요`; p.hidden = false;
    } }

  // 이름이 붙은 주소로 오면 결과부터 보인다. 이름은 서버로 가지 않게 # 뒤에 둔다
  const back = () => { let name = ''; try { name = decodeURIComponent(location.hash.slice(1)); } catch { /* 망가진 주소는 첫 화면 */ } if (name && name.length <= 40) { history.replaceState(null, '', location.pathname); seek(name, null, toast); } };
  back(); addEventListener('hashchange', back);
})();
