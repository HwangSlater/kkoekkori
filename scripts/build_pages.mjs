// 종류별 쪽(site/books.html 등), 지역별 쪽(site/town/), 이름별 쪽(site/name/), 질문별 쪽(site/question/), 꾀꼬리 소식(news.html), 이용 방법의 질문 수, 바닥글 메뉴, sitemap.xml, robots.txt 를 받은 답으로 다시 쓴다. 새 주의 답을 받을 때마다 돌린다.
// 사용: node scripts/build_pages.mjs <답 폴더> [찾기 주소] [--again]   찾기 주소는 이름별 쪽에만 쓴다. 안 적으면 site/config.js 의 것. 같은 주의 답을 더 넣었으면 --again 으로 이름을 모두 다시 찾는다. 답을 넣은(load_answers.mjs) 다음에 돌린다
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { readAnswers, trimmed } from './answers.mjs';
import { changes } from './changes.mjs';
import { factFile, factPage, makeFact } from './fact.mjs';
import { proof, swap, told } from './home_page.mjs';
import { chips, lookUp, namePage } from './name_pages.mjs';
import { PALS, about, html, newsMain, pick } from './news_page.mjs';
import { words } from './nicknames.mjs';
import { HOME, count, frame, korean, landing, moreLinks, read, site, write } from './page_frame.mjs';
import { KINDS, KKO_DB, PAGES, menuOf } from './page_table.mjs';
import { makePicks, picksFile } from './picks.mjs';
import { questionPage, questionsOf } from './question_pages.mjs';
import { enrich, spellings, tidy } from './spellings.mjs';
import { townOf, townPages } from './town_pages.mjs';
import { unseen } from './unseen.mjs';
import { introduce } from './wiki_api.mjs';

const again = process.argv.includes('--again'), [, , source, lookAt] = process.argv.filter((x) => x !== '--again');
if (!source) { console.error('사용: node scripts/build_pages.mjs <답 폴더>'); process.exit(1); }
const QUESTION = 'https://www.genrank.com/ko-kr/q/'; // lint:allow url GenRank 의 질문 쪽 주소. 답변이 어디서 왔는지 밝히는 링크
const AI_COUNT = 6, LISTED = 12, REGIONS = 10; // 질문과 지역이 이보다 많으면 나머지는 접어 둔다

// ── 답 세기 ─────────────────────────────────────────────
const raw = readAnswers(source), every = raw.flatMap((w) => w.rows), groups = spellings(every, words(every, source).same), weeks = raw.map((w) => ({ ...w, rows: enrich(w.rows, groups) })), latest = weeks[0].week;
const one = new Map(groups.flatMap((g) => g.names.map((n) => [g.kind + tidy(n), tidy(g.names[0])]))); // 여러 표기는 이름 하나로 센다
const seen = new Map(), namesIn = (r) => { // 답 하나에 나온 이름들. 쪽마다 다시 세므로 한 번 정리한 것은 적어 둔다
  if (!seen.has(r)) seen.set(r, new Set(r.names.map((x) => tidy(trimmed(x, r.kind).core)).filter((x) => x.length > 1).map((x) => one.get((r.kind === '맛집' ? '카페' : r.kind) + x) ?? x)));
  return seen.get(r);
};
const factsOf = ({ kinds, first, only = () => true }) => {
  const questions = new Map(), names = new Map(); let span = 0;
  for (const { rows } of weeks) {
    const mine = rows.filter((r) => kinds.includes(r.kind) && only(r)); if (mine.length) span += 1;
    for (const r of mine) {
      if (!questions.has(r.slug)) questions.set(r.slug, r.question);
      for (const n of namesIn(r)) names.set(n, (names.get(n) ?? new Set()).add(r.ai));
    }
  }
  const by = (n) => [...names.values()].filter((s) => s.size === n).length;
  const late = (q) => (first && !first.test(q.text) ? 1 : 0);
  return { questions: [...questions].map(([slug, text]) => ({ slug, text })).sort((a, b) => late(a) - late(b) || a.slug.localeCompare(b.slug)), span, all: names.size, lone: by(1), every: by(AI_COUNT) };
};

// 위키백과와 견준 결과(fetch_wiki.mjs). 옛 주의 것이면 그사이 들킨 이름이 섞일 수 있어 쓰지 않는다
const wikiFile = join(source, 'wiki.json'), wiki = existsSync(wikiFile) ? JSON.parse(readFileSync(wikiFile, 'utf8')) : { groups: {} }, still = (g) => g && named ? { ...g, hidden: g.hidden.filter((n) => named.some((d) => d.name === n && !d.spots)) } : g, hiding = (kind) => (wiki.week === latest ? unseen(kind, still(wiki.groups[kind]), toName) : ''); // still: 찾으면 다른 이름으로 되묻는 것(파이란 → Pylon)은 뺀다
if (wiki.week !== latest) console.warn('wiki.json 이 없거나 옛 주의 것이라 「아직 안 들킨」 구역을 빼요. node scripts/fetch_wiki.mjs 를 먼저 돌려 주세요');

// scripts/news.json: lead 는 머리기사로 쓸 이름, first 는 먼저 실을 이름, skip 은 싣지 않을 이름(작가 이름, 다른 표기로 이미 나온 이름). 이번 주에 해당하지 않는 이름은 저절로 빠진다
const wishes = JSON.parse(readFileSync(new URL('news.json', import.meta.url), 'utf8')), news = pick(changes(weeks, groups, wishes), wishes);
// 이름별 쪽에 쓸 이름과 결과. 찾기에 물어보지 못하면 이름별 쪽은 그대로 둔다
const wanted = new Map([...Object.entries(KINDS).filter(([, v]) => v.page).flatMap(([k, v]) => [...v.names, ...v.quiet].map((n) => [n, k])), ...(news ? [news.lead, ...news.briefs, ...news.posters].map((d) => [d.name, d.kind]) : []), ...(wiki.week === latest ? Object.entries(wiki.groups).flatMap(([k, g]) => g.hidden.map((n) => [n, k === '산' ? '섬' : k])) : [])].filter(([, k]) => KINDS[k]?.page));
const named = await lookUp(wanted, { url: lookAt ?? KKO_DB.url, key: KKO_DB.key, file: join(source, 'names.json'), week: latest, again }).catch((e) => { console.error(`이름별 쪽은 그대로 두어요. ${e.message}`); process.exitCode = 1; return null; }) /* 다른 쪽은 끝까지 만들되, 잘 끝난 것으로 넘어가지는 않는다 */.then((list) => list?.filter((d) => KINDS[d.kind]?.page));
const shown = (named ?? []).filter((d) => d.spots && KINDS[d.kind].quiet.includes(d.name)).map((d) => `${d.name}(${d.spots}곳)`); if (shown.length) console.warn(`이제 들킨 이름이에요. site/kinds.js 의 quiet 에서 바꿔 주세요: ${shown.join(', ')}`);
const toName = (name) => { const d = named?.find((x) => x.name === name); return d ? `${d.file}.html` : `find.html#${encodeURIComponent(name)}`; }; // 이름별 쪽이 있으면 그 쪽으로
// 이름별 쪽에 넣을 위키백과의 첫 문장. 못 받으면 빼고 만든다
const intros = await introduce((named ?? []).map((d) => ({ name: d.name, like: KINDS[d.kind].wiki })), join(source, 'wiki-about.json')).catch((e) => { console.warn(`소개는 빼고 만들어요. ${e.message}`); return {}; });
const namesFor = (kinds) => (named ?? []).filter((d) => kinds.includes(d.kind));
const asks = questionsOf(named ?? [], new Map(weeks.flatMap((w) => w.rows).map((r) => [r.slug, { text: r.question, kind: r.kind }])), (n) => intros[n]?.text ?? '');

// ── 질문 목록 ───────────────────────────────────────────
const link = (q, text, label) => `<a href="${QUESTION}${html(q.slug)}" target="_blank" rel="noopener"${label ? ` aria-label="${html(label)}"` : ''}>${html(text)}</a>`;
const others = (q) => (asks.has(q.slug) ? `<span><a class="link" href="${asks.get(q.slug).file}.html" aria-label="${html(q.text ?? q.question)} 들킨 이름 보기">들킨 이름 보기</a></span>` : ''); // 질문별 쪽이 있으면 그 쪽으로 가는 링크도 단다
const items = (questions) => `<ul class="asked-list">\n${questions.map((q) => `        <li>${link(q, q.text)}${others(q)}</li>`).join('\n')}\n      </ul>`;
// 앞의 몇 개만 펼쳐 두고 나머지는 누르면 나온다. draw 는 목록 하나를 그리는 함수
const folded = (list, shown, what, draw) => { const rest = list.slice(shown); return `${draw(list.slice(0, shown))}${rest.length ? `\n      <details class="asked-more"><summary class="plain">나머지 ${what} ${count(rest.length)}${what === '질문' ? '개' : '곳'} 보기</summary>${draw(rest)}</details>` : ''}`; };
const plainList = (questions) => folded(questions, LISTED, '질문', items);
// 지역 질문: 「성수 한식 맛집 추천해 줘」에서 지역과 업종을 나눠 지역마다 한 줄로 묶는다
const regionList = (all) => {
  const rows = new Map(), questions = all.filter((q) => townOf(q.slug)), wide = all.filter((q) => !townOf(q.slug)); // wide: 지역을 묻지 않은 질문(국밥 맛집 추천해 줘)
  if (wide.length) return `${regionList(questions)}\n      <h3>지역을 묻지 않은 질문</h3>\n      ${items(wide)}`;
  for (const q of questions) { const [, place, , type] = q.text.match(/^(.+?) ((\S+식) )?(?:맛집|카페) 추천해 줘$/) ?? [, q.text]; if (!rows.has(place)) rows.set(place, []); rows.get(place).push({ q, type }); }
  const order = [...rows].sort(([a], [b]) => a.localeCompare(b, 'ko'));
  if (order.every(([, list]) => list.length === 1)) return `<ul class="asked-list is-places">\n${order.map(([place, [{ q }]]) => `        <li>${link(q, place, q.text)}</li>`).join('\n')}\n      </ul>`;
  return folded(order, REGIONS, '지역', (rows) => `<ul class="asked-list is-regions">\n${rows.map(([place, list]) => `        <li><b><a href="town/${html(townOf(list[0].q.slug))}.html">${html(place)}</a></b><span>${list.map(({ q, type }) => link(q, type ?? '전체', q.text)).join('')}</span></li>`).join('\n')}\n      </ul>`);
};

// ── 쪽 ──────────────────────────────────────────────────
const everyText = (f) => (f.every ? `6곳 모두에서 나온 이름은 <b>${count(f.every)}개</b>예요` : '6곳 모두에서 나온 이름은 아직 없어요');
const until = (f) => `${korean(latest)}${f.span > 1 ? `까지 ${f.span}주 동안의` : ''} 답변 기준이에요.`, OPEN = '누르면 GenRank.com에서 AI마다 어떻게 답했는지 볼 수 있어요.';
const countOf = (f) => `<h2>AI 답변에 나온 이름 ${count(f.all)}개</h2>
      <p>그중 <b>${count(f.lone)}개</b>는 AI 1곳에서만 나왔고, ${everyText(f)}.</p>
      <p>${until(f)}</p>`;
const pageOf = (p, f) => landing({ file: p.file, title: `나만 아는 ${p.word}, 들켰을까요? | 못 찾겠다 꾀꼬리!`,
  about: `AI 6곳에 ${menuOf(p)} 추천을 물어본 질문 ${count(f.questions.length)}개의 답변에서, 나만 아는 ${p.word}${p.eul === '을' ? '이' : '가'} 나왔는지 찾아보세요.`,
  h1: `<span>나만 아는 ${p.word},</span> 들켰을까요?`, lead: 'AI 6곳의 추천 답변에서 찾아 드려요.', ask: p.ask, hint: `예: ${p.hint}`, pals: p.pals, thing: p.kind,
  facts: countOf(f), hidden: [p.kind, ...(p.kind === '섬' ? ['산'] : [])].map(hiding).join(''), among: chips(namesFor(p.kinds), '이런 이름은 들켰을까요?'),
  asked: `<h2>AI에게 물어본 질문 ${count(f.questions.length)}개</h2>
      <p>${OPEN}</p>${p.regional ? '\n      <p><a class="link" href="town.html">지역마다 카페와 맛집을 함께 볼 수도 있어요</a></p>' : ''}
      ${p.regional ? regionList(f.questions) : plainList(f.questions)}`,
  more: moreLinks('다른 것도 찾아볼까요?', PAGES.filter((x) => x !== p).map((x) => [`${x.file}.html`, menuOf(x)]), '다른 종류') });

const kindLinks = PAGES.map((x) => [`${x.file}.html`, menuOf(x)]), { towns, townPage, townIndex } = townPages(weeks, { factsOf, items, until, open: OPEN, kinds: kindLinks }); // 지역별 쪽

// ── 이용 방법의 「어디에서 찾나요?」 ─────────────────────
// 모인 주 수가 같은 종류끼리 묶어 적는다. 쪽이 있는 종류에는 링크를 걸고, 나머지는 이름만 늘어놓고 질문 수를 더해 적는다
const REST = '그 밖';
const whereText = () => {
  const spans = new Map(), all = new Set(), names = Object.keys(JSON.parse(readFileSync(new URL('../supabase/kinds.json', import.meta.url), 'utf8')));
  const paged = PAGES.map((p) => ({ kinds: p.kinds, page: p })), rest = names.filter((k) => !PAGES.some((p) => p.kinds.includes(k))).map((k) => ({ kinds: [k] }));
  for (const { kinds, page } of [...paged, ...rest]) {
    const { questions, span } = factsOf({ kinds }); if (!questions.length) continue;
    questions.forEach((q) => all.add(q.slug)); const group = spans.get(span) ?? { linked: [], names: [], n: 0 };
    if (page) group.linked.push(`<a class="link" href="${page.file}.html">${menuOf(page)} ${count(questions.length)}개</a>`);
    else { group.n += questions.length; if (kinds[0] !== REST) group.names.push(kinds[0]); }
    spans.set(span, group);
  }
  const lines = [...spans].sort(([a], [b]) => b - a).map(([span, { linked, names: others, n }]) => `${[...linked, ...(n ? [`${others.length ? `${others.join(', ')} 등 ` : '그 밖의 '}질문 ${count(n)}개`] : [])].join(', ')}는 ${span > 1 ? `최대 ${span}주` : '최근 한 주'}`);
  return `GenRank는 매주 AI ${AI_COUNT}곳에 같은 질문을 하고 답변을 모으는 서비스예요. 그중 질문 ${count(all.size)}개의 답변에서 찾아요. ${lines.join(', ')} 답변이 있어요. 카페와 맛집은 성수, 강릉, 전주 같은 <a class="link" href="town.html">${count(towns.length)}개 지역</a>에서 물어봤어요. ${korean(latest)}까지의 답변 기준이에요.`;
};
// 바닥글 메뉴는 종류별 쪽이 늘 때마다 함께 바뀐다. 없는 주소에서 열리는 404 는 주소가 / 로 시작해야 한다
const foot = (at) => { const to = ([file, name]) => `<a href="${at}${file}.html">${name}</a>`; return `${[['find', '이름 찾기'], ['news', '꾀꼬리 소식'], ['quiz', '오늘의 문제'], ['how', '이용 방법'], ['town', '지역별로 보기']].map(to).join('')}<details><summary>종류별로 보기</summary><span>${PAGES.map((p) => to([p.file, menuOf(p)])).join('')}</span></details>`; };
for (const [file, at] of [['index.html', ''], ['find.html', ''], ['how.html', ''], ['404.html', '/']]) write(file, read(file).replace(/(<nav aria-label="아래 메뉴">)[\s\S]*?(<\/nav>)/, (_, a, b) => a + foot(at) + b));
for (const file of ['index.html', 'find.html', 'how.html', '404.html']) write(file, read(file).replace(/(<span data-until>)[^<]*/, (_, a) => `${a}${korean(latest)}까지의 AI 답변`));
// 이름 찾기의 섬 구역: 센 수와, 아직 한 번도 안 나온 섬 이름 셋. 지금 적힌 이름이 아직 안 나왔으면 그대로 둔다
if (wiki.week === latest && wiki.groups['섬']) {
  const { total, found, hidden } = wiki.groups['섬'], home = read('find.html'), was = [...home.match(/<div class="duo-art isles[\s\S]*?<\/div>/)[0].matchAll(/<b>([^<]+)<\/b>/g)].map((m) => m[1]), next = hidden.filter((n) => !was.includes(n)), now = was.map((n) => (hidden.includes(n) ? n : next.shift() ?? n));
  write('find.html', home.replace(/(<h2 data-isles>)[^<]*/, (_, a) => `${a}한국의 섬 이름 ${count(total)}개 중 ${count(found)}개만 들켰어요`).replace(/<div class="duo-art isles[\s\S]*?<\/div>/, (art) => art.replace(/<b>[^<]+<\/b>/g, () => `<b>${now.shift()}</b>`)));
}
// 증서(첫 화면과 이름 찾기)와 들킨 이름 구역(이름 찾기): 실제 결과와 GenRank 의 그 질문
if (named) {
  const sample = factsOf({ kinds: ['섬'] }).questions.find((q) => /여행지/.test(q.text)) ?? factsOf({ kinds: ['섬'] }).questions[0], given = { named, question: QUESTION, sample }, home = proof(read('find.html'), given);
  write('index.html', proof(read('index.html'), given)); write('find.html', news ? told(home, { news, named, question: QUESTION, to: toName }) : home);
}
// 첫 화면의 문제. 첫 문제(드라마)는 답에서 바로 세고, 나머지는 찾기에 물어보지 못하면 전에 만든 문제를 그대로 둔다
const picks = await makePicks(every, { url: lookAt ?? KKO_DB.url, key: KKO_DB.key, file: join(source, 'picks.json'), week: latest, again }).catch((e) => { console.error(`첫 화면의 문제는 그대로 두어요. ${e.message}`); process.exitCode = 1; });
if (picks) { const fact = makeFact(every); write('picks.js', picksFile(picks, factFile(fact))); write('index.html', swap(factPage(read('index.html'), fact, { ...picks, question: QUESTION, korean }), 'data-set-count', String(picks.sets.length + 1))); console.log('문제', picks.sets.length, '드라마', fact.hidden.length, '/', fact.total); }
write('how.html', read('how.html').replace(/(<p [^>]*data-kinds>)[\s\S]*?(<\/p>)/, (_, a, b) => a + whereText() + b));

// 답을 받지 않은 종류와 지역의 쪽은 전에 만든 것을 그대로 둔다
for (const p of PAGES) { const f = factsOf(p); if (!f.questions.length) { console.warn(`${p.kind}: 받은 답이 없어서 ${p.file}.html 은 그대로 두어요`); continue; } write(`${p.file}.html`, pageOf(p, f)); console.log(p.file, `질문 ${f.questions.length}개, 이름 ${f.all}개, 한 곳만 ${f.lone}개, 여섯 곳 ${f.every}개, ${f.span}주`); }
if (towns.length) {
  const list = towns.map((t) => [`town/${t.slug}.html`, townPage(t)]), all = townIndex(); // 모두 만든 뒤에 바꿔 놓는다
  rmSync(new URL('town/', site), { recursive: true, force: true }); mkdirSync(new URL('town/', site)); // 없어진 지역의 쪽이 남지 않게 새로 만든다
  write('town.html', all); list.forEach(([file, text]) => write(file, text)); console.log('지역', towns.length);
}
// ── 이름별 쪽 ──────────────────────────────────────────
if (named) {
  rmSync(new URL('name/', site), { recursive: true, force: true }); mkdirSync(new URL('name/', site)); const KIN = 6, lists = new Map(PAGES.map((p) => [p, factsOf(p).questions]));
  for (const d of named) {
    const p = PAGES.find((x) => x.kinds.includes(d.kind)), mates = namesFor(p.kinds), at = mates.indexOf(d), kin = [...mates.slice(at + 1), ...mates.slice(0, at)].slice(0, KIN);
    const { title, about: tells, main } = namePage(d, { kin, intro: intros[d.name], questions: lists.get(p), others, page: { file: p.file, menu: menuOf(p), kinds: p.kinds }, link, korean, crew: Object.keys(PALS) });
    write(`${d.file}.html`, frame({ file: d.file, title: `${title} | 못 찾겠다 꾀꼬리!`, share: title, about: tells, image: p.file, cls: 'p-kind p-name', main }));
  }
  console.log('이름', named.length);
  // ── 질문별 쪽 ────────────────────────────────────────
  rmSync(new URL('question/', site), { recursive: true, force: true }); mkdirSync(new URL('question/', site));
  for (const q of asks.values()) {
    const p = PAGES.find((x) => x.kinds.includes(q.kind)), f = factsOf({ kinds: [q.kind], only: (r) => r.slug === q.slug }), own = q.kind === p.kind ? p : { ...p, kind: q.kind, hint: KINDS[q.kind].names.at(-1) }; // 게임 쪽에 함께 두는 만화는 제 그림과 보기를 쓴다
    write(`${q.file}.html`, landing({ ...questionPage(q, { page: own, facts: countOf(f), link, alike: [...asks.values()].filter((x) => x.kind === q.kind) }), image: p.file, more: moreLinks('다른 것도 찾아볼까요?', kindLinks, '종류') }));
  }
  console.log('질문', asks.size);
}
// ── 꾀꼬리 소식 ─────────────────────────────────────────
if (news) {
  write('news.html', frame({ file: 'news', title: '꾀꼬리 소식 | 못 찾겠다 꾀꼬리!', about: html(about(news)), cls: 'p-news', css: ['news.css'], main: newsMain(news, { question: QUESTION, date: korean(news.week), to: toName, hidden: hiding('섬') }) }));
  const line = (d) => `${d.name}(${d.what}, ${d.ais.length}곳)`; console.log('소식', line(news.lead), '/ 새로 들킴', news.briefs.map(line).join(', '), '/ 다시 숨음', news.posters.map(line).join(', '));
} else console.log('달라진 이름이 모자라 꾀꼬리 소식은 그대로 두었어요');

// ── 풍경을 함께 쓰는 쪽 ──────────────────────────────────
// 풍경은 첫 화면(index.html)에서 그대로 가져온다. 게시판과 지난번에 찾은 이름은 뺀다
const sceneOf = (file) => read(file).match(/<section class="stage"[^>]*>\s*([\s\S]*?)\s*<div class="center">/)[1], bare = sceneOf('index.html').replace(/\s*<a class="bulletin"[\s\S]*?<\/a>/, '').replace(/<div class="depth" data-move="14" data-recall><\/div>/, '');
write('find.html', read('find.html').replace(sceneOf('find.html'), () => bare)); // 이름 찾기의 결과 화면
// ── 숨은 이름 맞히기: 그냥 열면 오늘의 문제, 친구가 보낸 링크로 열면 친구가 낸 문제 ──────────────────────────────
{
  const title = '수풀에 숨은 이름을 맞혀 보세요';
  write('quiz.html', frame({ file: 'quiz', title: `오늘의 문제, ${title} | 못 찾겠다 꾀꼬리!`, share: title, about: 'AI가 추천하면서 한 말에서 이름만 가렸어요. 힌트를 보고 어떤 이름인지 맞혀 보세요.', cls: 'p-quiz', state: 'home', css: ['quiz.css'],
    js: ['icons', 'cast', 'art', 'kinds', 'config', 'sound', 'db', 'secret', 'cards', 'shell', 'life', 'quiz'].map((f) => `${f}.js`), main: `  <main>
    <section class="stage" data-base="2">
      ${bare}
      <div class="center">
        <div class="panel p-home quiz-box"><h1 class="quiz-title">${title}</h1><p class="quiz-lead">AI가 추천하면서 한 말에서 이름만 가렸어요. 다른 AI의 말과 초성을 힌트로 볼 수 있고, 문제는 날마다 바뀌어요.</p></div>
      </div>
    </section>
  </main>` }));
}

// 이번에 새로 만들지 않은 쪽도 그대로 있으므로 폴더에 있는 쪽을 모두 적는다
const pagesIn = (dir) => (existsSync(new URL(`${dir}/`, site)) ? readdirSync(new URL(`${dir}/`, site)).filter((f) => f.endsWith('.html')).sort().map((f) => `${dir}/${f.slice(0, -5)}`) : []);
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${['', 'find', 'news', 'quiz', 'how', ...PAGES.map((p) => p.file), 'town', ...['town', 'name', 'question'].flatMap(pagesIn)].map((f) => `  <url><loc>${HOME}${encodeURI(f)}</loc><lastmod>${latest}</lastmod></url>`).join('\n')}\n</urlset>\n`); // lint:allow url sitemap 형식의 이름표
write('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${HOME}sitemap.xml\n`);
