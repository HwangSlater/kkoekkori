// 수풀 들추기: 사람들은 위키백과에서 찾아보는데 AI 6곳의 답변에는 안 나온 이름을 하나씩 꺼낸다. 찾는 장면과 뒤로 가기는 app.js 가 맡고, 여기서는 이름을 고르고 카드를 그린다
// 이름은 scripts/fetch_hidden.mjs 가 고르고 scripts/build_pages.mjs 가 hidden.json 에 싣는다. 처음 들출 때 한 번 받는다
window.Rustle = (() => {
  const { make, paint, icon, hideout } = window.Art, { $$, button, to } = window.Shell, { eun, ieyo, count, toQuestion } = window.Cards;
  const WAIT_MS = 8000, map = (n) => `https://map.naver.com/p/search/${encodeURIComponent(n)}`, tube = (n) => `https://www.youtube.com/results?search_query=${encodeURIComponent(n)}`; // lint:allow url 찾은 이름을 이어서 볼 지도와 영상 찾기 주소
  // 수풀마다 숨은 것: word 는 부르는 말, go 는 꺼낸 다음 바로 할 일, care 는 가기 전에 살필 것
  const BUSHES = {
    섬: { word: '섬', go: ['지도에서 보기', map, 'pin'], care: '가기 전에 배편과 들어갈 수 있는 곳인지 확인해 주세요.' },
    산: { word: '산', go: ['지도에서 보기', map, 'pin'], care: '가기 전에 등산로가 열려 있는지 확인해 주세요.' },
    음악: { word: '밴드', go: ['노래 들어 보기', (n) => tube(`${n} 밴드 노래`), 'play'] },
    영화: { word: '영화', go: ['예고편 찾아보기', (n) => tube(`${n} 영화 예고편`), 'play'] },
  };
  const day = (iso) => { const [, m, d] = iso.split('-').map(Number); return `${m}월 ${d}일`; }, rand = (list) => list[Math.floor(Math.random() * list.length)];

  let pool = null; const out = new Set(); let was = ''; // 받은 이름, 이번에 꺼낸 이름, 바로 앞에 들춘 수풀
  const load = () => { pool ??= fetch(to('hidden.json'), { signal: AbortSignal.timeout(WAIT_MS) }).then((r) => { if (!r.ok) throw new Error(`hidden ${r.status}`); return r.json(); }).catch((e) => { pool = null; throw e; }); return pool; };
  // 수풀 하나에서 이름 하나. kind 를 안 주면 방금 들춘 것과 다른 수풀을 고른다. 모두 꺼내면 처음부터 다시 꺼낸다
  const pick = async (kind, name) => {
    const { week, span, until, asked, bushes } = await load(), k = BUSHES[kind] ? kind : rand(Object.keys(BUSHES).filter((x) => x !== was)), { ask, names } = bushes[k], id = (n) => `${k} ${n[0]}`;
    let left = names.filter((n) => !out.has(id(n))); if (!left.length) { names.forEach((n) => out.delete(id(n))); left = names; }
    const one = names.find((n) => n[0] === name) ?? rand(left); out.add(id(one)); was = k;
    return { kind: k, word: BUSHES[k].word, name: one[0], text: one[1], views: one[2], page: one[3] ?? one[0], ask, asked, week, span, until };
  };

  const away = (text, href, cls, art) => { const a = make('a', '', cls); a.href = href; a.target = '_blank'; a.rel = 'noopener'; if (art) { const i = make('i'); paint(i, icon(art)); a.append(i); } a.append(text); return a; };
  const press = (text, art, key, value) => { const b = button(text, 'plain', '', art); delete b.dataset.act; b.dataset[key] = value; return b; }; // 누른 뒤의 일은 app.js 가 한다
  const card = (box, it) => {
    const { go, care = '' } = BUSHES[it.kind], el = make('article', '', 'found got'), pic = make('div', '', 'got-art'), text = make('p', `${it.text} `, 'got-text'), facts = make('ul', '', 'got-facts'), acts = make('div', '', 'acts'), cert = press('증서 받기', 'download', 'pick', it.name); cert.dataset.exact = ''; paint(pic, hideout(it.kind));
    text.append(away('위키백과에서 더 보기', `https://ko.wikipedia.org/wiki/${encodeURIComponent(it.page.replaceAll(' ', '_'))}`, 'link')); // lint:allow url 소개 글의 출처
    const people = make('li'), ai = make('li'); people.append(make('b', `${count(it.views)}번`), make('span', `사람들이 ${it.until.days}일 동안 위키백과에서 열어 본 횟수`));
    ai.append(make('b', '0번'), (() => { const s = make('span', '“'); s.append(toQuestion(it.ask[1], it.ask[0]), `” 같은 질문 ${count(it.asked)}개에 AI 6곳이 답하며 말한 횟수`); return s; })()); facts.append(people, ai);
    acts.append(away(go[0], go[1](it.name), 'solid', go[2]), press('하나 더 들추기', 'search', 'rustle', it.kind), cert);
    el.append(pic, make('p', it.name, 'got-name'), text, facts, acts, make('p', `AI 답변은 ${day(it.week)}까지${it.span > 1 ? ` ${it.span}주 동안` : ''}, 위키백과는 ${day(it.until.to)}까지 센 값이에요. ${care}`.trim(), 'got-day')); box.replaceChildren(el);
  };
  // 수풀 단추 하나. 첫 화면의 것은 HTML 에 있다
  const bush = (k) => { const b = make('button', '', 'hideout'), i = make('i'); b.type = 'button'; b.dataset.rustle = k; b.setAttribute('aria-label', `${BUSHES[k].word} 수풀 들춰 보기`); paint(i, hideout(k)); b.append(i, make('b', BUSHES[k].word)); return b; };
  const others = (kind) => { const row = make('div', '', 'again-row'); row.append(...Object.keys(BUSHES).filter((k) => k !== kind).map(bush)); return [make('h2', '다른 수풀도 들춰 볼까요?', 'next-title'), row]; };
  const title = (it) => [make('span', eun(it.name)), ' ', make('span', `아직 안 들킨 ${ieyo(it.word)}`)];
  const wordOf = (k) => BUSHES[k]?.word ?? '';

  // 손을 올리거나 초점이 가면 미리 받아 둔다. 못 받아도 누를 때 다시 받는다
  $$('[data-rustle]').forEach((b) => ['pointerenter', 'focus'].forEach((on) => b.addEventListener(on, () => { load().catch(() => {}); }, { once: true })));
  return { pick, card, others, title, wordOf };
})();
