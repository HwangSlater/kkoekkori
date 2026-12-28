// 실시간 현황: 사람들이 자랑한 이름을 머리에서 한 줄씩 넘기고, 누르면 모아서 보여 준다. 결과 아래에는 이어서 찾아볼 이름으로 보여 준다
window.Trend = (() => {
  const { make, paint, icon, animal } = window.Art, { page, $, $$, calm, to } = window.Shell, { Db, KINDS } = window;
  const TURN_MS = 2800, ROLL_MS = 420, LOAD_MS = 60000; // 한 줄이 머무는 시간, 넘어가는 시간, 새로 받는 간격
  const ALL = 6, FEW = 5, NEXT = 5, ALIKE = 3, TOP = 3; // AI 수, 이보다 적으면 예시로 채움, 결과 아래 줄 수와 그중 같은 종류, 색을 넣는 순위
  const FACES = ['cat', 'puppy', 'seal', 'panda', 'hamster', 'capybara'];
  const tip = (name, kind = Db.kindOf(name)) => ({ name, kind, tip: true });
  // 모자라면 찾아볼 만한 이름으로 채운다. 첫 화면에 실린 숨은 이름(build_pages.mjs 가 새 답으로 고쳐 넣는다)과 번갈아 넣는다
  const hidden = $$('.finds [data-bush]').map((el) => ({ ...tip($('b', el.parentElement).textContent, KINDS[el.dataset.bush] ? el.dataset.bush : '섬'), quiet: true, what: window.Rustle.wordOf(el.dataset.bush) })), tips = Db.known.map((k) => tip(k)).flatMap((t, i) => [hidden[i], t]).filter(Boolean);
  const filled = (list, n, skip = '') => [...list, ...tips.filter((t) => !Db.same(t.name, skip) && !list.some((x) => Db.same(x.name, t.name))).slice(0, Math.max(0, n - list.length))];
  let items = filled([], FEW), at = 0, lost = false; // 다 받기 전에 결과가 먼저 나와도 이어서 찾아볼 이름이 있게

  const isSafe = (x) => !x.tip && x.spots === 0;
  const mood = (x) => (x.quiet ? ' is-tip is-quiet' : x.tip ? ' is-tip' : isSafe(x) ? ' is-safe' : '');
  const found = (x) => (x.spots === ALL ? `AI ${ALL}곳 모두에 들켰어요` : `AI ${x.spots}곳에 들켰어요`);
  const ask = (x) => (x.quiet ? `아직 안 들킨 ${window.Cards.ieyo(x.what)}` : `${KINDS[x.kind]?.too ?? '이 이름도'} 찾아볼까요?`);
  const when = (s) => (s < 60 ? '방금' : s < 3600 ? `${Math.floor(s / 60)}분 전` : s < 86400 ? `${Math.floor(s / 3600)}시간 전` : `${Math.floor(s / 86400)}일 전`);
  const sign = (k) => { const i = make('i'); paint(i, icon(k)); return i; };

  // ── 머리에서 넘어가는 한 줄 ───────────────────────────
  const now = make('button', '', 'now'), win = make('span', '', 'now-win'); now.type = 'button'; now.setAttribute('aria-label', '실시간 현황 보기'); win.setAttribute('aria-hidden', 'true');
  now.append(win, sign('down')); $('.top nav').prepend(now);
  const line = (x, i) => {
    const row = make('span', '', `now-row${mood(x)}`);
    row.append(make('span', x.tip ? '' : String(i + 1), 'now-no'), make('b', x.name), make('span', x.quiet ? `아직 안 들킨 ${x.what}` : x.tip ? '찾아볼까요?' : isSafe(x) ? '안 들킴' : `AI ${x.spots}곳에 들킴`, 'now-say')); return row;
  };
  const turnTo = (i, still) => {
    if (!items.length) return;
    at = i % items.length; const old = [...win.children], next = line(items[at], at);
    if (still || calm || !old.length) { win.replaceChildren(next); return; }
    old.forEach((el) => { el.classList.add('out'); setTimeout(() => el.remove(), ROLL_MS); }); next.classList.add('in'); win.append(next);
  };

  // ── 이름 한 줄 ────────────────────────────────────────
  const row = (x, lead, name, say) => {
    const li = make('li'), b = make('button', '', `who${mood(x)}`), text = make('span', '', 'who-text'); b.type = 'button'; b.dataset.pick = x.name;
    text.append(make('b', name), make('span', say)); b.append(lead, text);
    if (!x.tip) b.append(make('span', x.people > 1 ? `${x.people}명` : when(x.ago), 'who-when'));
    li.append(b); return li;
  };
  const ranked = (x, i) => row(x, make('span', x.tip ? '예시' : String(i + 1), `who-no${!x.tip && i < TOP ? ' is-top' : ''}`), x.name, x.tip ? ask(x) : isSafe(x) ? '아직 안 들켰어요' : found(x));
  const chat = (x, i) => {
    const face = make('span', '', 'face'); paint(face, animal(FACES[i % FACES.length]));
    return row(x, face, `${x.name}?`, x.tip ? ask(x) : isSafe(x) ? '찾아봤는데 아직 안 들켰어요' : found(x));
  };
  const list = (rows, cls = '') => { const ol = make('ol', '', `whos${cls}`); ol.append(...rows); return ol; };

  // ── 모아 보기 ─────────────────────────────────────────
  const sheet = make('dialog', '', 'sheet trend'); sheet.setAttribute('aria-labelledby', 'trend-title');
  const open = () => {
    const shut = make('button', '', 'sheet-close'), title = make('h2', '실시간 현황'), body = make('div', '', 'trend-body'); shut.type = 'button'; shut.dataset.do = 'close'; shut.setAttribute('aria-label', '닫기'); shut.append(sign('close')); title.id = 'trend-title';
    const note = lost ? '현황을 불러오지 못했어요. 잠시 후 다시 열어 주세요' : items.every((x) => x.tip) ? '아직 올라온 이름이 없어서 예시를 보여 드려요. 찾아본 이름을 가장 먼저 자랑해 보세요' : '최근 7일 동안 올린 사람이 많은 순서예요. 이름을 누르면 바로 찾아봐요';
    body.append(list(items.map(ranked)), make('p', note, 'trend-note')); sheet.replaceChildren(shut, title, body); sheet.showModal();
  };
  page.append(sheet); now.addEventListener('click', open); $$('[data-open=trend]').forEach((b) => b.addEventListener('click', open));
  sheet.addEventListener('close', () => page.append($('.toast')));
  // 이름을 누르면 창을 닫고 찾는다(찾기는 app.js). 첫 페이지가 아니면 첫 페이지로 가서 찾는다. 이름은 서버로 가지 않게 # 뒤에 둔다
  sheet.addEventListener('click', (e) => {
    if (e.target === sheet || e.target.closest('[data-do=close]')) { sheet.close(); return; }
    const pick = e.target.closest('[data-pick]'); if (!pick) return;
    sheet.close(); if (page.dataset.state === 'page') location.href = to(`./#${encodeURIComponent(pick.dataset.pick)}`);
  });

  // ── 결과 아래: 이어서 찾게 ────────────────────────────
  // 찾은 이름의 종류를 알면 같은 종류부터, 모르면 사람들이 올린 이름부터 권한다. 모자라면 다른 종류에서 하나씩. 이미 찾아본 이름은 다시 권하지 않는다
  // 들킨 이름 뒤에는 같은 종류의 아직 안 들킨 이름을 권한다(「이 영화도」의 영화를 떼어 「아직 안 들킨 영화예요」)
  const hiddenOne = (kind) => ({ quiet: true, what: KINDS[kind].too.match(/^이 (.+)도$/)?.[1] ?? kind });
  const done = [], fresh = (kind, quiet) => (KINDS[kind]?.[quiet ? 'quiet' : 'names'] ?? []).filter((n) => !done.some((x) => Db.same(x, n))).map((n) => ({ ...tip(n, kind), ...(quiet && hiddenOne(kind)) }));
  const next = (box, name, kind, spots = 0) => {
    done.push(name); const out = spots > 0, kinds = Object.keys(KINDS), from = Math.floor(Math.random() * kinds.length);
    const alike = fresh(kind, out).slice(0, ALIKE), others = [...kinds.slice(from), ...kinds.slice(0, from)].filter((k) => k !== kind).flatMap((k) => fresh(k, out).slice(0, 1));
    const people = items.filter((x) => !x.tip && (!out || isSafe(x)) && ![{ name }, ...alike].some((y) => Db.same(x.name, y.name)));
    const rest = [...alike, ...people, ...others.filter((x) => !people.some((y) => Db.same(x.name, y.name)))].slice(0, NEXT);
    const more = make('div', '', 'acts'), all = make('button', '실시간 현황 보기', 'plain'), { page: file, tab = kind } = KINDS[kind] ?? {}; all.type = 'button'; all.addEventListener('click', open);
    if (file) { const a = make('a', `${tab} 질문 모두 보기`, 'plain'); a.href = file; more.append(a); }
    more.append(all);
    const title = out ? '아직 안 들킨 이름은 어때요?' : alike.length || !people.length ? '이런 이름은 어때요?' : '다른 사람들이 올린 이름도 찾아볼까요?';
    box.replaceChildren(make('h2', title, 'next-title'), ...(out ? [make('p', 'AI 6곳이 최근에 추천하지 않은 이름이에요', 'next-sub')] : []), list(rest.map(chat), ' chat'), more);
  };

  // 방금 올린 이름이 뜨자마자 넘어가지 않게, 그때마다 처음부터 다시 센다
  let clock; const wind = () => { clearInterval(clock); clock = setInterval(() => { if (!document.hidden && !sheet.open) turnTo(at + 1); }, TURN_MS); };
  // 올라온 이름이 적으면 찾아볼 만한 이름으로 채우고 「예시」라고 밝힌다
  const load = async (mine) => {
    let got = []; try { got = await Db.trend(); lost = false; } catch { lost = true; return; }
    items = filled(got, FEW); const i = mine ? items.findIndex((x) => Db.same(x.name, mine)) : -1; turnTo(Math.max(i, 0), i < 0); wind();
  };
  turnTo(0, true); wind(); load(); setInterval(() => { if (!document.hidden && !sheet.open) load(); }, LOAD_MS);
  return { next, load };
})();
