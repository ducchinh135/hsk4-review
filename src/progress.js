// XP, study days, streaks with freezes, daily quests, the 汉字 tree and badges. Pure functions (no DOM,
// no React, no storage), unit-tested in tests/progress.test.mjs. See the spec §6.

export const XP = {
  right: 2, // a right answer in any practice run
  finish: 5, // a finished run
  perfect: 5, // a finished run of 5+ answers with no mistake
  streak5: 3, // every 5 right answers in a row within a run
  card: 1, // a flashcard graded
  cardCap: 30, // at most this much card XP per day
  meteor: 1, // a meteor shot down
  real: 30, // a real exam handed in
  realPass: 20, // ... scoring 180/300 or more
  quests: 10, // all three daily quests done
  studied: 10, // a day with this much XP is a study day
};
export const GOALS = [
  [20, 'Nhẹ'],
  [50, 'Vừa'],
  [100, 'Chăm'],
  [150, 'Rất chăm'],
];
export const DEFAULT_GOAL = 50;
export const MAX_FREEZES = 2;

// The XP of one run from its answers in order (true = right).
// `earlier`: answers of the same run already recorded before (they count toward the finish bonus).
export function runXp(results, { finished = false, earlier = 0 } = {}) {
  let xp = 0;
  let nCorrect = 0;
  let row = 0;
  for (const ok of results) {
    if (ok) {
      nCorrect++;
      xp += XP.right;
      row++;
      if (row % 5 === 0) xp += XP.streak5;
    } else row = 0;
  }
  const nTotal = results.length;
  const perfect = finished && nTotal >= 5 && nCorrect === nTotal;
  if (finished && nTotal + earlier > 0) xp += XP.finish;
  if (perfect) xp += XP.perfect;
  return { xp, nCorrect, nTotal, perfect };
}

// dayXp: { day: xp }. Walks every day from the first study day to today: a study day adds one to the
// streak (and a freeze at every 7, at most 2 held); a missed day spends a freeze or breaks the streak.
// Today not studied yet neither breaks nor extends it.
export function streakOf(dayXp, today) {
  const studied = (d) => (dayXp[d] || 0) >= XP.studied;
  const first = Math.min(...Object.keys(dayXp).map(Number).filter(studied));
  let streak = 0;
  let freezes = 0;
  let longest = 0;
  let frozen = [];
  if (Number.isFinite(first)) {
    for (let d = first; d <= today; d++) {
      if (studied(d)) {
        streak++;
        if (streak % 7 === 0) freezes = Math.min(MAX_FREEZES, freezes + 1);
        longest = Math.max(longest, streak);
      } else if (d === today) {
        break;
      } else if (freezes > 0 && streak > 0) {
        freezes--;
        frozen.push(d);
      } else {
        streak = 0;
        frozen = [];
      }
    }
  }
  return { streak, freezes, longest, studiedToday: studied(today), frozen };
}

// Daily quest templates. `count(events)` measures progress from the day's events.
const answered = (e) => !['card', 'game', 'bonus', 'exam-real'].includes(e.kind);
const sum = (events, f) => events.reduce((n, e) => n + f(e), 0);
export const QUESTS = [
  { id: 'xp30', label: 'Kiếm 30 XP', target: 30, count: (ev) => sum(ev, (e) => (e.kind === 'bonus' ? 0 : e.xp)) },
  { id: 'correct15', label: 'Trả lời đúng 15 câu', target: 15, count: (ev) => sum(ev, (e) => (answered(e) ? e.nCorrect : 0)) },
  { id: 'cards20', label: 'Ôn 20 thẻ từ', target: 20, count: (ev) => sum(ev, (e) => (e.kind === 'card' ? e.nTotal : 0)) },
  { id: 'listen10', label: 'Làm 10 câu nghe', target: 10, count: (ev) => sum(ev, (e) => (e.kind === 'listening' ? e.nTotal : 0)) },
  { id: 'reading1', label: 'Làm 1 lượt đọc hiểu', target: 1, count: (ev) => ev.filter((e) => e.kind === 'reading' && e.nTotal > 0).length },
  { id: 'grammar8', label: 'Làm 8 câu ngữ pháp hoặc từ dễ nhầm', target: 8, count: (ev) => sum(ev, (e) => (e.kind === 'grammar' || e.kind === 'compare' ? e.nTotal : 0)) },
  { id: 'perfect1', label: 'Hoàn thành 1 lượt không sai câu nào', target: 1, count: (ev) => ev.filter((e) => answered(e) && e.nTotal >= 5 && e.nCorrect === e.nTotal).length },
  { id: 'game1', label: 'Chơi 1 lượt game', target: 1, count: (ev) => ev.filter((e) => e.kind === 'game').length },
];

// A small deterministic hash of a string (FNV-1a), for picking quests.
function hash(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

// Three different quests for (day, user): the same on every device.
export function pickQuests(day, userKey = '') {
  const pool = [...QUESTS];
  const out = [];
  let h = hash(day + ':' + userKey);
  while (out.length < 3) {
    out.push(pool.splice(h % pool.length, 1)[0]);
    h = hash(String(h));
  }
  return out;
}

export const questProgress = (quests, events) =>
  quests.map((q) => {
    const done = q.count(events);
    return { id: q.id, label: q.label, target: q.target, done, complete: done >= q.target };
  });

// The 汉字 tree: one leaf per known word, one red fruit per real exam passed (180/300).
export const TREE_LEVELS = [
  [0, 'Hạt'],
  [1, 'Mầm'],
  [50, 'Cây non'],
  [150, 'Cây lớn'],
  [300, 'Ra hoa'],
  [500, 'Cổ thụ'],
];
export function treeOf({ leaves, fruits, dayXp, today, goal }) {
  let level = 0;
  TREE_LEVELS.forEach(([min], i) => leaves >= min && (level = i));
  const studiedSome = Object.values(dayXp).some((x) => x >= XP.studied);
  let recent = false;
  for (let d = today - 3; d <= today; d++) if ((dayXp[d] || 0) >= XP.studied) recent = true;
  const next = TREE_LEVELS[level + 1] ? TREE_LEVELS[level + 1][0] : null;
  return { level, name: TREE_LEVELS[level][1], leaves, fruits, next, watered: (dayXp[today] || 0) >= goal, wilted: studiedSome && !recent };
}

// Badges, earned from the numbers alone.
export const BADGES = [
  { id: 'streak3', icon: 'streak', label: 'Chuỗi 3 ngày', how: 'Học 3 ngày liên tiếp', test: (s) => s.longest >= 3 },
  { id: 'streak7', icon: 'streak', label: 'Chuỗi 7 ngày', how: 'Học 7 ngày liên tiếp', test: (s) => s.longest >= 7 },
  { id: 'streak30', icon: 'streak', label: 'Chuỗi 30 ngày', how: 'Học 30 ngày liên tiếp', test: (s) => s.longest >= 30 },
  { id: 'streak100', icon: 'streak', label: 'Chuỗi 100 ngày', how: 'Học 100 ngày liên tiếp', test: (s) => s.longest >= 100 },
  { id: 'known50', icon: 'leaf', label: '50 từ', how: 'Thuộc 50 từ', test: (s) => s.known >= 50 },
  { id: 'known150', icon: 'sprout', label: '150 từ', how: 'Thuộc 150 từ', test: (s) => s.known >= 150 },
  { id: 'known300', icon: 'flower', label: '300 từ', how: 'Thuộc 300 từ', test: (s) => s.known >= 300 },
  { id: 'knownAll', icon: 'crown', label: 'Thuộc hết', how: 'Thuộc tất cả từ HSK4', test: (s) => s.totalWords > 0 && s.known >= s.totalWords },
  { id: 'real1', icon: 'exam', label: 'Đề đầu tiên', how: 'Nộp một đề Thi thật', test: (s) => s.realSubmitted >= 1 },
  { id: 'real180', icon: 'target', label: 'Đỗ HSK4', how: 'Đạt từ 180/300 ở một đề Thi thật', test: (s) => s.best300 >= 180 },
  { id: 'real250', icon: 'trophy', label: '250 điểm', how: 'Đạt từ 250/300 ở một đề Thi thật', test: (s) => s.best300 >= 250 },
  { id: 'perfect1', icon: 'sparkles', label: 'Không sai', how: 'Hoàn thành một lượt không sai câu nào', test: (s) => s.perfectRuns >= 1 },
  { id: 'perfect10', icon: 'gem', label: '10 lượt không sai', how: 'Hoàn thành 10 lượt không sai câu nào', test: (s) => s.perfectRuns >= 10 },
  { id: 'goal7', icon: 'water', label: 'Chăm tưới', how: 'Đạt mục tiêu ngày 7 lần', test: (s) => s.goalDays >= 7 },
  { id: 'tree5', icon: 'tree', label: 'Cổ thụ', how: 'Cây chữ Hán đạt cấp Cổ thụ', test: (s) => s.treeLevel >= 5 },
];
export const badgesOf = (stats) => BADGES.filter((b) => b.test(stats)).map((b) => b.id);

// The events to record for one run. kind 'card': flashcards (1 XP each plus the finish bonus, all card
// XP capped per day); 'game' with `hits`: meteors shot down; 'exam-real' with `score300`: a real exam
// handed in; any other kind: answered questions (runXp). When the run completes the day's three quests,
// a +10 bonus event follows, with an id fixed per day so that it counts once across devices. `noPerfect`:
// part of the run was saved earlier with a mistake in it, so no perfect bonus.
export function planRun({ kind, results, finished, hits, score300, day, todayEvents, quests, newId, noPerfect = false, earlier = 0 }) {
  let ev;
  const n = results.length;
  const nCorrect = results.filter(Boolean).length;
  if (kind === 'card') {
    const used = todayEvents.filter((e) => e.kind === 'card').reduce((s, e) => s + e.xp, 0);
    const raw = n * XP.card + (finished && n ? XP.finish : 0);
    ev = { xp: Math.max(0, Math.min(raw, XP.cardCap - used)), nCorrect, nTotal: n };
  } else if (hits !== undefined) {
    ev = { xp: hits * XP.meteor + (finished ? XP.finish : 0), nCorrect: hits, nTotal: hits };
  } else if (kind === 'exam-real') {
    ev = { xp: XP.real + (score300 >= 180 ? XP.realPass : 0), nCorrect, nTotal: n };
  } else {
    const r = runXp(results, { finished, earlier });
    ev = { xp: r.xp - (noPerfect && r.perfect ? XP.perfect : 0), nCorrect: r.nCorrect, nTotal: r.nTotal };
  }
  if (!ev.xp && !ev.nTotal) return [];
  // the server takes at most 100 XP per event: a bigger run becomes several events, counted once
  const out = [];
  let left = ev.xp;
  do {
    const xp = Math.min(left, 100);
    out.push(out.length ? { id: newId(), day, kind, xp, nCorrect: 0, nTotal: 0 } : { id: newId(), day, kind, ...ev, xp });
    left -= xp;
  } while (left > 0);
  const bonusId = 'quests-' + day;
  const wasDone = questProgress(quests, todayEvents).every((q) => q.complete);
  const nowDone = questProgress(quests, [...todayEvents, ...out]).every((q) => q.complete);
  if (nowDone && !wasDone && !todayEvents.some((e) => e.id === bonusId)) out.push({ id: bonusId, day, kind: 'bonus', xp: XP.quests, nCorrect: 0, nTotal: 0 });
  return out;
}
