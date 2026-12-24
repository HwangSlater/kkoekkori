// 종류별 쪽 하나하나의 제목, 입력칸 이름, 보기, 곁에 서는 동물. build_pages.mjs 가 쓴다
globalThis.window = {}; await import('../site/kinds.js'); await import('../site/config.js');
export const { KINDS, KKO_DB } = globalThis.window; // 화면과 같은 종류 표와 찾기 주소

// 종류(주소와 메뉴 이름은 site/kinds.js), 제목에 쓰는 말, 소개에 쓰는 이름, 입력칸 이름, 보기, 받는 조사(을/를), 곁에 서는 동물 둘. first 에 맞는 질문은 앞에 놓는다
export const PAGES = [
  { kinds: ['책'], word: '책', ask: '책이나 작가 이름', hint: '쇼코의 미소', eul: '을', pals: ['puppy', 'cat'] },
  { kinds: ['영화'], word: '영화', ask: '영화나 감독 이름', hint: '퍼펙트 데이즈', eul: '를', pals: ['hamster', 'seal'] },
  { kinds: ['음악'], word: '가수', ask: '가수나 밴드 이름', hint: '실리카겔', eul: '를', pals: ['cat', 'panda'] },
  { kinds: ['섬'], word: '섬', menu: '섬과 산', ask: '섬이나 산 이름', hint: '굴업도', eul: '을', pals: ['seal', 'capybara'] },
  { kinds: ['카페'], word: '카페', ask: '카페 이름', hint: '학림다방', eul: '를', pals: ['panda', 'hamster'], regional: true },
  { kinds: ['맛집'], word: '맛집', ask: '맛집 이름', hint: '이재모피자', eul: '을', pals: ['capybara', 'puppy'], regional: true },
  { kinds: ['게임', '만화'], word: '게임', menu: '게임과 만화', ask: '게임이나 만화 이름', hint: '스타듀 밸리', eul: '을', pals: ['hamster', 'cat'] },
  { kinds: ['방송'], word: '방송', menu: '방송과 유튜브', ask: '방송이나 채널 이름', hint: '나의 아저씨', eul: '을', pals: ['puppy', 'panda'] },
  { kinds: ['여행지'], word: '여행지', menu: '여행지와 축제', ask: '여행지나 축제 이름', hint: '서울숲', eul: '를', pals: ['capybara', 'seal'] },
  { kinds: ['물건'], word: '브랜드', menu: '브랜드와 물건', ask: '브랜드나 제품 이름', hint: '무인양품', eul: '를', pals: ['cat', 'hamster'], first: /패션|의류|향수|위스키|맥주|막걸리|와인|커피|초콜릿|아이스크림|과자|라면|젤리|보드게임|인형|기타|러닝화|카메라|헤드폰|펜은|샤프|다이어리|주얼리|핸드백|폰케이스|청바지|캠핑|메이크업|베이직/ },
  { kinds: ['앱'], word: '앱', ask: '앱이나 프로그램 이름', hint: '투두메이트', eul: '을', pals: ['panda', 'cat'], first: /개인 일정|투두|명상|사진 편집|언어 학습|음악|노트 필기|전자책|메신저|드라마|지도|내비|번역기|가계부|날씨|운동|식단|아티클|데이팅|디자인 툴/ },
  { kinds: ['서비스'], word: '서비스', menu: '가게와 서비스', ask: '가게나 서비스 이름', hint: '런드리고', eul: '를', pals: ['seal', 'puppy'], first: /카페|캠핑|글램핑|숙소|펜션|리조트|야영장|미용실|바버샵|꽃집|사진|미술학원|체육관|타투|헬스장|고깃집|국밥|식당|맛집|웨딩홀|밀키트/ },
].map((p) => ({ ...p, ...KINDS[p.kinds[0]], word: p.word, kind: p.kinds[0], file: KINDS[p.kinds[0]].page }));
export const menuOf = (p) => p.menu ?? p.kind, tabOf = (p) => p.tab ?? p.kind;
