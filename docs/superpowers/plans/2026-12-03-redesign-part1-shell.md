# Redesign Part 1: Shell, Dashboard, Restyle Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give the whole HSK4 web app the approved "Son đỏ & giấy kem" look, a new navigation shell (grouped sidebar, top bar, mobile bottom bar) and a Tổng quan (dashboard) page at `/`, without changing any learning logic, URL, mark key or synced data.

**Architecture:** A token-based CSS system (`src/styles/*.css`, imported from one `src/styles/index.css`) replaces the single `src/styles.css`, area by area. The shell components replace `AccountBar` + `<header>` + `<footer>` in `App.jsx`. Dashboard numbers come from new pure functions (unit-tested with `node --test`) over the existing marks and exam attempts; the dashboard page only renders them.

**Tech Stack:** React 19 + Vite 8, plain CSS with custom properties, `node:test`. No new npm dependencies. Google Fonts via `<link>` in `index.html`.

**Spec:** `docs/superpowers/specs/2026-12-03-redesign-design.md` (Part 1 = §4 and §5; §6.9 for the /300 score shown on the dashboard).

## Global Constraints

- Colours (on `:root`): page `#FBF6EE`, card `#FFFFFF`, border `#EFE4D4`, subtle/track `#F3E6D6`, text `#2B1D16`, secondary text = text at ~65% opacity, accent `#A8201A`, accent light `#D2452F`, accent wash `#FBE9E6`, gold `#E8A33D`.
- Fonts: UI **Be Vietnam Pro**; big hanzi (flash card, word of the day) **Noto Serif SC**; hanzi inside running text keeps the system font.
- Cards radius 12–16px, thin border, very light shadow; primary buttons solid accent red; no rainbow gradients, no per-lesson colours.
- Motion 150–250ms; everything animated is disabled under `@media (prefers-reduced-motion: reduce)`.
- Breakpoints: ≥ 1024px full sidebar; 768–1023px icon-only sidebar; < 768px bottom bar.
- No dark mode, no Tailwind, no new dependencies, no service worker.
- Every existing URL in README keeps working; mark keys (`<hanzi>`, `g:`, `c:`, `l:`, `r:`, `x:<test>:<no>`) and localStorage keys unchanged.
- `npm run test:unit` and `npm test` stay green after every task.
- UI copy is Vietnamese.

## Review Focus

1. **Phone width (375px):** no page may scroll horizontally; the 20 lesson tabs, comparison tables and exam papers scroll inside their own box. → Task 9 sweep asserts `scrollWidth <= innerWidth` on every URL.
2. **No backend** (only `vite` running, or a static host): top bar hides the account area, dashboard renders from localStorage alone. → Task 3 / Task 9 run with `npm run dev:web` only.
3. **Brand-new learner** (no marks, no attempts, no last page): dashboard shows "Bắt đầu Bài 1", no `NaN`/`undefined`, word of the day still appears. → Task 4 tests.
4. **localStorage throws** (Safari private mode, blocked storage): last-page save/load never throws. → Task 4 test with a throwing storage stub.
5. **Full-screen / timed pages:** the bottom bar must not cover the meteor game or let a tap leave a real exam by accident. → Task 2 test of `showsBottomNav(page)`.

---

### Task 1: Design tokens, base styles, fonts, single accent colour

**Files:**
- Create: `src/styles/index.css`, `src/styles/tokens.css`, `src/styles/base.css`
- Modify: `src/main.jsx` (import `./styles/index.css` instead of `./styles.css`), `index.html`, `src/context/AppContext.jsx:78-85`, `src/components/LessonTabs.jsx`, `src/components/StudyBar.jsx:13`, `src/pages/GrammarPage.jsx:91`, `src/components/CardsPanel.jsx:8,47`, `src/lessons.js:59` (remove `LESSON_COLORS` once unused)
- Move: `src/styles.css` → stays as is for now, imported **last** from `src/styles/index.css` (`@import '../styles.css';`) so later tasks can empty it area by area.

**Interfaces:**
- Produces CSS custom properties used by every later task: `--bg`, `--card`, `--line`, `--subtle`, `--ink`, `--ink-2`, `--accent`, `--accent-2`, `--accent-wash`, `--gold`, `--ok`, `--bad`, `--radius` (14px), `--radius-sm` (10px), `--shadow`, `--font-ui`, `--font-han`, `--dur` (200ms). The legacy names `--accent-a`, `--accent-b`, `--accent-bg` are defined as aliases (`--accent`, `--accent-2`, `--accent-wash`) so the old CSS keeps working until it is rewritten.
- Produces base classes: `.btn` (+ `.btn-primary`, `.btn-ghost`, `.btn-sm`), `.card`, `.pill` (+ `.active`), `.muted`, `.han` (applies `--font-han`).

- [ ] **Step 1:** In `index.html` set `<title>HSK4</title>`, `<meta name="theme-color" content="#A8201A">`, and add the Google Fonts preconnect + stylesheet links for `Be Vietnam Pro` (400;500;600;700;800) and `Noto Serif SC` (600;700) with `display=swap`.
- [ ] **Step 2:** Write `tokens.css` (values from Global Constraints; `--ok` a muted green with ≥ 4.5:1 contrast on white, `--bad` = `--accent`), `base.css` (body background `--bg`, font `--font-ui`, the base classes above, focus-visible ring in `--accent`, the reduced-motion block), and `index.css` importing tokens, base, then `../styles.css`.
- [ ] **Step 3:** Remove the per-lesson colouring: delete the `useEffect` in `AppContext.jsx` that sets `--accent-*`; drop the inline `style` colours in `LessonTabs`, `StudyBar`, `GrammarPage`, `CardsPanel`; delete `LESSON_COLORS` from `lessons.js` and its imports.
- [ ] **Step 4:** In `styles.css`, delete the rules that only produced the old look and would fight the tokens: the `body` gradient background, `header`/`header h1`/`header p`, `footer`, and the `.lesson-tab` gradient/box-shadow (the lesson tabs become `.pill` styling in Task 5).
- [ ] **Step 5:** Run `npm run test:unit` and `npm test` → all pass.
- [ ] **Step 6:** `npm run dev:web`, open `/vocab/review`, `/grammar`, `/exam` at 1440px: cream background, Be Vietnam Pro text, red accents, no rainbow colours; console has no errors.
- [ ] **Step 7:** Commit `style: design tokens, fonts and a single accent colour`.

---

### Task 2: Routes for the dashboard, section groups, bottom-bar rules

**Files:**
- Modify: `src/routes.js`, `tests/router.test.mjs`

**Interfaces:**
- Produces in `src/routes.js`:
  - `SECTIONS`: first entry `{ id: 'dashboard', path: '/dashboard', label: '🏠 Tổng quan', group: null }`; every other entry gains `group`: vocab/grammar/compare → `'Học'`, listening/reading → `'Kỹ năng'`, exam → `'Thi'`, games → `'Khác'`.
  - `SECTION_GROUPS = ['Học', 'Kỹ năng', 'Thi', 'Khác']`.
  - `PAGE_TITLES.dashboard = 'Tổng quan'`.
  - `sectionOf('dashboard') === 'dashboard'`.
  - `BOTTOM_TABS = [{ id: 'dashboard', path: '/dashboard', icon: '🏠', label: 'Tổng quan' }, { id: 'learn', icon: '📚', label: 'Học' }, { id: 'exam', path: '/exam', icon: '📝', label: 'Phòng thi' }, { id: 'me', icon: '👤', label: 'Tôi' }]` (`learn` and `me` open sheets, no path; "Sổ lỗi" is added in Part 3).
  - `LEARN_SECTIONS = ['vocab', 'grammar', 'compare', 'listening', 'reading', 'games']` (ids shown in the "Học" sheet).
  - `bottomTabOf(page: string): 'dashboard' | 'learn' | 'exam'` — `dashboard` for the dashboard, `exam` for any `exam*` page, otherwise `learn`.
  - `showsBottomNav(page: string): boolean` — false for `'game-meteor'` and `'exam-real'`, true otherwise.
  - `isResumable(page: string): boolean` — false for `'dashboard'`, true for every other page.

- [ ] **Step 1: Write the failing tests** in `tests/router.test.mjs`:

```js
test('/ and /dashboard open the dashboard', () => {
  const d = { page: 'dashboard', params: {}, path: '/dashboard' };
  assert.deepEqual(matchRoute('/'), d);
  assert.deepEqual(matchRoute('/dashboard'), d);
  assert.deepEqual(matchRoute('/dashboard/x'), d);
  assert.equal(PAGE_TITLES.dashboard, 'Tổng quan');
  assert.equal(sectionOf('dashboard'), 'dashboard');
});

test('the old root-level vocabulary URLs still work', () => {
  assert.equal(matchRoute('/words').path, '/vocab/words');
  assert.equal(matchRoute('/review').path, '/vocab/review');
  assert.equal(matchRoute('/practice').path, '/vocab/practice');
});

test('sections carry their sidebar group', () => {
  assert.deepEqual(SECTIONS.map((s) => [s.id, s.group]), [
    ['dashboard', null], ['vocab', 'Học'], ['grammar', 'Học'], ['compare', 'Học'],
    ['listening', 'Kỹ năng'], ['reading', 'Kỹ năng'], ['exam', 'Thi'], ['games', 'Khác'],
  ]);
  for (const s of SECTIONS) assert.ok(s.group === null || SECTION_GROUPS.includes(s.group));
});

test('bottom bar: active tab and where it is hidden', () => {
  assert.equal(bottomTabOf('dashboard'), 'dashboard');
  for (const p of ['exam', 'exam-study', 'exam-history']) assert.equal(bottomTabOf(p), 'exam');
  for (const p of ['words', 'grammar', 'listening-hub', 'games', 'game-type']) assert.equal(bottomTabOf(p), 'learn');
  assert.equal(showsBottomNav('game-meteor'), false);
  assert.equal(showsBottomNav('exam-real'), false);
  assert.equal(showsBottomNav('exam-study'), true);
  assert.equal(isResumable('dashboard'), false);
  assert.equal(isResumable('grammar'), true);
});
```

  Update the existing `PAGES and SECTIONS list the navigation entries in order` test to expect `'dashboard'` first.
- [ ] **Step 2:** `npm run test:unit` → the new tests FAIL (`bottomTabOf is not a function`, `/` maps to `/vocab/review`).
- [ ] **Step 3:** Implement the exports above. In `matchRoute`, `parts.length === 0` or `parts[0] === 'dashboard'` → the dashboard route; everything else is unchanged (a bare `/vocab` still lands on review).
- [ ] **Step 4:** `npm run test:unit` → PASS.
- [ ] **Step 5:** Commit `feat(shell): dashboard route, section groups and bottom-bar rules`.

---

### Task 3: Navigation shell (sidebar, top bar, bottom bar, sheets)

**Files:**
- Modify: `src/components/Sidebar.jsx`, `src/App.jsx`
- Create: `src/components/TopBar.jsx`, `src/components/BottomNav.jsx`, `src/components/Sheet.jsx`, `src/styles/shell.css`
- Delete: `src/components/AccountBar.jsx` (its status text and buttons move into `TopBar` and the "Tôi" sheet)
- Modify: `src/styles.css` — delete the `SIDEBAR LAYOUT` block and `.account-bar`/`.sync-status`/`.acc-btn` rules (moved, rewritten, into `shell.css`)

**Interfaces:**
- Consumes: `SECTIONS`, `SECTION_GROUPS`, `BOTTOM_TABS`, `LEARN_SECTIONS`, `bottomTabOf`, `showsBottomNav` (Task 2); `account` from `useApp()` (`available`, `user`, `statusText`, `statusWarn`, `logout`).
- Produces: `<TopBar account onLogin />`, `<BottomNav page account onLogin />`, `<Sheet open onClose title>{children}</Sheet>` (bottom sheet on phones: backdrop click and Escape close it, focus moves into it on open and back on close).

Layout rules:
- `App.jsx` renders `.app` = `Sidebar` + `.app-main` (`TopBar`, the existing section sub-nav, `<main>`), then `BottomNav` when `showsBottomNav(route.page)`. The old `<header>` and `<footer>` are removed.
- Sidebar: logo "汉 HSK4" (汉 in `.han`, accent colour), the dashboard link, then each group label (small uppercase, muted) followed by its sections; active item = accent-wash background + accent text. Keeps the collapse toggle and its `hsk4_sidebar_collapsed` key. 768–1023px: forced icon-only (CSS). < 768px: hidden.
- TopBar: sticky, card background, bottom border. Left: on < 768px only, the logo. Right: when `account.available`, the sync status (muted, `role="status"`) and either the username + "Đăng xuất" or a primary "Đăng nhập" button; when not available, nothing. (Search and streak/XP slots arrive in Parts 2 and 4; leave no placeholder.)
- BottomNav (< 768px only, fixed, safe-area padding): the four `BOTTOM_TABS`, active one from `bottomTabOf`. "Học" opens a `Sheet` listing `LEARN_SECTIONS` as a 2-column grid of icon + label links; "Tôi" opens a `Sheet` with the account block (same content as the TopBar account area, or "Chưa kết nối máy chủ — tiến độ lưu trên máy này." when `!account.available`). Navigating closes the sheet. `<main>` gets bottom padding so content is never hidden behind the bar.

- [ ] **Step 1:** Build the components and `shell.css` per the rules above; wire them in `App.jsx`.
- [ ] **Step 2:** `npm run test:unit` → PASS (no logic changed).
- [ ] **Step 3:** With **only** `npm run dev:web` running (no API), check at 1440px, 900px and 375px: sidebar full / icons / hidden; bottom bar at 375px with both sheets opening and closing (Escape, backdrop, link); account area absent at 1440px; `/games/meteor` and `/exam/1/real` show no bottom bar.
- [ ] **Step 4:** With `npm run dev` (API + web), log in through the top bar and log out from the "Tôi" sheet at 375px.
- [ ] **Step 5:** Commit `feat(shell): grouped sidebar, top bar and mobile bottom bar`.

---

### Task 4: Dashboard data (pure functions)

**Files:**
- Create: `src/day.js`, `src/dashboard.js`, `tests/dashboard.test.mjs`
- Modify: `src/exam.js` (add `score300`, `latestRealAttempt`), `tests/exam.test.mjs`, `package.json` (add `tests/dashboard.test.mjs` to `test:unit`)

**Interfaces:**
- Produces:
  - `src/day.js`: `studyDay(date: Date = new Date()): number` — whole days since 1970-01-01 in the **local** timezone, with the day starting at 04:00 local (so 03:59 belongs to the previous day). Part 2 reuses this.
  - `src/exam.js`:
    - `score300(attempt): { total: number, listening: number, reading: number, writing: number | null, pass: boolean } | null` — `null` when the attempt has no `scores`.
      - `listening = scaled(scores.listening.score, 45)`, `reading = scaled(scores.reading.score, 40)`.
      - `writing = scaled(scores.writing.score + (number of selfMarks values === 'ok'), 15)` when `scores.writing` exists, else `null`.
      - `total` = sum of the parts present.
      - `pass` = `total >= 180` when writing is present, else `listening + reading >= 120`.
    - `latestRealAttempt(attempts): attempt | null` — the `mode === 'real'` attempt with the largest `at`.
  - `src/dashboard.js`:
    - `markSummary(all: Record<string, { s: string }>): { known: number, wordReview: number, grammar: number, compare: number, listening: number, reading: number, exam: number }`
      - `known` / `wordReview` count keys with no `:` and status `'k'` / `'r'` that are in `ALL_HANZI`.
      - The other fields count status `'r'` keys with prefix `g:`, `c:`, `l:`, `r:`, `x:`.
    - `wordOfDay(day: number, getMark: (h) => string, words = ALL_WORDS): word`
      - Pick among words whose mark is not `'k'` (all words if every one is known), at index `day mod n`.
      - Never returns `undefined` for a non-empty list.
    - `loadLastPage(storage = globalThis.localStorage): { path: string, title: string } | null` and `saveLastPage({ path, title }, storage = globalThis.localStorage): void`
      - Key `'hsk4_last_page'`.
      - Both swallow storage errors (`load` returns `null`).
    - `sectionProgress(all, attempts): Array<{ id, line: string }>` — one line per `SECTIONS` id except `dashboard`:
      - vocab: `"412/620 từ đã thuộc"`.
      - grammar: `"N điểm cần ôn"`.
      - compare: `"N nhóm cần ôn"`.
      - listening / reading: `"N câu cần ôn"`.
      - exam: `"M/21 đề đã thi thật"` (distinct `test` among real attempts).
      - games: `"Luyện nhớ từ từ nghĩa"`.

- [ ] **Step 1: Write the failing tests** — `tests/dashboard.test.mjs`:

```js
test('studyDay() starts the day at 4am local time', () => {
  const d = (h, m) => new Date(2026, 11, 3, h, m);
  assert.equal(studyDay(d(3, 59)), studyDay(d(4, 0)) - 1);
  assert.equal(studyDay(d(4, 0)), studyDay(d(23, 59)));
  assert.equal(studyDay(new Date(2026, 11, 4, 3, 0)), studyDay(d(23, 59)));
});

test('markSummary() counts known words and needs-review items per kind', () => {
  const all = { 法律: { s: 'k' }, 俩: { s: 'r' }, 'g:1.1': { s: 'r' }, 'g:1.2': { s: 'k' }, 'c:001': { s: 'r' },
    'l:p1-001': { s: 'r' }, 'r:p3-001.1': { s: 'r' }, 'x:3:58': { s: 'r' }, 印象: { s: '' }, 不是词: { s: 'k' } };
  assert.deepEqual(markSummary(all), { known: 1, wordReview: 1, grammar: 1, compare: 1, listening: 1, reading: 1, exam: 1 });
  assert.deepEqual(markSummary({}), { known: 0, wordReview: 0, grammar: 0, compare: 0, listening: 0, reading: 0, exam: 0 });
});

test('wordOfDay() prefers unknown words and always returns a word', () => {
  const words = [['甲'], ['乙'], ['丙']];
  const known = new Set(['甲']);
  for (let day = 0; day < 10; day++) {
    const w = wordOfDay(day, (h) => (known.has(h) ? 'k' : ''), words);
    assert.notEqual(w[0], '甲');
  }
  assert.ok(wordOfDay(5, () => 'k', words));
  assert.deepEqual(wordOfDay(7, () => '', words), wordOfDay(7, () => '', words));
});

test('last page survives a throwing storage', () => {
  const bad = { getItem() { throw new Error('x'); }, setItem() { throw new Error('x'); } };
  assert.equal(loadLastPage(bad), null);
  assert.doesNotThrow(() => saveLastPage({ path: '/grammar', title: 'Ngữ pháp' }, bad));
  const mem = new Map();
  const ok = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v) };
  saveLastPage({ path: '/grammar', title: 'Ngữ pháp' }, ok);
  assert.deepEqual(loadLastPage(ok), { path: '/grammar', title: 'Ngữ pháp' });
});

test('sectionProgress() has a line for every section and no NaN for a new learner', () => {
  const lines = sectionProgress({}, []);
  assert.deepEqual(lines.map((l) => l.id), ['vocab', 'grammar', 'compare', 'listening', 'reading', 'exam', 'games']);
  for (const l of lines) assert.doesNotMatch(l.line, /NaN|undefined/);
  assert.match(lines.find((l) => l.id === 'exam').line, /^0\/21 /);
});
```

  In `tests/exam.test.mjs`:

```js
test('score300() scales each section to 100 and handles attempts without writing', () => {
  const a = { mode: 'real', at: 1, selfMarks: { 96: 'ok', 97: 'bad', 98: 'ok' },
    scores: { listening: { score: 45, total: 45 }, reading: { score: 20, total: 40 }, writing: { score: 7, total: 10 } } };
  assert.deepEqual(score300(a), { total: 100 + 50 + 60, listening: 100, reading: 50, writing: 60, pass: true });
  const old = { mode: 'real', at: 2, scores: { listening: { score: 27, total: 45 }, reading: { score: 24, total: 40 } } };
  assert.deepEqual(score300(old), { total: 120, listening: 60, reading: 60, writing: null, pass: true });
  assert.equal(score300({ mode: 'real', at: 3 }), null);
  assert.equal(latestRealAttempt([a, old, { mode: 'study', at: 9 }]), old);
  assert.equal(latestRealAttempt([]), null);
});
```

- [ ] **Step 2:** `npm run test:unit` → FAIL (modules / exports missing).
- [ ] **Step 3:** Implement the functions with the signatures and rules above.
- [ ] **Step 4:** `npm run test:unit` → PASS.
- [ ] **Step 5:** Commit `feat(dashboard): study day, mark summary, word of the day, /300 score`.

---

### Task 5: Dashboard page and "continue learning"

**Files:**
- Create: `src/pages/DashboardPage.jsx`, `src/styles/dashboard.css`
- Modify: `src/App.jsx` (render `DashboardPage` for `route.page === 'dashboard'`; no section sub-nav on it; after each route change, if `isResumable(route.page)` call `saveLastPage({ path: route.path, title: PAGE_TITLES[route.page] })`)

**Interfaces:**
- Consumes: `markSummary`, `wordOfDay`, `loadLastPage`, `sectionProgress` (Task 4), `studyDay` (Task 4), `score300`, `latestRealAttempt`, `loadAttempts`, `subscribeAttempts` (exam.js), `useApp()` (`marks.getAll`, `marks.getMark`, `marks.toggleMark`, `speech`), `SECTIONS` (Task 2).

Page content (spec §5.3), two columns ≥ 1024px (`1.6fr 1fr`), one column below:
1. **Hero** (accent background, white text, full width of the left column):
   - Greeting: `"Chào {username} 👋"` when logged in, else `"Chào bạn 👋"`.
   - With a last page: `"Tiếp tục: {title}"` + primary button **Học tiếp** linking to its path.
   - Without one: `"Bắt đầu với Bài 1"` + button linking to `/vocab/review`.
2. **Word of the day** (right column):
   - Hanzi in `.han` at ~48px, pinyin in accent, meaning.
   - Speak button using `speech`, plus the existing known/review mark buttons for that word.
3. **Stat tiles** (full width, 4 across ≥ 768px, 2 across below):
   - `known/620 từ đã thuộc` — the total is `ALL_HANZI.length`, not hard-coded.
   - `wordReview từ cần ôn`.
   - Latest real exam: `"{total}/300"` (plus `" (không có Viết)"` when `writing === null`), or `"—"` with "Chưa thi thật".
   - `grammar+compare+listening+reading+exam mục cần ôn ở các phần khác`.
4. **Shortcuts** (full width, grid of cards): one per `sectionProgress` line, icon + section label + the line, linking to the section path.

The exam tile re-renders when `subscribeAttempts` fires. Numbers come only from Task 4 functions; the page has no counting logic of its own.

- [ ] **Step 1:** Build the page and styles; wire it in `App.jsx`.
- [ ] **Step 2:** `npm run test:unit` → PASS.
- [ ] **Step 3:** In a fresh browser profile (clear localStorage) open `/` at 1440px and 375px: hero says "Bắt đầu với Bài 1", tiles show `0/620`, `0`, `—`, `0`, the word of the day is shown; no console errors.
- [ ] **Step 4:** Open `/grammar`, then `/`: hero says "Tiếp tục: Ngữ pháp" and the button goes back to `/grammar`. Mark a word "Đã thuộc" on the dashboard: the tile goes to `1/620`.
- [ ] **Step 5:** Commit `feat(dashboard): Tổng quan page with continue, word of the day and progress`.

---

### Task 6: Restyle shared components and the vocabulary section

**Files:**
- Create: `src/styles/components.css`, `src/styles/vocab.css`
- Modify: `src/styles.css` — remove the `FLASHCARD VIEWER`, `FILL BLANK`, `MAIN NAVIGATION`, `WORD LIST` and `PRACTICE` blocks, re-creating their selectors in the two new files with tokens. Classes used by several areas (e.g. `.chip`, `.speak-btn`, `.audio-bar`, `.quiz-*`, `.nav-tab`, `.lesson-tab`, `.panel`, `.controls`, `.btn`, filter bar, modal) go to `components.css`; vocabulary-only ones go to `vocab.css`. Use `grep -rn "className=" src` to decide.
- Modify JSX only where a class name or element is needed for the new look (no logic changes).

Look (spec §4, §5.4):
- `.nav-tab` and the grammar/compare/listening/reading sub-navs → a segmented pill bar on a card.
- `.lesson-tab` → same-colour `.pill`s (active = solid accent with white text). The row of 20 scrolls horizontally on < 768px with no wrap.
- Flash card: front `--accent` background, white hanzi in `--font-han`; back white with accent pinyin.
- Answer options: card style. Selected = accent border; right = `--ok` border and tint; wrong = `--bad` border and tint.
- Progress bars: `--subtle` track with `--accent` fill.

- [ ] **Step 1:** Move and rewrite the blocks as described.
- [ ] **Step 2:** `npm run test:unit` → PASS.
- [ ] **Step 3:** At 1440px and 375px check `/vocab/words`, `/vocab/review` (flip, next, shuffle), `/vocab/practice` and each `/vocab/practice/<type>` (answer right and wrong once): new look, no layout break, no page-level horizontal scroll.
- [ ] **Step 4:** Commit `style: shared components and vocabulary pages in the new look`.

---

### Task 7: Restyle grammar, confusable words, listening and reading

**Files:**
- Create: `src/styles/grammar.css` (grammar + confusable words), `src/styles/skills.css` (listening + reading)
- Modify: `src/styles.css` — remove the `GRAMMAR` and `confusable words` blocks and the listening/reading rules (they sit between `PRACTICE` and `GAMES`), rewritten into the new files.
- Modify: `src/pages/ListeningHubPage.jsx:42`, `src/pages/ReadingHubPage.jsx:53` (replace `style={{ padding: 0 }}` with a class).

Look:
- Grammar points and comparison groups: cards with an accent left border on the pattern line.
- The comparison table (`.cp-table`) scrolls inside its card on phones.
- Tips pages: readable text column of about 70ch.
- The listening audio player uses the accent for its progress fill.
- Reading Part I word chips: `.pill` style.
- Part II sentence boxes and Part III passage: card style, clue/evidence highlights in `--gold` wash.

- [ ] **Step 1:** Move and rewrite.
- [ ] **Step 2:** `npm run test:unit` → PASS.
- [ ] **Step 3:** At 1440px and 375px check `/grammar`, `/grammar/practice`, `/compare`, `/compare#096`, `/compare/practice`, `/listening/p1`, `/listening/p1/tips`, `/listening/p2/practice/mix` (play audio, answer), `/reading/p1/practice/mix` (fill a set, submit), `/reading/p2/practice/mix`, `/reading/p3/practice/mix`.
- [ ] **Step 4:** Commit `style: grammar, confusable words, listening and reading in the new look`.

---

### Task 8: Restyle exams, games frame and the login dialog

**Files:**
- Create: `src/styles/exam.css`, `src/styles/games.css`
- Modify: `src/styles.css` — move the remaining exam, `GAMES`, auth-modal rules; then the file must be **empty** → delete it and its `@import` from `src/styles/index.css`.
- Modify: `src/pages/ExamHistoryPage.jsx:20-35,72` and `src/pages/ExamHubPage.jsx:29` — replace inline styles with classes (`exam-trend*`); the trend bars use `--accent`.

Look:
- Exam list: card grid. Each test card shows its name, last/best line and the two buttons (**Ôn tập** = ghost, **Thi thật** = primary). The book-cover design is Part 3, not now.
- Exam paper: card per question. The real-exam timer is a sticky pill at the top of the content.
- Games hub: card grid with the settings bar on a card.
- Meteor game: keep its full-screen space scene untouched; only its notice for narrow screens and the end-of-round summary use the new cards and buttons.
- Login dialog: card on a dimmed backdrop, primary button, inputs with `--line` border and accent focus.

- [ ] **Step 1:** Move, rewrite, delete `src/styles.css`.
- [ ] **Step 2:** `npm run test:unit` and `npm test` → PASS.
- [ ] **Step 3:** At 1440px and 375px check `/exam`, `/exam/history`, `/exam/1/study` (answer a question, replay audio), `/exam/1/real` (start, see timer, leave), `/games`, `/games/type/meaning`, `/games/meteor` (1440px: play a few seconds; 375px: notice), and the login dialog (with `npm run dev`).
- [ ] **Step 4:** Commit `style: exams, games and login dialog in the new look; drop styles.css`.

---

### Task 9: Whole-app sweep and README

**Files:**
- Modify: `README.md` (pages table: add `/` and `/dashboard`; layout table: `src/styles/`, `src/day.js`, `src/dashboard.js`, `tests/dashboard.test.mjs`; drop `styles.css` and `AccountBar`)
- Possibly modify: any CSS file the sweep shows is broken

- [ ] **Step 1:** With `npm run dev:web` only, run this in the browser console (or a Playwright snippet) on every path of the README pages table plus `/`, at 375×812 and 1440×900.

  ```js
  document.documentElement.scrollWidth <= innerWidth
  ```

  Expected: `true` everywhere, and no console errors. Fix any page that fails.
- [ ] **Step 2:** Screenshots of `/`, `/vocab/review`, `/grammar`, `/listening/p1`, `/exam` at both sizes for the hand-off.
- [ ] **Step 3:** `npm run test:unit`, `npm test`, `npm run build` → all succeed.
- [ ] **Step 4:** Update README as listed.
- [ ] **Step 5:** Commit `docs: README for the new shell and dashboard`.
