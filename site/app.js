// 첫 페이지의 흐름: 적기 → 찾기 → 결과 → 다른 것 찾기
(() => {
  const { paint, make, leaves, letters } = window.Art, { ORDER, num, eun, levelText, certificate, caught, spot, tag } = window.Cards, { Db, Share, SAMPLE, Mine, Life } = window;
  const { page, $, $$, calm, toast, again, button, count } = window.Shell;

  const SEEK_MS = calm ? 700 : 3300;   // 여섯이 한 바퀴 뒤지고 돌아오는 시간
  const PICKS = 3, LOOP_FROM = 8;      // 쪽지가 이보다 적으면 흐르지 않고 가만히 걸어 둔다
  const EXAMPLE = { 책: '쇼코의 미소', 영화: '퍼펙트 데이즈', 음악: '실리카겔', 섬: '굴업도', 카페: '학림다방', 맛집: '이재모피자' };
  const SEEK_SAY = { panda: '여긴 없어요', cat: '수풀에도 없네요', puppy: '저쪽일까요?' };
  const SHOUT = ['못 찾겠다 꾀꼬리!', '어, 여기 있다!', '여기 있네!', '찾았다!'];
  const KEPT = '보관함에 저장했어요. 다음\u00a0주에 다시 열면 새\u00a0결과를 볼 수 있어요';
  const NOT_KEPT = '이 브라우저에는 저장할 수 없어요. 결과를 공유해서 남겨 두세요';
  const LOST = '연결이 원활하지 않아요. 인터넷을 확인하고 다시 시도해 주세요', SORRY = { 400: '이름은 한글, 영문, 숫자로 입력해 주세요', 429: '요청이 너무 많아요. 잠시 후 다시 시도해 주세요', 503: '이번 주 추천을 모으고 있어요. 잠시 후 다시 시도해 주세요' };

  paint($('.leaves'), leaves(16));
  // 제목을 글자마다 나눠 하나씩 앉힌다. 읽어 주는 기기에는 원래 문장이 간다
  { const h = $('h1'), text = h.textContent; h.setAttribute('aria-label', text); h.replaceChildren(...text.split(' ').flatMap((word, w, all) => { const at = all.slice(0, w).join('').length; return [...[...word].map((c, i) => { const s = make('span', c); s.setAttribute('aria-hidden', 'true'); s.style.setProperty('--i', at + i); return s; }), ' ']; })); }

  // ── 흐름 ───────────────────────────────────────────────
  let turn = 0, now = null;
  const go = (state) => { page.dataset.state = state; page.classList.remove('typing'); }, move = (state) => Life.shift(() => go(state));
  const top = () => { const how = { top: 0, behavior: calm ? 'auto' : 'smooth' }; page.scrollTo(how); scrollTo(how); };
  const wait = (ms) => new Promise((r) => { setTimeout(r, ms); });
  const acts = (...list) => { const d = make('div', '', 'acts'); d.append(...list); return d; };

  // 종류가 겹치지 않게 다음 것부터 고른다
  const hintOf = (name) => `예: ${name}`;
  const offer = (d) => {
    const all = Db.known, at = all.indexOf(d.name), rest = [...all.slice(at + 1), ...all.slice(0, Math.max(at, 0))], used = new Set([d.kind]);
    const picks = rest.filter((k) => !used.has(Db.kindOf(k)) && used.add(Db.kindOf(k))).slice(0, PICKS);
    $('.picks').replaceChildren(...picks.map((k) => spot(k, Db.kindOf(k))));
    $('#q2').placeholder = hintOf(rest.find((k) => !picks.includes(k)) ?? EXAMPLE.책);
  };

  const show = (d, notMine) => {
    const safe = d.spots === 0, unsure = !safe && d.sure === false, box = $('.card-wrap');
    now = d;
    $('.shout').textContent = unsure ? '혹시 이건가요?' : SHOUT[Math.min(d.spots, SHOUT.length - 1)];
    $('.verdict').replaceChildren(...(unsure ? ['같은 글자가 있는 답변을 찾았어요'] : [make('span', eun(d.name)), ' ', make('span', levelText(d.spots))]));
    (safe ? certificate : caught)(box, d);
    if (unsure) box.append(acts(button('맞아요', 'solid', 'yes', 'check'), button('아니에요', 'plain', 'no', 'close')));
    else { box.append(acts(button('공유하기', 'solid', 'share', 'share')), make('p', Mine.add(d) ? KEPT : NOT_KEPT, 'kept')); count(true); record(d, notMine); }
    offer(d);
    Life.shift(() => { ORDER.forEach((k, i) => { const a = $(`.a-${k}`); a.classList.remove('near', ...ORDER.map((_, j) => `n${j}`)); a.style.setProperty('--n', i); if (i < d.spots) a.classList.add('near', `n${i}`); }); go(safe ? 'safe' : 'caught'); });
    $('.verdict').focus({ preventScroll: true });
  };

  // 결과를 남기고, 같은 이름을 숨긴 사람 수와 증서 번호를 받는다. 못 남겨도 결과는 그대로 보인다
  const record = async (d, notMine) => {
    hang(d);
    try {
      const { no, same } = await Db.keep(d.name, d.kind, notMine);
      if (now !== d) return;
      if (no && $('.card-wrap .cert-no')) $('.card-wrap .cert-no').textContent = `제 ${no}호`;
      if (same) $('.kept').before(make('p', `같은 이름을 찾아본 사람이 ${same}명 더 있어요`, 'same'));
    } catch { if (now === d) toast('결과를 목록에 올리지 못했어요'); }
  };

  const seek = async (name, kind, fail) => {
    const mine = ++turn;
    $('.seek-name').textContent = `${name} 찾는 중`;
    Object.entries(SEEK_SAY).forEach(([k, t]) => { $(`.a-${k} .say`).textContent = t; });
    move('seek'); top();
    try { const [d] = await Promise.all([Db.look(name, kind), wait(SEEK_MS)]); if (mine === turn) show(d); }
    catch (e) { if (mine === turn) { go('home'); fail(SORRY[e.status] ?? LOST); } }
  };
  const home = () => { turn++; now = null; move('home'); top(); hang(); };

  // ── 이름 적는 칸 ───────────────────────────────────────
  $$('.ask').forEach((f) => {
    const box = $('input[name=q]', f), hint = $('.hint', f);
    const say = (text) => { hint.textContent = text; box.setAttribute('aria-invalid', 'true'); again(f, 'nudge'); box.focus(); };
    f.addEventListener('submit', async (e) => {
      e.preventDefault();
      const v = box.value.trim().normalize('NFC'), kind = new FormData(f).get('kind');
      if (!v) { say('이름을 입력해 주세요'); return; }
      if (!Db.live && !(await Db.look(v))) { say(`지금은 체험판이라 ${Db.known.join(', ')}만 찾을 수 있어요`); return; }
      hint.textContent = ''; box.removeAttribute('aria-invalid'); box.blur(); box.value = '';
      seek(v, kind, (text) => { const first = $('.p-home .ask'), q = $('#q'); q.value = v; $('.hint', first).textContent = text; q.setAttribute('aria-invalid', 'true'); });
    });
    box.addEventListener('input', () => { if (box.hasAttribute('aria-invalid')) { box.removeAttribute('aria-invalid'); hint.textContent = ''; } });
    box.addEventListener('focus', () => page.dataset.state === 'home' && page.classList.add('typing'));
    box.addEventListener('blur', () => page.classList.remove('typing'));
  });
  // 종류는 안 골라도 된다. 고른 것을 다시 누르면 풀린다
  let picked = null;
  $$('[name=kind]').forEach((r) => r.addEventListener('click', () => { if (picked === r) { r.checked = false; picked = null; } else picked = r; $('#q').placeholder = hintOf(EXAMPLE[picked?.value] ?? EXAMPLE.섬); }));

  // ── 다른 사람들의 쪽지 ─────────────────────────────────
  let news = null;
  const hung = new Map();              // 이번에 내가 건 쪽지
  const hang = (mine) => {
    if (!news) return;
    if (mine && !hung.has(mine.name)) {
      const own = { kind: mine.kind, len: letters(mine.name), spots: mine.spots, name: mine.spots ? mine.name : undefined };
      hung.set(mine.name, own); news.items.unshift(own); news.total += 1; news.safe += own.spots ? 0 : 1;
    }
    const own = mine && hung.get(mine.name), list = own ? [own, ...news.items.filter((x) => x !== own)] : news.items, loop = list.length >= LOOP_FROM, box = $('.tags');
    const row = () => list.map((x, i) => tag(x, i, x === own));
    const copy = loop ? row() : []; copy.forEach((li) => li.setAttribute('aria-hidden', 'true'));
    box.style.setProperty('--n', list.length); box.classList.toggle('still', !loop); box.replaceChildren(...row(), ...copy);
    $('.others h2').textContent = own ? '내 결과도 올라갔어요' : '다른 사람들은 이런 걸 찾아봤어요';
    $('.tally').textContent = list.length ? `지금까지 찾아본 이름 ${news.total}개 중 ${news.safe}개가 안 들켰어요` : '아직 찾아본 사람이 없어요. 가장 먼저 찾아보세요';
  };
  Db.feed().then((f) => { news = f; hang(now); }).catch(() => { $('.others').classList.add('is-lost'); $('.tally').textContent = '목록을 불러오지 못했어요. 잠시 후 다시 열어 주세요'; });

  // ── 누르기 ─────────────────────────────────────────────
  const DO = {
    share: () => Share.open(now, toast),
    yes: () => show({ ...now, sure: true }),
    no: () => show({ ...now, spots: 0, sure: true }, true),
  };
  document.addEventListener('click', (e) => {
    const at = (s) => e.target.closest(s);
    if (at('[data-pick]')) { const n = at('[data-pick]').dataset.pick; seek(n, Db.kindOf(n), toast); return; }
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
  certificate($('.proof-cert'), { name: EXAMPLE.섬, week: SAMPLE.week, ...SAMPLE.names[EXAMPLE.섬], hidden: true });

  // ── 보일 때 한 번 움직이기 ─────────────────────────────
  if (!calm && 'IntersectionObserver' in window) {
    page.classList.add('can-watch');
    const seen = new IntersectionObserver((list) => list.forEach((x) => { if (x.isIntersecting || x.boundingClientRect.bottom < 0) { x.target.classList.add('seen'); seen.unobserve(x.target); } }), { rootMargin: '0px 0px -18% 0px' });
    [...$$('.watch'), rail].forEach((el) => seen.observe(el));
  }
  // 화면 밖으로 나간 그림은 멈춘다
  const rest = new IntersectionObserver((list) => list.forEach((x) => x.target.classList.toggle('off', !x.isIntersecting)));
  $$('.others, .duo-art, .tell-nut, .rail, .last').forEach((el) => rest.observe(el));

  // ── 받은 링크 ──────────────────────────────────────────
  const from = new URLSearchParams(location.search);
  { const f = Number(from.get('f') ?? NaN), n = Number(from.get('n')), k = from.get('k');
    if (Number.isInteger(f) && f >= 0 && f <= ORDER.length && n > 0 && n <= 40) {
      const what = `친구만 아는 ${num(n)} 글자 ${EXAMPLE[k] ? k : '이름'}`, p = $('.from');
      p.textContent = f ? `${what}, AI ${f}곳에 들켰대요` : `${what}, AI ${ORDER.length}곳 모두 못 찾았대요`; p.hidden = false;
      if (EXAMPLE[k]) { $(`[name=kind][value="${k}"]`).click(); }
    } }

  // 보관함에서 「결과 보기」로 오면 결과부터 보인다. 이름은 서버로 가지 않게 # 뒤에 둔다
  const back = () => { let name = ''; try { name = decodeURIComponent(location.hash.slice(1)); } catch { /* 망가진 주소는 첫 화면 */ } if (name && name.length <= 40) { history.replaceState(null, '', location.pathname); seek(name, Mine.get(name)?.kind, toast); } };
  back(); addEventListener('hashchange', back);
})();
