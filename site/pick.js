// 첫 화면의 문제. 누구나 아는 이름 셋 가운데 AI 6곳이 한 번도 추천하지 않은 하나를 고른다. 고른 뒤에는 이름마다 AI 가 뭐라고 했는지, 실제로 어떤 질문을 했는지 볼 수 있다
// 문제는 picks.js 에 있고 새 답을 넣을 때마다 scripts/picks.mjs 가 다시 만든다. 낼 때는 무작위로 고른다. 맨 앞 문제는 스크립트가 없을 때를 위해 index.html 에도 적혀 있다
window.Pick = (() => {
  const { make, animal, fill, paint } = window.Art, { page, $, $$, calm, toast, button } = window.Shell, { ORDER, eun, iga, batchim, toQuestion, caught, count, dateText } = window.Cards, { Db, Life, KINDS } = window, { sets, questions: texts, until, asked } = window.PICKS;
  const STEP_MS = calm ? 150 : 560, KEEP = 'kko-picks', SIX = 'AI 여섯'; // 이름마다 결과를 여는 간격, 푼 문제를 적어 두는 곳
  const lead = $('[data-set-lead]'), trio = $('[data-set-trio]'), end = $('.trio-end'), form = $('.p-home .ask'), box = $('input', form), label = $('label', form), go = $('[type=submit]', form), LABEL = label.textContent;
  const hiddenOf = (s) => s.names.find(([, ais]) => !ais)[0], short = (s) => s.short ?? s.word, ro = (s) => s + (batchim(s) && (s.charCodeAt(s.length - 1) - 0xac00) % 28 !== 8 ? '으로' : '로'); // ㄹ 받침 뒤에는 「로」
  const wait = (ms) => new Promise((r) => { setTimeout(r, ms); }), acts = (...l) => { const d = make('div', '', 'acts'); d.append(...l); return d; }, spans = (p, ...l) => { p.replaceChildren(...l.flatMap((t) => [t.nodeType ? t : make('span', t), ' '])); return p; }, line = (...l) => { const x = make('span'); x.append(...l); return x; }, tail = (s, f) => f(s).slice(s.length); // tail: 이름 뒤에 붙는 조사만

  // 푼 문제와 맞혔는지만 이 기기에 적는다. 저장소를 못 쓰면 이 쪽을 닫을 때까지만 기억한다
  let done = {}; try { const kept = JSON.parse(localStorage.getItem(KEEP)); if (kept && typeof kept === 'object') done = kept; } catch { /* 망가진 값은 없는 것으로 */ }
  const solved = (s) => Object.hasOwn(done, s.id), note = (s, ok) => { if (solved(s)) return; done[s.id] = ok ? 1 : 0; try { localStorage.setItem(KEEP, JSON.stringify(done)); } catch { /* 못 적으면 기억만 */ } };
  // 안 푼 문제 가운데 아무거나 낸다. 다 풀었으면 지금 것만 빼고 아무거나. 이름 셋의 자리도 낼 때마다 섞는다
  const nextOf = (from) => { const rest = [...sets.keys()].filter((i) => i !== from), fresh = rest.filter((i) => !solved(sets[i])), pool = fresh.length ? fresh : rest; return pool[Math.floor(Math.random() * pool.length)]; };
  const mix = (list) => list.map((x) => [Math.random(), x]).sort(([a], [b]) => a - b).map(([, x]) => x);

  let at = 0, run = 0; // 지금 문제, 결과를 여는 도중에 다른 문제로 넘어갔는지
  const turn = (to) => { page.dataset.turn = to; }, now = () => sets[at]; // ask: 고르기 전, told: 고른 뒤, free: 이름을 직접 적기
  const pick = (name, art) => { const b = make('button', '', 'pick'), pic = make('i', '', 'pick-art'), bush = make('i', '', 'pick-bush'); b.type = 'button'; b.dataset.name = name; pic.dataset.thing = art; bush.dataset.prop = 'shrub'; [pic, bush].forEach((x) => x.setAttribute('aria-hidden', 'true')); b.append(pic, bush, make('b', name)); return b; };
  const draw = () => { const s = now(); run += 1; turn('ask'); trio.classList.remove('is-busy'); end.classList.remove('is-wait'); end.replaceChildren(); lead.classList.remove('is-told'); spans(lead, line(`${SIX}이 한 번도 추천하지 않은 `, make('mark', s.word), `${tail(s.word, eun)}?`), '셋 중에서 골라 보세요'); trio.replaceChildren(...mix(s.names).map(([n]) => pick(n, s.art))); fill(trio); };

  // 여섯 자리: 추천한 AI 자리에는 그 동물이, 추천하지 않은 자리에는 수풀이 남는다
  const tally = (ais) => { const row = make('span', '', 'tally'); row.setAttribute('aria-hidden', 'true'); row.append(...ORDER.map((k, i) => { const c = make('i'); if (ais.includes(i)) paint(c, animal(k)); else c.dataset.prop = 'shrub'; return c; })); fill(row); return row; };
  const sumOf = (ais) => (ais ? `AI ${ais.length}곳이 추천` : '추천한 AI 없음');
  const lay = (b, ais) => { b.classList.add('is-wait'); b.append(tally(ais), make('span', sumOf(ais), 'pick-sum'), make('span', '자세히 보기', 'pick-more')); }; // 자리부터 잡아 두면 하나씩 열 때 아래가 밀리지 않는다
  const open = (b, ais) => { b.classList.remove('is-wait'); b.classList.add(ais ? 'is-out' : 'is-in'); b.setAttribute('aria-label', `${b.dataset.name}, ${sumOf(ais)}. 자세히 보기`); };
  const askedLine = (s) => { const box = make('div', '', 'pick-asked'), [slug, text] = texts[s.asks[0][0]], n = s.asks.length; box.append(make('p', n > 1 ? `${SIX}에게 ${s.word} 질문 ${n}개를 했어요` : `${SIX}에게 이렇게 물었어요`), toQuestion(slug, `“${text}”`), button(n > 1 ? `질문 ${n}개 모두 보기` : '물어본 질문 자세히 보기', 'plain', 'set-asks', 'talk')); return box; };
  const scoreLine = () => { const all = sets.filter(solved), right = all.filter((s) => done[s.id]).length; return make('p', all.length === sets.length ? `${sets.length}문제를 모두 풀었어요. 그중 ${right}문제를 맞혔어요` : `${sets.length}문제 중 ${all.length}문제를 풀어 ${right}문제를 맞혔어요`, 'pick-score'); };
  const choose = async (name) => {
    const s = now(), mine = ++run, answer = hiddenOf(s), ok = name === answer, all = $$('.pick', trio), aisOf = (b) => s.names.find(([n]) => n === b.dataset.name)[1], late = (b) => (b.dataset.name === answer ? 1 : 0); turn('told'); trio.classList.add('is-busy'); all.forEach((b) => b.classList.toggle('is-mine', b.dataset.name === name));
    await wait(0); if (mine !== run) return; // 고른 표시를 먼저 보여 준다
    note(s, ok); all.forEach((b) => lay(b, aisOf(b))); end.classList.add('is-wait');
    end.replaceChildren(askedLine(s), acts(button(`내가 아는 ${ro(short(s))} 이겨 보기`, 'solid', 'set-mine', 'hide'), button('한 문제 더', 'plain', 'set-next', 'undo'), button('친구에게 보내기', 'plain', 'set-send', 'share')), scoreLine());
    for (const b of [...all].sort((x, y) => late(x) - late(y))) { open(b, aisOf(b)); await wait(STEP_MS); if (mine !== run) return; }
    [trio, end].forEach((x) => x.classList.remove('is-busy', 'is-wait')); lead.classList.add('is-told'); spans(lead, ok ? '맞혔어요!' : '아쉬워요!', line(make('b', answer), `${tail(answer, iga)} AI\u00a0추천에 한 번도 안 나왔어요`)); if (ok) Life.party();
  };

  // ── 자세히 보기 창 ──
  const sheet = make('dialog', '', 'sheet pick-sheet'), body = make('div', '', 'pick-body'), title = make('h2'); { const shut = make('button', '', 'sheet-close'), x = make('i'); shut.type = 'button'; shut.dataset.do = 'close'; shut.setAttribute('aria-label', '닫기'); x.dataset.icon = 'close'; shut.append(x); title.id = 'pick-title'; title.tabIndex = -1; title.autofocus = true; sheet.setAttribute('aria-labelledby', title.id); sheet.append(shut, title, body); fill(sheet); page.append(sheet); }
  sheet.addEventListener('close', () => { page.append($('.toast')); body.replaceChildren(); });
  const show = (text, ...list) => { title.textContent = text; body.replaceChildren(...list); if (!sheet.open) sheet.showModal(); sheet.scrollTop = 0; };
  const asksList = (s, rows) => { const ul = make('ul', '', 'pick-asks'); ul.append(...rows.map(([at, ...spots]) => { const [slug, text] = texts[at], li = make('li'), hits = make('p', '', 'pick-hits'), hit = s.names.flatMap(([n], i) => { const x = line(`${n} `, make('b', `${spots[i]}곳`)); return spots[i] ? [x, ' '] : []; }); hits.append(...(hit.length ? hit : ['셋 다 추천에 없었어요'])); li.append(toQuestion(slug, text), hits); return li; })); return ul; };
  const pageLink = (s) => { if (!KINDS[s.kind]) return ''; const { page: to, menu } = KINDS[s.kind], a = make('a', `${menu ?? s.kind} 질문 전체 보기`, 'link pick-all'); a.href = to; return a; }; // 강아지, 식물처럼 따로 쪽이 없는 종류도 있다
  const when = (s) => `${dateText(until)}까지${s.weeks > 1 ? ` ${s.weeks}주 동안` : ''}`, never = (s) => `${eun(hiddenOf(s))} 다른 질문까지 모두 ${count(asked)}개의 답변에도 안 나왔어요.`;
  const questions = () => { const s = now(); show(`${s.word}, 이렇게 물었어요`, spans(make('p', '', 'pick-note'), `${SIX}에게 똑같이 물었어요.`, '질문을 누르면 GenRank.com에서 답변을 볼 수 있어요.'), asksList(s, s.asks), ...(s.more.length ? [make('h3', '다른 질문에서도 나왔어요'), asksList(s, s.more)] : []), make('p', never(s), 'pick-note'), make('p', `${when(s)} 모은 답변이에요.`, 'pick-note is-quiet'), pageLink(s)); };
  const looks = new Map(), LOST = '답변을 불러오지 못했어요. 인터넷을 확인하고 다시 눌러 주세요'; let seen = ''; // 한 번 본 결과는 다시 묻지 않는다
  const detail = async (name) => {
    const s = now(), ais = s.names.find(([n]) => n === name)[1]; seen = name;
    if (!ais) { const go = button('안 들킴 증서 보기', 'solid', '', 'check'); delete go.dataset.act; go.dataset.pick = name; show(name, tally(ais), make('p', '추천한 AI가 없어요', 'pick-state'), spans(make('p', '', 'pick-note'), `${when(s)} 모은 질문 ${count(asked)}개의 답변에 한 번도 안 나왔어요.`, `그중 ${s.word} 질문은 ${s.asks.length}개였어요.`), asksList(s, s.asks), acts(go)); return; }
    const card = make('div', '', 'pick-found'), say = make('p', 'AI가 뭐라고 했는지 찾고 있어요', 'pick-note'); say.setAttribute('role', 'status'); card.append(say); show(name, tally(ais), card);
    let d, why = LOST; try { d = looks.get(name) ?? await Db.look(name); if (!d) why = '체험판에서는 AI가 한 말을 볼 수 없어요'; } catch (e) { why = e.say || LOST; }
    if (!card.isConnected) return; if (!d) { say.textContent = why; card.append(acts(button('다시 불러오기', 'plain', 'set-again', 'undo'))); return; }
    looks.set(name, d); caught(card, { ...d, kin: [], twin: undefined }); if ($('.found-also', card)) $('.found-also', card).open = true; // 이름이 같은 다른 것으로 가는 단추는 이름 찾기 결과에만 둔다
  };

  // ── 이름을 직접 적기. duel 이면 지금 문제의 종류로 이겨 보기 ──
  const free = (duel = false) => {
    const s = now(); run += 1; turn('free'); lead.classList.remove('is-told'); label.textContent = duel ? `숨길 ${short(s)} 이름` : LABEL; go.lastChild.textContent = duel ? '숨기기' : '찾아보기'; form.dataset.sense = duel ? s.kind : ''; box.dataset.hint = duel ? s.hint : ''; box.placeholder = `예: ${duel ? s.hint : Db.known[0]}`; $('.hint', form).textContent = ''; box.removeAttribute('aria-invalid');
    spans(lead, ...(duel ? [`${SIX}이 못 찾을 ${eun(short(s))}?`, '최근 추천에 한 번도 안 나온 이름을 숨기면 이겨요.'] : ['내가 좋아하는 것, AI에게도 들켰을까요?', 'AI 6곳의 최근 추천에 없으면 ‘안 들킴 증서’를 드려요.']));
  };
  const next = () => { at = nextOf(at); draw(); scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' }); }, puzzle = () => { if (solved(now())) next(); else draw(); };
  const send = async () => {
    const s = now(), url = new URL('./', location.href), text = `${SIX}이 한 번도 추천하지 않은 ${eun(s.word)}? ${s.names.map(([n]) => n).join(', ')} 중에서 골라 보세요`; url.search = `?set=${s.id}`;
    try { if (navigator.share) { await navigator.share({ text, url: url.href }); return; } } catch (e) { if (e.name === 'AbortError') return; } // 공유 창을 못 여는 브라우저는 복사로 넘어간다
    try { await navigator.clipboard.writeText(`${text}\n${url.href}`); toast('문제 링크를 복사했어요. 원하는 곳에 붙여넣으세요'); } catch { toast(`복사하지 못했어요. 이 주소를 보내 주세요: ${url.href}`); }
  };

  // 친구가 보낸 문제면 그 문제부터, 풀던 사람이면 안 푼 문제부터
  { const id = new URLSearchParams(location.search).get('set'), found = sets.findIndex((s) => s.id === id), from = $('.from'); if (id !== null) { from.textContent = found < 0 ? '받은 문제는 새 답변에서 정답이 바뀌었어요. 다른 문제를 풀어 보세요' : '친구가 보낸 문제예요'; from.hidden = false; history.replaceState(history.state, '', location.pathname + location.hash); }
    // 쪽에 적혀 있는 첫 문제는 숨겨 두었다가 고른 문제로 바꿔 보인다. 스크립트가 늦어 이미 보였으면(누군가 고르고 있을 수 있으므로) 그대로 둔다
    const shown = getComputedStyle(trio).visibility === 'visible'; page.classList.add('is-dealt'); at = found >= 0 ? found : shown && !solved(sets[0]) ? 0 : nextOf(-1); if (at || !shown) draw(); }

  return { press: (b) => { if (page.dataset.turn === 'ask') choose(b.dataset.name); else if (!trio.classList.contains('is-busy')) detail(b.dataset.name); }, free, puzzle, turn: () => page.dataset.turn,
    acts: { 'set-next': next, 'set-send': send, 'set-asks': questions, 'set-again': () => detail(seen), 'set-mine': () => { free(true); scrollTo({ top: 0 }); box.focus({ preventScroll: true }); }, free: () => { free(); box.focus({ preventScroll: true }); } } };
})();
