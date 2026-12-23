// 실시간 현황: 사람들이 자랑한 이름을 머리에서 한 줄씩 넘기고, 누르면 모아서 보여 준다. 결과 아래에는 이어서 찾아볼 이름으로 보여 준다
window.Trend = (() => {
  const { make, paint, icon, animal } = window.Art, { page, $, $$, calm } = window.Shell, { Db } = window;
  const TURN_MS = 2800, ROLL_MS = 420, LOAD_MS = 60000; // 한 줄이 머무는 시간, 넘어가는 시간, 새로 받는 간격
  const ALL = 6, FEW = 5, NEXT = 5, TOP = 3;            // AI 수, 이보다 적으면 추천으로 채움, 결과 아래 줄 수, 색을 넣는 순위
  const FACES = ['cat', 'puppy', 'seal', 'panda', 'hamster', 'capybara'];
  let items = [], at = 0, lost = false;

  const isSafe = (x) => !x.tip && x.spots === 0;
  const mood = (x) => (x.tip ? ' is-tip' : isSafe(x) ? ' is-safe' : '');
  const found = (x) => (x.spots === ALL ? `${ALL}곳 모두 찾았어요` : `${x.spots}곳이 찾았어요`);
  const ask = (x) => `이 ${Db.kindOf(x.name)}도 찾아볼까요?`;
  const when = (s) => (s < 60 ? '방금' : s < 3600 ? `${Math.floor(s / 60)}분 전` : s < 86400 ? `${Math.floor(s / 3600)}시간 전` : `${Math.floor(s / 86400)}일 전`);
  const sign = (k) => { const i = make('i'); paint(i, icon(k)); return i; };

  // ── 머리에서 넘어가는 한 줄 ───────────────────────────
  const now = make('button', '', 'now'), win = make('span', '', 'now-win'); now.type = 'button'; now.setAttribute('aria-label', '실시간 현황 보기'); win.setAttribute('aria-hidden', 'true');
  now.append(win, sign('down')); $('.top nav').prepend(now);
  const line = (x, i) => {
    const row = make('span', '', `now-row${mood(x)}`);
    row.append(make('span', x.tip ? '' : String(i + 1), 'now-no'), make('b', x.name), make('span', x.tip ? '추천' : isSafe(x) ? '못 찾음' : `${x.spots}곳이 찾음`, 'now-say')); return row;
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
  const ranked = (x, i) => row(x, make('span', x.tip ? '추천' : String(i + 1), `who-no${!x.tip && i < TOP ? ' is-top' : ''}`), x.name, x.tip ? ask(x) : isSafe(x) ? `${ALL}곳 모두 못 찾았어요` : found(x));
  const chat = (x) => {
    const face = make('span', '', 'face'); paint(face, animal(FACES[items.indexOf(x) % FACES.length]));
    return row(x, face, `${x.name}?`, x.tip ? ask(x) : isSafe(x) ? '찾아봤는데 아무 데도 없어요' : found(x));
  };
  const list = (rows, cls = '') => { const ol = make('ol', '', `whos${cls}`); ol.append(...rows); return ol; };

  // ── 모아 보기 ─────────────────────────────────────────
  const sheet = make('dialog', '', 'sheet trend'); sheet.setAttribute('aria-labelledby', 'trend-title');
  const open = () => {
    const shut = make('button', '', 'sheet-close'), title = make('h2', '실시간 현황'), body = make('div', '', 'trend-body'); shut.type = 'button'; shut.dataset.do = 'close'; shut.setAttribute('aria-label', '닫기'); shut.append(sign('close')); title.id = 'trend-title';
    const note = lost ? '현황을 불러오지 못했어요. 잠시 후 다시 열어 주세요' : items.every((x) => x.tip) ? '아직 올라온 이름이 없어요. 가장 먼저 자랑해 보세요' : '최근 7일 동안 많이 올라온 순서예요. 누르면 바로 찾아봐요';
    body.append(list(items.map(ranked)), make('p', note, 'trend-note')); sheet.replaceChildren(shut, title, body); sheet.showModal();
  };
  page.append(sheet); now.addEventListener('click', open); $$('[data-open=trend]').forEach((b) => b.addEventListener('click', open));
  sheet.addEventListener('close', () => page.append($('.toast')));
  // 이름을 누르면 창을 닫고 찾는다(찾기는 app.js). 첫 페이지가 아니면 첫 페이지로 가서 찾는다. 이름은 서버로 가지 않게 # 뒤에 둔다
  sheet.addEventListener('click', (e) => {
    if (e.target === sheet || e.target.closest('[data-do=close]')) { sheet.close(); return; }
    const pick = e.target.closest('[data-pick]'); if (!pick) return;
    sheet.close(); if (page.dataset.state === 'page') location.href = `index.html#${encodeURIComponent(pick.dataset.pick)}`;
  });

  // ── 결과 아래: 이어서 찾게 ────────────────────────────
  const next = (box, name) => {
    const rest = items.filter((x) => !Db.same(x.name, name)).slice(0, NEXT), all = make('button', '전체 보기', 'plain'); all.type = 'button'; all.addEventListener('click', open);
    box.replaceChildren(make('h2', rest.every((x) => x.tip) ? '이런 이름은 어때요?' : '다른 사람들은 이런\u00a0걸\u00a0물어봤어요', 'next-title'), list(rest.map(chat), ' chat'), all);
  };

  // 올라온 이름이 적으면 찾아볼 만한 이름으로 채우고 「추천」이라고 밝힌다
  const load = async (mine) => {
    let got = []; try { got = await Db.trend(); lost = false; } catch { lost = true; if (items.length) return; }
    const tips = Db.known.filter((n) => !got.some((x) => Db.same(x.name, n))).slice(0, Math.max(0, FEW - got.length)).map((name) => ({ name, tip: true }));
    items = [...got, ...tips]; const i = mine ? items.findIndex((x) => Db.same(x.name, mine)) : -1; turnTo(Math.max(i, 0), i < 0);
  };
  load(); setInterval(() => { if (!document.hidden && !sheet.open) turnTo(at + 1); }, TURN_MS); setInterval(() => { if (!document.hidden && !sheet.open) load(); }, LOAD_MS);
  return { next, load };
})();
