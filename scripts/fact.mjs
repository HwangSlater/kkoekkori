// 첫 문제(picks.json 의 rating)의 정답에서 보여 주는 사실: 역대 시청률 1~20위 드라마(fact.json) 가운데 AI 추천에 한 번도 안 나온 것이 몇 편인지. 받은 답으로 쪽을 만들 때마다 다시 센다
// fact.json 의 words 는 다른 뜻으로도 쓰는 말이라 답변 글이 아니라 이름표로만 세는 제목
import { readFileSync } from 'node:fs';
import { eun, swap } from './home_page.mjs';
import { html } from './news_page.mjs';
import { tidy } from './spellings.mjs';

const LEAST = 10; // 안 나온 드라마가 이보다 적으면 놀랄 일이 아니다
const count = (n) => n.toLocaleString('ko-KR'), names = (list) => list.map(([n]) => html(n)).join(', '), ieyo = (s) => s + ((s.charCodeAt(s.length - 1) - 0xac00) % 28 ? '이에요' : '예요');

/** rows 는 받은 답 전부, sets 는 만든 문제들(picks.mjs) */
export const makeFact = (rows, sets) => {
  const { id, source, dramas, words } = JSON.parse(readFileSync(new URL('fact.json', import.meta.url), 'utf8')), set = sets.find((x) => x.id === id), tags = new Set(rows.filter((r) => r.kind === set?.kind).flatMap((r) => r.names.map(tidy))), bodies = rows.map((r) => tidy(r.body));
  const said = ([name]) => {
    const key = tidy(name); if (tags.has(key)) return true; const at = words.includes(name) ? -1 : bodies.findIndex((b) => b.includes(key));
    if (at >= 0) console.warn(`「${rows[at].question}」의 답변 글에 ${name} 글자가 있어 나온 것으로 세요. 다른 뜻이면 scripts/fact.json 의 words 에 넣어 주세요`); return at >= 0;
  };
  const seen = dramas.filter(said), hidden = dramas.filter((d) => !seen.includes(d)); if (!set) throw new Error(`첫 문제(${id})가 빠졌어요. scripts/picks.json 에서 이름을 바꿔 주세요`); if (hidden.length < LEAST || !seen.length) throw new Error(`안 나온 드라마가 ${hidden.length}편이라 첫 문제로 쓸 수 없어요`);
  return { set, source, seen, hidden, total: dramas.length };
};

/** picks.js 에 적을 만큼만 */
export const factFile = ({ set, seen, hidden, total }) => ({ id: set.id, total, hidden, seen: seen.map(([n]) => n) });

/** 첫 문제와 그 정답, 아래의 드라마 구역, 자세히 보는 창을 첫 화면의 HTML 에 적는다. 스크립트가 없어도 문제와 근거를 읽을 수 있다 */
export const factPage = (home, { set, source, seen, hidden, total }, { until, asked, question, korean }) => {
  const link = ([slug, text]) => `<a class="link" href="${question}${html(slug)}" target="_blank" rel="noopener">${html(text)}</a>`, rates = (list) => list.map(([n, rate]) => `\n        <li><b>${html(n)}</b> <span>${rate}%</span></li>`).join(''), end = '\n      ';
  const { asks, word, note, art } = set, answer = set.names.find(([, ais]) => !ais)[0];
  const picks = set.names.map(([n], i) => `\n            <button class="pick" type="button" data-name="${n}"><i class="pick-art" data-thing="${art}" data-look="${i}" aria-hidden="true"></i><i class="pick-bush" data-prop="shrub" aria-hidden="true"></i><i class="pick-hand" data-prop="hands" aria-hidden="true"></i><b>${n}</b></button>`).join('');
  return [
    ['data-set-lead', `<span>AI 여섯이 한 번도 추천하지 않은 <mark>${html(word)}</mark>${eun(word)}?</span><span>${html(note)}</span>`], ['data-set-trio', `${picks}\n          `],
    ['data-set-answer', `<p class="hint">정답은 ${html(answer)}. 역대 시청률 1~${total}위 드라마 중 ${hidden.length}편이 그랬어요. ${names(hidden)}. ${korean(until)}까지 AI 6곳에 물어본 질문 ${count(asked)}개의 답변에 한 번도 안 나왔어요.</p><p class="hint">자바스크립트를 켜면 다섯 문제를 풀고 친구와 점수를 겨룰 수 있어요</p>`],
    ['data-fact-title', `역대 시청률 1~${total}위 드라마 중 ${hidden.length}편은 AI&nbsp;추천에 한&nbsp;번도 없었어요`], ['data-fact-say', `“${link(asks[0])}” 같은 드라마 질문 ${asks.length}개에 AI 6곳이 뭐라고 답했는지 모두 찾아봤어요. 추천에 나온 드라마는 ${ieyo(names(seen))}.`],
    ['data-fact-hidden-title', `AI 추천에 한 번도 안 나온 ${hidden.length}편`], ['data-fact-hidden', rates(hidden) + end], ['data-fact-seen-title', `AI가 추천한 ${seen.length}편`], ['data-fact-seen', rates(seen) + end],
    ['data-fact-asks-title', `물어본 드라마 질문 ${asks.length}개`], ['data-fact-asks', asks.map((q) => `\n        <li>${link(q)}</li>`).join('') + end],
    ['data-fact-source', `${korean(until)}까지 모은 답변이에요. 다른 질문까지 모두 ${count(asked)}개의 답변에도 안 나왔어요. 최고 시청률은 위키백과 <a class="link" href="${source.url}" target="_blank" rel="noopener">${html(source.title)}</a> 문서(CC&nbsp;BY-SA)에 있는 닐슨 전국 기준이에요.`],
  ].reduce((t, [mark, body]) => swap(t, mark, body), home);
};
