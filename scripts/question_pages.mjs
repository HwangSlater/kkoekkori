// 질문마다 하나씩 있는 쪽(site/question/islands-relaxing-getaway-ko.html). 그 질문에 들킨 이름과 아직 안 들킨 이름을 함께 보여 준다
// 이름은 이름별 쪽에 이미 있는 것만 쓴다. 답변에 나온 이름을 모두 늘어놓지 않고, 전체 답변은 GenRank 로 보낸다
import { PALS, html } from './news_page.mjs';

const ENOUGH = 3, HIDDEN = 4, ALIKE = 8; // ENOUGH: 보여 줄 이름이 이만큼은 있어야 쪽을 만든다. HIDDEN: 안 들킨 이름 수. ALIKE: 이어서 볼 질문 수
// 안 들킨 이름은 질문과 맞는 것만 권한다. 일본 영화 질문에 한국 영화를, 산을 묻는 질문에 섬을 권하지 않게 한다. 적지 않은 종류에는 권하지 않는다
const SUITS = {
  책: (q) => /소설/.test(q) && !/판타지|SF|추리|미스터리/.test(q), 영화: (q) => /한국|독립영화/.test(q) && !/해외|일본|다큐/.test(q), 음악: (q, d, about) => /밴드/.test(q) && /밴드/.test(about), 게임: (q) => /게임/.test(q), 만화: (q, d, about) => (/웹툰/.test(q) ? /웹툰/.test(about) : /만화/.test(q)),
  섬: (q, d) => (/[도섬]$/.test(d.name) ? /섬/.test(q) : /산(?:은|을|이|행)? |등산|트레킹/.test(q) && /산$|봉$|령$/.test(d.name)), 여행지: (q) => /명소|가볼 만한 곳|핫플/.test(q), 앱: (q) => /일정|할 일/.test(q),
};
const PLAIN = /^[a-z0-9-]+$/; // 질문 주소는 파일 이름이 되므로 영문, 숫자, 줄표만 받는다
const USEFUL = new Set(['물건', '앱', '서비스']); // 취향보다 쓸모를 물은 질문은 들킨 이름이 둘은 되어야 볼 것이 있다(에어컨 설치업체에 「숨고」 하나뿐인 쪽을 만들지 않게)
const day = (iso) => { const [, m, d] = iso.split('-').map(Number); return `${m}월&nbsp;${d}일`; };
const card = (d, note) => `<li><a href="${d.file}.html"><b>${html(d.name)}</b><span>${note}</span></a></li>`;
const cards = (title, list) => `<section class="kind-names">
      <h2>${title}</h2>
      <ul>${list.join('')}</ul>
    </section>`;

/** 쪽을 만들 질문들. named: 이름별 쪽의 이름, questions: Map(질문 주소 → { text, kind }), aboutOf: 이름의 위키백과 소개. 결과: Map(질문 주소 → { slug, text, kind, file, found: [{ d, ais }], hidden }) */
export const questionsOf = (named, questions, aboutOf = () => '') => {
  const all = new Map();
  for (const d of named.filter((x) => x.spots)) {
    const own = { slug: d.slug, ais: [...new Set((d.weeks ?? []).flatMap((w) => w.ais))] };
    for (const { slug, ais } of [own, ...(d.also ?? [])]) if (questions.has(slug) && PLAIN.test(slug) && ais.length) all.set(slug, [...(all.get(slug) ?? []), { d, ais }]);
  }
  return new Map([...all].map(([slug, found]) => {
    const { text, kind } = questions.get(slug), local = slug.includes('--'); // 지역을 물은 질문에는 다른 지역의 안 들킨 가게를 권하지 않는다
    return [slug, { slug, text, kind, file: `question/${slug}`, found: found.sort((a, b) => b.ais.length - a.ais.length), hidden: local ? [] : named.filter((d) => !d.spots && d.kind === kind && SUITS[kind]?.(text, d, aboutOf(d.name))).slice(0, HIDDEN) }];
  }).filter(([, q]) => q.found.length + q.hidden.length >= ENOUGH && (q.found.length > 1 || !USEFUL.has(q.kind))));
};

/** 쪽 하나. page: 그 종류의 쪽 { menu, word, ask, hint, pals, kind }, facts: 세어 본 것, link: GenRank 로 가는 링크를 그리는 함수, alike: 같은 종류의 다른 질문들. 결과: landing 에 넘길 값 */
export const questionPage = (q, { page, facts, link, alike }) => {
  const names = (list) => list.map((d) => html(d.name)).join(', '), text = html(q.text), said = q.found.map(({ d }) => d).find((d) => d.slug === q.slug && PALS[d.said_by] && /[가-힣]/.test(d.line?.join('') ?? ''));
  const near = [...alike.slice(alike.indexOf(q) + 1), ...alike.slice(0, alike.indexOf(q))].slice(0, ALIKE);
  return {
    file: q.file, title: `${text} AI에게 들킨 이름 | 못 찾겠다 꾀꼬리!`,
    about: `“${text}” 질문에 AI 6곳이 내놓은 답변에서 찾은 이름이에요. ${names(q.found.map(({ d }) => d))} 등이 나왔고${q.hidden.length ? `, ${names(q.hidden)} 등은 아직 안 나왔어요` : ', 누르면 AI마다 뭐라고 했는지 볼 수 있어요'}.`,
    h1: `“${text}”`, small: true, lead: '내가 아는 이름도 들켰는지 AI&nbsp;6곳의 최근 답변 전체에서 찾아 드려요.', ask: page.ask, hint: `예: ${page.hint}`, pals: page.pals, thing: page.kind, facts,
    among: [cards('이 질문에서 들킨 이름 몇 개를 골랐어요', q.found.map(({ d, ais }) => card(d, `AI ${ais.length}곳`))), said ? `<section class="name-say"><h2>${PALS[said.said_by][1]}의 추천</h2>
      <blockquote><p>${html(said.line.join(''))}</p></blockquote>
      <p>${day(said.said_on)} 답변 그대로라 사실과 다를 수 있어요.</p>
    </section>` : '', q.hidden.length ? cards(`AI 6곳에 아직 안 들킨 ${html(page.menu ?? page.word)}`, q.hidden.map((d) => card(d, '안 들킴'))) : ''].filter(Boolean).join('\n    '),
    asked: `<h2>AI는 뭐라고 답했을까요?</h2>
      <p>GenRank.com에서 AI마다 어떻게 답했는지 볼 수 있어요.</p>
      <p class="question-go">${link(q, 'GenRank.com에서 이 질문 보기').replace('<a ', '<a class="plain" ')}</p>${near.length ? `
    </section>
    <section class="kind-asked">
      <h2>비슷한 질문도 볼까요?</h2>
      <ul class="asked-list">
${near.map((x) => `        <li><a href="${x.file}.html">${html(x.text)}</a></li>`).join('\n')}
      </ul>` : ''}`,
  };
};
