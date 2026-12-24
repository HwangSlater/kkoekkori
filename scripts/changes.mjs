// 「꾀꼬리 소식」에 쓸 이름을 고른다: 최근 주에 처음 나온 이름과, 바로 전 주까지 나오다가 사라진 이름.
// 물어보지 않았거나 답을 못 받아서 안 나온 것을 숨었다고 하지 않게, 두 주에 똑같이 물어본 질문에 두 번 다 답한 AI의 답변만 견준다
import { trimmed } from './answers.mjs';
import { tidy } from './spellings.mjs';

const KINDS = ['책', '영화', '음악', '섬', '카페', '맛집']; // 그림이 있는 종류
const SHOPS = new Set(['카페', '맛집']), TITLED = new Set(['책', '영화']);
const LEAST = 2, LEAD = 3, LETTERS = [2, 11]; // LEAST: 이만큼의 AI에서 달라진 이름만. LEAD: 머리기사는 한 질문에서 이만큼이 함께 말한 이름
const PLAIN = /^[가-힣0-9][가-힣0-9 .,!?·:&'’-]*$/, HANGUL = /[가-힣]/;
const TITLE = /[『「《〈<'‘“"]([^『「《〈<』」》〉>'’”"\n]{1,60})[』」》〉>'’”"]/g; // 책과 영화는 제목으로 적힌 이름만. 작가와 감독 이름을 거른다
const NOT_SHOP = /(시장|거리|골목|역|공원|마을|해변|해수욕장|터미널|백화점|면|탕|국밥|국수|갈비|구이|찜|회|전골|비빔밥|정식|볶음|만두|빵|커피|디저트)$/; // 가게가 아니라 장소나 메뉴 이름
const ISLAND = /[도섬]$/;
const fits = (kind, name) => PLAIN.test(name) && HANGUL.test(name) && tidy(name).length >= LETTERS[0] && tidy(name).length <= LETTERS[1] && !(SHOPS.has(kind) && NOT_SHOP.test(name)) && !(kind === '섬' && !ISLAND.test(name));
const placeOf = (question, kind) => question.match(/^(.+?) (?:\S+식 )?(?:맛집|카페) 추천해 줘$/)?.[1]?.concat(' ', kind) ?? kind;

/** weeks: 표기를 채운 답(최근 주부터), groups: 표기 묶음. 결과: { week, before(견준 주 수), fresh, gone } — 이름마다 { name, kind, what, ais, ask: { slug, text, ais, weeks, others(함께 나온 다른 질문 수) }, last } */
export const changes = (weeks, groups, { skip = [] } = {}) => {
  const [now, prev] = weeks; if (!prev) return null;
  const family = new Map(groups.flatMap((g) => { const id = g.kind + tidy(g.names[0]); return g.names.map((n) => [g.kind + tidy(n), { id, names: g.names }]); }));
  const together = (kind) => (kind === '맛집' ? '카페' : kind), no = new Set(skip.map(tidy));
  const flat = new Map(weeks.map((w) => [w.week, w.rows.map((r) => tidy(r.body)).join('\n')]));
  const inBody = (week, names) => names.some((n) => flat.get(week).includes(tidy(n)));
  const pair = (slug, ai) => `${slug}\n${ai}`, answered = new Map(); for (const w of weeks) for (const r of w.rows) { const k = pair(r.slug, r.ai); answered.set(k, (answered.get(k) ?? new Set()).add(w.week)); }
  const both = ({ slug, ai }) => [now, prev].every((w) => answered.get(pair(slug, ai)).has(w.week)), before = (slug, ais) => Math.min(...ais.map((ai) => answered.get(pair(slug, ai)).size - 1)); // before: 그 AI 모두가 이 질문에 답한 지난 주 수

  const found = new Map();
  for (const { week, rows } of weeks) for (const r of rows) {
    if (!KINDS.includes(r.kind)) continue;
    const titles = TITLED.has(r.kind) ? new Set([...r.body.matchAll(TITLE)].map((m) => tidy(m[1]))) : null;
    for (const name of new Set(r.names.map((n) => trimmed(n, r.kind).core))) {
      const own = together(r.kind) + tidy(name), { id, names } = family.get(own) ?? { id: own, names: [name] };
      const it = found.get(id) ?? { kind: r.kind, names, written: new Map(), hits: [], titled: false }; found.set(id, it);
      if (fits(r.kind, name)) it.written.set(name, (it.written.get(name) ?? 0) + (r.body.includes(name) ? 1 : 0));
      if (titles?.has(tidy(name))) it.titled = true;
      it.hits.push({ week, slug: r.slug, text: r.question, ai: r.ai });
    }
  }

  const fresh = [], gone = [], uniq = (list) => [...new Set(list)];
  for (const { kind, names, written, hits, titled } of found.values()) {
    const name = [...written].sort((a, b) => b[1] - a[1] || a[0].length - b[0].length)[0]?.[0];
    if (!name || names.some((n) => no.has(tidy(n))) || (TITLED.has(kind) && !titled)) continue;
    const was = uniq(hits.map((h) => h.week)), isFresh = was.length === 1 && was[0] === now.week, isGone = !was.includes(now.week) && was.includes(prev.week); if (!isFresh && !isGone) continue;
    const mine = hits.filter(both), ais = uniq(mine.map((h) => h.ai)); if (ais.length < LEAST) continue;
    if (isFresh ? weeks.slice(1).some((w) => inBody(w.week, [name, ...names])) : inBody(now.week, [name, ...names])) continue; // 답 전체를 훑는 느린 확인이라 맨 나중에
    const bySlug = uniq(mine.map((h) => h.slug)).map((slug) => ({ slug, text: mine.find((h) => h.slug === slug).text, ais: uniq(mine.filter((h) => h.slug === slug).map((h) => h.ai)) })).map((q) => ({ ...q, weeks: before(q.slug, q.ais) }));
    const ask = { others: uniq(hits.map((h) => h.slug)).length - 1, ...bySlug.sort((a, b) => b.ais.length - a.ais.length || a.slug.localeCompare(b.slug))[0] };
    (isFresh ? fresh : gone).push({ name, kind, what: SHOPS.has(kind) ? placeOf(ask.text, kind) : kind, ais: uniq(hits.map((h) => h.ai)), ask, last: was.sort().at(-1) });
  }
  const order = (a, b) => b.ais.length - a.ais.length || b.ask.ais.length - a.ask.ais.length || a.name.localeCompare(b.name, 'ko');
  return { week: now.week, before: weeks.length - 1, fresh: fresh.sort(order), gone: gone.sort(order) };
};

/** 종류가 고르게 섞이도록 돌아가며 고른다. first 에 적은 이름이 이번에도 있으면 그것부터 */
export const mixed = (list, count, first = []) => {
  const early = first.map((n) => list.find((d) => tidy(d.name) === tidy(n))).filter(Boolean), out = early.slice(0, count), rest = list.filter((d) => !early.includes(d));
  while (out.length < count && rest.length) {
    const used = (k) => out.filter((d) => d.kind === k).length, least = Math.min(...rest.map((d) => used(d.kind)));
    out.push(...rest.splice(rest.findIndex((d) => used(d.kind) === least), 1));
  }
  return out;
};
/** 머리기사: 이 이름을 말한 AI 모두가 한 질문에서 함께 말한 것만. 적어 둔 이름이 이번에도 그렇다면 그것부터 */
export const leadOf = (fresh, name) => { const at = fresh.filter((d) => d.ask.ais.length >= LEAD && d.ask.ais.length === d.ais.length); return at.find((d) => tidy(d.name) === tidy(name ?? '')) ?? at.find((d) => TITLED.has(d.kind)) ?? at[0]; };
