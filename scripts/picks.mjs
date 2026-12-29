// 첫 화면의 문제(site/picks.js). 누구나 아는 이름 셋(picks.json 에 직접 고른 것) 가운데 하나만 AI 추천에 한 번도 안 나왔다
// 몇 곳이 추천했는지는 화면과 똑같이 나오도록 직접 세지 않고 사이트가 쓰는 찾기(look)에 물어본다. 새 답에서 정답이 들켰거나 나머지가 너무 적게 나오면 그 문제는 빼고 알려 준다
import { readFileSync } from 'node:fs';
import { lookUp } from './name_pages.mjs';
import { PALS } from './news_page.mjs';
import { tidy } from './spellings.mjs';

const LEAST = 3, SHORTEST = 4; // 나머지 두 이름은 AI 몇 곳은 추천했어야 하는지, 글자가 우연히 겹치기 쉬워 원문과 맞춰 보지 않는 길이
const AIS = Object.keys(PALS); const HEAD = 'window.PICKS = '; // picks.js 가 시작하는 글
const spotsAt = (d, slug) => (slug === d.slug ? [...new Set(d.weeks.flatMap((w) => w.ais))] : d.also.find((q) => q.slug === slug)?.ais ?? []);

/** 문제를 만든다. rows 는 받은 답 전부, at 은 찾기에 물어볼 때 쓸 값(lookUp 과 같다). 결과: { until, asked, sets } */
export const makePicks = async (rows, at) => {
  const wishes = JSON.parse(readFileSync(new URL('picks.json', import.meta.url), 'utf8')), text = new Map(rows.map((r) => [r.slug, r.question])), bodies = rows.map((r) => tidy(r.body)), bySlug = new Map(); rows.forEach((r, i) => bySlug.set(r.slug, [...(bySlug.get(r.slug) ?? []), { ai: r.ai, body: bodies[i], names: r.names.map(tidy) }]));
  // 질문 하나에서 이 이름을 추천한 AI. 찾기는 다른 질문을 몇 개까지만 돌려주므로 이름표로 한 번 더 센다. 답변 글에 이름이 아예 없으면 별명이 잘못 이어진 것이라 세지 않는다(개그콘서트 = KBS)
  const spotsIn = (d, slug) => { const keys = [d.name, d.aka].filter(Boolean).map(tidy), list = bySlug.get(slug) ?? []; return list.some((r) => keys.some((k) => r.body.includes(k))) ? [...new Set([...spotsAt(d, slug), ...list.filter((r) => keys.some((k) => r.names.includes(k))).map((r) => r.ai)])] : []; };
  const found = new Map((await lookUp(new Map(wishes.flatMap((s) => s.names.map((n) => [n, s.kind]))), at)).map((d) => [d.name, d])), drop = (s, why) => { console.warn(`문제 「${s.word}」을 뺐어요. ${why}. scripts/picks.json 에서 이름을 바꿔 주세요`); return []; };
  const sets = wishes.flatMap((s) => {
    const three = s.names.map((n) => found.get(n)), lost = s.names.filter((n, i) => !three[i]); if (lost.length) return drop(s, `${lost.join(', ')}: 다른 이름으로도 나와요`);
    const hidden = three.filter((d) => !d.spots), rare = three.filter((d) => d.spots && (d.spots < LEAST || !d.named)); // named: 이름표로 분명히 적은 AI. 하나도 없으면 다른 뜻으로 쓴 말일 수 있다
    if (hidden.length !== 1) return drop(s, hidden.length ? `안 나온 이름이 ${hidden.length}개예요` : '이제 셋 다 나왔어요'); if (rare.length) return drop(s, `${rare.map((d) => `${d.name}(${d.named}곳)`).join(', ')}: 추천한 AI 가 적어요`);
    // 이름표에는 없어도 답변 글에 그대로 적혀 있으면 「한 번도 안 나왔다」고 할 수 없다. 영문이나 다른 표기(aka)도 함께 본다. 짧은 이름은 다른 말의 일부일 수 있어 알리기만 한다
    for (const name of [hidden[0].name, ...(s.aka ?? [])]) {
      const key = tidy(name), said = rows[bodies.findIndex((b) => b.includes(key))]; if (!said) continue;
      const why = `「${said.question}」의 답변에 ${name} 글자가 있어요`; if (key.length >= SHORTEST) return drop(s, why); console.warn(`${why}. 다른 말의 일부인지 봐 주세요`);
    }
    const row = (slug) => [slug, text.get(slug), three.map((d) => spotsIn(d, slug).length)], sum = ([, , n]) => n[0] + n[1] + n[2], best = (list) => list.map(row).sort((a, b) => sum(b) - sum(a)), asks = s.asks.filter((q) => text.has(q)), more = [...new Set(three.flatMap((d) => (d.spots ? [d.slug, ...d.also.map((q) => q.slug)] : [])))].filter((q) => !asks.includes(q) && text.has(q));
    if (!asks.length) return drop(s, '이 주제의 질문이 없어요');
    for (const d of three) { const all = new Set([...asks, ...more].flatMap((q) => spotsIn(d, q))).size; if (d.spots && all !== d.spots) console.warn(`${d.name}: 질문마다 센 AI ${all}곳, 찾기 결과 ${d.spots}곳`); }
    return [{ id: s.id, word: s.word, ...(s.short && { short: s.short }), kind: s.kind, art: s.art, ...(s.note && { note: s.note }), weeks: hidden[0].checked[s.kind]?.[1] ?? 1, names: three.map((d) => [d.name, d.spots ? AIS.flatMap((a, i) => (d.ais.includes(a) ? [i] : [])).join('') : '']), asks: best(asks), more: best(more).filter(sum) }];
  });
  if (!sets.length) throw new Error('낼 수 있는 문제가 없어요'); const [one] = found.values(); return { until: one.week, asked: one.asked, sets, spotsOf: (name) => found.get(name)?.spots ?? 0 };
};

const TELL_WEEKS = 8, DAY_MS = 24 * 3600 * 1000; // 들킨 이름을 이만큼 알려 준다
/** 전에 낸 문제의 정답 가운데 새 답변에서 추천된 이름. 그 문제를 푼 사람이 다시 오면 꾀꼬리가 알려 준다. old 는 전에 만든 picks.js 의 값. 결과: [{ id, name, spots, on }] */
export const outSince = (old, { until, sets, spotsOf }) => {
  const hidden = (s) => s.names.find(([, ais]) => !ais)[0], still = new Set(sets.map(hidden)), young = ({ on }) => Date.parse(until) - Date.parse(on) < TELL_WEEKS * 7 * DAY_MS;
  const fresh = old.until < until ? old.sets.map((s) => ({ id: s.id, name: hidden(s), spots: spotsOf(hidden(s)), on: until })).filter((x) => x.spots) : [];
  return [...fresh, ...(old.out ?? []).filter((x) => young(x) && !fresh.some((y) => y.name === x.name))].filter((x) => !still.has(x.name));
};

/** 전에 만든 site/picks.js 의 값. 코드로 돌리지 않고 글로만 읽는다 */
export const picksOf = (text) => JSON.parse(text.slice(text.indexOf(HEAD) + HEAD.length, text.lastIndexOf('}') + 1));
/** site/picks.js 에 적을 글. 같은 질문이 여러 문제에 나오므로 질문은 한 번만 적고 문제에는 그 차례를 적는다 */
export const picksFile = ({ sets, spotsOf, ...head }, fact) => {
  const table = new Map(), rowsOf = (list) => list.map(([slug, text, spots]) => { if (!table.has(slug)) table.set(slug, [table.size, text]); return [table.get(slug)[0], ...spots]; });
  const lines = sets.map((s) => JSON.stringify({ ...s, asks: rowsOf(s.asks), more: rowsOf(s.more) })), questions = [...table].map(([slug, [, text]]) => JSON.stringify([slug, text]));
  return `// scripts/picks.mjs 가 받은 답으로 만든다. 고칠 때는 scripts/picks.json 을 고친다. questions 는 [GenRank 질문, 글], names 는 [이름, 추천한 AI 의 차례(cards.js 의 ORDER)], asks 와 more 는 [questions 의 차례, 이름마다 추천한 AI 수 셋]. fact 는 첫 문제의 정답에서 보여 주는 드라마 스무 편(scripts/fact.mjs), out 은 전에 냈던 정답 가운데 새로 추천된 이름
${HEAD}${JSON.stringify({ ...head, fact }).slice(0, -1)},"questions":[${questions.join(',')}],"sets":[
${lines.join(',\n')}
]};
`;
};
