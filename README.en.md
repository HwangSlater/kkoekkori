<div align="center">

# 못 찾겠다 꾀꼬리!

### You love it because nobody knows it. Does AI know it already?

Type the name of a book, film, musician, island, café or restaurant you'd rather keep to yourself.<br>
We look for it in this week's recommendations from six AI services. If none of them said it, you get a certificate.

[![Try it](https://img.shields.io/badge/try_it-kkoekkori.vercel.app-e97f4a.svg)](https://kkoekkori.vercel.app)
[![Data: GenRank.com](https://img.shields.io/badge/data-GenRank.com-607b8f.svg)](https://www.genrank.com)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
![No build](https://img.shields.io/badge/build-none-555.svg)

[한국어](README.md) · **English**

<a href="https://kkoekkori.vercel.app"><img src="docs/images/demo.gif" alt="While you type, six animal detectives shut their eyes tight. They search with magnifying glasses, find nothing, and an oriole pops out with a certificate" width="820"></a>

<sub>Looking for Gureopdo, a small Korean island. In the week of December 20, 2026, none of the six mentioned it. The site is in Korean.</sub>

</div>

---

> **Built for the developer track of the [GenRank.com Contest 2027](https://www.genrank.com/ko-kr/contest).**<br>
> If you enjoyed it, a star would mean a lot.

## Before everyone knows about it

People ask AI where to go and what to read. Sooner or later, the café only you knew about shows up as a "trending spot".

*Mot chatgetda kkoekkori* is what Korean children shout in hide-and-seek when they give up: "I can't find you, oriole!" Here the oriole hiding in the bush is your favourite thing, and the six animals in detective coats are the AI services. You don't check to get famous. You check **to be glad nobody found it**.

## What you get

<table>
<tr>
<th width="33%">Not found</th>
<th width="33%">Barely found</th>
<th width="33%">Found everywhere</th>
</tr>
<tr>
<td valign="top"><img src="docs/images/result-safe.jpg" alt="Result for Gureopdo: not found, with a certificate" width="100%"></td>
<td valign="top"><img src="docs/images/result-one.jpg" alt="Result for the book Shoko's Smile: one of six AI services mentioned it, with the sentence" width="100%"></td>
<td valign="top"><img src="docs/images/result-caught.jpg" alt="Result for the film House of Hummingbird: all six mentioned it, with the sentence" width="100%"></td>
</tr>
</table>

| Mentioned by | Result | Still mentioned a week later |
| --- | --- | --- |
| 0 | Not found. You get a certificate | |
| 1 | Barely found | 38% |
| 2 | Quite found | 78% |
| 3 or more | Found everywhere | 96% or more |

We counted these rates ourselves from eight weeks of GenRank's nationwide questions. A name only one service mentioned may go back into hiding, so check again next week.

- If your name was found, you see the question and the sentence it appeared in. If it's a different thing with the same name, say so and it no longer counts.
- Save the certificate as an image or share a link. Names that weren't found are masked.
- Press "Show it off" (자랑하기) to post your result to the live board. It ranks the names people posted most in the last seven days, and tapping one runs the search for you.
- Try tapping the animals. Each one reacts differently.

## How it works

```text
GenRank API            answers from six AI services asked the same questions every week
→ scripts/             fetch only the book, film, music, island, café and restaurant questions
→ Supabase             look for the name in the answers (spacing and Korean particles handled)
→ site/                show the certificate, or the sentence
```

The six are ChatGPT, Claude, Gemini, Google AI Overviews, Naver AI Briefing and Naver AI Tab. For the week of December 20, 2026 we search the answers to 478 questions, with cafés and restaurants covering 75 areas of Korea. Nothing is sent to an AI when you search. We look through answers already collected that week, so results come back quickly.

We use four [GenRank API](https://www.genrank.com/api/v2/docs.md) routes.

| Route | Used for |
| --- | --- |
| `/runs` | finding the latest completed week |
| `/categories/{key}/questions` | picking book, film, music and island questions |
| `/regions` | picking the regions asked about cafés and restaurants |
| `/questions/results` | reading each question's answers |

## How names are handled

You typed it because you want to keep it to yourself, so you decide whether anyone sees it.

- **Searching stores nothing.** Other people see a name and its result only if you press "Show it off".
- You can take it down any time from the same device, and it is deleted after seven days.
- Names containing phone numbers, web addresses or swear words can't be posted.
- IP addresses are used only to stop repeat posting and excessive searching, and are kept only as a scrambled value.
- Names never go into a URL sent to the server. Shared links carry only the category, the number of letters and how many services mentioned it.
- Full answers are never published. You see only the one sentence we found.

## Run it yourself

There is no build step. Set `url` and `key` in `site/config.js` to empty strings to open a demo with seven searchable names.

```bash
git clone https://github.com/HwangSlater/kkoekkori.git
cd kkoekkori
python -m http.server 8000 -d site    # http://localhost:8000
```

To run it on your own data, you need a [GenRank API key](https://www.genrank.com/api-key), a [Supabase](https://supabase.com) project and Node 18 or later.

1. Run the SQL files in `supabase/migrations/` in name order in the Supabase SQL Editor. To block a word from being posted, run `select private.block('regex')`.
2. Fetch this week's answers. Each question is saved as it arrives, so if the connection drops or you hit the daily limit, run the same command again to continue.
   ```bash
   node scripts/fetch_answers.mjs <API key file> <output folder>
   ```
3. Load the file for each category. The key file needs two lines, `URL=` and `SECRET_KEY=`.
   ```bash
   node scripts/load_answers.mjs <output folder>/<week>-책.json <key file>
   ```
4. Put your project URL and publishable key in `site/config.js`, and the same URL under `connect-src` in `site/vercel.json`.

Keep the key file and the answers outside the repository. The rules that sort questions into categories are in `supabase/kinds.json`.

## Repository layout

```text
.
├── site/        the pages (HTML, CSS, JavaScript). cast.js and art.js draw the characters and scenery in SVG
├── scripts/     fetch answers (fetch_answers.mjs) and load them (load_answers.mjs)
└── supabase/    tables and functions (migrations/), category rules (kinds.json)
```

## Good to know

- "Not found" means the name didn't appear in the answers to the questions asked that week. It doesn't mean AI has never heard of it.
- Being mentioned often doesn't mean a place is better.
- Nicknames and alternative spellings may be missed.

## Credits and license

- AI answers: [GenRank.com](https://www.genrank.com)
- Typeface: [CookieRun](https://www.cookierunfont.com) by Devsisters, under [its own license](site/fonts/CookieRun-License.pdf), not MIT
- Icons: [Lucide](https://lucide.dev), [ISC](site/icons-license.txt)
- Code and character art: [MIT](LICENSE) © [HwangSlater](https://github.com/HwangSlater)
