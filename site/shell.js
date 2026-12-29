// 모든 쪽이 함께 쓰는 것: 그림 채우기, 단추, 알림 한 줄
window.Shell = (() => {
  const { make, paint, icon, fill } = window.Art;
  const TOAST_MS = 2600, READ_MS = 110; // 알림이 떠 있는 시간. 긴 글은 글자 수만큼 더 둔다
  const page = document.querySelector('.page');
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const again = (el, cls) => { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };

  const button = (text, cls, act, art) => {
    const b = make('button', '', cls); b.type = 'button'; b.dataset.act = act;
    if (art) { const i = make('i'); paint(i, icon(art)); b.append(i); }
    b.append(text); return b;
  };

  // 자음이나 모음만 적은 것은 이름이 아니다. 찾아보지 않고 알려 준다
  const PHONE = /^[\s().+-]*(\d[\s().+-]*){8,}$/; // 숫자 여덟 자리부터. 영화 「1917」이나 「2046」은 찾을 수 있다
  // 「숨은 맛집」이나 「한국 영화」처럼 종류만 적은 말도 이름이 아니다. 띄어쓰기를 뺀 글자 전체가 아래 말로만 되어 있을 때만 막는다
  const WHAT = '맛집|카페|술집|가게|영화|드라마|예능|방송|책|소설|만화|웹툰|노래|음악|가수|밴드|게임|앱|어플|서비스|여행지|명소|섬|곳|브랜드|물건|제품|유튜버', MORE = '추천|인기|유명한|숨은|숨겨진|좋은|가볼만한|재밌는|재미있는|맛있는|예쁜|인생|최고의|요즘|뜨는|한국|국내|해외|현지인|로컬|나만아는|나만의|분위기|우리동네|동네|근처|서울|부산|대구|인천|광주|대전|울산|제주도?|강릉|전주|경주|여수|속초|강남|홍대|성수동?|이태원|연남동?|을지로|종로|잠실';
  const VAGUE = new RegExp(`^(?!인생(?:게임|술집)$)(?:(?:${MORE})+(?:${WHAT})|현지인|맛집|카페|영화|드라마|책|노래|음악|게임|여행지)?(?:추천)?$`); // 섬, 앱처럼 짧은 말 하나와 광주식당, 인생게임, 인생술집 같은 말은 진짜 이름이라 그대로 찾는다
  // 맥에서 복사한 이름은 자모가 풀려 있어 칸에서 세면 글자 수가 두세 배다. 칸에서는 자르지 않고, 합친 글자로 센다
  const LONGEST = 40, TOO_LONG = `이름은 ${LONGEST}자까지 찾을 수 있어요`; $$('input[name=q]').forEach((q) => q.removeAttribute('maxlength'));
  const plain = (s) => s.replace(/\p{C}/gu, '').trim().normalize('NFC'); // 보이지 않는 글자(글자 방향을 뒤집는 것도)를 뺀다
  const wrong = (name) => (!name ? '이름을 입력해 주세요' : [...name].length > LONGEST ? TOO_LONG : /^[\sㄱ-ㅎㅏ-ㅣ]+$/.test(name) ? '자음이나 모음만으로는 찾을 수 없어요' : PHONE.test(name) ? '전화번호 대신 이름을 입력해 주세요' : VAGUE.test(name.replace(/\s/g, '')) ? '종류 말고 이름 하나를 입력해 주세요. 예: 성심당' : '');
  const to = (path) => new URL(path, $('.brand').href).href; // 지역별 쪽은 폴더 안에 있어서 첫 페이지를 기준으로 주소를 만든다

  const seekAt = (name, sense = '') => to(`find#${encodeURIComponent(name)}${sense ? `&in=${encodeURIComponent(sense)}` : ''}`); // 이름 찾기 쪽에서 이 이름의 결과를 여는 주소. 이름은 서버로 가지 않게 # 뒤에 둔다

  let timer;
  const toast = (text) => {
    const t = $('.toast'), home = $('dialog[open]') ?? page; if (t.parentElement !== home) home.append(t); t.replaceChildren(make('span', text));
    t.getBoundingClientRect(); t.classList.add('on'); // 자리를 한 번 재야 아래에서 미끄러져 올라온다. 옮긴 뒤 곧바로 켜면 갑자기 나타난다
    clearTimeout(timer); timer = setTimeout(() => t.classList.remove('on'), Math.max(TOAST_MS, text.length * READ_MS));
  };

  fill();
  // 아이폰 사파리는 이 줄이 있어야 누르는 동안의 모양(:active)을 보여 준다
  document.addEventListener('touchstart', () => {}, { passive: true });
  { const FROM = 24, see = () => page.classList.toggle('scrolled', Math.max(scrollY, page.scrollTop) > FROM); [window, page].forEach((el) => el.addEventListener('scroll', see, { passive: true })); see(); }
  // 그림을 다 읽은 뒤 화면이 그려지는 간격을 재서 느린 기기면 잔움직임을 쉬게 한다(scene.css 의 .easy)
  if (!calm) {
    const WAIT_MS = 3500, FRAMES = 60, SLOW_MS = 22, AWAY_MS = 300;
    let n = 0, from, last;
    const see = (now) => {
      if (!last || now - last > AWAY_MS) { from = now; n = 0; } // 다른 탭에 가 있던 동안은 세지 않는다
      last = now;
      if (n++ < FRAMES) requestAnimationFrame(see); else page.classList.toggle('easy', (now - from) / FRAMES > SLOW_MS);
    };
    setTimeout(() => requestAnimationFrame(see), WAIT_MS);
  }
  return { page, $, $$, calm, toast, again, button, to, seekAt, plain, wrong, TOO_LONG };
})();
