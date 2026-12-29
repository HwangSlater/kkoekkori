<div align="center">

# 못 찾겠다 꾀꼬리!

### 모래시계, 대장금, 파리의 연인 중 AI 여섯이 한 번도 추천하지 않은 드라마는?

「파리의 연인」이에요. 역대 시청률 1~20위 드라마 20편 중 12편이 AI 추천에 한 번도 없었어요.<br>
누구나 아는데 AI는 추천하지 않은 이름을 다섯 문제로 맞히고, 같은 문제로 친구와 겨뤄 보세요.

[![바로 해 보기](https://img.shields.io/badge/바로_해_보기-kkoekkori.vercel.app-e97f4a.svg)](https://kkoekkori.vercel.app)
[![Data: GenRank.com](https://img.shields.io/badge/data-GenRank.com-607b8f.svg)](https://www.genrank.com)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
![No build](https://img.shields.io/badge/build-none-555.svg)

**한국어** · [English](README.en.md)

<a href="https://kkoekkori.vercel.app"><img src="docs/images/demo.gif" alt="모래시계, 대장금, 파리의 연인 중 AI 여섯이 한 번도 추천하지 않은 드라마를 고르자, 이름마다 AI 몇 곳이 추천했는지 카드로 나오고, 이어서 치킨집 문제를 푸는 화면" width="820"></a>

<sub>처음 열면 나오는 문제예요. 2026년 12월 20일까지 모은 AI 6곳의 답변 기준이에요.</sub>

</div>

---

> **[GenRank.com 개발·영상 공모전 2027](https://www.genrank.com/ko-kr/contest) 개발 트랙에 내려고 만든 작품이에요.**<br>
> 재미있게 보셨다면 오른쪽 위의 스타(Star)를 눌러 주세요. 큰 힘이 돼요.

## AI가 빠뜨린 이름은 답만 봐서는 몰라요

뭘 볼지, 어디 갈지 AI에게 물으면 추천한 이름만 보여요. 다들 아는 이름이 빠져 있어도 알아채기 어려워요. 그래서 답변에 무엇이 많이 나왔는지 세는 대신, 거꾸로 무엇이 한 번도 안 나왔는지를 찾았어요.

GenRank.com이 AI 6곳에 물은 추천 질문 1,378개의 답변을 모두 찾아보니 이랬어요.

- **시청률 1~20위 드라마 20편 중 12편이 한 번도 안 나왔어요.** 「[역대 최고의 한국 드라마는?](https://www.genrank.com/ko-kr/q/korean-dramas-all-time-ko)」 같은 드라마 질문이 9개나 있는데도 「아들과 딸」(61.1%), 「여명의 눈동자」(58.4%), 「파리의 연인」(56.3%)이 없었어요.
- **시청률 1위도 없었어요.** 1위인 「그대 그리고 나」(66.9%)는 어느 답변에도 없었고, AI 3곳은 2위인 「첫사랑」을 1위라고 답했어요. Claude는 2026년 12월 20일에 “첫사랑(KBS2, 1997)이 최고 시청률 65.8%로 1위로 꼽힙니다.”라고 했어요.
- **콕 집어 물으면 달라졌어요.** 천만 관객을 넘긴 한국 영화 25편은 「[천만 관객 넘은 한국 영화 뭐 있어?](https://www.genrank.com/ko-kr/q/film-korean-best-general)」의 답변에 모두 나왔어요. 그런데 다른 영화 질문 48개의 답변에는 「왕의 남자」, 「변호인」, 「해운대」 등 7편이 없었어요.
- **답변은 매주 달라져요.** 책, 영화, 음악, 섬, 카페 답변에서 AI 1곳만 추천한 이름은 74%가 4주 중 한 주에만 나왔어요. 그래서 한 번 묻고 끝내지 않고 매주 다시 세요.

부루마불, 티아라, 세일러문처럼 누구나 아는데 안 나온 이름을 골라 드라마까지 모두 159문제를 만들었어요.

<sub>시청률은 위키백과 [Korean drama](https://en.wikipedia.org/wiki/Korean_drama) 문서에 있는 닐슨 전국 기준 최고 시청률이고, 집계한 회사에 따라 순위가 다를 수 있어요. 드라마 답변은 2026년 12월 20일에 모은 것이에요. 안 나왔다는 건 모아 둔 답변에 없었다는 뜻이고, AI가 모른다는 뜻은 아니에요.</sub>

## 단톡방에서 주말에 볼 드라마를 고를 때 열어요

AI에게 물어도 아는 것만 또 나와서, 금요일 저녁에 「그래서 뭐 봐?」만 되풀이하는 사람을 위해 만들었어요. 결과를 보고 나면 그 화면에서 바로 이어서 할 수 있어요.

| 이럴 때 | 화면에서 바로 하는 일 |
| --- | --- |
| 볼 드라마를 못 정했을 때 | AI가 빠뜨린 드라마 12편을 종영한 해, 시청률과 함께 보고, 제목을 눌러 유튜브에서 찾거나 「목록 보내기」로 단톡방에 보내요 |
| AI가 늘 비슷한 것만 추천할 때 | 「AI에게 물을 말 복사」를 눌러 쓰던 AI에 붙여 넣어요. “시청률 50%를 넘긴 한국 드라마를 모두 알려 줘. …”처럼 콕 집어 묻는 말이에요 |
| 친구와 한 판 하고 싶을 때 | 다섯 문제를 풀고 「친구와 겨루기」로 같은 문제를 보내요 |
| 단골 카페가 아직 나만 아는 곳인지 궁금할 때 | [이름 찾기](https://kkoekkori.vercel.app/find)에 적으면 AI가 추천하고 있는지 알려 줘요 |

답변은 매주 새로 들어와요. 푼 문제의 정답이나 찾아본 이름이 그사이 AI에게 추천되면, 다음에 왔을 때 꾀꼬리가 알려 드려요. [오늘의 문제](https://kkoekkori.vercel.app/quiz)는 날마다 바뀌고, 「한 판 더」를 누르면 안 푼 문제부터 나와요.

## 다섯 문제로 친구와 겨뤄요

수풀에 숨은 꾀꼬리가 AI가 추천하지 않은 이름이고, 탐정 옷을 입은 동물 여섯이 AI예요.

1. 열자마자 첫 문제가 나와요. 가입도 입력도 없이 셋 중 하나를 누르면 돼요.
2. 고르면 이름마다 AI 몇 곳이 추천했는지 나와요. 이름을 누르면 AI마다 한 말을, 「질문 모두 보기」를 누르면 실제로 물어본 질문을 볼 수 있고, GenRank.com의 그 질문으로 바로 가요.
3. 다섯 문제를 풀면 점수판이 나와요. 링크를 받은 친구는 **똑같은 다섯 문제**를 풀고, 두 점수가 나란히 보여요. 점수는 링크에만 담기고 서버에는 남지 않아요.

## 휴대폰에서도 한 손으로 풀어요

<p align="center"><img src="docs/images/round.jpg" alt="휴대폰 화면 셋. 국민 드라마 문제, 이름마다 AI 몇 곳이 추천했는지 나온 정답 화면, 친구와 4 대 3으로 겨룬 점수판" width="760"></p>

- 문제와 이름 셋이 첫 화면에 모두 들어와요. 폭 320, 360, 390, 430px과 가로로 눕힌 화면에서 넘치는 곳이 없는지 확인했어요.
- 문장 속 링크를 뺀 단추와 링크는 모두 가로세로 44px 이상이에요.
- 화면이 낮은 휴대폰에서는 답을 고른 뒤 「다음 문제」가 보일 만큼 저절로 올라가요.
- 자세한 내용은 아래에서 올라오는 창에서 보고, 그동안 뒤 화면은 움직이지 않아요. 서비스 소개는 한 장씩 넘겨 봐요.
- 기기에서 움직임을 줄이도록 설정했으면 애니메이션을 멈춰요.

## 직접 돌려 보기

빌드 과정이 없고, 띄워 보는 데는 Node 18 이상만 있으면 돼요.

```bash
git clone https://github.com/HwangSlater/kkoekkori.git
cd kkoekkori
node scripts/serve.mjs    # http://localhost:8000
```

`site/config.js`의 `url`과 `key`를 빈 글자로 바꾸면 인터넷 없이 이름 7개를 찾아볼 수 있는 체험판이 돼요. 저장소에 있는 `key`는 공개해도 되는 키(publishable key)예요. GenRank API 키와 DB 비밀 키는 저장소에도, 브라우저로 보내는 코드에도 없어요.

새 주의 답변으로 갱신하는 명령은 아래와 같아요. 그림까지 찍기 때문에 Node 22 이상과 Edge나 Chrome이 필요해요. 처음 준비하는 법은 [내 답변 자료로 돌리기](#내-답변-자료로-돌리기)에 있어요.

```bash
node scripts/update.mjs <API 키 파일> <저장할 폴더> <DB 키 파일>
```

## GenRank 자료는 이렇게 써요

```text
GenRank API   매주 AI 6곳에 같은 질문을 하고 모은 답변
→ scripts/    질문을 종류별로 나누고 답변 받기
→ Supabase    답변 속에서 이름 찾기
→ scripts/    누구나 아는데 한 번도 안 나온 이름으로 문제 만들기
→ site/       문제, 점수판, AI가 한 말과 물어본 질문 보여 주기
```

| [API](https://www.genrank.com/api/v2/docs.md) 경로 | 쓰는 곳 |
| --- | --- |
| `/runs` | 측정이 끝난 가장 최근 주 확인 |
| `/categories/{key}/questions` | 분류마다 어떤 질문이 있는지 보고 종류 나누기 |
| `/regions` | 카페·맛집을 물어본 지역 고르기 |
| `/questions/results` | 가장 최근 주에 AI 6곳이 한 답변 받기 |
| `/questions/{slug}/results` | 지난 주들의 답변 받기 |

- 결과 화면, [꾀꼬리 소식](https://kkoekkori.vercel.app/news), [이름별](https://kkoekkori.vercel.app/name/승봉도)·[질문별](https://kkoekkori.vercel.app/question/islands-relaxing-getaway-ko) 페이지에는 그 답변이 나온 GenRank 질문의 링크와 날짜를 함께 적어요.
- 새 주의 답변이 나오면 `scripts/update.mjs` 하나로 답변, 문제, 페이지, 그림을 모두 새로 만들어요. 드라마가 몇 편인지, 시청률 1위를 누구라고 답했는지도 다시 세고(`scripts/fact.mjs`), 숨어 있던 이름이 추천에 나오면 그 문제는 저절로 빠져요(`scripts/picks.mjs`).

## 결과가 없거나 늦을 때

| 이럴 때 | 이렇게 해요 | 코드 |
| --- | --- | --- |
| 빈칸이거나 이름으로 볼 수 없는 말 | 무엇을 고치면 되는지 입력 칸 아래에 적어요 | `site/shell.js` |
| 답변에 없는 이름 | 비슷하게 읽히는 이름이 있으면 맞는지 묻고, 없으면 안 들킴 증서를 줘요 | `site/db.js` |
| 서버 오류 | 서버에 3번까지 요청해요. 그래도 안 되면 적은 이름을 남겨 둔 채 다시 찾아보라고 알려요 | `site/db.js` |
| 받은 링크의 문제가 새 답변에서 빠졌을 때 | 정답이 바뀌었다고 알리고 새 문제를 내요 | `site/pick.js` |
| 자바스크립트가 꺼져 있을 때 | 첫 문제의 정답과 안 나온 드라마 12편을 글로 보여 줘요 | `site/index.html` |
| 8초 넘게 답이 없거나 인터넷이 끊김 | 기다리기를 멈추고 인터넷을 확인해 달라고 알려요 | `site/db.js`, `site/app.js` |
| 1분에 30번 넘게 찾음 | 잠시 쉬었다가 찾아보라고 알려요 | `supabase/migrations/` |
| GenRank API가 바쁘거나 하루 한도가 참 | 알려 준 시간만큼 쉬었다 다시 받아요. 한도가 차면 받은 데까지 저장하고 멈추고, 다음 날 같은 명령으로 이어서 받아요 | `scripts/fetch_answers.mjs` |
| 새 주의 답변을 덜 받음 | 종류 하나라도 질문 수가 지난주의 80%에 못 미치면 그 주는 쓰지 않고, 지난주까지의 답변으로 계속 찾아요 | `supabase/migrations/`의 `finish_week` |

## 내가 아는 이름도 찾아봐요

[이름 찾기](https://kkoekkori.vercel.app/find)에 책, 카페, 가수, 게임 이름을 적으면 AI 6곳이 추천한 적이 있는지 알려 줘요. 안 나왔으면 「안 들킴 증서」를 드리고, 나왔으면 AI가 한 말을 보여 줘요. 다시 왔을 때 그사이 들킨 이름이 있으면 꾀꼬리가 알려 줘요. 2026년 12월 20일까지 모은 답변에서 찾은 실제 결과예요. 종류에 따라 최대 4주 치를 봐요.

| 찾은 이름 | 추천한 AI | 결과 | GenRank의 질문 |
| --- | --- | --- | --- |
| 승봉도 | 0곳 | 안 들킴. 증서를 받아요 | 질문 1,378개의 답변에 안 나옴 |
| 굴업도 | 1곳 | 살짝 들켰다가 12월 20일에는 다시 숨음 | [국내 섬 여행지 추천해 줘](https://www.genrank.com/ko-kr/q/travel-islands-best-general) |
| 일의 기쁨과 슬픔 | 3곳 | 12월 20일에 새로 들킴 | [책 잘 안 읽는 사람도 술술 읽히는 책 추천해 줘](https://www.genrank.com/ko-kr/q/books-best-general-2) |
| 벌새 | 6곳 | 많이 들킴. 4주 내내 나옴 | [한국 독립영화 추천해 줘](https://www.genrank.com/ko-kr/q/film-indie-best-general-2) |

결과 화면에서 바로 이어서 할 수 있는 일도 있어요. 증서를 이미지로 저장하거나 링크로 보내고, 이름을 가린 문제로 친구에게 내고, 위키백과에 언제부터 있던 이름인지 보고, 모두가 보는 「실시간 현황」에 올려 자랑하고, 다음 이름을 찾아요.

위키백과에 문서가 있는 한국의 섬 이름 510개를 모두 찾아보니 449개가 한 번도 안 나왔어요. 아직 안 들킨 이름은 [섬과 산](https://kkoekkori.vercel.app/islands)에 모아 두었어요.

같은 질문을 해도 답변은 매주 달라요. 책, 영화, 음악, 섬, 카페 답변에서 AI 1곳만 추천한 이름은 74%가 4주 중 한 주에만 나왔어요. 그래서 한 주가 아니라 최대 4주를 함께 봐요.

휴대폰에서 찾으면 이렇게 보여요.

<table>
<tr>
<th width="33%">안 들킴</th>
<th width="33%">들켰다가 다시 숨음</th>
<th width="33%">많이 들킴</th>
</tr>
<tr>
<td valign="top"><img src="docs/images/result-safe.jpg" alt="승봉도 결과. AI 6곳 모두 못 찾았고 안 들킴 증서가 보인다" width="100%"></td>
<td valign="top"><img src="docs/images/result-one.jpg" alt="굴업도 결과. Gemini가 한 말을 보여 주고, 12월 13일까지 추천했다가 12월 20일에는 나오지 않았다고 알려 준다" width="100%"></td>
<td valign="top"><img src="docs/images/result-caught.jpg" alt="벌새 결과. AI 6곳 모두 추천했고, 같은 질문에 AI 3곳이 뭐라고 했는지 보여 준다" width="100%"></td>
</tr>
</table>

## 더 자세한 기능

<details>
<summary><b>다른 문제 158개 중 4개의 정답 먼저 보기</b></summary>

| 문제 | AI가 추천한 이름 | 한 번도 안 나온 이름 | 물어본 질문 |
| --- | --- | --- | --- |
| 보드게임 | 할리갈리 6곳, 루미큐브 5곳 | **부루마불** | [초등학생이랑 하기 좋은 보드게임 추천해 줘](https://www.genrank.com/ko-kr/q/baby-boardgames-best-general) 등 4개 |
| 아이돌 그룹 | 핑클 6곳, 원더걸스 6곳 | **티아라** | [역대 레전드 아이돌 그룹 누구야?](https://www.genrank.com/ko-kr/q/music-kpop-best-general-3) 등 2개 |
| 만화 | 드래곤볼 6곳, 슬램덩크 6곳 | **세일러문** | [역대 최고의 만화 시리즈는?](https://www.genrank.com/ko-kr/q/manga-series-all-time-ko) 등 4개 |
| 치킨집 | BBQ 6곳, 굽네치킨 5곳 | **멕시카나** | [치킨 프랜차이즈 순위 알려줘](https://www.genrank.com/ko-kr/q/restaurant-brands-best-general) |

</details>

| 나온 곳 | 결과 | 4주 중 한 주에만 나온 이름의 비율 |
| --- | --- | --- |
| 0곳 | 안 들킴. 증서를 받아요 | |
| 1곳 | 살짝 들킴 | 74% |
| 2곳 | 꽤 들킴 | 13% |
| 3곳 이상 | 많이 들킴 | 2% |

비율은 4주 치 답변이 모두 모인 책, 영화, 음악, 섬과 산, 카페 질문 249개에 나온 이름 11,982개를 직접 세어 본 결과예요. 전에는 나왔는데 가장 최근 답변에 없는 이름은 「들켰다가 다시 숨었어요」라고 알려 줘요.

AI 6곳은 ChatGPT, Claude, Gemini, 구글 AI 개요, 네이버 AI 브리핑, 네이버 AI탭이에요. GenRank가 전국에 묻는 질문(책, 영화, 음악, 섬, 게임, 방송, 인물, 여행지, 브랜드, 앱, 서비스 등)과 75개 지역의 카페·맛집 질문에서 찾아요. 띄어쓰기나 대소문자가 달라도, 조사가 붙어도 찾아요. 종류마다 질문이 몇 개이고 언제까지의 답변인지는 [방송과 유튜브](https://kkoekkori.vercel.app/shows) 같은 종류별 페이지에 적어 두고, 새 답변을 넣을 때마다 고쳐요. 찾을 때마다 AI에게 새로 묻지 않고 모아 둔 답변에서 찾기 때문에 결과가 금방 나와요.

- 처음 온 사람에게는 드라마 문제가 먼저 나오고, 나머지 네 문제는 안 푼 것 중에서 무작위로 나와요. 첫 화면의 문제는 많이 알려진 이름 셋 중에서 AI 6곳이 한 번도 추천하지 않은 하나를 고르는 거예요. 고른 뒤에 이름을 누르면 AI마다 한 말을, 「질문 모두 보기」를 누르면 실제로 물어본 질문과 질문마다 몇 곳이 추천했는지를 볼 수 있어요.
- 풀던 판은 새로 고치거나 다른 페이지에 다녀와도 이어져요. 친구 링크에 담긴 문제가 새 답변에서 빠졌으면 그렇다고 알리고 새 문제를 내요.
- 나왔으면 같은 질문에 AI마다 뭐라고 추천했는지를 대화로 보여 주고, GenRank의 그 질문으로 바로 갈 수 있어요. 다른 질문에서도 나왔으면 그 질문들도 함께 알려 줘요. 추천한 것이 아니라 문장에서 이름만 말한 AI가 섞여 있으면 「추천했어요」 대신 「답변에 나왔어요」라고 적어요.
- 날짜마다 어느 AI가 추천했는지도 보여 줘요. 빠졌던 AI가 다시 추천했거나 최근에는 안 나온 이름이면 그것도 알려 줘요. 같은 질문에 두 날 모두 답한 AI끼리만 비교해요.
- 「하루」라는 가수와 맛집처럼 이름이 같은 것은 결과를 나눠요. 더 많은 AI가 추천한 쪽을 먼저 보여 주고, 다른 쪽 결과로 가는 링크를 달아요. 소설과 그 영화, 가수와 그 노래처럼 이어진 것은 하나로 합치고, 만화 「킹덤」과 드라마 「킹덤」처럼 제목만 같은 작품은 나눠요. 제목이 같은 두 영화처럼 종류까지 같은 것은 나누지 못해요. 서울 건대와 진주에 있는 「하루」처럼 지역이 다른 가게도 나누지만, 여러 도시에 지점이 있는 체인은 하나로 합쳐요.
- 「타이거 JK」와 「Tiger JK」처럼 한글과 영문 표기가 달라도 같은 이름으로 찾아요. 답변에 없는 표기로 적으면 비슷하게 읽히는 이름을 찾아 맞는지 물어봐요. 「나혼렙」 같은 줄임말이나 「Solo Leveling」 같은 영어 제목도 원래 이름을 찾아 물어봐요.
- 짧거나 흔한 말은 다른 뜻으로 나온 답변일 수 있어서 「혹시 이건가요?」라고 먼저 물어봐요. 「아니에요」를 누르면 적은 이름 그대로 찾은 결과로 바꿔 드려요. 적은 말이 다른 뜻으로 나온 이름은 실시간 현황에 올릴 수 없어요.
- 결과는 이미지로 저장하거나 링크로 보낼 수 있어요. 안 들킨 이름은 처음부터 가려져 있어요.
- 「오늘의 문제」에서는 AI가 한 말을 힌트로 숨은 이름을 맞혀요. 날마다 새 문제가 나오고, 며칠 연속으로 맞혔는지도 알려 줘요.
- 「친구에게 문제 내기」로 이름을 가린 링크를 보내면 친구가 맞혀 볼 수 있어요. 들킨 이름은 AI가 한 말에서 이름만 가린 것이 힌트가 되고, 초성을 볼수록 꾀꼬리가 수풀 밖으로 나와요.
- 「위키백과에서 찾아보기」를 누르면 같은 이름의 문서가 있는지, 언제부터 있었는지 보여 줘요. 승봉도처럼 위키백과에는 2006년부터 있는데 AI 6곳은 추천하지 않은 이름을 알아볼 수 있어요.
- 「자랑하기」를 누르면 실시간 현황에 올라가요. 최근 7일 동안 올린 사람이 많은 순서로 보이고, 이름을 누르면 바로 찾아봐요.
- 동물마다 맡은 AI가 있어요. 고양이는 ChatGPT, 물범은 Claude, 카피바라는 Gemini, 햄스터는 구글 AI 개요, 강아지는 네이버 AI 브리핑, 판다는 네이버 AI탭이에요. 이름이 나온 AI의 동물이 돋보기를 들고 꾀꼬리 곁으로 와요. 눌러 보면 저마다 다르게 반응해요.
- [책](https://kkoekkori.vercel.app/books), [영화](https://kkoekkori.vercel.app/movies), [음악](https://kkoekkori.vercel.app/music), [섬과 산](https://kkoekkori.vercel.app/islands), [카페](https://kkoekkori.vercel.app/cafes), [맛집](https://kkoekkori.vercel.app/restaurants), [게임과 만화](https://kkoekkori.vercel.app/games), [방송과 유튜브](https://kkoekkori.vercel.app/shows), [여행지와 축제](https://kkoekkori.vercel.app/travel), [브랜드와 물건](https://kkoekkori.vercel.app/brands), [앱](https://kkoekkori.vercel.app/apps), [가게와 서비스](https://kkoekkori.vercel.app/services) 페이지에서는 AI에게 물어본 질문을 모두 볼 수 있어요. 책, 영화, 음악, 섬처럼 종류마다 이름 몇 개가 들켰는지도 바로 보이고, [승봉도](https://kkoekkori.vercel.app/name/승봉도)처럼 골라서 소개하는 이름에는 별도 페이지가 있어요.
- [지역별 페이지](https://kkoekkori.vercel.app/town)에서는 75개 지역에서 카페와 맛집이 얼마나 숨어 있는지 볼 수 있어요. 마포와 제주는 AI마다 다른 카페를 추천하고, 상무지구와 아산은 여러 AI가 같은 카페를 자주 추천해요.
- 질문별 페이지에서는 「[휴양하기 가장 좋은 섬은?](https://kkoekkori.vercel.app/question/islands-relaxing-getaway-ko)」 같은 질문 하나에 어떤 이름이 들켰는지 볼 수 있어요.
- [꾀꼬리 소식](https://kkoekkori.vercel.app/news)에서는 새로 들킨 이름과 다시 숨은 이름을 전해 드려요. 두 주에 똑같이 물어본 질문에 두 번 다 답한 AI끼리만 비교하고, 이름마다 GenRank의 그 질문으로 가는 링크를 달아요.

## 이름은 이렇게 다뤄요

나만 알고 싶어서 적은 이름이니까, 보일지 말지는 적은 사람이 정해요.

- **찾기만 하면 이름을 서버에 저장하지 않아요.** 최근에 찾은 이름 5개와 푼 문제만 쓰던 기기에 적어 두고, 다시 오면 그사이 들켰는지 꾀꼬리가 알려 줘요. 말풍선을 닫으면 그 이름은 지워져요. 「자랑하기」나 「결과 올리기」를 누른 이름만 결과와 함께 저장되고, 다른 사람들에게 그대로 보여요.
- 올린 이름은 그 기기에서 언제든 내릴 수 있고, 7일이 지나면 사라져요.
- 전화번호, 인터넷 주소, 욕설이 든 이름은 올릴 수 없어요.
- 접속 주소(IP)는 여러 번 올리거나 너무 자주 찾는 것을 막는 데만 쓰고, 알아볼 수 없게 바꾼 값으로만 남겨요.
- 공유 링크에 담는 이름은 `#` 뒤에 두어 페이지를 받는 주소에는 실리지 않아요. 문제를 낼 때는 바로 읽을 수 없게 바꿔 넣어요. 암호는 아니라서 마음먹고 풀면 알 수 있고, 「정답 보기」를 누르면 보여요.
- 「위키백과에서 찾아보기」는 누를 때만 그 이름을 위키백과에 물어봐요.
- 답변 원문은 공개하지 않고, 같은 질문에 AI마다 한 말을 한 문장씩 3곳까지만 보여 줘요.

## 내 답변 자료로 돌리기

내 답변 자료로 돌리려면 [GenRank API 키](https://www.genrank.com/api-key)와 [Supabase](https://supabase.com) 프로젝트가 필요해요.

1. `supabase/migrations/`의 SQL을 이름 순서대로 Supabase SQL Editor에서 실행해요. 올리지 못하게 할 말은 `select private.block('정규식')`으로 더해요. 내 주소로 배포한 뒤 `update private.settings set sites = '{https://내-주소}'`를 실행하면 다른 사이트에서는 이름을 올리지 못해요. `site/config.js`에 내 프로젝트 주소와 공개 키(publishable key)를, `site/vercel.json`의 `connect-src`에 같은 주소를 적어요.
2. 답변을 받아요. 질문마다 저장해서, 끊기거나 하루 한도가 차면 같은 명령으로 이어 받아요. 종류를 적으면 그것만, `--weeks=4`를 붙이면 지난 주들까지 받아요.
   ```bash
   node scripts/fetch_answers.mjs <API 키 파일> <저장할 폴더> --weeks=4 책 영화 음악 섬 카페 맛집
   node scripts/fetch_answers.mjs <API 키 파일> <저장할 폴더>
   ```
   모든 종류를 한 주 치 받으려면 API를 3,300번쯤 불러요. 하루 한도가 1,000번이면 나흘에 나눠 받게 돼요.
3. 줄임말과 영어 제목을 위키백과에서 받고, 받은 답변을 넣어요. 위키백과에는 천천히 물어봐서 처음 한 번은 두세 시간 걸리고, 끊기면 이어서 받아요. 직접 더할 줄임말은 `supabase/names.json`에 적어요. 4주보다 오래된 답변은 저절로 지워지고, 새 주의 답변이 모자라면 지난주까지의 답변을 그대로 쓰고 알려 줘요. DB 키 파일에는 `URL=`과 `SECRET_KEY=` 두 줄이 있어야 해요.
   ```bash
   node scripts/fetch_nicknames.mjs <저장할 폴더>
   node scripts/load_answers.mjs <저장할 폴더> <DB 키 파일>
   ```
4. 위키백과의 섬, 산, 밴드, 영화 이름과 비교해 「아직 안 들킨 이름」을 골라요. 처음 한 번은 위키백과에 천천히 물어보느라 10분쯤 걸리고, 다음부터는 받아 둔 목록을 써요.
   ```bash
   node scripts/fetch_wiki.mjs <저장할 폴더>
   ```
5. 종류별·지역별·이름별·질문별 페이지와 꾀꼬리 소식을 새 답변으로 다시 만들어요. 이름별 페이지는 `site/config.js`의 Supabase에서 찾아 만들기 때문에, 답변을 넣은 다음에 돌려야 해요. 소식에 먼저 싣거나 뺄 이름은 `scripts/news.json`에 적어요. 첫 화면의 문제는 `scripts/picks.json`에 적은 이름을 새 답변에서 다시 찾아 만들고, 정답이 들켰으면 그 문제를 빼고 알려 줘요. 드라마 문제는 `scripts/fact.json`에 적은 20편을 다시 찾아 몇 편인지 새로 세요. 사이트 주소는 `site/index.html`의 `canonical`에서 가져와요.
   ```bash
   node scripts/build_pages.mjs <저장할 폴더>
   ```
   사이트를 띄운 채로 첫 화면 게시판에 붙는 소식 그림을 다시 찍고, 새로 생긴 이름별·지역별·질문별 페이지의 링크 미리보기 그림도 만들어요. Edge나 Chrome, Node 22 이상이 필요해요. 브라우저를 찾지 못하면 환경 변수 `BROWSER`에 실행 파일 위치를 적어요.
   ```bash
   node scripts/news_front.mjs http://localhost:8000/news site/news-front.webp
   node scripts/og_pages.mjs http://localhost:8000
   ```

다음 주부터는 2번부터 5번까지를 위에 적은 `scripts/update.mjs` 하나로 할 수 있어요. 하루 한도가 차면 거기서 멈추고, 다음 날 같은 명령으로 이어서 해요. 그림까지 찍기 때문에 Node 22 이상이 필요해요.

키 파일과 받은 답변은 저장소 밖에 두세요. 질문을 종류로 나누는 규칙은 `supabase/kinds.json`에 있어요.

## 저장소 구조

```text
.
├── site/        화면(HTML·CSS·JavaScript). 캐릭터와 풍경은 cast.js, art.js 에서 SVG 로 그려요
├── scripts/     답변 받기(fetch_answers.mjs), 넣기(load_answers.mjs), 한글·영문 표기 묶기(spellings.mjs), 줄임말과 영어 제목 받기(fetch_nicknames.mjs), 위키백과의 이름과 비교하기(fetch_wiki.mjs), 드라마 문제(fact.mjs)와 나머지 문제(picks.mjs) 만들기, 종류별·지역별·이름별·질문별 페이지와 꾀꼬리 소식 만들기(build_pages.mjs), 게시판 그림(news_front.mjs)과 링크 미리보기 그림(og_pages.mjs) 찍기, 내 컴퓨터에서 띄우기(serve.mjs), 새 주 갱신을 한 번에(update.mjs)
└── supabase/    표와 함수(migrations/), 질문을 종류로 나누는 규칙(kinds.json), 직접 적은 줄임말, 제목만 같은 작품, 체인(names.json)
```

## 알아 둘 점

- 「안 들킴」은 모아 둔 최근 답변에 나오지 않았다는 뜻이에요. AI가 그 이름을 모른다는 뜻은 아니에요.
- AI가 많이 말했다고 더 좋은 곳이라는 뜻도 아니에요.
- 노래 제목처럼 물어보지 않은 것은 확인할 수 없고, 잘 알려지지 않은 줄임말이나 별명으로 적으면 못 찾을 수 있어요.

## 출처와 라이선스

- AI 답변 자료: [GenRank.com](https://www.genrank.com)
- 이름별 페이지의 한 줄 소개: 한국어 [위키백과](https://ko.wikipedia.org), [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/deed.ko)
- 글꼴: 데브시스터즈의 [쿠키런 글꼴](https://www.cookierunfont.com). MIT가 아니라 [글꼴 라이선스](site/fonts/CookieRun-License.pdf)를 따라요.
- 아이콘: [Lucide](https://lucide.dev), [ISC](site/icons-license.txt)
- 코드와 캐릭터 그림: [MIT](LICENSE) © [HwangSlater](https://github.com/HwangSlater)
