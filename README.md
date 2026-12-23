<div align="center">

# 못 찾겠다 꾀꼬리!

### 나만 알고 싶은 그것, AI는 벌써 알고 있을까요?

아끼는 책, 영화, 음악, 섬, 카페, 맛집의 이름을 하나 적어 보세요.<br>
AI 6곳의 이번 주 추천 답변에서 찾아보고, 아직 안 나왔으면 「안 들킴 증서」를 드려요.

[![바로 해 보기](https://img.shields.io/badge/바로_해_보기-kkoekkori.vercel.app-e97f4a.svg)](https://kkoekkori.vercel.app)
[![Data: GenRank.com](https://img.shields.io/badge/data-GenRank.com-607b8f.svg)](https://www.genrank.com)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
![No build](https://img.shields.io/badge/build-none-555.svg)

**한국어** · [English](README.en.md)

<a href="https://kkoekkori.vercel.app"><img src="docs/images/demo.gif" alt="「굴업도」를 적는 동안 동물 탐정들이 눈을 질끈 감고, 돋보기를 들고 찾아다니다가 못 찾자 꾀꼬리가 나오며 안 들킴 증서를 주는 화면" width="820"></a>

<sub>「굴업도」를 찾아본 화면이에요. 2026년 12월 20일 주에는 여섯 곳 모두 말하지 않았어요.</sub>

</div>

---

> **[GenRank.com 개발·영상 공모전 2027](https://www.genrank.com/ko-kr/contest) 개발 트랙에 내려고 만든 작품이에요.**<br>
> 재미있게 보셨다면 오른쪽 위의 스타(Star)를 눌러 주세요. 큰 힘이 돼요.

## 다들 아는 곳이 되기 전에

요즘은 어디 갈지, 뭘 읽을지 AI에게 물어보는 사람이 많아요. 그러다 보면 나만 알던 카페가 어느 날 「요즘 뜨는 곳」으로 소개되기도 해요.

**못 찾겠다 꾀꼬리!** 는 이름 하나를 숨겨 두고 찾아보는 서비스예요. 수풀에 숨은 꾀꼬리가 내 취향이고, 탐정 옷을 입은 동물 여섯이 AI예요. 유명해지려고 확인하는 게 아니라 **안 들켜서 기뻐하려고** 확인해요.

## 결과는 이렇게 나와요

<table>
<tr>
<th width="33%">안 들킴</th>
<th width="33%">살짝 들킴</th>
<th width="33%">많이 들킴</th>
</tr>
<tr>
<td valign="top"><img src="docs/images/result-safe.jpg" alt="굴업도 결과. 6곳 모두 못 찾았고 안 들킴 증서와 자랑하기 단추가 보인다" width="100%"></td>
<td valign="top"><img src="docs/images/result-one.jpg" alt="쇼코의 미소 결과. AI 6곳 중 1곳에서 나왔고 그 문장을 보여 준다" width="100%"></td>
<td valign="top"><img src="docs/images/result-caught.jpg" alt="벌새 결과. AI 6곳 모두에서 나왔고 그 문장을 보여 준다" width="100%"></td>
</tr>
</table>

| 나온 곳 | 결과 | 다음 주에도 나온 비율 |
| --- | --- | --- |
| 0곳 | 안 들킴. 증서를 받아요 | |
| 1곳 | 살짝 들킴 | 38% |
| 2곳 | 꽤 들킴 | 78% |
| 3곳 이상 | 많이 들킴 | 96% 이상 |

비율은 GenRank의 전국 단위 질문 8주 치 답변에서 직접 센 값이에요. 한 곳에서만 나온 이름은 다음 주에 다시 숨을 수도 있으니, 새 주가 되면 한 번 더 찾아보세요.

- 나왔으면 어떤 질문에 어떤 문장으로 나왔는지 보여 줘요. 이름만 같고 다른 것이면 「아니에요」를 누르면 돼요.
- 증서는 그림으로 저장하거나 링크로 보낼 수 있어요. 안 들킨 이름은 가린 채로 나가요.
- 「자랑하기」를 누르면 실시간 현황에 올라가요. 이번 주에 사람들이 많이 올린 이름을 순서대로 보고, 누르면 나도 바로 찾아봐요.
- 동물들을 눌러 보세요. 저마다 다르게 반응해요.

## 어떻게 찾나요

```text
GenRank API            매주 AI 6곳에 같은 질문을 하고 모은 답변
→ scripts/             책·영화·음악·섬·카페·맛집 질문만 골라 받기
→ Supabase             답변 속에서 이름 찾기(띄어쓰기가 달라도, 조사가 붙어도)
→ site/                증서나 찾은 문장 보여 주기
```

AI 6곳은 ChatGPT, Claude, Gemini, 구글 AI 개요, 네이버 AI 브리핑, 네이버 AI탭이에요. 2026년 12월 20일 주에는 질문 478개의 답변에서 찾아요. 카페와 맛집은 75개 지역에서 물어본 질문이에요. 찾을 때마다 AI에게 새로 묻지 않고 그 주에 모인 답변에서 찾기 때문에 결과가 금방 나와요.

쓰는 GenRank API([문서](https://www.genrank.com/api/v2/docs.md))는 네 가지예요.

| 경로 | 쓰는 곳 |
| --- | --- |
| `/runs` | 측정이 끝난 가장 최근 주 확인 |
| `/categories/{key}/questions` | 책·영화·음악·섬 질문 고르기 |
| `/regions` | 카페·맛집을 물어본 지역 고르기 |
| `/questions/results` | 질문마다 AI 6곳의 답변 받기 |

## 이름은 이렇게 다뤄요

나만 알고 싶어서 적은 이름이니까, 보일지 말지는 적은 사람이 정해요.

- **찾기만 하면 이름을 저장하지 않아요.** 「자랑하기」를 눌렀을 때만 그 이름과 결과가 다른 사람들에게 그대로 보여요.
- 올린 이름은 그 기기에서 언제든 내릴 수 있고, 7일이 지나면 저절로 지워져요.
- 전화번호, 인터넷 주소, 욕설이 든 이름은 올릴 수 없어요.
- 접속 주소는 한 사람이 여러 번 올리거나 너무 자주 찾는 것을 막는 데만 쓰고, 알아볼 수 없게 바꾼 값으로만 남겨요.
- 이름은 서버로 가는 주소에 넣지 않아요. 공유 링크에도 종류, 글자 수, 나온 곳 수만 들어가요.
- 답변 원문은 공개하지 않고, 찾은 문장 하나만 보여 줘요.

## 직접 돌려 보기

화면은 빌드 과정이 없어요. `site/config.js`의 `url`과 `key`를 빈 글자로 바꾸면 이름 7개를 찾아볼 수 있는 체험판으로 열려요.

```bash
git clone https://github.com/HwangSlater/kkoekkori.git
cd kkoekkori
python -m http.server 8000 -d site    # http://localhost:8000
```

내 답변 자료로 돌리려면 [GenRank API 키](https://www.genrank.com/api-key)와 [Supabase](https://supabase.com) 프로젝트, Node 18 이상이 필요해요.

1. `supabase/migrations/`의 SQL을 이름 순서대로 Supabase SQL Editor에서 실행해요. 올리지 못하게 할 말은 `select private.block('정규식')`으로 더해요.
2. 이번 주 답변을 받아요. 질문마다 저장해서, 끊기거나 하루 한도가 차면 같은 명령으로 이어 받아요.
   ```bash
   node scripts/fetch_answers.mjs <API 키 파일> <저장할 폴더>
   ```
3. 종류마다 나온 파일을 넣어요. 키 파일에는 `URL=`과 `SECRET_KEY=` 두 줄이 있어야 해요.
   ```bash
   node scripts/load_answers.mjs <저장할 폴더>/<주>-책.json <키 파일>
   ```
4. `site/config.js`에 내 프로젝트 주소와 공개 키(publishable key)를, `site/vercel.json`의 `connect-src`에 같은 주소를 적어요.

키 파일과 받은 답변은 저장소 밖에 두세요. 질문을 종류로 나누는 규칙은 `supabase/kinds.json`에 있어요.

## 저장소 구조

```text
.
├── site/        화면(HTML·CSS·JavaScript). 캐릭터와 풍경은 cast.js, art.js 에서 SVG 로 그려요
├── scripts/     답변 받기(fetch_answers.mjs), 넣기(load_answers.mjs)
└── supabase/    표와 함수(migrations/), 질문을 종류로 나누는 규칙(kinds.json)
```

## 알아 둘 점

- 「안 들킴」은 그 주에 물어본 질문의 답변에 나오지 않았다는 뜻이에요. AI가 그 이름을 모른다는 뜻은 아니에요.
- AI가 많이 말했다고 더 좋은 곳이라는 뜻도 아니에요.
- 줄임말이나 다른 표기로 불리는 이름은 못 찾을 수 있어요.

## 출처와 라이선스

- AI 답변 자료: [GenRank.com](https://www.genrank.com)
- 글꼴: 데브시스터즈의 [쿠키런 글꼴](https://www.cookierunfont.com). MIT가 아니라 [글꼴 라이선스](site/fonts/CookieRun-License.pdf)를 따라요.
- 아이콘: [Lucide](https://lucide.dev), [ISC](site/icons-license.txt)
- 코드와 캐릭터 그림: [MIT](LICENSE) © [HwangSlater](https://github.com/HwangSlater)
