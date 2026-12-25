// 이름마다 하나씩 있는 쪽(site/name/굴업도.html). 화면에 이미 나와 있는 이름(이어 찾기에 권하는 이름, 꾀꼬리 소식, 아직 안 들킨 이름)만 만든다
// 결과는 화면과 똑같이 나오도록 답을 직접 세지 않고 사이트가 쓰는 찾기(look)에 물어본다
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { PALS, html } from './news_page.mjs';
import '../site/sound.js';

const GAP_MS = 2500, WAIT_MS = 15000, KIN = 10, QUESTIONS = 6; // 묻는 사이(1분에 물어볼 수 있는 횟수를 넘지 않게), 기다리는 시간, 함께 보일 이름 수와 질문 수
const LEVELS = ['안 들킴', '살짝 들킴', '꽤 들킴', '많이 들킴'];
// 들켰다가 다시 숨은 이름. 판정은 화면(site/cards.js 의 hid)과 같다
const hid = (d) => { const [now, ...past] = d.weeks ?? []; return Boolean(d.spots && d.last < d.week && now?.on === d.week && past.some((w) => w.ais.some((a) => now.all.includes(a)))); };
const levelOf = (d) => (hid(d) ? '다시 숨음' : LEVELS[Math.min(d.spots, LEVELS.length - 1)]), stateOf = (d) => (hid(d) ? '들켰다가 다시 숨었어요' : d.spots ? `${levelOf(d).split(' ')[0]} 들켰어요` : '아직 안 들켰어요');
export const slugOf = (name) => name.normalize('NFC').toLowerCase().replace(/[^가-힣a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// 실제 찾기에 물을 때는 부를 때마다 쉰다. 안 들킨 이름은 두세 번 부르게 되어, 이름마다 쉬면 한도를 넘는다
const ask = async (fn, body, { url, key }) => { if (new URL(url).hostname !== 'localhost') await new Promise((r) => { setTimeout(r, GAP_MS); }); const res = await fetch(`${url}/rest/v1/rpc/${fn}`, { method: 'POST', headers: { apikey: key, 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(WAIT_MS) }); if (!res.ok) throw new Error(`찾기 ${res.status} ${body.p_name ?? ''}`); return res.json(); };
// 한 곳도 안 나왔으면 화면(site/app.js 의 find)처럼 원래 이름(aka)이나 다르게 적힌 같은 이름이 있는지 본다(셀레스테 = Celeste). 있으면 안 들킨 이름이 아니다
const twinOf = async (name, aka, at) => { if (aka && (await ask('look', { p_name: aka, p_kind: null }, at)).spots) return aka; const q = globalThis.Sound.ask(name), other = q && globalThis.Sound.nearest(name, await ask('alike', { p_keys: q.keys, p_hangul: q.hangul, p_length: q.length }, at)); return other && (await ask('look', { p_name: other, p_kind: null }, at)).spots ? other : undefined; };

// 나왔어도 원래 이름으로 더 많이 나왔으면 화면은 그 이름으로 되묻는다(유퀴즈 1곳, 유 퀴즈 온 더 블럭 6곳)
const fuller = async (d, at) => (d.aka && (await ask('look', { p_name: d.aka, p_kind: null }, at)).spots > d.spots ? d.aka : undefined);

/** 이름들을 찾아본다. wanted: Map(이름 → 종류), file: 받아 둔 결과. 새 주가 아니면 이미 찾은 이름은 다시 묻지 않는다 */
export const lookUp = async (wanted, { url, key, file, week, again }) => {
  const kept = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : { names: {} }, done = kept.week === week && !again ? kept.names : {};
  const all = new Map([...Object.entries(kept.names).map(([n, d]) => [n, d.kind]), ...wanted]); // 한 번 만든 쪽은 소식에서 빠져도 주소가 남게 계속 만든다
  for (const [name, kind] of all) {
    if (done[name]) continue;
    const d = await ask('look', { p_name: name, p_kind: null }, { url, key }); if (d.week !== week) throw new Error(`찾기에는 아직 ${d.week} 답이 들어 있어요`);
    done[name] = { ...d, kind: d.kind ?? kind, twin: d.spots ? await fuller(d, { url, key }) : await twinOf(name, d.aka, { url, key }) }; writeFileSync(file, JSON.stringify({ week, names: done }));
  }
  const twins = [...all.keys()].filter((n) => done[n].twin); if (twins.length) console.warn(`다른 표기로 나온 이름이라 쪽을 만들지 않아요: ${twins.map((n) => `${n}(${done[n].twin})`).join(', ')}`);
  // 다른 뜻이거나 다른 표기일 수 있어 화면에서 되묻는 이름은 쪽으로 만들지 않는다
  return [...all.keys()].map((n) => ({ ...done[n], name: n })).filter((d) => !d.twin && (!d.spots || d.sure !== false) && slugOf(d.name)).map((d) => ({ ...d, file: `name/${slugOf(d.name)}` }));
};

const day = (iso) => { const [, m, d] = iso.split('-').map(Number); return `${m}월&nbsp;${d}일`; }, namesOf = (ais) => ais.map((a) => PALS[a][1]).join(', '), glued = (ais) => html(ais.map((a) => PALS[a][1].replaceAll(' ', '\u00a0')).join(', ')); // glued 는 이름 중간에서 줄이 바뀌지 않게
const chip = (d) => `<li><a href="${d.file}.html"><b>${html(d.name)}</b><span>${levelOf(d)}</span></a></li>`;
/** 종류별 쪽에 넣는 이름 목록 */
export const chips = (list, title) => (list.length ? `<section class="kind-names">
      <h2>${title}</h2>
      <ul>${list.slice(0, KIN).map(chip).join('')}</ul>
    </section>` : '');

/** 쪽 하나. kin: 같은 종류의 다른 이름, intro: 위키백과의 첫 문장 { title, text, url }(없으면 뺀다), questions: 그 종류에 물어본 질문, page: 그 종류의 쪽 { file, menu }, link: 질문 링크를 그리는 함수, others: 질문별 쪽으로 가는 링크를 그리는 함수, korean: 날짜를 적는 함수 */
export const namePage = (d, { kin, intro, questions, others, page, link, korean, crew }) => {
  // 안 나온 이름은 그 쪽에 모은 종류의 질문 수로, 나온 이름은 화면의 결과와 같은 주 수(span)로 적는다. 종류마다 모인 주 수가 다르다
  const checked = page.kinds.map((k) => d.checked[k]).filter(Boolean), own = checked.reduce((n, [asked]) => n + asked, 0), weeks = d.spots ? d.span : Math.max(...checked.map(([, w]) => w)), span = weeks > 1 ? `최근 ${weeks}주` : '최근 한 주', until = `${korean(d.week)}${weeks > 1 ? `까지 ${weeks}주 동안` : ''}`, n = html(d.name), go = `index.html#${encodeURIComponent(d.name)}`;
  const asked = d.spots ? [{ slug: d.slug, question: d.question, ais: [...new Set(d.weeks.flatMap((w) => w.ais))], on: d.weeks.find((w) => w.ais.length)?.on }, ...d.also] : questions.slice(0, QUESTIONS).map((q) => ({ slug: q.slug, question: q.text }));
  const say = d.says?.find((s) => PALS[s.ai] && /[가-힣]/.test(s.line.join('')));
  const pals = d.spots ? crew.filter((a) => d.ais.includes(a)).slice(0, 2).map((a) => PALS[a][0]) : [];
  return {
    title: `${n}, ${hid(d) ? stateOf(d) : d.spots ? `AI 6곳 ${d.spots === 6 ? '모두에' : `중 ${d.spots}곳에`} 들켰어요` : 'AI 6곳에 아직 안 들켰어요'}`,
    about: d.spots ? `‘${n}’ 찾기 결과예요. ${until} ${html(namesOf(d.ais))}의 답변에 나왔어요. 어떤 질문에 뭐라고 답했는지 볼 수 있어요.` : `‘${n}’ 찾기 결과예요. ${until} AI 6곳이 ${html(page.menu)} 추천 질문 ${own.toLocaleString('ko-KR')}개에 내놓은 답변에 한 번도 안 나왔어요.`,
    main: `  <main>
    <section class="sheet-top">
      <i class="cloud" data-prop="cloud" aria-hidden="true"></i><i class="cloud" data-prop="sleepy" aria-hidden="true"></i>
      <h1><span>${n},</span> <span>${stateOf(d)}</span></h1>
      <p class="lead">${d.spots ? `${span} 동안 ${d.spots === 6 && d.named === 6 ? 'AI 6곳이 모두 추천했어요' : `AI 6곳 ${d.spots === 6 ? '모두' : `중 ${d.spots}곳`}${d.named < d.spots ? '의 답변에 나왔어요' : '이 추천했어요'}`}.` : `${span} 동안 AI 6곳 모두 추천하지 않았어요.`}</p>
      <p class="name-go"><a class="solid" href="${go}"><i data-icon="search"></i>${d.spots ? 'AI가 한 말 보기' : '안 들킴 증서 보기'}</a></p>
      <div class="kind-art" aria-hidden="true">${pals[0] ? `<span class="pal" data-animal="${pals[0]}"></span>` : ''}<span class="kind-thing" data-thing="${d.kind}"></span>${pals[1] ? `<span class="pal" data-animal="${pals[1]}"></span>` : ''}</div>
    </section>
    <section class="kind-facts">
      ${d.spots ? `<h2>날짜마다 나온 AI</h2>
      <dl class="name-days">${d.weeks.map((w) => `<div><dt>${day(w.on)}</dt><dd>${w.ais.length ? glued(w.ais) : '나온 AI 없음'}</dd></div>`).join('')}</dl>
      <p>“${html(d.question)}” 질문의 답변이에요.</p>` : `<h2>${html(page.menu)} 질문 ${own.toLocaleString('ko-KR')}개에 안 나왔어요</h2>
      <p>${until} AI 6곳이 내놓은 답변 기준이에요. 다른 종류까지 더하면 질문 ${d.asked.toLocaleString('ko-KR')}개를 확인했어요.</p>
      <p>AI가 모르는 이름이라는 뜻은 아니에요.</p>`}
    </section>${intro ? `
    <section class="name-say"><h2>위키백과의 소개</h2>
      <blockquote><p>${html(intro.text)}</p></blockquote>
      <p><a class="link" href="${intro.url}" target="_blank" rel="noopener">위키백과 「${html(intro.title)}」</a> 문서의 첫 문장이에요. <span>CC BY-SA 4.0</span></p>
    </section>` : ''}${say ? `
    <section class="name-say"><h2>${PALS[say.ai][1]}의 추천</h2>
      <blockquote><p>${html(say.line.join(''))}</p></blockquote>
      <p>${day(say.on)} 답변 그대로라 사실과 다를 수 있어요.</p>
    </section>` : ''}
    <section class="kind-asked">
      <h2>${d.spots ? '이 이름이 나온 질문' : '이런 질문의 답변에서 찾아봤어요'}</h2>
      <p>누르면 GenRank.com에서 AI마다 어떻게 답했는지 볼 수 있어요.</p>
      <ul class="asked-list">
${asked.map((q) => `        <li>${link(q, q.question)}${q.ais ? `<span>${glued(q.ais)}, ${day(q.on)}까지 나왔어요</span>` : ''}${others(q)}</li>`).join('\n')}
      </ul>
    </section>
    <section class="name-ask">
      <h2>다른 이름도 찾아볼까요?</h2>
      <form class="ask" data-away method="dialog" novalidate>
        <div class="field"><input id="q" name="q" maxlength="40" autocomplete="off" enterkeyhint="search" placeholder="좋아하는 이름" aria-label="찾아볼 이름"><button type="submit"><i data-icon="search"></i>찾아보기</button></div>
        <p class="hint" role="status" aria-live="polite"></p>
      </form>
    </section>
    <nav class="kind-more" aria-label="이어서 볼 이름">
      <p>${kin.map((k) => `<a class="plain" href="${k.file}.html">${html(k.name)}</a>`).join('')}<a class="plain" href="${page.file}.html">${html(page.menu)} 모두 보기</a></p>
    </nav>
  </main>`,
  };
};
