<div align="center">

# 못 찾겠다 꾀꼬리!

### *Sandglass*, *Jewel in the Palace*, *Lovers in Paris*: which one did six AI services never recommend?

*Lovers in Paris*. Of the 20 highest-rated Korean dramas ever, 12 never came up in any recommendation.<br>
Guess the names everyone knows but AI leaves out, five puzzles a round, then send the same five to a friend.

[![Try it](https://img.shields.io/badge/try_it-kkoekkori.vercel.app-e97f4a.svg)](https://kkoekkori.vercel.app)
[![Data: GenRank.com](https://img.shields.io/badge/data-GenRank.com-607b8f.svg)](https://www.genrank.com)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
![No build](https://img.shields.io/badge/build-none-555.svg)

[한국어](README.md) · **English**

<a href="https://kkoekkori.vercel.app"><img src="docs/images/demo.gif" alt="The first puzzle asks which of three hit dramas no AI service recommended. Cards then show how many services named each title, and a puzzle about fried chicken chains follows" width="820"></a>

<sub>The first puzzle a new visitor sees, based on the answers we hold up to December 20, 2026. The site is in Korean.</sub>

</div>

---

> **Built for the developer track of the [GenRank.com Contest 2027](https://www.genrank.com/ko-kr/contest).**<br>
> If you enjoyed it, a star would mean a lot.

## You can't see what an AI answer leaves out

Ask AI what to watch or where to go and you only see the names it picked. A name everyone knows can be missing without anyone noticing. So instead of counting what comes up most, we looked for what never comes up at all.

We searched every answer six AI services gave to 1,378 recommendation questions collected by GenRank.com.

- **12 of the 20 highest-rated Korean dramas never came up.** There are nine drama questions, such as [What are the best Korean dramas of all time?](https://www.genrank.com/ko-kr/q/korean-dramas-all-time-ko), yet *Sons and Daughters* (아들과 딸, 61.1% of households), *Eyes of Dawn* (여명의 눈동자, 58.4%) and *Lovers in Paris* (파리의 연인, 56.3%) are in none of the answers.
- **Not even number one.** *You and I* (그대 그리고 나, 66.9%) tops the ratings list but is in none of the answers, and three AI services named the runner-up, *First Love* (첫사랑), as number one. On December 20, 2026 Claude answered: "첫사랑(KBS2, 1997)이 최고 시청률 65.8%로 1위로 꼽힙니다." (*First Love* is considered number one, with a peak rating of 65.8%.)
- **Asking pointedly changed that.** All 25 Korean films with over ten million admissions came up in the answers to [Which Korean films passed ten million admissions?](https://www.genrank.com/ko-kr/q/film-korean-best-general) Yet seven of them, including *The King and the Clown* (왕의 남자), *The Attorney* (변호인) and *Haeundae* (해운대), are in none of the answers to the other 48 film questions.
- **Answers change every week.** Of the books, films, music, islands and cafés only one AI service recommended, 74% turned up in just one of four weeks. So we count again every week instead of asking once.

We picked names everyone knows that never came up, such as Blue Marble, T-ara and Sailor Moon, and made 159 puzzles in all, dramas included.

<sub>Ratings are the peak Nielsen nationwide figures listed in Wikipedia's [Korean drama](https://en.wikipedia.org/wiki/Korean_drama) article, and the order can differ between ratings companies. The drama answers were collected on December 20, 2026. "Never came up" means the name is not in the answers we hold, not that AI has never heard of it.</sub>

## Open it when your group chat is picking a drama for the weekend

It is for the person who, on a Friday evening, asks AI what to watch and keeps getting the shows they already know. Everything you might do next is on the same screen as the result.

| When | What you do right there |
| --- | --- |
| You can't settle on a drama | see the 12 dramas AI left out with their final year and rating, tap a title to find it on YouTube, or send the list to your chat (목록 보내기) |
| AI keeps recommending the same things | copy a ready-made question (AI에게 물을 말 복사) and paste it into the AI you use. It asks pointedly: "List every Korean drama that passed a 50% rating…" |
| You want a quick match | solve five puzzles and send the same five to a friend (친구와 겨루기) |
| You wonder if your favourite café is still your secret | type it into [Name search](https://kkoekkori.vercel.app/find) to see whether AI recommends it |

New answers come in every week. If the answer to a puzzle you solved, or a name you looked up, has been recommended since, the oriole tells you on your next visit. The [puzzle of the day](https://kkoekkori.vercel.app/quiz) changes daily, and "Another round" (한 판 더) starts with the ones you haven't solved.

## Five puzzles against a friend

*Mot chatgetda kkoekkori* is what Korean children shout in hide-and-seek when they give up: "I can't find you, oriole!" Here the oriole hiding in the bush is the name AI left out, and the six animals in detective coats are the AI services.

1. The first puzzle is there as soon as the page opens. No sign-up, no typing: tap one of three.
2. You then see how many AI services recommended each name. Tap a name to read what each AI said, or "See all questions" (질문 모두 보기) for the actual questions, each linked to GenRank.com.
3. After five puzzles you get a scoreboard. A friend who opens your link solves **the same five puzzles**, and the two scores appear side by side. The score lives only in the link, not on a server.

## Made to play one-handed on a phone

<p align="center"><img src="docs/images/round.jpg" alt="Three phone screens: the drama puzzle, the answer showing how many AI services recommended each name, and the scoreboard showing 4 to 3 against a friend" width="760"></p>

- The puzzle and all three names fit on the first screen. We checked for overflow at widths of 320, 360, 390 and 430px and in landscape.
- Apart from links inside sentences, every button and link is at least 44px in both directions.
- On short screens the page moves up by itself after you answer, just enough to show the next button.
- Details open in a sheet from the bottom, and the page behind it stays still. The introduction turns one page at a time.
- If the device is set to reduce motion, the animations stop.

## Run it yourself

There is no build step, and Node 18 or later is all you need to run it.

```bash
git clone https://github.com/HwangSlater/kkoekkori.git
cd kkoekkori
node scripts/serve.mjs    # http://localhost:8000
```

Set `url` and `key` in `site/config.js` to empty strings to get an offline demo with seven searchable names. The `key` in the repository is a publishable one. The GenRank API key and the secret database key are in neither the repository nor the code sent to the browser.

The command below renews everything for a new week. It also takes pictures, so it needs Node 22 or later and Edge or Chrome. For the first-time setup, see [Run it on your own data](#run-it-on-your-own-data).

```bash
node scripts/update.mjs <API key file> <output folder> <DB key file>
```

## How we use GenRank data

```text
GenRank API   answers from six AI services asked the same questions every week
→ scripts/    sort the questions into categories and fetch the answers
→ Supabase    search the answers for a name
→ scripts/    turn names everyone knows that never came up into puzzles
→ site/       show the puzzles, the scoreboard, what each AI said and the questions asked
```

| [API](https://www.genrank.com/api/v2/docs.md) route | Used for |
| --- | --- |
| `/runs` | finding the latest completed week |
| `/categories/{key}/questions` | seeing which questions exist and sorting them into categories |
| `/regions` | picking the regions asked about cafés and restaurants |
| `/questions/results` | reading the latest week's answers |
| `/questions/{slug}/results` | reading earlier weeks' answers |

- Results, [Oriole News](https://kkoekkori.vercel.app/news) and the [name](https://kkoekkori.vercel.app/name/승봉도) and [question](https://kkoekkori.vercel.app/question/islands-relaxing-getaway-ko) pages all link to the GenRank question the answer came from, with its date.
- When a new week is out, `scripts/update.mjs` renews the answers, the puzzles, the pages and the pictures in one go. It also recounts the dramas and who was named number one (`scripts/fact.mjs`), and if a hidden name gets recommended, its puzzle is dropped (`scripts/picks.mjs`).

## When there is no result, or it is slow

| When | What happens | Code |
| --- | --- | --- |
| The box is empty or the text can't be a name | a line under the box says what to fix | `site/shell.js` |
| The name isn't in any answer | if a name that sounds like it exists, we ask if that is the one. Otherwise you get the certificate | `site/db.js` |
| Server error | we send the request up to three times, then keep what you typed and tell you to try again | `site/db.js` |
| A puzzle in the link you received was dropped by a newer answer | we say its answer has changed and deal new puzzles | `site/pick.js` |
| JavaScript is off | the first puzzle's answer and the 12 missing dramas are shown as text | `site/index.html` |
| No answer for 8 seconds, or you are offline | we stop waiting and ask you to check your connection | `site/db.js`, `site/app.js` |
| More than 30 searches a minute | we ask you to wait a moment | `supabase/migrations/` |
| The GenRank API is busy or the daily limit is used up | the script waits as long as it is told to. At the limit it saves what it has and stops, and the same command picks up the next day | `scripts/fetch_answers.mjs` |
| A new week isn't fully fetched | if any category has under 80% of the previous week's questions, that week isn't used and searches keep using the earlier ones | `finish_week` in `supabase/migrations/` |

## Look up a name you know

Type a book, café, singer or game into [Name search](https://kkoekkori.vercel.app/find) (이름 찾기) and it tells you whether any of the six AI services has recommended it. If not, you get a certificate; if so, you see what they said. When you come back, the oriole tells you if a name you looked up has been found since. Real results from the answers we hold up to December 20, 2026. Depending on the category, that is up to four weeks.

| Name | Recommended by | Result | Question on GenRank |
| --- | --- | --- | --- |
| Seungbongdo (승봉도), an island | 0 of 6 | Still hidden. You get a certificate | in none of the answers to 1,378 questions |
| Gureopdo (굴업도), an island | 1 of 6 | Barely spotted, then hidden again on December 20 | [Recommend an island trip in Korea](https://www.genrank.com/ko-kr/q/travel-islands-best-general) |
| *일의 기쁨과 슬픔*, a book | 3 of 6 | First spotted on December 20 | [Recommend an easy read for someone who rarely reads](https://www.genrank.com/ko-kr/q/books-best-general-2) |
| *House of Hummingbird* (벌새), a film | 6 of 6 | Widely spotted, in all four weeks | [Recommend Korean indie films](https://www.genrank.com/ko-kr/q/film-indie-best-general-2) |

You can carry on straight from the result: save the certificate as an image or send a link, set a friend a puzzle with the name masked, see since when Wikipedia has had the name, post it to the live board everyone sees, or look up the next name.

We looked up all 510 Korean islands that have an article on Korean Wikipedia, and 449 never came up. The names still in hiding are listed under [islands and mountains](https://kkoekkori.vercel.app/islands).

AI gives a different answer to the same question each week. In the book, film, music, island and café answers, 74% of the names only one AI service recommended turned up in just one of the four weeks. So we search up to four weeks, not one.

This is how a search looks on a phone.

<table>
<tr>
<th width="33%">Still hidden</th>
<th width="33%">Spotted, then hidden again</th>
<th width="33%">Widely spotted</th>
</tr>
<tr>
<td valign="top"><img src="docs/images/result-safe.jpg" alt="Result for Seungbongdo: still hidden, with a certificate" width="100%"></td>
<td valign="top"><img src="docs/images/result-one.jpg" alt="Result for the island Gureopdo: what Gemini said, and a note that it was recommended until December 13 but not on December 20" width="100%"></td>
<td valign="top"><img src="docs/images/result-caught.jpg" alt="Result for the film House of Hummingbird: all six AI services recommended it, with what three of them said to the same question" width="100%"></td>
</tr>
</table>

## More details

<details>
<summary><b>See the answers to 4 of the other 158 puzzles</b></summary>

| Puzzle | Recommended by AI | Never came up | Question asked |
| --- | --- | --- | --- |
| Board games | Halli Galli (6 of 6), Rummikub (5) | **Blue Marble** (부루마불) | [Recommend a board game to play with a schoolchild](https://www.genrank.com/ko-kr/q/baby-boardgames-best-general) and 3 more |
| Idol groups | Fin.K.L (6), Wonder Girls (6) | **T-ara** (티아라) | [Who are the all-time legendary idol groups?](https://www.genrank.com/ko-kr/q/music-kpop-best-general-3) and 1 more |
| Manga | Dragon Ball (6), Slam Dunk (6) | **Sailor Moon** (세일러문) | [What is the best manga series of all time?](https://www.genrank.com/ko-kr/q/manga-series-all-time-ko) and 3 more |
| Fried chicken | BBQ (6), Goobne (5) | **Mexicana** (멕시카나) | [Rank the fried chicken chains](https://www.genrank.com/ko-kr/q/restaurant-brands-best-general) |

</details>

| Mentioned by | Result | Seen in only one of the four weeks |
| --- | --- | --- |
| 0 | Still hidden. You get a certificate | |
| 1 | Barely spotted | 74% |
| 2 | Clearly spotted | 13% |
| 3 or more | Widely spotted | 2% |

We counted these rates ourselves from the 11,982 names in the 249 book, film, music, island and café questions that have all four weeks of answers. If a name turned up before but not in the latest answers, we say it has gone back into hiding.

The six are ChatGPT, Claude, Gemini, Google AI Overviews, Naver AI Briefing and Naver AI Tab. We search the questions GenRank asks nationwide (books, films, music, islands, games, shows, people, travel, brands, apps, services and more) and the café and restaurant questions for 75 areas of Korea. Spacing, letter case and Korean particles don't matter. Each category page, such as [TV shows and YouTube](https://kkoekkori.vercel.app/shows), lists how many questions it has and the date of the latest answers, and it is updated whenever new answers go in. Nothing is sent to an AI when you search. We look through answers already collected, so results come back quickly.

- The first page shows three well-known names, one of which none of the six recommended. After you pick, tap a name to see what each AI said about it, or open the full list of questions we looked at, with how many AI services named each one.
- A round picks up where you left it after a refresh or a visit to another page. If a puzzle in a friend's link has been dropped since, the page says so and deals new ones.
- If your name was found, you see what each AI said to the same question, laid out as a chat, with a link to that question on GenRank. If other questions turned it up too, those are listed as well. When some of the AIs only mention the name in passing, the page says it "appeared in the answers" rather than that they recommended it.
- You also see which AI recommended it on each date. If one that had dropped it recommends it again, or it has since dropped out of the answers, we say so. We only compare AI services that answered that question on both dates.
- Different things that share a name, such as the singer 하루 and a restaurant called 하루, are counted separately. You see the one more AI services recommended first, with a link to the other. A novel and its film, or a singer and their song, count together, while works that only share a title, such as the manga 킹덤 and the TV series 킹덤, are counted separately. Two films with the same title fall in one category, so those can't be told apart. Shops in different cities, such as 하루 in Seoul and 하루 in Jinju, are counted separately too, but chains with branches in several cities count together.
- Korean and Latin spellings count as the same name, so 타이거 JK and Tiger JK give the same result. If your spelling never appears in the answers, we look for a name that sounds like it and ask if that is the one. The same goes for Korean abbreviations such as 나혼렙 and English titles such as Solo Leveling.
- Short or common words may appear with another meaning, so we ask "Is this the one?" first. Answer no and you get the result for exactly what you typed. If the word you typed did appear with another meaning, you can't post it to the live board.
- Save the result as an image or share a link. Names that are still hidden start out masked.
- Today's puzzle (오늘의 문제) hides a new name every day. Guess it from what an AI said about it, and it keeps track of how many days in a row you got it.
- Send a masked link and a friend can guess the name. If the name was found, the hint is what an AI said about it with only the name blanked out, and each hint brings the oriole further out of the bush.
- Press "Look it up on Wikipedia" (위키백과에서 찾아보기) to see whether a Korean Wikipedia article with that name exists and since when. Seungbongdo, for example, has had one since 2006, yet none of the six recommends it.
- Press "Show it off" (자랑하기) to post your result to the live board. It ranks the names people posted most in the last seven days, and tapping one runs the search for you.
- Each animal stands for one AI: the cat is ChatGPT, the seal Claude, the capybara Gemini, the hamster Google AI Overviews, the puppy Naver AI Briefing and the panda Naver AI Tab. When an AI has mentioned your name, its animal comes up to the oriole with a magnifying glass. Tap them and each reacts in its own way.
- The [book](https://kkoekkori.vercel.app/books), [film](https://kkoekkori.vercel.app/movies), [music](https://kkoekkori.vercel.app/music), [island and mountain](https://kkoekkori.vercel.app/islands), [café](https://kkoekkori.vercel.app/cafes), [restaurant](https://kkoekkori.vercel.app/restaurants), [game and comic](https://kkoekkori.vercel.app/games), [TV and YouTube](https://kkoekkori.vercel.app/shows), [travel and festival](https://kkoekkori.vercel.app/travel), [brand and product](https://kkoekkori.vercel.app/brands), [app](https://kkoekkori.vercel.app/apps) and [shop and service](https://kkoekkori.vercel.app/services) pages list every question the AI services were asked. They also show how well a few names in each category are hidden, and those names have pages of their own, such as [Seungbongdo](https://kkoekkori.vercel.app/name/승봉도).
- The [neighborhood pages](https://kkoekkori.vercel.app/town) cover 75 areas and show how well their cafés and restaurants stay hidden. In Mapo and Jeju each AI recommends different cafés, while in Asan and the Sangmu district of Gwangju several AIs often name the same ones.
- Question pages show which names turned up for a single question, such as ["Which island is best for a relaxing getaway?"](https://kkoekkori.vercel.app/question/islands-relaxing-getaway-ko).
- [Oriole News](https://kkoekkori.vercel.app/news) (꾀꼬리 소식) reports names AI has just started recommending and names that have gone back into hiding. It only compares AIs that answered the same question in both weeks.

## How names are handled

You typed it because you want to keep it to yourself, so you decide whether anyone sees it.

- **Searching doesn't store the name on the server.** Only your last five searched names and the puzzles you solved are kept, on your own device, so the oriole can tell you what changed when you come back. Close the speech bubble to erase that name. Other people see a name and its result only if you press "Show it off" (자랑하기) or "Post the result" (결과 올리기).
- You can take it down any time from the same device, and it disappears after seven days.
- Names containing phone numbers, web addresses or swear words can't be posted.
- IP addresses are used only to stop repeat posting and excessive searching, and are kept only as a scrambled value.
- A name in a shared link sits after `#`, so it is not part of the page request. In a guessing link it is also scrambled so it can't be read at a glance. This is not encryption: someone determined can decode it, and anyone can press “정답 보기” (show the answer).
- A name goes to Wikipedia only when you press "Look it up on Wikipedia".
- Full answers are never published. You see one sentence per AI, from three at most.

## Run it on your own data

To run it on your own data, you need a [GenRank API key](https://www.genrank.com/api-key) and a [Supabase](https://supabase.com) project.

1. Run the SQL files in `supabase/migrations/` in name order in the Supabase SQL Editor. To block a word from being posted, run `select private.block('regex')`. Once the site is on your own address, run `update private.settings set sites = '{https://your-address}'` so other sites can't post names. Put your project URL and publishable key in `site/config.js`, and the same URL under `connect-src` in `site/vercel.json`.
2. Fetch the answers. Each question is saved as it arrives, so if the connection drops or you hit the daily limit, run the same command again to continue. Name categories to fetch only those, and add `--weeks=4` to include earlier weeks.
   ```bash
   node scripts/fetch_answers.mjs <API key file> <output folder> --weeks=4 책 영화 음악 섬 카페 맛집
   node scripts/fetch_answers.mjs <API key file> <output folder>
   ```
   One week of every category takes about 3,300 API calls, so with a daily limit of 1,000 it takes four days.
3. Fetch abbreviations and English titles from Korean Wikipedia, then load the answers. The first run asks Wikipedia slowly and takes two to three hours, but it can pick up where it stopped. Add your own abbreviations in `supabase/names.json`. Anything older than four weeks is deleted, and if a new week isn't fully fetched, the site keeps using the earlier weeks and tells you. The DB key file needs two lines, `URL=` and `SECRET_KEY=`.
   ```bash
   node scripts/fetch_nicknames.mjs <output folder>
   node scripts/load_answers.mjs <output folder> <DB key file>
   ```
4. Compare the answers with the islands, mountains, bands and films on Korean Wikipedia to pick the names still in hiding. The first run asks Wikipedia slowly and takes about ten minutes. Later runs reuse the saved list.
   ```bash
   node scripts/fetch_wiki.mjs <output folder>
   ```
5. Rebuild the category, neighborhood, name and question pages and the news page from the new answers. The name pages are looked up in the Supabase project set in `site/config.js`, so run this after loading the answers. Names to feature first or leave out of the news go in `scripts/news.json`. The puzzles on the first page come from `scripts/picks.json`. Each name is looked up again in the new answers, and a puzzle whose hidden name was found is dropped with a notice. The site address is read from `canonical` in `site/index.html`.
   ```bash
   node scripts/build_pages.mjs <output folder>
   ```
   With the site running, retake the news picture on the home page's bulletin board and make the link preview pictures for any new name, neighborhood and question pages. This needs Edge or Chrome, and Node 22 or later. If the browser isn't found, set the `BROWSER` environment variable to its path.
   ```bash
   node scripts/news_front.mjs http://localhost:8000/news site/news-front.webp
   node scripts/og_pages.mjs http://localhost:8000
   ```

From the next week on, `scripts/update.mjs` above does steps 2 to 5. If you hit the daily limit it stops there, and the same command picks up the next day. It also takes the pictures, so it needs Node 22 or later.

Keep the key file and the answers outside the repository. The rules that sort questions into categories are in `supabase/kinds.json`.

## Repository layout

```text
.
├── site/        the pages (HTML, CSS, JavaScript). cast.js and art.js draw the characters and scenery in SVG
├── scripts/     fetch answers (fetch_answers.mjs) and load them (load_answers.mjs), match Korean and Latin spellings (spellings.mjs), fetch abbreviations and English titles (fetch_nicknames.mjs), compare with names on Wikipedia (fetch_wiki.mjs), make the drama puzzle (fact.mjs) and the other puzzles (picks.mjs), build the category, neighborhood, name, question and news pages (build_pages.mjs), take the bulletin board picture (news_front.mjs) and the link preview pictures (og_pages.mjs), run the site locally (serve.mjs), do the whole weekly update in one go (update.mjs)
└── supabase/    tables and functions (migrations/), category rules (kinds.json), hand-written abbreviations, works that only share a title, and chains (names.json)
```

## Good to know

- "Still hidden" means the name didn't appear in the recent answers we hold. It doesn't mean AI has never heard of it.
- Being mentioned often doesn't mean a place is better.
- Things that weren't asked about, such as song titles, can't be checked. Less common nicknames and abbreviations may be missed.

## Credits and license

- AI answers: [GenRank.com](https://www.genrank.com)
- One-line introductions on the name pages: Korean [Wikipedia](https://ko.wikipedia.org), [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)
- Typeface: [CookieRun](https://www.cookierunfont.com) by Devsisters, under [its own license](site/fonts/CookieRun-License.pdf), not MIT
- Icons: [Lucide](https://lucide.dev), [ISC](site/icons-license.txt)
- Code and character art: [MIT](LICENSE) © [HwangSlater](https://github.com/HwangSlater)
