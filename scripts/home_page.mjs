// 첫 화면(site/index.html)과 이름 찾기(site/find.html)의 소개 구역을 받은 답으로 고쳐 쓴다. 스크립트가 돌기 전에도 실제 결과와 GenRank 의 그 질문으로 가는 링크가 보이게 HTML 에 적어 둔다
import { PALS, html } from './news_page.mjs';

const SAID = 2, MORE = 3, WHO = 3; // 대화로 보일 AI 수, 함께 적는 이름 수, 추천한 AI 이름을 모두 적는 한도
const TITLED = new Set(['책', '영화']);
const day = (iso) => { const [, m, d] = iso.split('-').map(Number); return `${m}월&nbsp;${d}일`; };
const eun = (s) => ((s.charCodeAt(s.length - 1) - 0xac00) % 28 > 0 ? '은' : '는'); // 이름은 한글로 끝나는 것만 싣는다
const called = (d) => html(TITLED.has(d.kind) ? `「${d.name}」` : d.name);
// mark 가 붙은 요소의 속을 바꾼다. 안에 같은 태그가 없는 요소에만 쓴다
export const swap = (text, mark, body) => { const at = new RegExp(`(<(\\w+)[^>]* ${mark}(?=[ >])[^>]*>)[\\s\\S]*?(</\\2>)`); if (!at.test(text)) throw new Error(`HTML 에 ${mark} 자리가 없어요`); return text.replace(at, (_, a, tag, b) => a + body + b); };

/** 새로 들킨 이름 하나(머리기사)를 AI 가 한 말 그대로 보여 주고, 같은 날 새로 들킨 이름을 이어 적는다 */
export const told = (text, { news, named, question, to }) => {
  const { lead, briefs, week } = news, d = named.find((x) => x.name === lead.name); if (!d?.says?.length) return text;
  const ask = (slug, words) => `<a class="link" href="${question}${html(slug)}" target="_blank" rel="noopener">${words}</a>`, since = lead.ask.weeks > 1 ? `지난 ${lead.ask.weeks}주 동안` : '그 전 주에는';
  const said = d.says.slice(0, SAID).map(({ ai, line: [before, hit, after] }) => `\n          <li><span class="pet" data-animal="${PALS[ai][0]}" aria-hidden="true"></span><div><b>${PALS[ai][1]}</b><p>${html(before)}<mark>${html(hit)}</mark>${html(after)}</p></div></li>`).join('');
  const who = d.ais.length <= WHO ? `(${d.ais.map((ai) => PALS[ai][1].replaceAll(' ', '&nbsp;')).join(', ')})` : ''; // 대화에는 일부만 보이므로 어느 곳인지 적는다
  const say = `${called(d)}${eun(d.name)} ${since} 안 나오다가 ${day(week)}에 AI&nbsp;${d.spots}곳${who}이 추천했어요. ${ask(d.slug, 'GenRank.com에서 이 질문 보기')}`;
  const more = briefs.slice(0, MORE).map((b) => `\n          <li><a href="${to(b.name)}"><b>${html(b.name)}</b> <span>${html(b.what)}, AI&nbsp;${b.ais.length}곳</span></a> ${ask(b.ask.slug, `“${html(b.ask.text)}”`)}</li>`).join('');
  return [['data-told-ask', html(d.question)], ['data-told-said', `${said}\n        `], ['data-told-say', say], ['data-told-day', `${day(week)}에 새로 들킨 이름`], ['data-told-more', `${more}\n        `]].reduce((t, [mark, body]) => swap(t, mark, body), text);
};

/** 증서로 보여 주는 이름이 아직 안 나왔는지 확인하고 날짜와 질문 수를 고친다. sample 은 그 이름을 물어볼 만한 질문 하나 */
export const proof = (text, { named, question, sample }) => {
  const name = text.match(/class="proof-cert" data-name="([^"]+)"/)[1], d = named.find((x) => x.name === name);
  if (!d || d.spots) { console.warn(`증서로 보여 주는 「${name}」을 다른 이름으로 바꿔 주세요. 이제 들켰거나 찾아보지 못했어요`); return text; }
  const say = `${html(name)}${eun(name)} “<a class="link" href="${question}${html(sample.slug)}" target="_blank" rel="noopener">${html(sample.text)}</a>” 등 질문 ${d.asked.toLocaleString('ko-KR')}개의 답변에 한 번도 안 나왔어요.`;
  const dated = text.replace(/(class="proof-cert" data-name="[^"]+")[^>]*/, `$1 data-week="${d.week}" data-span="${d.span}" data-asked="${d.asked}"`); return dated.includes('data-proof-say') ? swap(dated, 'data-proof-say', say) : dated; // 첫 화면에는 증서만 있다
};
