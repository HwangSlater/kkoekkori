// 결과 카드와 쪽지. 그림 틀만 paint 로 넣고 이름과 문장은 모두 textContent 로 넣는다
window.Cards = (() => {
  const { animal, thing, paper, acorns, letters, paint, make, fill } = window.Art;
  const ORDER = ['cat', 'seal', 'capybara', 'hamster', 'puppy', 'panda'];
  const NUM = ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉', '열'];
  const TOPIC = { 섬: '섬과 산', 카페: '카페와 맛집', 맛집: '카페와 맛집' }; // 카페와 맛집은 서버가 함께 찾는다
  const NEXT = { 1: 'AI 1곳에서만 나온 이름은 10개 중 6개가 다음 주에 사라졌어요', 2: 'AI 2곳에서 나온 이름은 10개 중 8개가 다음 주에도 나왔어요' };
  const LEVEL = ['아직 안 들켰어요', '살짝 들켰어요', '꽤 들켰어요', '이미 많이 들켰어요'];
  const MOST = 7;      // 쪽지 한 줄에 들어가는 도토리 수
  const LONG = 10;     // 이보다 긴 이름은 증서에서 한 단계 작게 쓴다
  const LOCAL = ['카페', '맛집']; // 동네 가게에는 전국 질문에서 센 비율을 쓰지 않는다

  const $ = (s, r) => r.querySelector(s);
  const batchim = (s) => { const c = s.trim().at(-1)?.charCodeAt(0) - 0xac00; return c >= 0 && c < 11172 && c % 28 > 0; };
  const eun = (s) => s + (batchim(s) ? '은' : '는'), eul = (s) => s + (batchim(s) ? '을' : '를');
  const levelText = (spots) => LEVEL[Math.min(spots, LEVEL.length - 1)];
  // 찾은 곳 수. 가운데 것은 굵게 쓴다
  const foundText = (spots) => (spots === ORDER.length ? ['', `AI ${spots}곳 모두`, '에서 나왔어요'] : [`AI ${ORDER.length}곳 중 `, `${spots}곳`, '에서 나왔어요']);
  const num = (n) => NUM[n] ?? String(n);
  const weekText = (iso) => { const [y, m, d] = iso.split('-').map(Number); return `${y}년 ${m}월 ${d}일 주`; };

  const CERT = `
    <article class="cert"><div class="paper">
      ${['tl', 'tr', 'br', 'bl'].map((c) => `<i class="corner ${c}" aria-hidden="true">${paper('sprig')}</i>`).join('')}
      <div class="crest cheer" aria-hidden="true">${paper('wreath')}<span class="crest-kko happy" data-nut></span></div>
      <p class="cert-kind">${paper('ribbon')}<span>안 들킴 증서</span></p>
      <p class="cert-name"><span></span></p>
      <p class="cert-body"></p>
      <div class="seekers" aria-hidden="true">${ORDER.map((k) => `<span data-animal="${k}"></span>`).join('')}</div>
      <div class="cert-foot"><p><b class="cert-date"></b><span class="cert-no"></span></p>${paper('stamp')}</div>
    </div></article>`;
  const FOUND = `
    <article class="found">
      <div class="faces" role="img">${ORDER.map((k, i) => `<span style="--i:${i}" data-animal="${k}"></span>`).join('')}</div>
      <p class="found-count"></p><blockquote></blockquote><p class="found-from"></p>
    </article>`;

  const certBody = (d) => {
    const where = d.where ?? `${d.kind ? TOPIC[d.kind] ?? d.kind : '이번 주'} 추천 질문 ${d.asked}개`;
    return `위 이름은 AI ${ORDER.length}곳에 ${eul(where)} 물어보는 동안 한 번도 나오지 않았기에 이 증서를 드립니다.`;
  };
  const certificate = (box, d) => {
    paint(box, CERT); fill(box);
    const name = $('.cert-name span', box);
    if (d.hidden) { name.className = 'acorns'; paint(name, acorns(letters(d.name))); } else { name.textContent = d.name; name.parentNode.classList.toggle('long', letters(d.name) > LONG); }
    $('.cert-body', box).textContent = certBody(d);
    $('.cert-date', box).textContent = weekText(d.week);
    $('.cert-no', box).textContent = '여섯 탐정 모두 찾기 실패';
  };
  const caught = (box, d) => {
    paint(box, FOUND); fill(box);
    box.querySelectorAll('.faces > span').forEach((el, i) => el.classList.toggle('on', i < d.spots));
    $('.faces', box).setAttribute('aria-label', foundText(d.spots).join(''));
    { const [before, many, after] = foundText(d.spots); $('.found-count', box).append(before, make('b', many), after); }
    $('blockquote', box).append(d.line[0], make('mark', d.line[1]), d.line[2]);
    $('.found-from', box).textContent = `“${d.question}”라고 물었을 때 나온 답변이에요`;
    if (NEXT[d.spots] && !LOCAL.includes(d.kind)) $('.found', box).append(make('p', NEXT[d.spots], 'found-next'));
  };

  // 숨은 것 한 칸
  const spot = (name, kind) => {
    const b = make('button', '', 'spot'); b.type = 'button'; b.dataset.pick = name;
    const art = make('span', '', 'spot-art'); art.dataset.kind = kind; paint(art, thing(kind));
    b.append(art, make('span', name, 'spot-name'), make('span', kind, 'spot-kind'));
    return b;
  };

  // 빨랫줄 쪽지. 안 들킨 이름은 글자 수만큼 도토리로 보인다
  const tag = (x, i, mine) => {
    const li = make('li', '', `tag${x.spots ? ' is-found' : ''}${mine ? ' is-mine' : ''}`); li.style.setProperty('--i', i);
    const art = make('span', '', 'tag-art'), name = make('span', x.name ?? '', 'tag-name'); paint(art, thing(x.kind || '비밀'));
    if (!x.name) { const bar = make('span', '', 'acorns'); paint(bar, acorns(Math.min(x.len, MOST))); bar.setAttribute('role', 'img'); bar.setAttribute('aria-label', '가린 이름'); name.append(bar); }
    li.append(art, name, make('span', x.name ? x.kind : `${num(x.len)} 글자 ${x.kind || '비밀'}`, 'tag-what'), make('span', x.spots ? `AI ${x.spots}곳에 들킴` : '안 들킴', 'tag-mark'));
    return li;
  };
  return { ORDER, num, eun, levelText, foundText, weekText, certBody, certificate, caught, spot, tag };
})();
