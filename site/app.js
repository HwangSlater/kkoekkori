// 첫 페이지의 흐름: 수풀 들추기 → 나온 이름 → 하나 더, 이름 적기 → 찾기 → 결과 → 다른 것 찾기
(() => {
  const { paint, make, leaves } = window.Art, { ORDER, crewOf, eun, eul, hid, stateText, passing, lines, count, certNo, certificate, caught, spot, whichOf, tagOf, kindName: nameOf, toQuestion } = window.Cards, { Db, Share, Trend, Life, Recall, Wiki, Rustle, KINDS } = window;
  const LONG = 12, CLIP = 20; // 제목 글씨를 줄이는 글자 수, 이름 뒤를 자르는 글자 수
  const EXAMPLES = [['books-fiction-best-general', '한국 현대 소설 추천해 줘'], ['travel-islands-best-general', '국내 섬 여행지 추천해 줘'], ['film-japanese-best-general', '잔잔하고 따뜻한 일본 영화 추천해 줘']]; // 안 나온 이름에 보기로 보여 주는 GenRank 질문
  const DOCS = 4; // 이름이 같은 위키백과 문서를 보여 줄 만큼
  const { page, $, $$, calm, toast, again, button, plain, wrong, TOO_LONG } = window.Shell;

  const SEEK_MS = calm ? 700 : 3300, AGAIN_MS = calm ? 400 : 1700; // 여섯이 한 바퀴 뒤지고 돌아오는 시간. 이어서 찾을 때는 빨리 돈다(scene.css 의 --lap)
  const HINT_MS = 3200;                // 적는 칸의 보기가 바뀌는 간격
  const RUSTLE_MS = calm ? 400 : 1500; // 수풀을 들추는 시간
  const SEEK_SAY = { panda: '여긴 없어요', cat: '수풀에도 없네요', puppy: '저쪽일까요?' }, RUSTLE_SAY = { panda: '여기도 있어요', cat: '바스락 소리가 나요', puppy: '이쪽이에요!' };
  const SEEK_LEAD = $('.p-seek .lead').textContent, RUSTLE_LEAD = 'AI 답변에 안 나온 이름을 꺼내고 있어요', NEXT_ASK = $('.next label').textContent;
  const SHOUT = ['못 찾겠다 꾀꼬리!', '어, 여기 있다!', '여기 있네!', '찾았다!'], SLIPPED = '어디 갔지?'; // SLIPPED 는 들켰다가 다시 숨은 이름
  // 못 찾은 까닭. 서버가 보낸 안내(e.say)가 있으면 그것을 보여 준다
  const LOST = '답변을 불러오지 못했어요. 인터넷을 확인하거나 잠시 후 다시 찾아보세요', why = (e, other = LOST) => e.say || other;

  paint($('.leaves'), leaves(16));
  // 제목을 글자마다 나눠, 페이지를 처음 열 때 한 번만 하나씩 앉힌다(landed 에서 끝낸다). 읽어 주는 기기에는 원래 문장이 간다
  { const h = $('h1'), text = h.textContent; h.setAttribute('aria-label', text); h.replaceChildren(...text.split(' ').flatMap((word, w, all) => { const at = all.slice(0, w).join('').length, box = make('span', '', 'word'); box.append(...[...word].map((c, i) => { const s = make('span', c); s.setAttribute('aria-hidden', 'true'); s.style.setProperty('--i', at + i); return s; })); return [box, ' ']; })); }

  // ── 흐름 ───────────────────────────────────────────────
  let turn = 0, busy = 0, now = null, last = null, own = false, half = null, shownFor = ''; // 지금 보는 결과, 앞으로 가기로 다시 볼 결과, 직접 적은 이름인지(받은 링크나 다시 연 결과는 null), 찾다가 뒤로 간 이름
  const NEAR = ['near', ...ORDER.map((_, j) => `n${j}`)], away = () => ORDER.forEach((k) => $(`.a-${k}`).classList.remove(...NEAR)); // 꾀꼬리 곁에 돋보기를 들고 온 친구를 제자리로
  const HERE = 'kko-result', NEARBY = 'kko-from'; // 결과를 볼 때 방문 기록에 남기는 표시. HERE 에서 뒤로 가면 사이트를 나가지 않고 첫 화면으로, NEARBY(이 사이트의 다른 쪽에서 온 결과)에서 뒤로 가면 그 쪽으로 간다
  const mark = () => history.state?.at, seen = () => history.state?.what, note = (at, what) => [{ at, what }, '']; // what: 그때 찾은 [이름, 종류와 지역, 「아니에요」를 눌렀는지]. 새로 고치거나 앞으로 가도 그 결과로 돌아온다
  const landed = () => $('h1').classList.remove('landing');
  const go = (state) => { if (state !== 'home') landed(); page.dataset.state = state; page.classList.remove('typing'); if (state === 'home') away(); }, move = (state) => Life.shift(() => go(state));
  const top = () => { const how = { top: 0, behavior: calm ? 'auto' : 'smooth' }; page.scrollTo(how); scrollTo(how); };
  const wait = (ms) => new Promise((r) => { setTimeout(r, ms); });
  const asking = (on) => page.classList.toggle('asking', on); // 첫 화면은 수풀 들추기로 열리고, 「이름 찾아보기」를 누르면 이름 칸으로 바뀐다
  // 찾는 장면으로 들어간다. 보던 결과가 있으면 방문 기록을 더하지 않고 바꿔 적는다
  const enter = (what, near, { name, lead, say, quick }) => {
    if (near || mark() === HERE) history.replaceState(...note(mark() === HERE ? HERE : NEARBY, what)); else history.pushState(...note(HERE, what)); page.classList.toggle('quick', quick);
    $('.seek-name').textContent = name; $('.p-seek .lead').textContent = lead; Object.entries(say).forEach(([k, t]) => { $(`.a-${k} .say`).textContent = t; }); move('seek'); top();
  };
  const acts = (...list) => { const d = make('div', '', 'acts'); d.append(...list); return d; };

  const hintOf = (name) => `예: ${name}`, TRIAL = `체험판에서는 ${Db.known.join(', ')}만 찾을 수 있어요`;

  // ── 자랑하기: 고른 결과만 다른 사람들에게 이름 그대로 올린다 ──
  const askFriend = () => { const row = make('div', '', 'acts friend'); row.append(button('친구에게 문제 내기', 'plain', 'quiz', 'hide')); return row; }; // 이름을 가린 링크를 보내 맞혀 보게 한다
  const boast = (d) => {
    // 다른 뜻으로 나온 이름은 모두가 보는 현황에 「안 들킴」으로 올리지 않는다
    if (d.notMine || d.sense) { const box = make('div', '', 'boast'); box.append(make('p', '결과를 공유해 볼까요?', 'boast-title'), make('p', d.sense ? '같은 이름이 여럿이면 실시간 현황에는 처음 나온 결과만 올릴 수 있어요' : '다른 뜻으로 나온 이름이라 실시간 현황에는 올릴 수 없어요', 'boast-note'), acts(button('공유하기', 'solid', 'share', 'share')), askFriend()); return box; }
    const safe = d.spots === 0, box = make('div', '', 'boast'), up = d.up, other = up && !up.pass; // other: 접속 주소가 같은 다른 사람이 먼저 올려서 내릴 열쇠를 못 받았다
    const title = other ? '이미 실시간 현황에 있는 이름이에요' : up ? '실시간 현황에 올렸어요' : safe ? '자랑해 볼까요?' : '이 결과도 올려 볼까요?';
    const note = other ? '같은 인터넷에서 먼저 올린 이름이에요. 올린 지 7일이 지나면 사라져요' : up ? (up.people > 1 ? `나까지 ${up.people}명이 올린 이름이에요` : '아직 나만 올린 이름이에요') : `실시간 현황에 ‘${d.name}’ 이름이 그대로 보이고, 7일 뒤 사라져요`;
    const row = make('div', '', 'acts');
    row.append(...(other ? [] : [up ? button('내리기', 'plain', 'unbrag', 'undo') : button(safe ? '자랑하기' : '결과 올리기', 'solid', 'brag', 'horn')]), button('공유하기', up ? 'solid' : 'plain', 'share', 'share'));
    box.append(make('p', title, 'boast-title'), make('p', note, 'boast-note'), row, askFriend()); return box;
  };
  // 위키백과의 한 줄 설명(대한민국의 섬)으로 종류를 짐작해, 그 종류의 질문 몇 개에 안 나왔는지 적는다
  const checkedOf = (d, about) => { const kind = Object.keys(KINDS).find((k) => d.checked?.[k] && KINDS[k].wiki && new RegExp(`(?:${KINDS[k].wiki.source})$`).test(about)), [asked, weeks] = d.checked?.[kind] ?? []; return kind ? `${nameOf(kind)} 질문 ${count(asked)}개에 AI ${ORDER.length}곳이 ${weeks > 1 ? `${weeks}주 동안` : '최근에'} 내놓은 답변에는 안 나왔어요` : ''; };
  // ── 위키백과에도 있는 이름인지: 누른 사람만, 그때 한 번 물어본다 ──
  const people = (safe, unchecked) => { const box = make('div', '', 'people'); box.setAttribute('role', 'status'); box.append(make('p', '사람들은 알고 있을까요?', 'people-title'), make('p', unchecked ? '비슷한 표기로 적힌 답변은 확인하지 못했어요. 위키백과에서 정확한 이름을 찾아볼까요?' : safe ? '잘못 적은 이름도 안 들킨 것으로 나와요. 위키백과에 있는 이름인지 물어볼까요?' : '누르면 이 이름을 위키백과에 물어봐요', 'people-note'), acts(button('위키백과에서 찾아보기', 'plain', 'wiki', 'search'))); return box; };
  const askWiki = async () => {
    const d = now, box = $('.people'), b = $('button', box); if (b.ariaDisabled === 'true') return; b.ariaDisabled = 'true'; $('.people-note', box).textContent = '위키백과를 살펴보고 있어요';
    let page; try { page = await Wiki.find(d.name, KINDS[d.kind]?.wiki); } catch { if (now === d) { b.ariaDisabled = 'false'; $('.people-note', box).textContent = '위키백과에 연결하지 못했어요. 잠시 후 다시 눌러 주세요'; } return; }
    if (now !== d) return; const safe = d.spots === 0, { found, year } = page ?? { found: [] }, one = found.length === 1, other = one && !safe && !found[0].fits; // other: 냉면집 을밀대를 찾았는데 평양의 을밀대 문서만 있을 때
    // 같은 이름의 문서가 여럿이면 어느 것인지 짐작하지 않고 모두 보여 준다
    const title = other ? '위키백과에 이름이 같은 문서가 있어요' : one ? `위키백과에는 ${year ? `${year}년부터` : '이미'} 있어요` : found.length ? `위키백과에 이름이 같은 문서가 ${found.length}개 있어요` : `위키백과에${safe ? '도' : '는'} 같은 이름의 문서가 없어요`;
    const about = safe && one ? checkedOf(d, found[0].about) : ''; // 무엇인지 알면 그 종류의 질문을 얼마나 확인했는지 말해 준다
    const note = other ? '찾던 이름이 맞는지 봐 주세요' : one ? (safe ? about || '위키백과에는 있는데 AI 추천에는 아직 안 나온 이름이에요' : passing(d) ? `AI ${d.spots}곳의 답변에도 나왔어요` : `AI도 ${d.spots}곳이 추천했어요`) : found.length ? '찾던 이름이 이 중에 있나요?' : safe ? '꼭꼭 숨은 이름이거나, 잘못 적은 이름일 수 있어요' : `위키백과보다 AI ${d.spots}곳이 먼저 알아봤어요`;
    const list = [make('p', title, 'people-title'), make('p', note, 'people-note'), ...found.slice(0, DOCS).map((x) => { const p = make('p', '', 'people-page'), a = make('a', x.title, 'link'); a.href = x.url; a.target = '_blank'; a.rel = 'noopener'; p.append(a, ...(x.about ? [make('span', x.about)] : [])); return p; })];
    const here = box.contains(document.activeElement); box.replaceChildren(...list); again(box, 'pop-in'); if (here) { list[0].tabIndex = -1; list[0].focus({ preventScroll: true }); }
  };
  // ── 안 나온 이름은 어디에서 찾았는지: 종류마다 물어본 질문을 모아 둔 쪽으로 ──
  const asked = (d) => {
    const box = make('details', '', 'asked'), row = make('p', '', 'asked-kinds'), examples = make('p', '', 'asked-examples'), pages = new Map();
    examples.append(...EXAMPLES.map(([slug, text]) => toQuestion(slug, text)));
    Object.entries(KINDS).filter(([, v]) => v.page).forEach(([k, v]) => { const at = pages.get(v.page) ?? { name: v.menu ?? k, asked: 0 }; at.asked += d.checked?.[k]?.[0] ?? 0; pages.set(v.page, at); });
    const rest = d.asked - [...pages.values()].reduce((n, p) => n + p.asked, 0); // 종류별 쪽이 없는 인물과 그 밖의 질문
    row.append(...[...pages].map(([page, { name, asked }]) => { const a = make('a', name, 'plain'); if (asked) a.append(' ', make('span', `${count(asked)}개`)); a.href = page; return a; }), ...(rest > 0 ? [make('span', `인물 등 ${count(rest)}개`, 'asked-rest')] : []));
    box.append(make('summary', '어디에서 찾았나요?'), make('p', `AI ${ORDER.length}곳에 물어본 질문 ${count(d.asked)}개의 최근 답변에서 찾았어요. 종류를 누르면 어떤 질문이었는지 볼 수 있어요.`), row, make('p', '이를테면 이런 질문이에요. 누르면 GenRank.com에서 AI마다 어떻게 답했는지 볼 수 있어요.', 'asked-note'), examples, make('p', '물어보지 않은 분야나 지역의 이름은 AI가 알고 있어도 안 나올 수 있어요.', 'asked-note')); return box;
  };
  const post = async (work, fail) => {
    const d = now, b = $('.boast .acts button'); if (!d || b.disabled) return; b.disabled = true;
    try {
      d.up = await work(d); Trend.load(d.up && d.name); if (now !== d) return;
      $('.boast').replaceWith(boast(d)); again($('.boast'), 'pop-in'); $('.boast .acts button').focus({ preventScroll: true });
      if (d.spots === 0) $('.card-wrap .cert-no').textContent = certNo(d);
    }
    catch (e) { b.disabled = false; if (now === d) b.focus({ preventScroll: true }); toast(why(e, navigator.onLine ? fail : '인터넷이 끊겨 있어요. 연결한 뒤 다시 눌러 주세요')); }
  };

  const show = (d) => {
    const safe = d.spots === 0, unsure = !safe && d.sure === false, box = $('.card-wrap');
    now = d; last = d; half = null; busy = 0; d.up = Db.upOf(d); const kept = !unsure && !d.sense && Recall.keep(d, own); // 되묻는 이름은 「맞아요」를 누른 뒤에 적어 둔다
    $('.shout').textContent = unsure ? '혹시 이건가요?' : hid(d) ? SLIPPED : SHOUT[Math.min(d.spots, SHOUT.length - 1)];
    const chars = [...d.name], tag = tagOf(d), called = chars.length > CLIP ? `${chars.slice(0, CLIP).join('').replace(/\s+\S*$/, '')}…` : tag && !unsure ? `${tag} ${d.name}` : d.name; $('.verdict').classList.toggle('is-long', [...called].length > LONG); // 긴 이름은 제목에서 줄인다. 전체 이름은 아래 카드에 있다
    $('.verdict').replaceChildren(...(d.typed ? [make('span', eul(called)), ' ', make('span', '찾고 있었나요?')] : unsure ? [make('span', '찾던 이름이 맞는지'), ' ', make('span', '봐 주세요')] : d.notMine ? [make('span', eun(called)), ' ', make('span', '다른 뜻으로만 나왔어요')] : safe ? [make('span', `${eul(called)} 찾아봤지만`), ' ', make('span', `AI ${ORDER.length}곳 모두 못 찾았어요`)] : [make('span', eun(called)), ' ', make('span', stateText(d))]));
    (safe ? certificate : caught)(box, d);
    if (unsure) box.append(acts(button('맞아요', 'solid', 'yes', 'check'), button('아니에요', 'plain', 'no', 'close')));
    $('.next-list').replaceChildren(); $('.next label').textContent = NEXT_ASK;
    // 제목과 카드를 먼저 그리고 그 아래는 다음 장면에 더한다. 한꺼번에 그리면 느린 휴대폰에서 화면이 멈춘다
    requestAnimationFrame(() => setTimeout(() => {
      if (now !== d) return; if (!unsure) box.append(boast(d), people(safe, d.unchecked));
      if (safe) box.append(asked(d)); if (kept) { const p = lines(['이 이름은 이 기기에 적어 뒀어요.', '나중에 다시 오면 그사이 달라졌는지 알려 드릴게요.'], 'kept'); p.append(button('적어 둔 이름 모두 지우기', 'link', 'forget')); box.append(p); }
      Trend.next($('.next-list'), d.name, d.kind, d.spots);
    }));
    const crew = safe ? [] : crewOf(d); // 꾀꼬리 곁으로 오는 친구들: 이 이름을 추천한 AI
    Life.shift(() => { ORDER.forEach((k, i) => { const a = $(`.a-${k}`); a.classList.remove(...NEAR); a.style.setProperty('--n', i); if (crew.includes(k)) a.classList.add('near', `n${i}`); }); go(safe ? 'safe' : 'caught'); });
    $('.verdict').focus({ preventScroll: true });
  };

  // 못 찾으면 첫 화면에 이름을 도로 적어 두고 까닭을 알린다. 손가락으로 누르는 기기에서는 자판이 튀어나오지 않게 제목으로 옮긴다
  const fail = (name, text) => {
    asking(true); const q = $('#q'), f = q.form; q.value = name; $('.hint', f).textContent = text; q.setAttribute('aria-invalid', 'true');
    (matchMedia('(pointer: fine)').matches ? q : $('h1')).focus({ preventScroll: true });
  };
  // 하나도 안 나왔으면 다르게 적힌 같은 이름이 있는지 한 번 더 본다. 있으면 그 결과를 보이며 되묻는다. typed 는 적은 그대로 찾은 결과
  const find = async (name, sense) => {
    const d = await Db.look(name); if (!d) return d;
    // 글자가 같은 다른 것이 있고 찾던 종류나 지역이 그쪽이면 그 결과를 본다. 처음 결과로도 돌아갈 수 있게 kin 에 넣는다
    const at = Db.senseOf(sense), fits = (k) => (k.kinds ?? [k.kind]).includes(at.kind) && (!at.city || k.city === at.city), kin = at && !fits(d) && d.kin?.find(fits);
    if (kin) { const which = whichOf(kin), one = await Db.look(name, which); if (one?.spots) return { ...one, sense: which, kin: [{ kind: d.kind, kinds: d.kinds, city: d.city, place: d.place, ais: d.ais }, ...d.kin.filter((k) => k !== kin)] }; }
    // 줄임말이나 영어 제목이면 원래 이름으로 찾아 되묻는다(나혼렙 → 나 혼자만 레벨업). 그대로 찾아 이름으로 나온 것은 그 결과를 보이되, 원래 이름으로 더 많이 나왔으면 되묻는다(유퀴즈 1곳, 유 퀴즈 온 더 블럭 6곳)
    // 더 많지는 않지만 종류가 다르면 결과 아래에서 갈 수 있게 한다(Naruto 는 가게, 나루토는 만화)
    const weak = !d.spots || d.sure === false;
    if (d.aka && (weak || d.spots < ORDER.length)) {
      const whole = await Db.look(d.aka).catch(() => undefined); if (whole?.spots > (weak ? 0 : d.spots)) return { ...whole, sure: false, typed: d }; if (whole === undefined && !d.spots) return { ...d, unchecked: true };
      if (!weak && whole?.spots && !(d.kinds ?? [d.kind]).includes(whole.kind)) return { ...d, twin: whole };
    }
    if (d.spots) return d;
    const other = await Db.alike(name); if (!other) return { ...d, unchecked: other === undefined };
    const twin = await Db.look(other).catch(() => undefined); return twin?.spots ? { ...twin, sure: false, typed: d } : { ...d, unchecked: twin === undefined };
  };
  // 「아니에요」를 누른 결과: 글자는 나왔지만 찾던 뜻은 아니다. 적은 그대로 찾은 것도 확실하지 않으면 한 번 더 묻지 않는다
  const notMine = ({ typed, ...d }) => (typed && (!typed.spots || typed.sure !== false) ? typed : { ...(typed ?? d), spots: 0, kind: null, sure: true, notMine: true });
  const seek = async (name, typed = false, sense = '', near = false, not = false) => {
    if (leaving) await leaving; const mine = ++turn; busy = mine; now = null; own = typed; half = [name, typed, sense, true, not];
    const what = [name, sense, not], quick = Boolean(last) || near || page.dataset.state !== 'home'; enter(what, near, { name: `${name} 찾는 중`, lead: SEEK_LEAD, say: SEEK_SAY, quick });
    try {
      const [d] = await Promise.all([find(name, sense), wait(quick ? AGAIN_MS : SEEK_MS)]); if (mine !== turn) return;
      if (!d) throw Object.assign(new Error('sample'), { say: TRIAL }); shownFor = String(what); show(not && d.spots && d.sure === false ? notMine(d) : d);
    }
    catch (e) { if (mine === turn) { half = null; leave(); fail(name, why(e)); } }
  };
  // ── 수풀 들추기: 이름은 rustle.js 가 고른다. kind 를 안 주면 아무 수풀이나, name 을 주면 전에 본 그 이름을 다시 꺼낸다 ──
  const rummage = async (kind = '', name = '', near = false) => {
    if (busy && busy === turn) return; if (leaving) await leaving; const mine = ++turn; busy = mine; now = null; last = null; half = null;
    enter([name, '', false, kind], near, { name: kind ? `${Rustle.wordOf(kind)} 수풀 들추는 중` : '수풀 들추는 중', lead: RUSTLE_LEAD, say: RUSTLE_SAY, quick: true });
    try {
      const [it] = await Promise.all([Rustle.pick(kind, name), wait(RUSTLE_MS)]); if (mine !== turn) return; history.replaceState(...note(mark(), [it.name, '', false, it.kind])); busy = 0;
      $('.shout').textContent = '여기 있었네!'; $('.verdict').classList.toggle('is-long', [...it.name].length > LONG); $('.verdict').replaceChildren(...Rustle.title(it));
      Rustle.card($('.card-wrap'), it); $('.next-list').replaceChildren(...Rustle.others(it.kind)); $('.next label').textContent = '내가 아는 이름도 찾아볼까요?';
      Life.shift(() => { away(); go('safe'); }); $('.verdict').focus({ preventScroll: true });
    }
    catch { if (mine === turn) { leave(); asking(false); $('.cta .hint').textContent = '숨은 이름을 불러오지 못했어요. 인터넷을 확인하고 다시 눌러 주세요'; } }
  };
  const replay = (k) => (k[3] ? rummage(k[3], k[0], true) : seek(k[0], null, k[1], true, k[2])); // 방문 기록에 적힌 것을 다시 연다
  const home = () => { turn++; now = null; $$('dialog[open]').forEach((d) => d.close()); if (page.dataset.state !== 'home') { Life.shift(() => { go('home'); if (document.activeElement !== $('#q')) $('h1').focus({ preventScroll: true }); }); top(); } }; // 숨는 결과에 초점이 남지 않게 옮긴다
  // 화면을 첫 화면으로 돌리고, 방문 기록도 결과를 보기 전으로 되돌린다
  // 되돌리는 일은 조금 뒤에 끝난다. 그 전에 새로 찾으면 뒤늦은 popstate 가 새 결과를 지우므로, 끝날 때까지 seek 이 기다린다
  let leaving = null;
  const leave = () => { home(); if (mark() === NEARBY) history.replaceState(null, ''); if (mark() !== HERE || leaving) return; leaving = new Promise((r) => { addEventListener('popstate', () => { leaving = null; r(); }, { once: true }); }); history.back(); };
  addEventListener('popstate', () => { if (mark() !== HERE) { home(); if (mark() === NEARBY) history.replaceState(null, ''); } else if (page.dataset.state === 'home') { const k = seen(); if (half) seek(...half); else if (last && shownFor === String(k)) { show(last); top(); } else replay(k); } });

  // ── 이름 적는 칸 ───────────────────────────────────────
  $$('.ask').forEach((f) => {
    const box = $('input[name=q]', f), hint = $('.hint', f);
    const say = (text) => { hint.textContent = text; box.setAttribute('aria-invalid', 'true'); again(f, 'nudge'); box.focus(); };
    f.addEventListener('submit', async (e) => {
      e.preventDefault(); if (busy && busy === turn) return; // 빨리 두 번 누르면 두 번째는 넘긴다
      const v = plain(box.value);
      if (wrong(v)) { say(wrong(v)); return; }
      if (!Db.live && !(await Db.look(v))) { say(TRIAL); return; }
      hint.textContent = ''; box.removeAttribute('aria-invalid'); box.blur(); box.value = '';
      seek(v, true);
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
    quiz: () => Share.open(now, toast, true),
    yes: () => { show({ ...now, sure: true, typed: null }); top(); },
    no: () => { const [name, sense] = seen(), what = [name, sense, true]; history.replaceState(...note(mark(), what)); shownFor = String(what); show(notMine(now)); top(); },
    brag: () => post((d) => Db.brag(d), '올라갔는지 확인하지 못했어요. 다시 눌러 주세요'),
    wiki: askWiki,
    forget: () => { Recall.forget(); own = null; $('.kept').remove(); $('.verdict').focus({ preventScroll: true }); toast('이 기기에 적어 둔 이름을 모두 지웠어요'); },
    sense: (b) => seek(now.name, false, b.dataset.sense),
    unbrag: () => post((d) => Db.unbrag(d), '내리지 못했어요. 잠시 후 다시 눌러 주세요'),
  };
  document.addEventListener('click', (e) => {
    const at = (s) => e.target.closest(s);
    if (at('[data-rustle]')) { $('.cta .hint').textContent = ''; rummage(at('[data-rustle]').dataset.rustle); return; }
    if (at('[data-ask]')) { const on = at('[data-ask]').dataset.ask === 'on'; asking(on); top(); $(on ? '#q' : '.cta button').focus({ preventScroll: true }); return; }
    if (at('[data-pick]')) { const { pick, exact } = at('[data-pick]').dataset; seek(pick, false, '', false, exact !== undefined); return; } // exact: 수풀에서 꺼낸 이름. 소리가 비슷한 다른 이름을 되묻지 않는다
    if (at('[data-act]')) { DO[at('[data-act]').dataset.act](at('[data-act]')); return; }
    if (at('[data-do=close]') || e.target.matches('dialog')) { at('dialog').close(); return; }
    if (at('[data-home]')) { e.preventDefault(); asking(false); leave(); top(); return; }
  });
  $('.share').addEventListener('close', () => page.append($('.toast')));

  // ── 찾아볼 만한 이름 ───────────────────────────────────
  const rail = $('.rail'); rail.append(...Db.known.map((k) => spot(k, Db.kindOf(k))));

  // 증서 소개: 아직 안 나온 이름으로 만든 증서. 이름과 날짜는 새 답을 넣을 때마다 build_pages.mjs 가 첫 화면에 적는다
  { const el = $('.proof-cert'), { name, week, span, asked } = el.dataset; certificate(el, { name, week, span: +span, asked: +asked, spots: 0 }); }

  // ── 보일 때 한 번 움직이기 ─────────────────────────────
  if (!calm && 'IntersectionObserver' in window) {
    page.classList.add('can-watch');
    if (page.dataset.state === 'home') { const h = $('h1'); h.classList.add('landing'); h.addEventListener('animationend', (e) => { if (e.target === h.lastElementChild.lastElementChild) landed(); }); }
    const seen = new IntersectionObserver((list) => list.forEach((x) => { if (x.isIntersecting || x.boundingClientRect.bottom < 0) { x.target.classList.add('seen'); seen.unobserve(x.target); } }), { rootMargin: '0px 0px -18% 0px' });
    [...$$('.watch'), rail].forEach((el) => seen.observe(el));
  }

  // 화면 밖으로 나간 그림은 멈춘다
  const rest = new IntersectionObserver((list) => list.forEach((x) => x.target.classList.toggle('off', !x.isIntersecting)));
  $$('.duo-art').forEach((el) => rest.observe(el));

  // ── 받은 링크 ──────────────────────────────────────────
  // 친구가 숨긴 이름을 맞힌 뒤 「나도 이름 숨기기」로 온 사람에게 차례를 알려 준다
  const query = new URLSearchParams(location.search), bush = query.get('bush'); // bush: 종류별 쪽의 「수풀 들춰 보기」에서 온 수풀
  if (query.has('hide')) { asking(true); const p = $('.from'); p.textContent = '이름을 찾은 다음 친구에게 문제를 내 보세요'; p.hidden = false; history.replaceState(null, '', location.pathname + location.hash); }

  // 이름이 붙은 주소로 오면 결과부터 보인다. 이름은 서버로 가지 않게 # 뒤에 둔다
  // 글자가 같은 것이 여럿일 때 고른 종류와 지역은 &in= 뒤에, 「아니에요」를 누른 결과에는 &not 이 붙어 온다
  // 이 사이트의 다른 쪽에서 왔으면(near) 뒤로 한 번에 그 쪽으로 돌아가게 방문 기록을 더하지 않는다
  const back = (near) => { let name = '', sense = ''; if (location.hash.length < 2) return; const hash = location.hash.slice(1), not = hash.endsWith('&not'); try { [name, sense = ''] = hash.replace(/&not$/, '').split('&in=').map(decodeURIComponent); } catch { /* 망가진 주소는 첫 화면 */ } name = plain(name); const no = wrong(name);
    if (name && no === TOO_LONG) { history.replaceState(null, '', location.pathname); fail(name, no); } else if (!no) { history.replaceState(null, '', location.pathname); seek(name, near ? false : null, Db.senseOf(sense) ? sense : '', near, not); } };
  // 결과를 보다가 새로 고쳤거나, 다른 쪽에 갔다가 뒤로 왔으면 보던 이름을 다시 찾는다. 주소를 새로 적어 열었으면 첫 화면부터
  const reborn = performance.getEntriesByType('navigation')[0]?.type !== 'navigate', kept = reborn && [HERE, NEARBY].includes(mark()) && location.hash.length < 2 && seen();
  if (kept) replay(kept); else if (Rustle.wordOf(bush)) { history.replaceState(null, '', location.pathname); rummage(bush, '', document.referrer.startsWith(`${location.origin}/`)); } else { if (location.hash.length < 2) history.replaceState(null, ''); back(document.referrer.startsWith(`${location.origin}/`)); }
  addEventListener('hashchange', () => back(false)); window.Early.done();
})();
