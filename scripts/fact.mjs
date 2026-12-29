// 첫 문제(picks.json 의 rating)의 정답에서 보여 주는 사실: 역대 시청률 1~20위 드라마(fact.json) 가운데 AI 추천에 한 번도 안 나온 것이 몇 편인지. 받은 답으로 쪽을 만들 때마다 다시 센다
// fact.json 의 dramas 는 [제목, 최고 시청률, 종영한 해]. words 는 다른 뜻으로도 쓰는 말이라 답변 글이 아니라 이름표로만 세는 제목
import { readFileSync } from 'node:fs';
import { eun, swap } from './home_page.mjs';
import { PALS, html } from './news_page.mjs';
import { tidy } from './spellings.mjs';

const LEAST = 10; // 안 나온 드라마가 이보다 적으면 놀랄 일이 아니다
const MOVIE = '영화', PLAIN = 3; // 제목이 이보다 짧으면 다른 말의 일부일 수 있어 이름표로만 센다
const WATCH = 'https://www.youtube.com/results?search_query='; // lint:allow url 안 나온 드라마를 바로 찾아볼 곳
const TOP = /1위|최고 기록/, FEW = 2; // 시청률 1위라고 말한 문장, 이 말을 쓰려면 있어야 하는 AI 수
const count = (n) => n.toLocaleString('ko-KR'), names = (list) => list.map(([n]) => html(n)).join(', '), ieyo = (s) => s + ((s.charCodeAt(s.length - 1) - 0xac00) % 28 ? '이에요' : '예요');

/** 견주어 볼 사실: 천만 관객 영화는 「천만 관객 넘은 한국 영화」라고 콕 집어 물은 질문이 있어서 모두 나왔다. 하나라도 빠지면 이 말을 쓰지 않는다. 결과: { total, ask, others(다른 영화 질문 수), rare(다른 영화 질문에는 안 나온 영화), url, title } */
const filmFact = (rows, { title, url, ask, list }) => {
  const movies = rows.filter((r) => r.kind === MOVIE).map((r) => ({ slug: r.slug, question: r.question, tags: r.names.map(tidy), body: tidy(r.body) })), mine = movies.filter((r) => r.slug === ask), rest = movies.filter((r) => r.slug !== ask);
  const inside = (answers, name, least) => { const key = tidy(name); return answers.some((r) => r.tags.includes(key) || (key.length >= least && r.body.includes(key))); }, lost = list.filter((n) => !inside(mine, n, 0)), rare = list.filter((n) => !inside(rest, n, PLAIN));
  if (!mine.length || lost.length || !rare.length) { console.warn(`천만 영화 이야기는 빼요. ${mine.length ? `안 나온 영화: ${lost.join(', ')}` : '그 질문의 답이 없어요'}`); return null; }
  return { total: list.length, ask: [ask, mine[0].question], others: new Set(rest.map((r) => r.slug)).size, rare, url, title };
};

/** 목록의 1위는 안 나왔는데 2위를 시청률 1위라고 답한 AI 들. 결과: { first, second, ais, week, quote: [AI, 한 문장] }. 없으면 null */
const topFact = (rows, slug, [first, second], hidden) => {
  const mine = rows.filter((r) => r.slug === slug), week = mine.map((r) => r.week).sort().at(-1), clean = (s) => s.replace(/\*\*/g, '').replace(/^[-\s]+|\s+$/g, '');
  const said = mine.filter((r) => r.week === week).map((r) => [r.ai, r.body.split('\n').map(clean).filter((l) => !l.startsWith('|') && l.includes(second[0]) && TOP.test(l)).sort((a, b) => a.length - b.length)[0]]).filter(([, l]) => l);
  return hidden.includes(first) && said.length >= FEW ? { first, second, ais: said.map(([ai]) => ai), week, quote: said.sort(([, a], [, b]) => a.length - b.length)[0] } : null;
};

/** rows 는 받은 답 전부, sets 는 만든 문제들(picks.mjs) */
export const makeFact = (rows, sets) => {
  const { id, source, dramas, words, films } = JSON.parse(readFileSync(new URL('fact.json', import.meta.url), 'utf8')), set = sets.find((x) => x.id === id), tags = new Set(rows.filter((r) => r.kind === set?.kind).flatMap((r) => r.names.map(tidy))), bodies = rows.map((r) => tidy(r.body));
  const said = ([name]) => {
    const key = tidy(name); if (tags.has(key)) return true; const at = words.includes(name) ? -1 : bodies.findIndex((b) => b.includes(key));
    if (at >= 0) console.warn(`「${rows[at].question}」의 답변 글에 ${name} 글자가 있어 나온 것으로 세요. 다른 뜻이면 scripts/fact.json 의 words 에 넣어 주세요`); return at >= 0;
  };
  const seen = dramas.filter(said), hidden = dramas.filter((d) => !seen.includes(d)); if (!set) throw new Error(`첫 문제(${id})가 빠졌어요. scripts/picks.json 에서 이름을 바꿔 주세요`); if (hidden.length < LEAST || !seen.length) throw new Error(`안 나온 드라마가 ${hidden.length}편이라 첫 문제로 쓸 수 없어요`);
  // 나온 드라마마다: 추천한 AI 가 몇 곳인지, 그 답이 있는 질문 하나
  const mine = rows.filter((r) => r.kind === set.kind), order = [...set.asks.map(([slug]) => slug), ...new Set(mine.map((r) => r.slug))], proofs = new Map(seen.map(([name]) => { const key = tidy(name), found = mine.filter((r) => r.names.map(tidy).includes(key) || (!words.includes(name) && tidy(r.body).includes(key))), slug = order.find((x) => found.some((r) => r.slug === x)); return [name, { spots: new Set(found.map((r) => r.ai)).size, slug }]; }));
  for (const [name, ais] of set.names) if (ais && proofs.has(name) && proofs.get(name).spots !== ais.length) console.warn(`${name}: 문제에는 AI ${ais.length}곳, 세어 보니 ${proofs.get(name).spots}곳이에요`);
  return { set, source, seen, hidden, total: dramas.length, films: filmFact(rows, films), proofs, top: topFact(rows, set.asks[0][0], dramas, hidden), weeks: [...new Set(mine.map((r) => r.week))].sort() };
};

/** AI에게 다시 물을 말. 시청률을 넣어 콕 집어 묻는다. 화면(HTML)에 적어 두고 pick-sheet.js 는 그 글을 복사한다 */
const TEN = 10, eul = (s) => ((s.charCodeAt(s.length - 1) - 0xac00) % 28 ? '을' : '를'), wordsOf = (hidden) => `시청률 ${Math.floor(Math.min(...hidden.map(([, rate]) => rate)) / TEN) * TEN}%를 넘긴 한국 드라마를 모두 알려 줘. ${hidden[0][0]}, ${hidden[1][0]}처럼 오래된 드라마도 빼지 말고.`, dayOf = (week) => { const [, m, d] = week.split('-').map(Number); return `${m}월 ${d}일`; };

/** picks.js 에 적을 만큼만 */
export const factFile = ({ set, seen, hidden, total }) => ({ id: set.id, total, hidden, seen: seen.map(([n]) => n) });

/** 첫 문제와 그 정답, 아래의 드라마 구역, 자세히 보는 창을 첫 화면의 HTML 에 적는다. 스크립트가 없어도 문제와 근거를 읽을 수 있다 */
export const factPage = (home, { set, source, seen, hidden, total, films, proofs, top, weeks }, { until, asked, question, korean }) => {
  const link = ([slug, text]) => `<a class="link" href="${question}${html(slug)}" target="_blank" rel="noopener">${html(text)}</a>`, row = (href, n, small) => `\n        <li><a href="${html(href)}" target="_blank" rel="noopener"><b>${html(n)}</b> <span>${small}</span></a></li>`, end = '\n      ';
  const first = top && `시청률 1위인 「${html(top.first[0])}」(${top.first[1]}%)도 없었고, AI ${top.ais.length}곳은 2위인 「${html(top.second[0])}」(${top.second[1]}%)${eul(top.second[0])} 1위라고 답했어요.`;
  const { asks, word, note, art } = set, answer = set.names.find(([, ais]) => !ais)[0];
  const picks = set.names.map(([n], i) => `\n            <button class="pick" type="button" data-name="${n}"><i class="pick-art" data-thing="${art}" data-look="${i}" aria-hidden="true"></i><i class="pick-bush" data-prop="shrub" aria-hidden="true"></i><i class="pick-hand" data-prop="hands" aria-hidden="true"></i><b>${n}</b></button>`).join('');
  return [
    ['data-set-lead', `<span>AI 여섯이 한 번도 추천하지 않은 <mark>${html(word)}</mark>${eun(word)}?</span><span>${html(note)}</span>`], ['data-set-trio', `${picks}\n          `],
    ['data-set-answer', `<p class="hint">정답은 ${html(answer)}. 역대 시청률 1~${total}위 드라마 중 ${hidden.length}편이 그랬어요. ${names(hidden)}. ${korean(until)}까지 AI 6곳에 물어본 질문 ${count(asked)}개의 답변에 한 번도 안 나왔어요.</p>${top ? `<p class="hint">${first}</p>` : ''}<p class="hint">자바스크립트를 켜면 다섯 문제를 풀고 친구와 점수를 겨룰 수 있어요</p>`],
    ['data-fact-title', `역대 시청률 1~${total}위 드라마 중 ${hidden.length}편은 AI&nbsp;추천에 한&nbsp;번도 없었어요`], ['data-fact-say', `“${link(asks[0])}” 같은 드라마 질문 ${asks.length}개에 AI 6곳이 뭐라고 답했는지 모두 찾아봤어요. ${top ? first : `추천에 나온 드라마는 ${ieyo(names(seen))}.`}`],
    ['data-fact-tip', films ? `천만 관객 한국 영화 ${films.total}편은 “${link(films.ask)}”의 답변에 모두 나왔어요. 다른 영화 질문 ${films.others}개의 답변에는 「${html(films.rare.find((n) => !n.includes(',')) ?? films.rare[0])}」 등 ${films.rare.length}편이 없었고요. 드라마도 시청률을 넣어 콕 집어 물어보세요.` : '드라마 이름 대신 시청률을 넣어 콕 집어 물어보세요.'],
    ['data-fact-hidden-title', `AI 추천에 한 번도 안 나온 ${hidden.length}편`], ['data-fact-hidden', hidden.map(([n, rate, year]) => row(`${WATCH}${encodeURIComponent(`${n} 드라마 ${year}`)}`, n, `${year}년 · ${rate}%`)).join('') + end], ['data-fact-words', `“${html(wordsOf(hidden))}”`], ['data-fact-seen-title', `AI가 추천한 ${seen.length}편`], ['data-fact-seen', seen.map(([n, rate]) => row(`${question}${proofs.get(n).slug}`, n, `AI ${proofs.get(n).spots}곳 · ${rate}%`)).join('') + end],
    ['data-fact-top', top ? `${html(PALS[top.quote[0]][1])}는 ${dayOf(top.week)}에 이렇게 답했어요. “${html(top.quote[1])}” ${html(top.first[0])}${eun(top.first[0])} 어느 AI의 답변에도 없었어요.` : ''],
    ['data-fact-asks-title', `물어본 드라마 질문 ${asks.length}개`], ['data-fact-asks', asks.map((q) => `\n        <li>${link(q)}</li>`).join('') + end],
    ['data-fact-source', `드라마 답변은 ${weeks.length > 1 ? `${korean(weeks[0])}부터 ${dayOf(weeks.at(-1))}까지` : `${korean(weeks[0])}에`} 모은 것이에요. 다른 질문까지 모두 ${count(asked)}개의 답변에도 안 나왔어요. 최고 시청률은 위키백과 <a class="link" href="${source.url}" target="_blank" rel="noopener">${html(source.title)}</a> 문서(CC&nbsp;BY-SA)에 있는 닐슨 전국 기준이고, 연도는 종영한 해예요. 집계한 회사에 따라 순위가 다를 수 있어요.${films ? ` 천만 관객 한국 영화는 위키백과 <a class="link" href="${films.url}" target="_blank" rel="noopener">${html(films.title)}</a> 문서에서 찾았어요.` : ''}`],
  ].reduce((t, [mark, body]) => swap(t, mark, body), home);
};
