// 지역별 쪽: 카페와 맛집은 지역마다 물어본다. 지역마다 쪽 하나(town/seongsu)와, 모아 보는 쪽(town). build_pages.mjs 가 쓴다
import { count, korean, landing, moreLinks } from './page_frame.mjs';

// 지역 질문의 주소 끝에는 지역이 붙어 있다(places-cafes--busan-seomyeon)
export const townOf = (slug) => slug.split('--')[1];
const TOWN_KINDS = ['카페', '맛집'], NEAR = 8, TOPS = 3, PLAIN = /^[a-z0-9-]+$/, NAME = /^[가-힣A-Za-z0-9·]+$/; // 지역 주소는 파일 이름이 되고 지역 이름은 쪽에 그대로 들어가므로 정해진 글자만 받는다
// 이 도시들은 동네를 가리지 않고 한 도시로 묶어 센다(supabase 의 private.city_name 과 같다)
const CITIES = { seoul: '서울', busan: '부산', daegu: '대구', incheon: '인천', gwangju: '광주', daejeon: '대전' };

// factsOf 는 답을 세는 함수, items 는 질문 목록을 그리는 함수, until 은 언제까지의 답인지 적는 함수, open 은 질문 목록의 안내, kinds 는 이어서 볼 종류의 [주소, 이름]
export const townPages = (weeks, { factsOf, items, until, open, kinds }) => {
  const townRows = weeks.flatMap((w) => w.rows).filter((r) => TOWN_KINDS.includes(r.kind) && PLAIN.test(townOf(r.slug) ?? ''));
  const towns = [...new Map(townRows.map((r) => [townOf(r.slug), r.question.split(' ')[0]]))].map(([slug, name]) => ({ slug, name })).filter((t) => NAME.test(t.name)).sort((a, b) => a.name.localeCompare(b.name, 'ko'));
  const townPage = (t) => {
    const only = (r) => townOf(r.slug) === t.slug, f = factsOf({ kinds: TOWN_KINDS, only }), city = t.slug.split('-')[0], [cafe, food] = TOWN_KINDS.map((k) => factsOf({ kinds: [k], only }));
    // 같은 도시의 지역을 먼저, 나머지는 가나다순으로 다음 지역들
    const at = towns.indexOf(t), others = [...towns.slice(at + 1), ...towns.slice(0, at)].sort((a, b) => (b.slug.split('-')[0] === city) - (a.slug.split('-')[0] === city)).slice(0, NEAR);
    return landing({ file: `town/${t.slug}`, image: 'town', title: `${t.name}에서 나만 아는 곳, 들켰을까요? | 못 찾겠다 꾀꼬리!`,
      about: `AI 6곳에 ${t.name} 카페와 맛집을 물어본 질문 ${f.questions.length}개의 답변에서, 나만 아는 단골집이 나왔는지 찾아보세요.`,
      h1: `<span>${t.name}에서 나만 아는 곳,</span> 들켰을까요?`, lead: `${[t.name, undefined].includes(CITIES[city]) ? t.name : `${t.name} 등 ${CITIES[city]}의`} 카페와 맛집에서 먼저 찾고, 없으면 다른 곳에서도 찾아 드려요.`, ask: '카페나 맛집 이름', hint: '예: 자주 가는 카페', pals: ['panda', 'capybara'], thing: '카페', sense: `카페@${t.slug}`,
      facts: `<h2>AI가 추천한 ${t.name} 카페와 맛집</h2>
      <p>카페 ${count(cafe.all)}개 중 <b>${count(cafe.lone)}개</b>, 맛집 ${count(food.all)}개 중 <b>${count(food.lone)}개</b>는 AI 1곳에서만 나왔어요.</p>
      <p>${cafe.span === food.span || !cafe.span || !food.span ? until(f) : `${korean(weeks[0].week)}까지 카페는 ${cafe.span}주, 맛집은 ${food.span}주 동안의 답변 기준이에요.`}</p>`,
      asked: `<h2>${t.name}에 대해 물어본 질문 ${f.questions.length}개</h2>
      <p>${open}</p>
      ${items(f.questions)}`,
      more: moreLinks('다른 지역도 찾아볼까요?', [...others.map((x) => [`town/${x.slug}.html`, x.name]), ['town.html', '지역 모두 보기']], '다른 지역') });
  };
  // 지역마다 질문 하나씩, 가장 최근 답만으로 견준다. 카페 이름 가운데 한 곳에서만 나온 이름이 많을수록 단골집이 잘 숨는 동네로 본다
  const townIndex = () => {
    const cafes = towns.map((t) => ({ ...t, f: factsOf({ kinds: ['카페'], only: (r) => townOf(r.slug) === t.slug }) })).filter((t) => t.f.all).sort((a, b) => b.f.lone / b.f.all - a.f.lone / a.f.all);
    const row = (t) => `<li><a href="town/${t.slug}.html"><b>${t.name}</b><span>카페 이름 ${count(t.f.all)}개 중 ${count(t.f.lone)}개가 1곳에서만 나왔어요</span></a></li>`;
    return landing({ file: 'town', title: '우리 동네 단골집, 들켰을까요? | 못 찾겠다 꾀꼬리!', about: `AI 6곳에 물어본 ${towns.length}개 지역의 카페와 맛집에서, 나만 아는 단골집이 나왔는지 찾아보세요.`,
      h1: '<span>우리 동네 단골집,</span> 들켰을까요?', lead: `AI 6곳이 추천한 ${towns.length}개 지역의 카페와 맛집에서 찾아 드려요.`, ask: '카페나 맛집 이름', hint: '예: 자주 가는 카페', pals: ['panda', 'capybara'], thing: '카페',
      facts: `<h2>단골 카페가 잘 숨는 동네</h2>
      <p>AI마다 다른 카페를 추천해서 여러 곳에 들키기 어려운 동네예요.</p>
      <ul class="town-tops">${cafes.slice(0, TOPS).map(row).join('')}</ul>
      <p>반대로 ${cafes.slice(-TOPS).reverse().map((t) => `<a class="link" href="town/${t.slug}.html">${t.name}</a>`).join(', ')}에서는 여러 AI가 같은 카페를 자주 추천했어요. ${until(cafes[0].f)}</p>`,
      asked: `<h2>지역 ${towns.length}곳</h2>
      <ul class="asked-list is-places">\n${towns.map((t) => `        <li><a href="town/${t.slug}.html">${t.name}</a></li>`).join('\n')}\n      </ul>`,
      more: moreLinks('다른 것도 찾아볼까요?', kinds, '종류') });
  };
  return { towns, townPage, townIndex };
};
