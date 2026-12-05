# HSK4 vocabulary review

A vocabulary list, flashcard review (in order or
shuffled) and five practice exercises (hanzi → meaning, meaning → hanzi, listening, typing pinyin,
fill-in-the-blank) for HSK4 (lessons 1-20), with pronunciation (Web Speech API) and per-word
"known / needs review" marks.

A grammar section follows the textbook lesson by lesson: each grammar point has a pattern, an
explanation in Vietnamese, examples with pronunciation and common mistakes, plus fill-in-the-blank and
sentence-ordering exercises. Wrong answers mark the point "needs review" (synced like word marks).

A confusable-words section compares the 125 groups of near-synonyms of a reference book, grouped by
the initial letter of their pinyin (e.g. 刚 / 刚才, 认为 / 以为, 别 / 别的 / 另 / 另外): what they
share, a comparison table, examples per word with pronunciation and a tip, plus a search over every
group (hanzi or toneless pinyin) and fill-in-the-blank exercises whose choices are the words of the
group. Wrong answers mark the group "needs review".

A listening section practises the listening part of the HSK 4 exam one part at a time (parts I,
判断对错, and II, 选择正确答案, are done; part III is a dimmed tab): a tips page, question types, a
mixed run and a review of the questions marked "needs review" for each part. Each question plays a
pre-made mp3. Part I: a passage, then the ★ statement, and you pick 对 or 错. Part II: a two-line
dialogue between a man and a woman, then a spoken question (shown as text only on request), and you
pick one of four printed answers A–D. The answer shows the transcript with pinyin, a Vietnamese
translation and an explanation. Wrong answers mark the question "needs review".

A reading section practises the reading part of the HSK 4 exam one part at a time: I, 选词填空; II,
排列顺序; III, 阅读理解. Part I works in sets as in the exam: six words A–F, one of
them already used by the 例如 example, and five blanks (single sentences, or two-line A/B dialogues).
Pick a blank, then a word (or type A–F, 1–5, Backspace); once the five blanks are filled, submit the
set to see each sentence in full with pinyin, a Vietnamese translation and an explanation. A set
with a wrong blank is marked "needs review" as a whole.
Part II gives three sentences A, B and C to put in order (tap or type A–C, Backspace takes the last
one out); checking shows the joined paragraph with its clue words marked, pinyin, a translation and a
three-step explanation (which sentence opens, which follows, which closes). Part III shows a passage
(short with one question, or long with two) with a Pinyin switch; each answer is graded at once, the
words that decide it are marked in the passage, and the translation opens once every question is
answered. Wrong answers are marked "needs review" per question.

A full-test section (Luyện đề) holds the listening (Q1-45), reading (Q46-85) and writing (Q86-100) parts of the 10
mock tests of 汉语水平考试模拟试题集 HSK 四级 (第2版), each in two modes, both in an exam room that shows one screen at a time (a question, or a shared word bank or
passage) beside a question board with flags. **Ôn tập** (practice): every question is graded as soon as it is answered (writing: when you press the button) with the
transcript, translation and explanation, and the audio of each question can be replayed. **Thi thật** (real
exam, full screen, one section open at a time): the 45 listening clips play once, one after the other, with the exam's answering time after each (10 s in
part 1, 17 s after), then the reading section on a 40-minute clock, then writing on a 25-minute clock; all three
are graded at the end (listening + reading out of 85, and per section out of 100). Writing part 1 (Q86-95: put
word groups in order, typed or tapped) is graded against every sentence the book lists; part 2 (Q96-100: a
sentence about a picture) can only be compared with the book's sample by the learner. Wrong questions are marked
"needs review". The text data is in `src/data/exams/` (extracted from the scanned book;
`python3 -I scripts/validate_exams.py` checks the reading files, `npm run test:unit` all of them). The audio is
cut from the 10 whole-test mp3 (kept in `source/audio/`, not in git) by `scripts/cut_listening.py` (needs ffmpeg)
into `public/audio/exam/tNN/qQQ.mp3`, one clip per question (about 50 MB in all); the writing pictures are crops
of the book's pages in `public/img/exam/`.

A reflex-games section drills recalling the Chinese word from its Vietnamese meaning (the direction
the flashcards never ask for). A bar picks the words for every game: all lessons or one, a mark filter,
random or lesson order, and how many (10 to all); the choice is remembered separately from the
vocabulary pages. *Gõ từ* shows one word at a time, in two modes: see the meaning and type the Chinese
word (pinyin without tones, or hanzi), or see the hanzi and type the pinyin with its tones. A miss shows
the answer, has to be typed again once, and comes back three words later. *Bắn thiên thạch* drops meteors
that carry a meaning, each with a row of empty letter tiles, one per pinyin letter. There is no input
box: every pinyin letter you press that matches the next empty tile of the meteor nearest the ground
(`v` or `u` for ü) fires its own laser at that tile and fills it, and the meteor is down when the row is
full, before it hits the ground (5 lives, desktop only): it fills the window over a drawn space scene (SVG artwork in `public/img/games/`: background, an animated burning meteor and a ship), a laser hits the meteor's letter tiles, and synthesised sound effects (Web Audio, with a mute button) play on a hit, a miss and the end of a round. In both games a hint (Tab), "I don't remember" or a missed meteor marks
the word "needs review"; a correct answer never changes a mark.

- Without a backend (e.g. GitHub Pages) marks and review progress are stored in the browser only.
- With the Cloudflare backend, users sign in (username + password, invite code to register) and
  their marks sync across devices (last write wins per word).

## Motivation

Every practice run, game and exam earns XP (`src/progress.js`: 2 per right answer, +5 for a finished run, +5
when it has no mistake, +3 per 5 right in a row; flashcards 1 each, at most 30 card XP a day; a meteor 1; a
real exam 30, +20 from 180/300). A day with 10 XP counts for the streak; every 7 days of streak give a freeze
(at most 2), spent on its own when a day is missed. Three daily quests (the same on every device) give +10 XP
when all are done. A celebration shows at the end of a run. With an account, XP events sync to D1 (each event
has a client-made id, so devices add up and resends count once) and settings sync last-write-wins.

## Pages

| Path | Page |
|---|---|
| `/`, `/dashboard` | Tổng quan: continue where you left off, the word of the day, progress numbers (known words, needs review, latest real exam out of 300) and a shortcut to every section |
| `/vocab` | Từ vựng: the 20 lessons, one row each (title, words, known words as a bar, words to review) and "Học tiếp" for the lesson studied last |
| `/vocab/L<n>` | One lesson (it becomes the lesson the pages below work on): flip cards of its words (中 → Việt or Việt → 中, the word or its example, Xáo trộn, Tự động; Space flips, ← → move; Cần ôn / Đã thuộc), "Chọn chế độ học" with the last run of each exercise type, and the word list |
| `/words` | Vocabulary of the chosen lesson as a grid of cards with search (hanzi, pinyin without tones, meaning) and a status filter; the picked word's phrases, examples and marks show beside it (a bottom sheet on phones) |
| `/review` | A flashcard session of 20 cards from the lesson (needs review + new, needs review only, or the whole lesson), each flipped and graded Quên / Khó / Nhớ (keys Space, 1, 2, 3), then a summary |
| `/practice` | Pick an exercise type; `/practice/meaning`, `/hanzi`, `/pick-pinyin`, `/listen`, `/pinyin`, `/fill`, `/order` run one (keys 1–4 answer, 0 is "Không biết", Enter or → moves on; `/order` is "Nghe ghép câu": hear an example sentence and tap its shuffled tiles back in order, cut by `src/order.js`) |
| `/exam3` | Thi thử HSK 4: the ten tests under the 3.0 standard (32 listening, 32 reading, 6 writing; 100 points per section, pass from 180/300) as cards with their status. HSK 2.0 is no longer examined, so every old `/exam…` address lands here (the 2.0 papers stay in `src/data/exams` only as example sentences for the dictionary) |
| `/exam3/<n>` | One test: pick Thi thật (timed, graded at the end, handed in when time runs out) or Ôn tập (no clock, "Chấm ngay"), then the whole test (75 min) or one section with its own clock and pass mark (60/100); below, every handed-in run (at most 20) with its score and a Xem lại link |
| `/exam3/<n>/<full\|listening\|reading\|writing>` | The exam room, full screen: a bar with the clock in the middle, the parts (第一部分 …) and every question number on the left, one part at a time on the right. `?review=<at>` looks at a handed-in run again; `#q58` (from Sổ lỗi sai) opens the question in its latest run, else in practice with instant grading. Writing is self-marked against the sample, also after handing in |
| `/mistakes` | Sổ lỗi sai: every item marked "needs review", one tab per kind (vocabulary, grammar, confusable words, listening, reading, exam questions) with Đã hiểu, a link to where it comes from and a practice run |
| `/mistakes/vocab` | A run (meaning choice, at most 30 questions) over the words marked "needs review" |
| `/tree` | Cây chữ Hán: one leaf per known word (tap one to see it), a red fruit per real exam passed (180/300), the level and the next one |
| `/badges` | Every badge, earned or not, with the longest streak, total XP and perfect runs |
| `/settings` | Daily XP goal, exam date, sound, account |
| `/grammar` | Grammar points of the chosen lesson as a searchable list, filtered by mark, with the picked point beside it; `/grammar#1.3` opens a point |
| `/grammar/practice` | A practice run over the chosen lesson's points (under the grammar filter) |
| `/grammar/review` | A practice run over every "needs review" grammar point (at most 30 questions) |
| `/compare` | Confusable-word groups of the chosen letter as a list, filtered by mark, with a search over every group and the picked group beside it; `/compare#096` opens a group |
| `/compare/practice` | A practice run over the chosen letter's groups (under the compare filter) |
| `/compare/review` | A practice run over every "needs review" group (at most 30 questions) |
| `/listening/p1` | Part I hub: tips, the three question types, mixed run, review (`/listening` redirects here) |
| `/listening/p1/tips` | Tips for part I |
| `/listening/p1/practice/<type>` | A run over one type (`detail`, `attitude`, `infer`) or `mix` (10 questions across the types) |
| `/listening/p1/review` | A run over every "needs review" listening question (at most 30) |
| `/listening/p2`, `/listening/p2/tips`, `/listening/p2/review` (and `p3`) | The same pages for parts II and III |
| `/listening/p2/practice/<type>` | A run over one part II type (`detail`, `reason`, `attitude`, `infer`; part III: `dialogue`, `detail`, `gist`) or `mix` (15 questions) |
| `/reading/p1` | Reading part I hub: tips, the two set types, mixed run, review (`/reading` redirects here) |
| `/reading/p1/tips` | Tips for reading part I |
| `/reading/p1/practice/<type>` | A run over one type (`sentence`, `dialogue`) or `mix` (one set of each, 10 blanks) |
| `/reading/p1/review` | A run over every "needs review" set (at most 6) |
| `/reading/p2`, `/reading/p2/tips`, `/reading/p2/review` | The same pages for reading part II (review: at most 30 questions) |
| `/reading/p2/practice/<type>` | A run over one part II type (`pair`, `ref`, `time`, `topic`) or `mix` (10 questions across the types) |
| `/reading/p3`, `/reading/p3/tips`, `/reading/p3/review` | The same pages for reading part III (review: at most 20 passages, each with only its questions marked "needs review") |
| `/reading/p3/practice/<type>` | A run over one part III type (`detail`, `gist`, `infer`, `word`, `long`) or `mix` (14 short passages and 3 long ones, 20 questions) |
| `/speaking` | Nói & Viết (HSK 3.0): per lesson (Bài 1–10) the 说一说 and 写一写 prompts of the 升级指南, with hints and the book's model answers (pinyin switch, shown on request) |
| `/games` | Word settings (lesson, filter, order, count) and one card per game; the Gõ từ card asks for a mode |
| `/games/type/<meaning\|pinyin>` | Gõ từ: type the word from its meaning, or the pinyin from the hanzi |
| `/games/meteor` | Bắn thiên thạch (a notice instead on narrow screens) |

Paths are real URLs (History API), so the host must serve `index.html` for them. Cloudflare Pages does
that when `dist/` has no `404.html`; `/api/*` still goes to the Functions.

## Layout

| Path | What |
|---|---|
| `index.html`, `src/` | Vite + React frontend (`App.jsx`, `pages/`, `components/`, `hooks/`, `styles/`) |
| `src/styles/` | The "Son đỏ & giấy kem" look: `tokens.css` (colours, fonts, radii — every colour comes from here), `base.css`, `shell.css` (sidebar, top bar, phone bottom bar and sheets), `components.css` (shared tabs, chips, quiz options, modal), then one file per area (`vocab`, `grammar`, `skills`, `dashboard`, `games`, `exam`), all imported by `index.css` |
| `src/components/Sidebar.jsx`, `TopBar.jsx`, `BottomNav.jsx`, `Sheet.jsx`, `AccountBlock.jsx` | The navigation shell: grouped sidebar (≥ 768px, icons only below 1024px), sticky top bar with the account, and on phones a bottom bar whose "Học" and "Tôi" tabs open sheets |
| `src/day.js` | `studyDay()`: the learner's day number, starting at 4am local time |
| `src/dashboard.js` | Dashboard numbers from the marks and attempts (`markSummary`, `wordOfDay`, `sectionProgress`) and the remembered last page |
| `src/routes.js`, `src/router.jsx` | URL → page matching (pure, unit-tested) and the History API router (`useRoute`, `Link`) |
| `src/context/AppContext.jsx` | `AppProvider` / `useApp()`: marks, speech, account sync, chosen lesson and filter |
| `src/quiz.js` | Quiz question building, pinyin normalisation and checking |
| `src/grammar.js` | Grammar data access, filters, practice-run building, sentence-order checking, data validation |
| `src/data/grammar.json` | Grammar points per lesson (see below) |
| `src/compare.js` | Confusable-word data access, filters, search, practice-run building, data validation |
| `src/data/compare.json` | The confusable-word groups, as one flat list (see below) |
| `src/listening.js` | Listening data access, run building, remembered speed and pinyin choices, data validation |
| `src/data/listening.json` | The listening parts: tips, question types and questions (see below) |
| `src/games.js` | Games logic: word picking and settings, answer checking, requeueing, meteor speed and targeting |
| `src/reading.js` | Reading data access, run building, filling and grading a set, keys, data validation |
| `src/data/reading.json` | The reading parts: tips, types and sets (see below) |
| `public/audio/listening/` | One mp3 per question (`p1-001.mp3`…) and `manifest.json`, made by `scripts/tts.py` |
| `public/audio/tips/` | One mp3 per example on the listening (`l-…`) and reading (`r-…`) tips pages, named `<l|r>-<part>-<section>-<example>.mp3`, made by `scripts/tts.py` |
| `scripts/tts.py` | Makes the listening audio with `edge-tts` (see below) |
| `src/data/hanviet.json` | Hán-Việt reading of each word (717/720), made by `node scripts/build-hanviet.mjs` from the readings on nhaihsk.com's HSK 4 lessons (used with the site owner's permission; the saved pages are in `data-raw/nhaihsk/`, not in git); words nhaihsk lacks are composed from their characters' readings |
| `src/components/StrokeOrder.jsx` | Stroke order and tracing practice on `/word/<hanzi>` (hanzi-writer, stroke data from its CDN) |
| `src/data/vocab.json` | The vocabulary, one array per word: `[hanzi, pinyin, meaning, example zh, example vi]` |
| `src/data/vocab-v3.json` | The 10 HSK 3.0 words per lesson (Bài 1–10) of the 升级指南, rows like `vocab.json` plus `[phrases, sentences]` (exactly 2 each); `lessons.js` appends them to their lesson and `isV3()` flags them ("3.0" badge). Grammar points flagged `v3: true` (ids `N.6`–`N.8`) sit at the end of `grammar.json`; `output-v3.json` holds the speaking and writing prompts (`src/output.js`) |
| `src/data/practice.json` | Expanded HSK 4 textbook/workbook collocations (`phrases`) and context sentences (`sentences`) per word |
| `server/app.js` | The Hono API: middleware (no-store, CSRF guard) and routes |
| `server/routes/` | `auth.js` (`me`, `register`, `login`, `logout`), `sync.js`, `exams.js`, `activity.js`, `push.js` and `prefs.js` (`GET`/`PUT /api/prefs`: filters, switches, drafts) |
| `src/store.js` | Where the app remembers things. A guest uses localStorage; a signed-in learner keeps nothing in the browser: values live in memory, marks / XP / exam attempts / settings go through their sync routes and every other `hsk4_*` key goes to `/api/prefs`. Signing in moves the guest's localStorage into the account, signing out empties it |
| `server/lib/` | PBKDF2 hashing + HMAC (`crypto.js`), signed session cookie (`session.js`), login throttling (`throttle.js`) |
| `functions/api/[[route]].js` | Mounts the Hono app on Cloudflare Pages Functions |
| `migrations/` | D1 schema: `0001_init.sql` (`users`, `progress`, `attempts`), `0002_srs.sql` (`srs`, no longer used by the frontend), `0003_exam_attempts.sql`, `0004_activity.sql` (`activity` XP events, `user_settings`), `0005_push.sql`, `0006_prefs.sql` (`user_prefs`) |
| `tests/api.test.mjs` | Integration tests for the API |
| `tests/dashboard.test.mjs`, `tests/session.test.mjs`, `tests/progress.test.mjs`, `tests/activity.test.mjs`, `tests/quiz.test.mjs`, `tests/router.test.mjs`, `tests/grammar.test.mjs`, `tests/compare.test.mjs`, `tests/listening.test.mjs`, `tests/reading.test.mjs`, `tests/games.test.mjs`, `tests/voice.test.mjs` | Unit tests for the quiz, URL matching, grammar, confusable-words, listening, reading and games logic and data, and the choice of the browser voice (no server needed) |

### Listening data and audio

`src/data/listening.json` has `parts` (I, II and III), each with a `format` (`truefalse` or `choice`),
`tips`, `types` and `questions`; a part may set `mixCount` (size of its mixed run, default 10). Every
question has a fixed `id` (`p1-001`, `p2-001`; it is the audio file name and the mark key `l:p2-001`, so
never renumber a published question), a `type` and an `explain`. A `truefalse` question (part I) has
`voice` (`f`/`m`, the passage voice; the ★ statement uses the other), the passage `text`/`pinyin`/`vi`, the
`statement`/`statementPinyin`/`statementVi` and `answer` (`true` = 对). A `choice` question (part II and III) has
`lines` (exactly two in part II; a part may set `minLines`/`maxLines`, part III allows 1–6: a 4-turn dialogue or a one-voice passage) (`{v, text, pinyin, vi}`), the spoken `question` (same fields),
four `options` (`{text, pinyin, vi}`) and `answer` (0–3 = A–D). `npm run test:unit` validates the data
(per format) and checks every question has its mp3.

After adding or changing questions, make the audio (needs Python 3 and a network connection; the
voices are the online neural voices of `edge-tts`, an unofficial use of Edge's read-aloud service, so it
may stop working; existing mp3 files are unaffected):

```sh
python3 -m venv .venv && .venv/bin/pip install edge-tts   # once; .venv is not committed
.venv/bin/python scripts/tts.py --dry-run   # what would be made (no network, nothing written)
.venv/bin/python scripts/tts.py             # only new or changed questions
.venv/bin/python scripts/tts.py --force --rate=-10%   # redo everything, slower (default -5%)
```

The same run makes the tips examples (`public/audio/tips/`, from both `listening.json` and `reading.json`): `A：`/`B：` lines are read in two voices, and option letters, ★, blanks and slashes become short pauses. The tips pages play these files and fall back to the browser's voice only when a file is missing, so after editing a tips example, run the script again. Each part I mp3 is the passage, 1.5 s of silence, then the statement; each part II mp3 is the two dialogue lines 1 s apart, 2 s of silence, then the question. The voices are Xiaoxiao (woman) and Yunyang (man, about 133 Hz against her 255 Hz; `--male-voice=zh-CN-YunjianNeural` is deeper still); changing a voice or a pause remakes the files. The pieces are joined by concatenating
the mp3 bytes (all are MPEG-2 layer III, 24 kHz), which plays and decodes in Chrome; if a browser ever
glitches at the join, rebuild the file with `ffmpeg`.

### Reading data

`src/data/reading.json` has `parts` (I, II and III), each with a `format` (`fill`, `order` or `read`),
`tips` and `types`; a part may set `mixCount` (size of its mixed run, default 10; a `fill` mix is one
set of each type). A `fill` part has `sets`; every set has a fixed `id` (`p1-001`; it is the mark key `r:p1-001`,
so never renumber a published set), a `type` (`sentence` or `dialogue`), six `words` (`{text, pinyin,
vi}`, shown as A–F in this order), an `example` (`{text, answer}`, text with one `___`) and five
`items` (`{text, pinyin, vi, answer, explain}`). `answer` is the index of a word (0–5); the example
and the five items use the six words once each. A dialogue item's `text`, `pinyin` and `vi` are two
lines (`A：…\nB：…`). An `order` part has `questions`: a fixed `id` (`p2-001`, mark key `r:p2-001`),
a `type`, three `sentences` (`{text, pinyin, vi}`, shown as A–C in this order, each with its own
punctuation), `answer` (an order of A, B, C other than `ABC`, e.g. `BCA`), `clues` (words marked in
the joined paragraph; each must appear in a sentence) and `explain` (`{first, next, last}`).
A `read` part has `passages`: a fixed `id` (`p3-001`), a `type`, the passage `text`/`pinyin`/`vi` and
`questions` (one; two for `long`), each with `text`/`pinyin`/`vi`, four `options` (`{text, pinyin, vi}`),
`answer` (0–3), `evidence` (passage substrings marked once the question is answered) and `explain`. A
question's mark key is `r:p3-001.1` (its number in the passage). `npm run test:unit` validates the file.

### Grammar data

`src/data/grammar.json` maps a lesson key (`L1`…`L20`, as in `vocab.json`) to its 5 grammar points in
textbook order. Lessons not written yet have no key, and their pages say the content is coming.

```json
{
  "id": "1.1",
  "title": "不仅……也/还/而且……",
  "pattern": "不仅 + A，也/还/而且 + B",
  "meaning": "…",
  "notes": ["…"],
  "examples": [["中文。", "pīnyīn", "Nghĩa tiếng Việt."]],
  "questions": [
    { "type": "choice", "q": "…___…", "options": ["4 khác nhau"], "answer": "…", "explain": "…" },
    { "type": "order", "parts": ["các cụm", "theo đúng thứ tự"], "answer": "…。", "alt": [], "vi": "…" }
  ]
}
```

Point marks are stored with the word marks under the key `g:<id>`. `npm run test:unit` validates the
whole file (5 points per lesson, ≥ 3 examples, ≥ 6 questions with both types, one `___` per choice
question, parts that join into the answer).

### Confusable-words data

`src/data/compare.json` is one flat list of groups in id order (`001` … `125`, the numbers of the
book's table of contents; written in batches, so the list may stop before 125). `letter` is the
initial of the pinyin as in the table of contents (the ranges live in `src/compare.js`).

```json
{
  "id": "096",
  "letter": "R",
  "words": [["认为", "rènwéi"], ["以为", "yǐwéi"]],
  "common": "…",
  "rows": [["Tiêu chí", "ô cho 认为", "ô cho 以为"]],
  "examples": [["中文。", "pīnyīn", "Nghĩa.", 0]],
  "tip": "…",
  "questions": [{ "q": "…___…", "answer": "以为", "explain": "…" }]
}
```

The last item of an example is the index of the word it shows. The choices of a question are the
group's words. Group marks are stored under `c:<id>`. `npm run test:unit` validates the file (2-5
words, ≥ 2 rows, ≥ 2 examples per word containing it, max(4, words) to 8 questions with one `___`,
every word an answer at least once, words equal to the book's index).

`server/` has no Pages-specific code. When the API outgrows Pages Functions, export `app.fetch`
from a Worker entry and point `/api/*` at it; the frontend does not change.

## Run locally

```bash
npm install
cp .dev.vars.example .dev.vars      # then edit SESSION_SECRET and INVITE_CODE
npm run db:local                    # create the local D1 tables
npm run dev                         # app at http://localhost:5173 (Vite), API at :8788 (wrangler)
npm test                            # in another terminal, with `npm run dev` running
npm run test:unit                   # quiz + router unit tests, no server needed
```

`npm run dev` starts Vite (hot reload) and `wrangler pages dev` together; Vite proxies `/api` to
wrangler so cookies stay same-origin. `npm run preview` builds and serves the production bundle
plus the API from wrangler alone.

## Deploy to Cloudflare

1. Create a free account at https://dash.cloudflare.com and log in from the terminal:
   `npx wrangler login`
2. Create the database and paste the printed `database_id` into `wrangler.toml`:
   `npx wrangler d1 create hsk4`
3. Create the tables on the remote database (run this again after pulling new migrations, *before*
   deploying code that uses them):
   `npx wrangler d1 migrations apply hsk4 --remote`
4. Create the Pages project and deploy:
   `npx wrangler pages project create hsk4-review --production-branch main`
   `npm run deploy` (builds with Vite into `dist/`, then uploads it with the functions)
5. Set the two secrets (Pages project > Settings > Variables and Secrets, or via the CLI):
   `npx wrangler pages secret put SESSION_SECRET --project-name hsk4-review` (a long random string,
   e.g. `openssl rand -hex 32`) and
   `npx wrangler pages secret put INVITE_CODE --project-name hsk4-review` (the code you give friends).
6. Redeploy once (`npm run deploy`) so the secrets take effect.

Registration is closed unless `INVITE_CODE` is set.

## Study reminders (Web Push)

The app is installable (manifest + icons) and can remind learners to study. Reminders are a separate
Worker, `workers/reminder/`, that runs every hour and sends at most one push a day to each device whose
local hour is its reminder hour, only when today's XP goal is not reached yet.

1. Make a VAPID key pair: `npm run vapid` (prints `VAPID_PUBLIC_KEY` and `VAPID_PRIVATE_KEY`).
2. Pages project: set the public key (`npx wrangler pages secret put VAPID_PUBLIC_KEY --project-name hsk4-review`)
   and redeploy. Without it the Settings page hides the reminder switch (`GET /api/push/key` answers 503).
3. Reminder Worker: paste the public key into `[vars]` of `workers/reminder/wrangler.toml`, then
   `npx wrangler secret put VAPID_PRIVATE_KEY -c workers/reminder/wrangler.toml` and
   `npx wrangler secret put VAPID_SUBJECT -c workers/reminder/wrangler.toml` (e.g. `mailto:you@example.com`),
   then `npm run deploy:reminder`. Run `npx wrangler d1 migrations apply hsk4 --remote` first (`push_subs`).
4. Never commit the private key. `.dev.vars` is git-ignored.

iPhone: web push only works for a site added to the Home Screen (iOS 16.4+). Open the site in Safari,
Share > Add to Home Screen, open it from the new icon, then turn on "Nhắc học" in Settings.
Try it locally: `npx wrangler dev -c workers/reminder/wrangler.toml --test-scheduled`, then
`curl "http://localhost:8787/__scheduled?cron=0+*+*+*+*"` at a time when a subscription's hour matches.
