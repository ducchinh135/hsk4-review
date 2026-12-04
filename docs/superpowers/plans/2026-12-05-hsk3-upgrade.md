# HSK 3.0 upgrade (升级指南 4上) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax.

**Goal:** Add the 100 words, 30 grammar points and speaking/writing prompts of the 升级指南 to lessons L1–L10 of the web.

**Architecture:** New words are appended to each lesson's word list (`vocab-v3.json` merged in `lessons.js`), new points to `grammar.json` (flag `v3: true`), and a new `/speaking` page reads `output-v3.json`. Existing pages are reused; a "3.0" badge marks the new items.

**Tech Stack:** Vite + React, Node unit tests (`npm run test:unit`), JSON data.

**Spec:** `docs/superpowers/specs/2026-12-05-hsk3-upgrade-design.md`

## Global Constraints

- 10 new words and 3 new grammar points per lesson, L1–L10; ids `N.6`–`N.8` for grammar of lesson N.
- Word row shape `[hanzi, pinyin, nghĩa Việt (từ loại), ví dụ zh, ví dụ vi]`; collocations in `practice.json` (`phrases`, `sentences`).
- Marks keys unchanged (hanzi, `g:<id>`); old data, URLs, `npm test` and `npm run test:unit` keep passing.
- UI text in Vietnamese. Source images: `/private/tmp/claude-501/s/933681722580/scratchpad/wb/w-NN.jpg` (PDF pages at 110 dpi); verify OCR against them.

## Review Focus

- A new word whose hanzi already exists in an older lesson: must not appear twice in `ALL_WORDS` (dedupe by hanzi already there).
- Grammar `order` question whose parts joined differ from the answer: data test fails.
- A lesson without `output-v3.json` entry (lessons 2–10 before they are done): `/speaking` shows "Chưa có" instead of crashing.
- Phone width: the 3.0 badge and the speaking page do not overflow.
- `lessonOf('1.6')` returns `L1` so marks and review runs find the new points.

---

### Task 1: Word data + merge + badge (Lesson 1)

**Files:** Create `src/data/vocab-v3.json`; modify `src/lessons.js`, `src/components/WordDetail.jsx` (or the card component), `src/data/practice.json`; test `tests/v3.test.mjs`.

**Interfaces:** Produces `V3_HANZI: Set<string>` and `isV3(hanzi): boolean` exported from `src/lessons.js`; `VOCAB[Lk].words` gains the lesson's v3 rows at the end.

- [ ] Write `tests/v3.test.mjs`: every lesson key in `vocab-v3.json` has exactly 10 rows of 5 non-empty strings; no hanzi repeats across `vocab-v3.json`; `isV3('感') === true`, `isV3('法律') === false`; last 10 words of `VOCAB.L1.words` equal the v3 rows' hanzi. Run: fails.
- [ ] Add L1 rows (感, 好笑, 活, 仅仅, 老是, 熟, 少年, 青年, 夜, 嗯) with Vietnamese meaning, pinyin, example zh/vi; add `phrases`/`sentences` for them in `practice.json` from the 搭配 and 例句 columns (guide pages 7–8).
- [ ] Implement the merge and `isV3` in `lessons.js`; skip a v3 row whose hanzi is already in the lesson.
- [ ] Show a "3.0" badge on word cards/detail for `isV3` words (class `badge-v3` in `src/styles/vocab.css`).
- [ ] Run `npm run test:unit`: pass. Commit.

### Task 2: Grammar data (Lesson 1)

**Files:** Modify `src/data/grammar.json`, `src/components/GrammarPoint.jsx` (or list item) for the badge; test `tests/v3.test.mjs`, `tests/grammar.test.mjs` (existing validation).

**Interfaces:** Consumes the point shape of `grammar.json` (`id, title, pattern, meaning, notes, examples, questions`) plus `v3: true`.

- [ ] Test: every lesson's points flagged `v3` are exactly 3 with ids `N.6`–`N.8`; existing grammar validation accepts them. Run: fails.
- [ ] Add `1.6` (借用名量词：脸、手、盒、屋子、桌子), `1.7` (频率副词：老), `1.8` (固定短语：一A一B) with Vietnamese explanation, examples with pinyin/vi, and questions from 练一练 whose answers are the book's (guide pages 8–9, answers page 47).
- [ ] Badge "3.0" next to the point title for `v3` points.
- [ ] Run `npm run test:unit`: pass. Commit.

### Task 3: Speaking & writing page

**Files:** Create `src/data/output-v3.json`, `src/pages/SpeakingPage.jsx`, `src/output.js`; modify `src/routes.js` (section `speaking`, group Kỹ năng, path `/speaking`), `src/App.jsx` (page mapping), `src/styles/skills.css`, `README.md`; test `tests/v3.test.mjs`, `tests/router.test.mjs`.

**Interfaces:** `output.js` exports `outputOf(lesson): { speak, write } | null`; each of `speak`/`write` is `{ prompt: string[], hint: string[], sample: { zh, pinyin, vi } }` (`prompt` lines are the questions/title).

- [ ] Test: `/speaking` matches page `speaking`; `outputOf('L1')` has non-empty `speak` and `write`; `outputOf('L10')` returns `null` until filled.
- [ ] Add L1 data (guide pages 10 and 47–48): speaking questions on age stages, writing "我眼中的爱情" with the book's 范文.
- [ ] Page: lesson tabs, two cards (说一说, 写一写), "Xem gợi ý và bài mẫu" reveal, Pinyin toggle, "Chưa có" when `null`.
- [ ] Run `npm run test:unit` and `npm run build`: pass. Commit.

### Task 4: Verify Lesson 1 in the browser

- [ ] Start the dev server, open L1 words (badge visible, flashcards/practice include the 10 words), grammar `1.6`–`1.8` (exercise grades), `/speaking` on desktop and 375px width. Check the console for errors. Report to the user and wait for approval before Task 5.

### Task 5: Lessons 2–10

- [ ] For each lesson (pages in the guide: L2 12–22, L3 23–32, …): add 10 words (+ phrases), 3 grammar points with questions, speaking/writing data; run `npm run test:unit` after each lesson; commit per lesson.
- [ ] Update `README.md` (data files, new page, new tests).
