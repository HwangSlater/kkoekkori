// 첫 화면의 흐름: 다섯 문제 한 판 → 점수판 → 친구와 겨루기. 문제마다 누구나 아는 이름 셋 가운데 AI 6곳이 한 번도 추천하지 않은 하나를 고른다
// 문제는 picks.js 에 있고 새 답을 넣을 때마다 scripts 가 다시 만든다. 처음 온 사람의 첫 문제(first)는 index.html 에도 적혀 있어 스크립트가 늦어도 보인다
window.Pick = (() => {
  const { make, fill } = window.Art, { page, $, $$, calm, button, seekAt } = window.Shell, { eun, iga, toQuestion } = window.Cards, { Life, Hunt, PickSheet } = window, { sets: all, fact, questions: texts } = window.PICKS, { SIX, acts, spans, line, tally } = PickSheet;
  const ROUND = 5, STEP_MS = calm ? 150 : 560, KEEP = 'kko-picks', NOW = 'kko-round'; // 한 판의 문제 수, 이름마다 결과를 여는 간격, 푼 문제와 풀던 판을 적어 두는 곳
  const lead = $('[data-set-lead]'), trio = $('[data-set-trio]'), end = $('.trio-end'), round = $('.round'), board = $('.end-in'), from = $('.from');
  const tail = (s, f) => f(s).slice(s.length), wait = (ms) => new Promise((r) => { setTimeout(r, ms); }), top = () => scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' }), turn = (to) => { page.dataset.turn = to; }; // tail: 이름 뒤에 붙는 조사만. turn: ask 고르기 전, told 고른 뒤, end 점수판
  const first = all.find((s) => s.id === fact.id), answerOf = PickSheet.hiddenOf; // first: 국민 드라마 셋. 정답 아래에 시청률 1~20위 드라마 스무 편(fact)을 함께 보여 준다

  // 푼 문제와 맞혔는지만 이 기기에 적는다. 저장소를 못 쓰면 이 쪽을 닫을 때까지만 기억한다
  const read = (store, key) => { try { const kept = JSON.parse(store().getItem(key)); return kept && typeof kept === 'object' ? kept : null; } catch { return null; } }, write = (store, key, value) => { try { store().setItem(key, JSON.stringify(value)); } catch { /* 못 적으면 기억만 */ } };
  const local = () => localStorage, session = () => sessionStorage, done = read(local, KEEP) ?? {}, solved = (s) => Object.hasOwn(done, s.id), note = (s, ok) => { if (!solved(s)) { done[s.id] = ok ? 1 : 0; write(local, KEEP, done); } };

  // ── 한 판 ──
  const mix = (list) => list.map((x) => [Math.random(), x]).sort(([a], [b]) => a - b).map(([, x]) => x);
  // 안 푼 문제부터 무작위로 채우고, 될수록 그림이 겹치지 않게 고른다. 드라마 문제와 함께 내는 나머지에는 방송 문제를 빼서 서로 정답을 알려 주지 않게 한다
  const deal = (given) => {
    const list = [...given], rest = mix(all.filter((s) => !list.includes(first) || s.kind !== first.kind)), fresh = rest.filter((s) => !solved(s));
    for (const [pool, apart] of [[fresh, true], [fresh, false], [rest, true], [rest, false]]) for (const s of pool) if (list.length < ROUND && !list.includes(s) && (!apart || !list.some((x) => x.art === s.art))) list.push(s);
    return list;
  };
  let list = [], hits = [], rival = null, at = 0, run = 0; // 이번 판의 문제, 맞혔는지, 친구 점수, 지금 문제, 결과를 여는 도중에 다음으로 넘어갔는지
  const now = () => list[at], points = () => hits.filter(Boolean).length, keep = () => write(session, NOW, { ids: list.map((s) => s.id), hits, rival });
  const mark = () => { round.setAttribute('aria-label', `다섯 문제 중 ${at + 1}번째`); [...round.children].forEach((c, i) => { c.classList.toggle('is-now', i === at && hits[i] === undefined); c.classList.toggle('is-hit', hits[i] === true); c.classList.toggle('is-miss', hits[i] === false); }); };

  const pick = (name, art, i) => { const b = make('button', '', 'pick'), pic = make('i', '', 'pick-art'), bush = make('i', '', 'pick-bush'), hand = make('i', '', 'pick-hand'); b.type = 'button'; b.dataset.name = name; pic.dataset.thing = art; pic.dataset.look = i; bush.dataset.prop = 'shrub'; hand.dataset.prop = 'hands'; [pic, bush, hand].forEach((x) => x.setAttribute('aria-hidden', 'true')); b.append(pic, bush, hand, make('b', name)); return b; };
  const ask = (s) => [line(`${SIX}이 한 번도 추천하지 않은 `, make('mark', s.word), `${tail(s.word, eun)}?`), s.note ?? '셋 중에서 골라 보세요'];
  const clear = () => { run += 1; $('.pick-fact')?.remove(); trio.classList.remove('is-busy', 'is-missed'); end.classList.remove('is-wait'); end.replaceChildren(); board.replaceChildren(); lead.classList.remove('is-told'); };
  const draw = () => { const s = now(); clear(); page.classList.toggle('is-first', s === first); turn('ask'); mark(); $('.tagline').hidden = at > 0 || !from.hidden; spans(lead, ...ask(s)); trio.replaceChildren(...mix(s.names).map(([n], i) => pick(n, s.art, i))); fill(trio); };

  const sumOf = (ais) => (ais ? `AI ${ais.length}곳이 추천` : '추천한 AI 없음');
  const lay = (b, ais) => { b.classList.add('is-wait'); b.append(tally(ais), make('span', sumOf(ais), 'pick-sum'), make('span', '자세히 보기', 'pick-more')); }; // 자리부터 잡아 두면 하나씩 열 때 아래가 밀리지 않는다
  const open = (b, ais) => { b.classList.remove('is-wait'); b.classList.add(ais ? 'is-out' : 'is-in'); b.setAttribute('aria-label', `${b.dataset.name}, ${sumOf(ais)}. 자세히 보기`); };
  const askedLine = (s) => { const box = make('div', '', 'pick-asked'), [slug, text] = texts[s.asks[0][0]]; box.append(make('p', s.asks.length > 1 ? `${SIX}에게 ${s.short ?? s.word} 질문 ${s.asks.length}개를 했어요` : `${SIX}에게 이렇게 물었어요`), toQuestion(slug, `“${text}”`)); return box; };
  const onward = () => (at === ROUND - 1 ? button('결과 보기', 'solid', 'set-next', 'check') : button('다음 문제', 'solid', 'set-next'));
  const tell = (ok, ...rest) => { lead.classList.add('is-told'); spans(lead, ok ? '맞혔어요!' : '아쉬워요!', ...rest); };
  // 화면이 낮으면 「다음 문제」가 보일 만큼만 올린다. 「맞혔어요!」는 머리글 아래에 남긴다
  const lift = () => { const GAP = 16, need = $('[data-act=set-next]', end).getBoundingClientRect().bottom + GAP - innerHeight, room = lead.getBoundingClientRect().top - $('.top').offsetHeight - GAP; if (Math.min(need, room) > 0) scrollBy({ top: Math.min(need, room), behavior: calm ? 'auto' : 'smooth' }); };
  // 첫 문제의 정답 아래: 수풀에 숨은 드라마와 언덕에 나온 드라마
  const factBox = () => { const box = make('section', '', 'pick-fact'); box.append(make('h2', `역대 시청률 1~${fact.total}위 드라마 중 ${fact.hidden.length}편이 그랬어요`), make('p', '수풀 속 TV를 누르면 제목을 알려 줘요', 'hunt-tip'), Hunt.scene(fact.seen, fact.hidden), acts(button('어떤 드라마인지 보기', 'plain', 'set-fact'), button('AI에게 물을 말 복사', 'plain', 'set-words', 'talk'))); return box; };
  const choose = async (name) => {
    const s = now(), mine = ++run, answer = answerOf(s), ok = name === answer, cards = $$('.pick', trio), late = (b) => (b.dataset.name === answer ? 1 : 0); turn('told'); trio.classList.add('is-busy'); trio.classList.toggle('is-missed', !ok); cards.forEach((b) => b.classList.toggle('is-mine', b.dataset.name === name)); hits[at] = ok; note(s, ok); keep();
    await wait(0); if (mine !== run) return; mark(); // 고른 표시를 먼저 보여 준다
    const aisOf = (b) => s.names.find(([n]) => n === b.dataset.name)[1]; cards.forEach((b) => lay(b, aisOf(b))); end.classList.add('is-wait');
    end.replaceChildren(askedLine(s), acts(onward(), button(s.asks.length > 1 ? `질문 ${s.asks.length}개 모두 보기` : '질문 자세히 보기', 'plain', 'set-asks', 'talk')));
    for (const b of [...cards].sort((x, y) => late(x) - late(y))) { open(b, aisOf(b)); await wait(STEP_MS); if (mine !== run) return; }
    [trio, end].forEach((x) => x.classList.remove('is-busy', 'is-wait')); tell(ok, line(make('b', answer), `${tail(answer, iga)} AI\u00a0추천에 한 번도 안 나왔어요`)); if (s === first) end.after(factBox()); lift(); if (ok) { Life.act($('.is-in .pick-art', trio), null); Life.party(); }
  };

  // ── 점수판 ──
  const side = (who, num, cls) => { const d = make('div', '', `score-side ${cls}`); d.append(make('span', who), make('b', num)); return d; };
  const verdict = (n) => (rival === null ? [n ? `다섯 문제 중 ${n}문제를 맞혔어요!` : '꾀꼬리가 꼭꼭 숨었네요', '친구는 몇 문제나 맞힐까요?'] : [n > rival ? '친구를 이겼어요!' : n === rival ? '친구와 비겼어요!' : '친구가 이겼어요!', '같은 다섯 문제로 겨뤘어요']);
  const finish = () => {
    const n = points(), box = make('div', '', 'end'), score = make('div', '', 'score'), bird = make('i', '', 'score-nut'), names = make('ul', '', 'score-list'), tries = all.filter(solved); clear(); page.classList.remove('is-first'); turn('end'); bird.dataset.nut = '';
    score.append(bird, side('나', String(n), 'is-me'), make('i', '대', 'score-vs'), side('친구', rival === null ? '?' : String(rival), rival === null ? 'is-empty' : ''));
    names.append(...list.map((s, i) => { const li = make('li'), b = button(answerOf(s), `score-name ${hits[i] ? 'is-hit' : 'is-miss'}`, 'set-look'), nut = make('i'); nut.dataset.thing = '도토리'; b.dataset.at = i; b.prepend(nut); b.setAttribute('aria-label', `${b.textContent}, ${hits[i] ? '맞힘' : '틀림'}. 자세히 보기`); li.append(b); return li; }));
    box.append(spans(make('p', '', 'end-title'), ...verdict(n)), score, acts(button(rival === null ? '친구와 겨루기' : '내 점수 알려 주기', 'solid', 'set-send', 'share'), button('한 판 더', 'plain', 'set-more', 'undo')), make('p', '한 번도 추천에 안 나온 이름들이에요. 누르면 물어본 질문을 볼 수 있어요', 'score-note'), names, spans(make('p', '', 'pick-score'), `지금까지 ${all.length}문제 중 ${tries.length}문제를 풀어 ${tries.filter((s) => done[s.id]).length}문제를 맞혔어요.`, '답변은 매주 새로 들어와요. 푼 문제의 정답이 추천되면 다음에 왔을 때 알려 드려요.'));
    board.replaceChildren(box); fill(box); $('.end-title').tabIndex = -1; if (n > ROUND / 2) Life.party();
  };
  const step = (change, focus) => { Life.shift(change); top(); $(focus).focus({ preventScroll: true }); };
  const next = () => { if (at === ROUND - 1) { step(finish, '.end-title'); return; } at += 1; if (rival === null) from.hidden = true; step(draw, '[data-set-lead]'); };
  const begin = (given) => { list = deal(given); hits = []; rival = null; at = 0; keep(); }, more = () => { from.hidden = true; begin([]); step(draw, '[data-set-lead]'); };
  const look = (i) => PickSheet.detail(list[i], answerOf(list[i])), factSheet = () => { const d = $('.fact-sheet'); d.showModal(); d.scrollTop = 0; };

  // 같은 다섯 문제와 내 점수를 주소에 담아 보낸다. 서버에는 아무것도 남기지 않는다
  const send = async () => {
    const n = points(), url = new URL('./', location.href), text = rival === null ? `${SIX}이 한 번도 추천하지 않은 이름 맞히기, 다섯 문제 중 ${n}문제를 맞혔어요. 같은 문제로 겨뤄 봐요!` : `같은 다섯 문제를 풀어 ${n}문제를 맞혔어요. ${n > rival ? '제가 이겼어요!' : n === rival ? '우리 비겼어요!' : '이번엔 졌어요!'}`; url.search = `?r=${list.map((s) => s.id).join('.')}&p=${n}`;
    await PickSheet.pass(text, url.href, '문제와 점수를');
  };

  // ── 시작: 친구가 보낸 다섯 문제, 풀던 판, 처음 온 사람의 국민 드라마 문제, 안 푼 문제 차례로 본다 ──
  const received = (q) => {
    const ids = (q.get('r') ?? q.get('set') ?? '').split('.'), found = ids.map((id) => all.find((s) => s.id === id)), whole = found.every(Boolean) && new Set(found).size === ids.length, five = q.has('r') && whole && ids.length === ROUND, score = /^[0-5]$/.test(q.get('p') ?? '') ? Number(q.get('p')) : null;
    from.hidden = false; history.replaceState(history.state, '', location.pathname);
    if (five) { list = found; hits = []; rival = score; keep(); from.textContent = score === null ? '친구가 보낸 다섯 문제예요' : `친구가 겨루기를 신청했어요. 친구 점수는 ${score}점`; return; }
    begin(q.has('set') && whole && ids.length === 1 ? found : []); from.textContent = q.has('set') && whole ? '친구가 보낸 문제예요' : '받은 문제는 새 답변에서 정답이 바뀌었어요. 새 문제를 풀어 보세요';
  };
  const resume = () => {
    const kept = read(session, NOW), found = Array.isArray(kept?.ids) && Array.isArray(kept.hits) ? kept.ids.map((id) => all.find((s) => s.id === id)) : []; if (found.length !== ROUND || !found.every(Boolean) || kept.hits.length > ROUND) return false;
    if (kept.hits.length === ROUND && performance.getEntriesByType('navigation')[0]?.type === 'navigate') return false; // 끝낸 판은 새로 고치거나 뒤로 왔을 때만 다시 보인다
    list = found; hits = kept.hits.map(Boolean); rival = Number.isInteger(kept.rival) ? kept.rival : null; at = Math.min(hits.length, ROUND - 1); if (rival !== null) { from.textContent = `친구가 겨루기를 신청했어요. 친구 점수는 ${rival}점`; from.hidden = false; } return true;
  };
  {
    // 쪽에 적혀 있는 첫 문제는 숨겨 두었다가 낼 문제를 정한 다음 보인다. 스크립트가 늦어 이미 보였으면(누군가 고르고 있을 수 있으므로) 그 문제부터 낸다
    const q = new URLSearchParams(location.search), shown = getComputedStyle(trio).visibility === 'visible'; page.classList.add('is-dealt');
    if (q.has('r') || q.has('set')) received(q); else if (!resume()) begin(shown || !solved(first) ? [first] : []);
    lead.tabIndex = -1; if (hits.length === ROUND) finish(); else if (shown && list[at] === first) { page.classList.add('is-first'); mark(); } else draw();
  }

  // 전에 푼 문제의 정답이 새 답변에서 추천되었으면 제목 위에서 한 번 알려 준다. 누르면 AI 가 뭐라고 했는지 본다
  {
    const TOLD = 'kko-told', told = read(local, TOLD) ?? {}, x = (window.PICKS.out ?? []).find((o) => Object.hasOwn(done, o.id) && told[o.name] !== o.on);
    if (x && from.hidden) { const b = make('button', '', 'from-go'); b.type = 'button'; b.dataset.pick = x.name; b.append(`지난번 정답 ${x.name}, AI ${x.spots}곳에 들켰어요!`); from.replaceChildren(b); from.hidden = false; told[x.name] = x.on; write(local, TOLD, told); }
  }

  const DO = { 'set-next': next, 'set-more': more, 'set-send': send, 'set-fact': factSheet, 'set-words': PickSheet.words, 'set-pass': PickSheet.passFact, 'set-asks': () => PickSheet.questions(now()), 'set-again': PickSheet.again, 'set-look': (b) => look(Number(b.dataset.at)) };
  document.addEventListener('click', (e) => {
    const near = (s) => e.target.closest(s), card = near('.pick'), b = near('[data-act]');
    if (card) { if (page.dataset.turn === 'ask') choose(card.dataset.name); else if (!trio.classList.contains('is-busy')) PickSheet.detail(now(), card.dataset.name); return; }
    if (b && Object.hasOwn(DO, b.dataset.act)) { DO[b.dataset.act](b); return; }
    if (near('[data-pick]') && !near('.trend')) { location.href = seekAt(near('[data-pick]').dataset.pick); return; } // 실시간 현황 창은 trend.js 가 맡는다
    if (near('[data-do=close]') || e.target.matches('dialog')) { near('dialog').close(); return; }
    if (near('[data-home]')) { e.preventDefault(); if (page.dataset.turn === 'end') more(); else top(); }
  });
  $('.fact-sheet').addEventListener('close', () => page.append($('.toast')));
  // 아래 드라마 구역의 장면은 가까이 내려왔을 때 그려 두고, 화면에 들어오면 TV 가 올라온다. 휴대폰에서는 이 구역이 없으므로 그리지 않는다
  { const spot = $('[data-hunt]'), once = (does, options) => { const o = new IntersectionObserver(([x]) => { if (x.isIntersecting) { o.disconnect(); does(); } }, options); o.observe(spot); }; once(() => spot.append(Hunt.scene(fact.seen, fact.hidden)), { rootMargin: '600px' }); once(() => spot.classList.add('is-seen'), { threshold: .12 }); }
  window.Early.done();
})();
