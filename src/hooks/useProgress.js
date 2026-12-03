import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { addEvents, dayXpOf, loadActivity, newEventId, perfectOf, subscribeActivity, todayEventsOf, totalXpOf, updateActivity } from '../activity.js';
import { studyDay } from '../day.js';
import { loadAttempts, score300, subscribeAttempts } from '../exam.js';
import { ALL_HANZI } from '../lessons.js';
import { XP, badgesOf, pickQuests, planRun, questProgress, streakOf, treeOf } from '../progress.js';
import { loadSeen, loadSettings, saveSeen, saveSettings, subscribeSettings } from '../settings.js';

// Everything the motivation screens show, from the XP events, the marks, the exam attempts and settings.
export function deriveProgress({ act, allMarks, attempts, settings, userKey, today }) {
  const dayXp = dayXpOf(act);
  const goal = settings.goal;
  const todayXp = dayXp[today] || 0;
  const streak = streakOf(dayXp, today);
  const todayEvents = todayEventsOf(act, today);
  const questDefs = pickQuests(today, userKey);
  const quests = questProgress(questDefs, todayEvents);
  const leafList = ALL_HANZI.filter((h) => allMarks[h] && allMarks[h].s === 'k');
  const real = attempts.filter((a) => a.mode === 'real').map((a) => ({ test: a.test, s: score300(a) })).filter((x) => x.s);
  const fruits = new Set(real.filter((x) => x.s.pass).map((x) => x.test)).size;
  const best300 = Math.max(0, ...real.map((x) => (x.s.writing === null ? (x.s.pass ? 180 : 0) : x.s.total)));
  const tree = treeOf({ leaves: leafList.length, fruits, dayXp, today, goal });
  const stats = {
    longest: streak.longest,
    known: leafList.length,
    totalWords: ALL_HANZI.length,
    realSubmitted: real.length,
    best300,
    perfectRuns: perfectOf(act),
    goalDays: Object.values(dayXp).filter((x) => x >= goal).length,
    treeLevel: tree.level,
  };
  return { today, dayXp, todayXp, goal, streak, todayEvents, questDefs, quests, leafList, tree, stats, badges: badgesOf(stats), totalXp: totalXpOf(act) };
}

// XP, streak, quests, tree and badges for the whole app, plus `finishRun` for practice pages and the
// celebration it opens. `marks` and `userKey` come from the app context.
export function useProgress({ marks, userKey }) {
  const [act, setAct] = useState(loadActivity);
  const [settings, setSettingsState] = useState(() => loadSettings().data);
  const [attempts, setAttempts] = useState(loadAttempts);
  const [celebration, setCelebration] = useState(null);
  useEffect(() => subscribeActivity((_, next) => setAct(next)), []);
  useEffect(() => subscribeSettings(() => setSettingsState(loadSettings().data)), []);
  useEffect(() => subscribeAttempts(() => setAttempts(loadAttempts())), []);

  const today = studyDay();
  const derived = useMemo(
    () => deriveProgress({ act, allMarks: marks.marks, attempts, settings, userKey, today }),
    [act, marks.marks, attempts, settings, userKey, today]
  );
  const latest = useRef(derived);
  latest.current = derived;

  // What a run starts from, to tell afterwards what it changed.
  const snapshot = useCallback(() => ({ leaves: new Set(latest.current.leafList), badges: latest.current.badges, level: latest.current.tree.level }), []);

  // Record a run's events. `celebrate`: open the celebration (a finished run); otherwise record quietly
  // (answers of a run left half way).
  const finishRun = useCallback(
    ({ kind, results, finished = true, hits, score300: s300, start, celebrate = finished, noPerfect, earlier }) => {
      const before = latest.current;
      const day = studyDay();
      const events = planRun({ kind, results, finished, hits, score300: s300, day, todayEvents: todayEventsOf(loadActivity(), day), quests: pickQuests(day, userKey), newId: newEventId, noPerfect, earlier });
      if (!events.length) return;
      const nextAct = events.length ? updateActivity((s) => addEvents(s, events)) : loadActivity();
      if (!celebrate) return;
      const after = deriveProgress({ act: nextAct, allMarks: marks.getAll(), attempts: loadAttempts(), settings: loadSettings().data, userKey, today: day });
      const seen = loadSeen();
      const from = start || snapshot();
      const newBadges = after.badges.filter((b) => !from.badges.includes(b) && !seen.badges.includes(b));
      const levelUp = after.tree.level > Math.max(from.level, seen.level) ? after.tree : null;
      saveSeen({ ...seen, badges: [...new Set([...seen.badges, ...after.badges])], level: Math.max(seen.level, after.tree.level) });
      setCelebration({
        xp: events.reduce((n, e) => n + e.xp, 0),
        bonus: events.some((e) => e.kind === 'bonus'),
        todayBefore: before.todayXp,
        todayAfter: after.todayXp,
        goal: after.goal,
        streak: after.streak.streak,
        lit: !before.streak.studiedToday && after.streak.studiedToday,
        goalHit: before.todayXp < after.goal && after.todayXp >= after.goal,
        newLeaves: after.leafList.filter((h) => !from.leaves.has(h)),
        newBadges,
        levelUp,
      });
    },
    [marks, userKey, snapshot]
  );

  const closeCelebration = useCallback(() => setCelebration(null), []);
  const setGoal = useCallback((goal) => saveSettings({ goal, goalChosen: true }), []);
  return { ...derived, settings, setGoal, saveSettings, snapshot, finishRun, celebration, closeCelebration, XP };
}

// For a practice page: answer(ok) per question, finish() when the run ends (opens the celebration),
// reset() before starting another run. Answers of a run left half way are recorded without bonuses.
export function useRunXp(progress, kind) {
  const ref = useRef(progress);
  ref.current = progress;
  const results = useRef([]);
  const start = useRef(null);
  const done = useRef(false);
  const begin = () => {
    if (!start.current) start.current = ref.current.snapshot();
  };
  const earlier = useRef(0); // answers already saved by an early flush
  const missed = useRef(false); // a mistake among answers already saved by an early flush
  const flush = () => {
    if (!done.current && results.current.length) ref.current.finishRun({ kind, results: results.current, finished: false, celebrate: false, noPerfect: missed.current });
  };
  // Save the answers so far when the page goes away (unmount, tab closed or hidden: unmount cleanups do not
  // run on a tab close); the run carries on with the answers that follow.
  useEffect(() => {
    const save = () => {
      if (done.current || !results.current.length) return;
      flush();
      if (results.current.includes(false)) missed.current = true;
      earlier.current += results.current.length;
      results.current = [];
    };
    const onHide = () => document.visibilityState === 'hidden' && save();
    window.addEventListener('pagehide', save);
    document.addEventListener('visibilitychange', onHide);
    return () => {
      window.removeEventListener('pagehide', save);
      document.removeEventListener('visibilitychange', onHide);
      flush();
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return useMemo(
    () => ({
      answer(ok) {
        if (done.current) return;
        begin();
        results.current.push(!!ok);
      },
      // extra: { hits } for the meteor game, { score300 } for a real exam
      finish(extra = {}) {
        if (done.current) return;
        begin();
        done.current = true;
        ref.current.finishRun({ kind, results: results.current, start: start.current, noPerfect: missed.current, earlier: earlier.current, ...extra });
      },
      reset() {
        flush();
        results.current = [];
        start.current = null;
        done.current = false;
        missed.current = false;
        earlier.current = 0;
      },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [kind]
  );
}
