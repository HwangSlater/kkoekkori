// 「꾀꼬리 소식」(site/news.html)의 본문. 이름은 changes.mjs 가 고른다
import { leadOf, mixed } from './changes.mjs';

const BRIEFS = 6, POSTERS = 4, FEW = 3; // FEW: 단신이 이보다 적은 주에는 소식을 새로 내지 않는다
// AI를 맡은 동물과 화면에 쓰는 이름. site/cards.js 의 CREW 와 같다. 이름 뒤의 조사는 과/와, 이/가 차례
export const PALS = { ChatGPT: ['cat', 'ChatGPT', '와', '가'], Claude: ['seal', 'Claude', '와', '가'], Gemini: ['capybara', 'Gemini', '와', '가'], 구글: ['hamster', '구글 AI 개요', '와', '가'], 네이버브리핑: ['puppy', '네이버 AI 브리핑', '과', '이'], 네이버탭: ['panda', '네이버 AI탭', '과', '이'] };
const QUOTED = new Set(['책', '영화']), SPOTS = ['p1', 'p2', 'p3'];

export const html = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const called = (d) => html(QUOTED.has(d.kind) ? `「${d.name}」` : d.name), go = (d) => `find.html#${encodeURIComponent(d.name)}`;
const places = (d) => `AI&nbsp;${d.ais.length}곳`, day = (iso) => { const [, m, d] = iso.split('-').map(Number); return `${m}월&nbsp;${d}일`; };
const crowd = (ais) => { const all = ais.map((a) => PALS[a]); return all.map(([, name, and, is], i) => name + (i === all.length - 1 ? is : i ? ', ' : `${and} `)).join(''); };

/** 실을 이름을 정한다. 모자라면 null */
export const pick = (found, { lead: wanted, first = [] } = {}) => {
  const lead = found && leadOf(found.fresh, wanted); if (!lead) return null;
  const briefs = mixed(found.fresh.filter((d) => d !== lead), BRIEFS, first), posters = mixed(found.gone, POSTERS, first);
  return briefs.length < FEW || posters.length < POSTERS ? null : { week: found.week, lead, briefs, posters };
};

export const about = ({ week, lead }) => { const [, m, d] = week.split('-').map(Number); return `${m}월 ${d}일 AI 답변에서 새로 들킨 이름과 다시 숨은 이름을 전해 드려요. ${QUOTED.has(lead.kind) ? `「${lead.name}」` : lead.name}, AI ${lead.ais.length}곳에 한꺼번에 들켜.`; };

/** question: GenRank 질문 쪽의 앞 주소, date: 「2026년 12월 20일」, to: 이름을 누르면 갈 곳(이름별 쪽) */
export const newsMain = ({ week, lead, briefs, posters }, { question, date, to, hidden = '' }) => {
  const asked = (d, cls, text, label) => `<a${cls && ` class="${cls}"`} href="${question}${html(d.ask.slug)}" target="_blank" rel="noopener" aria-label="${label}">${text}</a>`;
  const also = (d) => (d.ask.others && d.ask.ais.length < d.ais.length ? ` <a href="${to(d.name)}">다른 질문 ${d.ask.others}개</a>` : ''); // AI 수는 여러 질문을 합친 것이라, 적힌 질문 하나로는 모자랄 때 나머지를 볼 수 있는 이름별 쪽으로 보낸다
  // 다시 숨은 이름도 질문 하나로 모자라면 질문을 모두 볼 수 있는 이름별 쪽으로 보낸다
  const askedOf = (d) => (d.ask.others && d.ask.ais.length < d.ais.length ? `<a class="poster-ask" href="${to(d.name)}">물어본 질문 ${d.ask.others + 1}개 보기</a>` : asked(d, 'poster-ask', '물어본 질문 보기', `물어본 질문 보기, ${html(d.ask.text)}`));
  const shown = lead.ask.ais.slice(0, SPOTS.length), since = lead.ask.weeks > 1 ? `지난 ${lead.ask.weeks}주 동안 한 번도 안 나왔는데` : '그 전 주에는 안 나왔는데';
  return `  <main>
    <section class="gazette">
      <div class="mast"><p>${date}</p><h1>꾀꼬리 소식</h1><p>AI 6곳의 답변에서</p></div>
      <article class="lead-story">
        <div class="story-art" aria-hidden="true"><i class="cloud" data-prop="cloud"></i><i class="sun" data-prop="sun"></i><i class="tree" data-prop="tree" style="--x:9%;--b:92px;--w:104px"></i><i class="tree" data-prop="pine" style="--x:93%;--b:88px;--w:70px"></i><i class="bush" data-prop="bush" style="--x:50%;--b:44px;--w:210px"></i>
          <span class="story-thing" data-thing="${lead.kind}"></span>${shown.map((a, i) => `<span class="story-pal near ${SPOTS[i]}"><span data-animal="${PALS[a][0]}"></span><b>${PALS[a][1]}</b></span>`).join('')}</div>
        <div class="story-text"><h2><span>${called(lead)},</span> <span>${places(lead)}에</span> <span>한꺼번에 들켜</span></h2>
          <p>${since}, “<a class="link" href="${question}${html(lead.ask.slug)}" target="_blank" rel="noopener">${html(lead.ask.text)}</a>” 질문에 ${crowd(lead.ask.ais)} 나란히 찾아냈어요.${lead.ask.ais.length < lead.ais.length ? ` 다른 질문에서는 ${crowd(lead.ais.filter((a) => !lead.ask.ais.includes(a)))} 찾았고요.` : ''}</p>
          <a class="solid" href="${go(lead)}"><i data-icon="search"></i>${html(lead.name)} 찾아보기</a></div>
      </article>
      <div class="briefs"><h2>같은 날 새로 들킨 이름</h2>
        <p>따옴표 속 질문을 누르면 GenRank.com에서 AI마다 어떻게 답했는지 볼 수 있어요.</p>
        <ul>
${briefs.map((d) => `          <li><a class="brief" href="${to(d.name)}"><span class="brief-art" data-thing="${d.kind}" aria-hidden="true"></span><span class="brief-text"><b>${html(d.name)}</b><span>${html(d.what)}, ${places(d)}</span></span></a><p class="brief-ask">${asked(d, '', `“${html(d.ask.text)}”`, `${html(d.ask.text)} GenRank.com에서 보기`)}${also(d)}</p></li>`).join('\n')}
        </ul>
      </div>
    </section>
    <section class="wanted">
      <div class="wanted-head"><h2>다시 숨은 이름을 찾습니다</h2><p>지난 답변에는 있었는데 ${day(week)}에는 안 보여요.</p></div>
      <ul class="posters">
${posters.map((d) => `        <li class="notice"><a class="poster" href="${to(d.name)}"><span class="poster-art" data-thing="${d.kind}" aria-hidden="true"></span><b>${html(d.name)}</b><span>${html(d.what)}</span><span>${day(d.last)}까지 ${places(d)}이 추천했어요</span></a>${askedOf(d)}</li>`).join('\n')}
      </ul>
      <p class="wanted-how">두 주에 똑같이 물어본 질문의 답변끼리 비교해서, AI 2곳 이상에서 달라진 이름만 실었어요.</p>
    </section>${hidden && `\n    ${hidden}`}
    <section class="news-ask">
      <h2>내가 아는 이름은 잘 숨어 있을까요?</h2>
      <form class="ask" data-away method="dialog" novalidate>
        <div class="field"><input id="q" name="q" maxlength="40" autocomplete="off" enterkeyhint="search" placeholder="예: 쇼코의 미소" aria-label="찾아볼 이름"><button type="submit"><i data-icon="search"></i>찾아보기</button></div>
        <p class="hint" role="status" aria-live="polite"></p>
      </form>
    </section>
  </main>`;
};
