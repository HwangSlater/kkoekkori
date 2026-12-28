<div align="center">

# 못 찾겠다 꾀꼬리!

### Some names never come up, however you ask AI

Lift a bush and out comes a Korean island, mountain, band or film.<br>
People look these names up, yet none of the six AI services mentioned them in the recent answers we hold.

[![Try it](https://img.shields.io/badge/try_it-kkoekkori.vercel.app-e97f4a.svg)](https://kkoekkori.vercel.app)
[![Data: GenRank.com](https://img.shields.io/badge/data-GenRank.com-607b8f.svg)](https://www.genrank.com)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
![No build](https://img.shields.io/badge/build-none-555.svg)

[한국어](README.md) · **English**

<a href="https://kkoekkori.vercel.app"><img src="docs/images/demo.gif" alt="Pressing the island bush sends six animal detectives searching with magnifying glasses. An oriole pops out with the island Socheongdo: people opened its Wikipedia article 162 times, AI mentioned it 0 times" width="820"></a>

<sub>Socheongdo, a small Korean island, coming out of the island bush. None of the answers we hold from the six, up to December 20, 2026, mention it. The site is in Korean.</sub>

</div>

---

> **Built for the developer track of the [GenRank.com Contest 2027](https://www.genrank.com/ko-kr/contest).**<br>
> If you enjoyed it, a star would mean a lot.

## Why look for names AI doesn't mention

People ask AI where to go and what to listen to. Yet Korean Wikipedia has articles on islands with 510 different names in Korea, and the six AI services recommended only 61 of them. The other 449 stay out of sight if AI recommendations are all you see.

Collected AI answers are usually used to see who ranks first. Here they are used the other way round, to find **the names that aren't in them**. What is missing from the answers can't be seen in the answers, so we check them against the names on Wikipedia one by one.

| Bush | Names on Wikipedia | Recommended by AI | In no answer at all | Hidden in the bush |
| --- | --- | --- | --- | --- |
| Islands | 510 | 61 | 329 | 50 |
| Mountains | 500 | 63 | 321 | 120 |
| Rock and indie bands | 301 | 30 | 202 | 85 |
| Romance films | 753 | 26 | 558 | 49 |

<sub>Based on four weeks of answers up to December 20, 2026. A name whose letters turn up anywhere in the answers, even without being recommended, is not counted as "in no answer at all".</sub>

Open it when

- you want an island or a mountain other than the ones everybody goes to
- you want to know a band or a film that AI recommendations leave out
- you're about to post your favourite café and wonder if AI already recommends it
- you and a friend want to see who knows the better-hidden name

*Mot chatgetda kkoekkori* is what Korean children shout in hide-and-seek when they give up: "I can't find you, oriole!" The oriole in the bush is a name nobody has spotted yet, and the six animals in detective coats are the AI services.

## What comes out of the bushes

| Name | Times people opened its<br>Wikipedia article (60 days) | Times the six<br>AIs mentioned it | Question on GenRank | What you can do next |
| --- | --- | --- | --- | --- |
| Socheongdo (소청도), an island | 162 | 0 | [Which island is best for a relaxing getaway?](https://www.genrank.com/ko-kr/q/islands-relaxing-getaway-ko) | See it on the map |
| Tohamsan (토함산), a mountain | 218 | 0 | [Which mountain is good for a winter snow hike?](https://www.genrank.com/ko-kr/q/travel-mountains-best-general-2) | See it on the map |
| 불나방스타쏘세지클럽, a band | 234 | 0 | [Recommend Korean bands on the rise](https://www.genrank.com/ko-kr/q/music-rock-best-general-2) | Listen to their songs |
| *Finding Mr. Destiny* (김종욱 찾기), a film | 101 | 0 | [Recommend classic Korean romance films](https://www.genrank.com/ko-kr/q/film-korean-best-general-3) | Look for the trailer |

A sentence or two tells you what each one is. You can lift another bush, or get a "still hidden" certificate for the name.

This is how names get into the bushes.

- **Only names AI hasn't mentioned.** We search the full text of the answers to 1,378 questions, allowing for spacing, letter case and Korean or Latin spelling. One mention and the name is out (`scripts/fetch_hidden.mjs`).
- **Only names people look up.** The Wikipedia article must have been opened at least 30 times in 60 days. We take up to 120 per bush, most opened first.
- **Only names that are fine to show.** Uninhabited and vanished islands, mountains you can't enter, places where a disaster happened and adult films are left out (`scripts/wiki_groups.mjs`).
- **Again every week.** New answers mean a new comparison from scratch. Names AI has mentioned since then leave the bush, and newly spotted names go into [Oriole News](https://kkoekkori.vercel.app/news).

## Look up a name you know

Type the name of a book, café, musician or game you like and we look for it in the answers of the six. You don't check to get famous. You check **to be glad nobody found it**. These are real results from the answers we hold up to December 20, 2026. Depending on the category, that is up to four weeks.

| Name | Recommended by | Result | Question on GenRank |
| --- | --- | --- | --- |
| Seungbongdo (승봉도), an island | 0 of 6 | Still hidden. You get a certificate | in none of the answers to 1,378 questions |
| Gureopdo (굴업도), an island | 1 of 6 | Barely spotted, then hidden again on December 20 | [Recommend an island trip in Korea](https://www.genrank.com/ko-kr/q/travel-islands-best-general) |
| *일의 기쁨과 슬픔*, a book | 3 of 6 | First spotted on December 20 | [Recommend an easy read for someone who rarely reads](https://www.genrank.com/ko-kr/q/books-best-general-2) |
| *House of Hummingbird* (벌새), a film | 6 of 6 | Widely spotted, in all four weeks | [Recommend Korean indie films](https://www.genrank.com/ko-kr/q/film-indie-best-general-2) |

You can carry on straight from the result: save the certificate as an image or send a link, set a friend a puzzle with the name masked, post it to the live board everyone sees, or look up the next name. Come back later and the oriole tells you if a name you looked up has been found since. There is also a new [puzzle](https://kkoekkori.vercel.app/quiz) every day.

AI gives a different answer to the same question each week. In the book, film, music, island and café answers, 74% of the names only one AI service recommended turned up in just one of the four weeks. So we search up to four weeks, not one.

This is how it looks on a phone. Nothing overflows on a screen 360px wide, and the introduction turns one page at a time.

<table>
<tr>
<th width="33%">A name from the bush</th>
<th width="33%">A name you know: still hidden</th>
<th width="33%">A name you know: spotted, then hidden again</th>
</tr>
<tr>
<td valign="top"><img src="docs/images/bush.jpg" alt="Socheongdo from the island bush: opened 162 times on Wikipedia, mentioned 0 times by AI, with buttons to see it on the map, lift another bush or get a certificate" width="100%"></td>
<td valign="top"><img src="docs/images/result-safe.jpg" alt="Result for Seungbongdo: still hidden, with a certificate" width="100%"></td>
<td valign="top"><img src="docs/images/result-one.jpg" alt="Result for the island Gureopdo: what Gemini said, and a note that it was recommended until December 13 but not on December 20" width="100%"></td>
</tr>
</table>

## How we use GenRank data

```text
GenRank API   answers from six AI services asked the same questions every week
→ scripts/    sort the questions into categories and fetch the answers
→ scripts/    compare with the names on Wikipedia and hide the ones no answer mentions
→ Supabase    look for the name you know in the answers
→ site/       show the hidden name, the certificate, or what the AI said
```

| [API](https://www.genrank.com/api/v2/docs.md) route | Used for |
| --- | --- |
| `/runs` | finding the latest completed week |
| `/categories/{key}/questions` | seeing which questions exist and sorting them into categories |
| `/regions` | picking the regions asked about cafés and restaurants |
| `/questions/results` | reading the latest week's answers |
| `/questions/{slug}/results` | reading earlier weeks' answers |

- Names from the bushes, results, [Oriole News](https://kkoekkori.vercel.app/news) and the [name](https://kkoekkori.vercel.app/name/승봉도) and [question](https://kkoekkori.vercel.app/question/islands-relaxing-getaway-ko) pages all link to the question on GenRank and give the date.
- When a new week is out, `scripts/update.mjs` renews the answers, the pages and the pictures in one go.

## Run it yourself

There is no build step, and Node 18 or later is all you need to run it.

```bash
git clone https://github.com/HwangSlater/kkoekkori.git
cd kkoekkori
node scripts/serve.mjs    # http://localhost:8000
```

The bushes need nothing but `site/hidden.json`, which is in the repository. Set `url` and `key` in `site/config.js` to empty strings and searching works offline too, with seven sample names. The `key` in the repository is a publishable one, and secret keys are kept out of it.

The command below renews everything for a new week. It also takes pictures, so it needs Node 22 or later and Edge or Chrome. For the first-time setup, see [Run it on your own data](#run-it-on-your-own-data).

```bash
node scripts/update.mjs <API key file> <output folder> <DB key file>
```

## When there is no result, or it is slow

| When | What happens | Code |
| --- | --- | --- |
| A name can't be fetched from the bush | we wait up to 8 seconds, then say why under the button. Press again to retry | `site/rustle.js`, `site/app.js` |
| Every name has come out of the bush | it starts over | `site/rustle.js` |
| The box is empty or the text can't be a name | a line under the box says what to fix | `site/shell.js` |
| The name isn't in any answer | if a name that sounds like it exists, we ask if that is the one. Otherwise you get the certificate | `site/db.js` |
| Server error | we send the request up to three times, then keep what you typed and tell you to try again | `site/db.js` |
| No answer for 8 seconds, or you are offline | we stop waiting and ask you to check your connection | `site/db.js`, `site/app.js` |
| More than 30 searches a minute | we ask you to wait a moment | `supabase/migrations/` |
| The GenRank API is busy or the daily limit is used up | the script waits as long as it is told to. At the limit it saves what it has and stops, and the same command picks up the next day | `scripts/fetch_answers.mjs` |
| A new week isn't fully fetched | if any category has under 80% of the previous week's questions, that week isn't used and searches keep using the earlier ones | `finish_week` in `supabase/migrations/` |

## More details

| Mentioned by | Result | Seen in only one of the four weeks |
| --- | --- | --- |
| 0 | Still hidden. You get a certificate | |
| 1 | Barely spotted | 74% |
| 2 | Clearly spotted | 13% |
| 3 or more | Widely spotted | 2% |

We counted these rates ourselves from the 11,982 names in the 249 book, film, music, island and café questions that have all four weeks of answers. If a name turned up before but not in the latest answers, we say it has gone back into hiding.

The six are ChatGPT, Claude, Gemini, Google AI Overviews, Naver AI Briefing and Naver AI Tab. We search the questions GenRank asks nationwide (books, films, music, islands, games, shows, people, travel, brands, apps, services and more) and the café and restaurant questions for 75 areas of Korea. Spacing, letter case and Korean particles don't matter. The [how-to page](https://kkoekkori.vercel.app/how#where) lists how many questions each category has and how many weeks of answers we hold, and it is updated whenever new answers go in. Nothing is sent to an AI when you search. We look through answers already collected, so results come back quickly.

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

- **Searching doesn't store the name on the server.** Only your last five searched names are kept, on your own device, so the oriole can tell you what changed when you come back. Close the speech bubble to erase that name. Other people see a name and its result only if you press "Show it off" (자랑하기) or "Post the result" (결과 올리기).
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
   Then choose the names to hide in the bushes. The first run takes ten to twenty minutes to fetch each article's introduction and how often it was opened, and it can pick up where it stopped. Names to leave out go in `scripts/wiki_groups.mjs`.
   ```bash
   node scripts/fetch_hidden.mjs <output folder>
   ```
5. Rebuild the category, neighborhood, name and question pages and the news page from the new answers. The name pages are looked up in the Supabase project set in `site/config.js`, so run this after loading the answers. Names to feature first or leave out of the news go in `scripts/news.json`. The site address is read from `canonical` in `site/index.html`.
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
├── scripts/     fetch answers (fetch_answers.mjs) and load them (load_answers.mjs), match Korean and Latin spellings (spellings.mjs), fetch abbreviations and English titles (fetch_nicknames.mjs), compare with names on Wikipedia (fetch_wiki.mjs), choose the names to hide (fetch_hidden.mjs, wiki_groups.mjs), build the category, neighborhood, name, question and news pages (build_pages.mjs), take the bulletin board picture (news_front.mjs) and the link preview pictures (og_pages.mjs), run the site locally (serve.mjs), do the whole weekly update in one go (update.mjs)
└── supabase/    tables and functions (migrations/), category rules (kinds.json), hand-written abbreviations, works that only share a title, and chains (names.json)
```

## Good to know

- "Still hidden" means the name didn't appear in the recent answers we hold. It doesn't mean AI has never heard of it.
- Being mentioned often doesn't mean a place is better, and neither does not being mentioned.
- A name without an article on Korean Wikipedia can't go into a bush.
- Things that weren't asked about, such as song titles, can't be checked. Less common nicknames and abbreviations may be missed.

## Credits and license

- AI answers: [GenRank.com](https://www.genrank.com)
- Introductions of the names from the bushes and on the name pages, and how often articles were opened: Korean [Wikipedia](https://ko.wikipedia.org), [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)
- Typeface: [CookieRun](https://www.cookierunfont.com) by Devsisters, under [its own license](site/fonts/CookieRun-License.pdf), not MIT
- Icons: [Lucide](https://lucide.dev), [ISC](site/icons-license.txt)
- Code and character art: [MIT](LICENSE) © [HwangSlater](https://github.com/HwangSlater)
