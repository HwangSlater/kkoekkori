// 문제의 자세히 보기 창: 이름마다 AI 가 뭐라고 했는지, 실제로 어떤 질문을 했는지. 문제를 푸는 흐름은 pick.js 에 있다
window.PickSheet = (() => {
  const { make, animal, fill, paint } = window.Art, { page, $, button } = window.Shell, { ORDER, eun, toQuestion, caught, count, dateText } = window.Cards, { Db, KINDS } = window, { questions: texts, until, asked } = window.PICKS;
  const SIX = 'AI 여섯', LOST = '답변을 불러오지 못했어요. 인터넷을 확인하고 다시 눌러 주세요';
  const acts = (...l) => { const d = make('div', '', 'acts'); d.append(...l); return d; }, spans = (p, ...l) => { p.replaceChildren(...l.flatMap((t) => [t.nodeType ? t : make('span', t), ' '])); return p; }, line = (...l) => { const x = make('span'); x.append(...l); return x; };
  const hiddenOf = (s) => s.names.find(([, ais]) => !ais)[0];

  // 여섯 자리: 추천한 AI 자리에는 그 동물이, 추천하지 않은 자리에는 수풀이 남는다
  const tally = (ais) => { const row = make('span', '', 'tally'); row.setAttribute('aria-hidden', 'true'); row.append(...ORDER.map((k, i) => { const c = make('i'); if (ais.includes(i)) paint(c, animal(k)); else c.dataset.prop = 'shrub'; return c; })); fill(row); return row; };

  const sheet = make('dialog', '', 'sheet pick-sheet'), body = make('div', '', 'pick-body'), title = make('h2'); { const shut = make('button', '', 'sheet-close'), x = make('i'); shut.type = 'button'; shut.dataset.do = 'close'; shut.setAttribute('aria-label', '닫기'); x.dataset.icon = 'close'; shut.append(x); title.id = 'pick-title'; title.tabIndex = -1; title.autofocus = true; sheet.setAttribute('aria-labelledby', title.id); sheet.append(shut, title, body); fill(sheet); page.append(sheet); }
  sheet.addEventListener('close', () => { page.append($('.toast')); body.replaceChildren(); });
  const show = (text, ...list) => { title.textContent = text; body.replaceChildren(...list); if (!sheet.open) sheet.showModal(); sheet.scrollTop = 0; };
  const asksList = (s, rows) => { const ul = make('ul', '', 'pick-asks'); ul.append(...rows.map(([at, ...spots]) => { const [slug, text] = texts[at], li = make('li'), hits = make('p', '', 'pick-hits'), hit = s.names.flatMap(([n], i) => { const x = line(`${n} `, make('b', `${spots[i]}곳`)); return spots[i] ? [x, ' '] : []; }); hits.append(...(hit.length ? hit : ['셋 다 추천에 없었어요'])); li.append(toQuestion(slug, text), hits); return li; })); return ul; };
  const pageLink = (s) => { if (!KINDS[s.kind]) return ''; const { page: to, menu } = KINDS[s.kind], a = make('a', `${menu ?? s.kind} 질문 전체 보기`, 'link pick-all'); a.href = to; return a; }; // 강아지, 식물처럼 따로 쪽이 없는 종류도 있다
  const when = (s) => `${dateText(until)}까지${s.weeks > 1 ? ` ${s.weeks}주 동안` : ''}`, never = (s) => `${eun(hiddenOf(s))} 다른 질문까지 모두 ${count(asked)}개의 답변에도 안 나왔어요.`;
  const questions = (s) => show(`${s.short ?? s.word}, 이렇게 물었어요`, spans(make('p', '', 'pick-note'), `${SIX}에게 똑같이 물었어요.`, '질문을 누르면 GenRank.com에서 답변을 볼 수 있어요.'), asksList(s, s.asks), ...(s.more.length ? [make('h3', '다른 질문에서도 나왔어요'), asksList(s, s.more)] : []), make('p', never(s), 'pick-note'), make('p', `${when(s)} 모은 답변이에요.`, 'pick-note is-quiet'), pageLink(s));

  const looks = new Map(); let seen = []; // 한 번 본 결과는 다시 묻지 않는다. seen 은 지금 열어 본 문제와 이름
  const detail = async (s, name) => {
    const ais = s.names.find(([n]) => n === name)[1]; seen = [s, name];
    if (!ais) { const go = button('안 들킴 증서 보기', 'solid', '', 'check'); delete go.dataset.act; go.dataset.pick = name; show(name, tally(ais), make('p', '추천한 AI가 없어요', 'pick-state'), spans(make('p', '', 'pick-note'), `${when(s)} 모은 질문 ${count(asked)}개의 답변에 한 번도 안 나왔어요.`, `그중 ${s.short ?? s.word} 질문은 ${s.asks.length}개였어요.`), asksList(s, s.asks), acts(go)); return; }
    const card = make('div', '', 'pick-found'), say = make('p', 'AI가 뭐라고 했는지 찾고 있어요', 'pick-note'); say.setAttribute('role', 'status'); card.append(say); show(name, tally(ais), card);
    let d, why = LOST; try { d = looks.get(name) ?? await Db.look(name); if (!d) why = '체험판에서는 AI가 한 말을 볼 수 없어요'; } catch (e) { why = e.say || LOST; }
    if (!card.isConnected) return; if (!d) { say.textContent = why; card.append(acts(button('다시 불러오기', 'plain', 'set-again', 'undo'))); return; }
    looks.set(name, d); caught(card, { ...d, kin: [], twin: undefined }); if ($('.found-also', card)) $('.found-also', card).open = true; // 이름이 같은 다른 것으로 가는 단추는 이름 찾기 결과에만 둔다
  };
  return { SIX, acts, spans, line, hiddenOf, tally, questions, detail, again: () => detail(...seen) };
})();
