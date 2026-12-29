// 숨은 이름 맞히기: 친구가 보낸 링크면 그 이름을, 그냥 열면 오늘의 문제를 낸다. 들킨 정도와 AI 가 한 말에서 이름만 가려 힌트로 보인다
(() => {
  const { make, paint, icon, fill } = window.Art, { ORDER, aiName, saysOf, askedAt, pet, sizeOf, lettersText, batchim, ieyo } = window.Cards, { Db, Life, Sound, KINDS } = window, { seal, open, mask, lettersOf, HIDE } = window.Secret;
  const { page, $, calm, toast, again, button } = window.Shell, box = $('.quiz-box');
  const WAIT_MS = 4000, PARTY_MS = 350, MANY = 8, STEPS = 2; // 결과를 기다리는 시간, 맞힌 뒤 모두 뛰기까지, 글자 칸을 줄이는 글자 수, 꾀꼬리가 나오는 걸음 수
  const DAY_MS = 86400000, SEOUL_MS = 9 * 3600000, STRIDE = 7; // 오늘의 문제는 한국 시각 0시에 바뀐다. 하루에 이만큼씩 건너뛰어, 더 푼 문제가 다음 날 바로 나오지 않게 한다
  const NEAR = 0.17; // 한글과 영문이 이만큼 비슷하게 읽히면 같은 이름으로 본다(노션과 Notion이 0.16)
  const CHO = [...'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'], GA = 0xac00, isKo = (s) => /[가-힣]/.test(s);
  const chosung = (c) => (isKo(c) ? CHO[Math.floor((c.charCodeAt(0) - GA) / 588)] : '');

  const go = (text, cls, href, art) => { const a = make('a', '', cls); a.href = href; if (art) { const i = make('i'); paint(i, icon(art)); a.append(i); } a.append(text); return a; };
  const head = (title, lead) => [make('h1', title, 'quiz-title'), make('p', lead, 'quiz-lead')];
  const put = (...list) => { box.replaceChildren(...list.filter(Boolean)); fill(box); };
  const focus = () => { const h = $('h1', box); h.tabIndex = -1; h.focus({ preventScroll: true }); };

  const lost = () => { page.dataset.play = 'lost'; put(...head('숨긴 이름을 찾지 못했어요', '링크가 잘린 것 같아요. 친구에게 다시 보내 달라고 해 주세요.'), (() => { const row = make('div', '', 'acts'); row.append(go('이름 찾으러 가기', 'solid', './', 'search')); return row; })()); };

  // ── 며칠을 잇달아 맞혔는지. 이 기기에만 적고, 저장소를 못 쓰면 세지 않는다 ──
  const KEEP = 'kko-days', today = () => Math.floor((Date.now() + SEOUL_MS) / DAY_MS);
  // 자정 전에 연 문제를 자정 뒤에 맞히면 문제를 연 날로 센다
  const countDay = (day) => {
    let last = null; try { last = JSON.parse(localStorage.getItem(KEEP)); } catch { /* 망가진 값은 처음부터 */ }
    if (last?.day > day) return 0; const run = last?.day === day ? last.run : last?.day === day - 1 ? last.run + 1 : 1; try { localStorage.setItem(KEEP, JSON.stringify({ day, run })); } catch { return 0; } return Number.isInteger(run) ? run : 1;
  };

  // daily: 오늘의 문제면 몇 번째 문제인지(0부터), 친구가 낸 문제면 없음
  const play = ({ name, tip, sense, notMine }, d, daily, day) => {
    const size = sizeOf(d ?? { name }), chars = [...name.normalize('NFC')], isLetter = (c) => lettersOf(c).length > 0, all = chars.filter(isLetter);
    const says = d ? [...saysOf(d)].sort((a, b) => b.line.join('').length - a.line.join('').length) : [], answers = [name, d?.name, ...says.map((s) => s.line[1])].filter(Boolean);
    const opened = new Set(), first = 0; let hint = 0, voices = 1, cho = false, tries = 0, sure = false, state = 'play';
    // 다른 AI 가 한 말이 있으면 그것부터, 그다음은 글자. 한글 이름은 초성부터, 영문이나 숫자 이름은 첫 글자부터 알려 준다. 한 글자 이름의 첫 글자는 정답이라 빼 둔다
    const HINTS = [...says.slice(1).map((s, i) => ['다른 AI 말도 듣기', `AI ${i + 2}곳의 말을 듣고`, () => { voices += 1; const s = says[voices - 1]; hear.textContent = `${aiName(s.ai) ?? 'AI'}: ${mask([name, ...answers], s.line.join('')).replace(new RegExp(`${HIDE}+`, 'g'), '빈칸')}`; const old = $('.answers', box); old.replaceWith(clue()); fill(box); }]), isKo(name) && ['초성 보기', '초성을 보고', () => { cho = true; hear.textContent = `초성은 ${all.map((c) => chosung(c) || c).join(', ')}`; }], all.length > 1 && ['첫 글자 보기', '첫 글자를 보고', () => { opened.add(first); hear.textContent = `첫 글자는 ${all[first]}`; }, () => opened.has(first)]].filter(Boolean);

    const hear = make('p', '', 'only-read'); hear.setAttribute('role', 'status'); // 힌트로 새로 보인 것을 화면 읽기에 들려준다
    // ── 글자 칸. 낱말 중간에서 줄이 바뀌지 않게 낱말마다 묶는다 ──
    const tiles = make('div', '', `tiles${all.length > MANY ? ' is-many' : ''}`); tiles.setAttribute('role', 'img');
    const shown = (c, i) => (state !== 'play' || opened.has(i) ? c : cho && chosung(c));
    const drawTiles = () => {
      let at = -1; tiles.replaceChildren(...name.normalize('NFC').split(/\s+/).map((word) => { const w = make('span', '', 'tile-word'); w.append(...[...word].map((c) => {
        if (!isLetter(c)) return make('i', c);
        at += 1; const text = shown(c, at), t = make('span', text || '?', `tile${text === c ? ' is-open' : text ? ' is-cho' : ''}`); t.style.setProperty('--i', at); return t;
      })); return w; }));
      tiles.setAttribute('aria-label', state === 'play' ? `${size}: ${all.map((c, i) => shown(c, i) || '모름').join(', ')}` : name);
    };

    // ── AI 가 한 말에서 이름만 가린 힌트. 끝나면 이름을 보여 준다 ──
    const clue = () => {
      if (!says.length) return null; const ul = make('ul', '', 'answers'), ends = state !== 'play';
      ul.append(...says.slice(0, voices).map((s) => {
        const li = make('li'), say = make('div'), p = make('p'), parts = ends ? s.line : mask([name, ...answers], s.line.join('')).split(new RegExp(`(${HIDE}+)`));
        p.append(...parts.map((t, i) => (i % 2 ? make('mark', t) : t))); say.append(make('b', aiName(s.ai) ?? 'AI'), p); li.append(...(aiName(s.ai) ? [pet(s.ai)] : []), say); return li;
      })); return ul;
    };
    const tipLine = () => { if (!tip) return null; const p = make('p', '', 'quiz-tip'); p.append(make('b', '친구가 준 힌트'), ' ', make('span', tip)); return p; };
    const known = d ? (d.spots ? `AI ${d.spots}곳에 들킨` : `AI ${ORDER.length}곳도 못 찾은`) : '친구만 아는';

    const share = async () => {
      const how = state === 'give' ? '못 맞혔어요. 대신 맞혀 주세요!' : `${hint ? HINTS[hint - 1][1] : tries ? `${tries + 1}번 만에` : '한 번에'} 맞혔어요!`, what = { text: `${daily === undefined ? '친구가 숨긴' : '오늘의 문제,'} ${size}, ${how}`, url: daily === undefined ? location.href : `${location.href.split('#')[0]}#${seal({ name })}` }; // 오늘의 문제도 내일은 바뀌므로 이 이름을 담은 링크를 보낸다
      if (navigator.share) { try { await navigator.share(what); return; } catch (e) { if (e.name === 'AbortError') return; } } // 공유 창을 못 여는 브라우저는 복사로 넘어간다
      try { await navigator.clipboard.writeText(`${what.text}\n${what.url}`); toast('결과와 링크를 복사했어요. 원하는 곳에 붙여넣으세요'); } catch { toast('복사하지 못했어요. 주소창의 링크를 보내 주세요'); }
    };
    const after = (how) => {
      if (!d) return null; const p = make('p', '', 'quiz-after'), days = daily === 0 && how === 'right' ? countDay(day) : 0, link = askedAt(d);
      p.append(make('span', `${known} 이름이에요`), ' ', ...(daily === 0 ? [make('span', day < today() ? '그사이 새 문제가 나왔어요' : days > 1 ? `${days}일 연속으로 맞혔어요. 내일도 새 문제가 나와요` : '내일은 새 문제가 나와요')] : []), ...(link ? [link] : [])); return p;
    };
    const finish = (how) => {
      state = how; page.dataset.play = how; drawTiles();
      const row = make('div', '', 'acts'), tell = button(how === 'right' ? '맞혔다고 알리기' : '다른 친구에게 묻기', 'plain', 'tell', 'share'), more = make('p', '', 'quiz-more');
      const own = daily === undefined ? go('나도 이름 숨기기', 'solid', 'find?hide') : button('한 문제 더 풀기', 'solid', 'next', 'search'); if (daily !== undefined) { own.onclick = () => ask(daily + 1); more.append(go('친구에게 문제 내기', 'link', 'find?hide')); }
      tell.onclick = share; row.append(own, tell); if (daily !== undefined) more.append(go('꾀꼬리 소식 보기', 'link', 'news')); more.append(go('AI 6곳에서 찾은 결과 보기', 'link', `find#${encodeURIComponent(name)}${sense ? `&in=${encodeURIComponent(sense)}` : ''}${notMine ? '&not' : ''}`));
      put(...head(how === 'right' ? '찾았다!' : '못 찾겠다 꾀꼬리!', how === 'right' ? `${name}, 정답이에요` : `정답은 ${ieyo(name)}`), clue(), tiles, after(how), row, more); focus();
      scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' }); if (how === 'right') setTimeout(Life.party, PARTY_MS);
    };

    // ── 적는 칸 ──
    const form = make('form', '', 'ask'), field = make('div', '', 'field'), input = make('input'), send = make('button', '맞히기'), note = make('p', '', 'hint'), aid = make('div', '', 'aid');
    form.noValidate = true; form.method = 'dialog'; input.autocomplete = 'off'; input.enterKeyHint = 'done'; input.placeholder = lettersText(all.length); input.setAttribute('aria-label', '정답'); note.setAttribute('role', 'status'); field.append(input, send); form.append(field, note);
    const say = (text) => { note.textContent = text; again(form, 'nudge'); };
    // 소리 나는 대로 적은 것도 맞은 것으로 본다(노션과 Notion)
    const right = (v) => answers.some((x) => Db.same(v, x) || (isKo(v) !== isKo(x) && (isKo(v) ? Sound.apart(v, x) : Sound.apart(x, v)) <= NEAR));
    let asking = false; form.addEventListener('submit', async (e) => {
      e.preventDefault(); const v = input.value.trim().normalize('NFC'); sure = false; if (!v) { say('떠오르는 이름을 적어 주세요'); input.focus(); return; }
      if (right(v)) { input.blur(); finish('right'); return; }
      // 답에 적힌 것과 다른 이름(남산타워와 N서울타워)도 맞은 것으로 본다. 물어보지 못하면 글자로만 견준다
      if (asking) return; asking = true; const other = d ? (await Db.look(v).catch(() => null))?.aka : ''; asking = false; if (state !== 'play' || !input.isConnected) return;
      if (other && right(other)) { input.blur(); finish('right'); return; }
      tries += 1; const mine = lettersOf(v).map((c) => c.toLowerCase()), hit = mine.length === all.length ? all.map((c, i) => i).filter((i) => lettersOf(all[i])[0].toLowerCase() === mine[i]) : [], fresh = hit.filter((i) => !opened.has(i));
      hit.forEach((i) => opened.add(i)); if (fresh.length) { drawTiles(); drawAid(); }
      say(mine.length !== all.length ? `${lettersText(all.length)} 이름이에요. 다시 맞혀 보세요` : fresh.length ? `아쉬워요! ${lettersText(hit.length)}가 맞았어요` : `‘${v}’${batchim(v) ? '은' : '는'} 아니에요. 다시 맞혀 보세요`); input.select();
    });
    const drawAid = () => {
      while (HINTS[hint]?.[3]?.()) HINTS.splice(hint, 1); // 맞힌 글자를 힌트로 또 주지 않는다
      const next = HINTS[hint], give = button('정답 보기', 'plain', 'give'); give.onclick = () => { if (sure) { finish('give'); return; } sure = true; say('한 번 더 누르면 정답이 보여요'); };
      if (!next) { aid.replaceChildren(give); return; }
      const more = button(next[0], 'plain', 'hint'); more.onclick = () => { hint += 1; next[2]?.(); sure = false; note.textContent = ''; page.dataset.hints = Math.min(hint, STEPS); drawTiles(); drawAid(); $('button', aid).focus({ preventScroll: true }); };
      aid.replaceChildren(more, give);
    };
    page.dataset.play = 'play'; page.dataset.hints = 0; drawTiles(); drawAid();
    put(...head(daily === undefined ? '친구가 숨긴 이름을 맞혀 보세요' : daily ? '한 문제 더 맞혀 보세요' : '오늘의 문제, 맞혀 보세요', `${known} ${ieyo(size)}`), tipLine(), clue(), tiles, form, aid, hear);
  };

  // ── 오늘의 문제: 이어 찾기에 권하는 이름(kinds.js) 가운데 AI 가 추천하며 한 말이 있는 것으로 낸다. 안 들킨 이름(quiet)은 낼 수 없어서 미리 뺀다. 종류가 번갈아 나오게 섞어 둔다 ──
  const lists = Object.values(KINDS).map((k) => k.names.filter((n) => !k.quiet?.includes(n))), POOL = lists.flatMap((l, i) => l.map((n, j) => [j * lists.length + i, n])).sort((a, b) => a[0] - b[0]).map(([, n]) => n), used = new Set();
  let turn = 0; // 링크를 바꾸거나 다른 문제로 넘어가면 앞서 물어본 답이 늦게 와도 그리지 않는다
  const ask = async (nth = 0) => {
    const mine = ++turn, day = today(); page.dataset.play = 'wait'; box.setAttribute('aria-busy', 'true'); let cut = false; // cut: 못 받아서 그만둔 것인지, 낼 문제를 다 낸 것인지
    for (let i = 0; i < POOL.length; i++) {
      const name = POOL[(day * STRIDE + nth + i) % POOL.length]; if (used.has(name)) continue; used.add(name);
      let d; try { d = await Db.look(name); } catch { cut = true; break; } if (mine !== turn) return;
      if (d?.spots && d.sure !== false && saysOf(d).some((s) => isKo(s.line.join('')))) { box.removeAttribute('aria-busy'); play({ name, tip: '' }, d, nth, day); if (nth) { focus(); scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' }); } return; }
    }
    if (mine !== turn) return; box.removeAttribute('aria-busy'); used.clear(); page.dataset.play = 'lost'; const row = make('div', '', 'acts'), b = button(cut ? '다시 가져오기' : '처음부터 다시 풀기', 'solid', 'retry', 'undo'); b.onclick = () => ask(nth); row.append(b, go('친구에게 문제 내기', 'plain', './?hide'));
    put(...(cut ? head('문제를 가져오지 못했어요', '인터넷을 확인하고 다시 눌러 주세요.') : head('준비한 문제를 모두 풀었어요', '이번에는 친구에게 문제를 내 볼까요?')), row);
  };

  // 찾은 결과가 늦거나 못 받으면 글자 수만으로 맞힌다
  const start = async () => {
    if (!location.hash) { ask(); return; }
    const mine = ++turn, it = open(location.hash.slice(1)); if (!it) { lost(); return; }
    const found = await Promise.race([Db.look(it.name, it.sense).catch(() => null), new Promise((r) => { setTimeout(r, WAIT_MS, null); })]);
    if (mine !== turn) return; box.removeAttribute('aria-busy'); play(it, found?.sure === false && it.notMine ? { ...found, name: it.name, spots: 0, kind: null, says: [], line: null } : found);
  };
  start(); addEventListener('hashchange', start);
})();
