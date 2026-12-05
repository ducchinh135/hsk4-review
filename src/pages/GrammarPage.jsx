import { useEffect, useMemo, useRef, useState } from 'react';
import GrammarPoint from '../components/GrammarPoint.jsx';
import LessonSelect from '../components/LessonSelect.jsx';
import Sheet from '../components/Sheet.jsx';
import { useApp } from '../context/AppContext.jsx';
import { useMedia } from '../hooks/useMedia.js';
import {
  GRAMMAR_FILTERS,
  POINT_BY_ID,
  countPoints,
  filterPoints,
  grammarKey,
  grammarProgress,
  lessonOf,
  loadGrammarFilter,
  pointsOf,
  reviewPoints,
  saveGrammarFilter,
} from '../grammar.js';
import { Link } from '../router.jsx';
import { matchesText } from '../search.js';
import Icon from '../components/Icon.jsx';

// The point named by the URL hash (/grammar#1.3), if it exists.
function hashPoint() {
  try {
    const id = decodeURIComponent(window.location.hash.slice(1));
    return POINT_BY_ID[id] ? id : null;
  } catch {
    return null;
  }
}

// Icons shown before the review and learned filter names.
const FILTER_ICON = { r: 'retry', k: 'correct' };

// The grammar points of the chosen lesson as a list with search and a status filter; the picked point
// shows beside it (a bottom sheet on phones). A /grammar#<id> link (from a practice run) switches to that
// point's lesson and opens it even if the filter hides it.
export default function GrammarPage() {
  const { lesson, selectLesson, marks, speech, viewVersion } = useApp();
  const { getMark, toggleMark, markRef } = marks;
  const [filter, setFilter] = useState(loadGrammarFilter);
  const [target, setTarget] = useState(hashPoint);
  const [picked, setPicked] = useState(target);
  const [query, setQuery] = useState('');
  const wide = useMedia('(min-width: 1024px)');
  const scrolled = useRef(false);

  useEffect(() => {
    if (target && lessonOf(target) !== lesson) selectLesson(lessonOf(target));
    // only on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // navigate() has already scrolled to the top, so scroll once the target card is rendered.
  useEffect(() => {
    if (!target || scrolled.current || lessonOf(target) !== lesson) return;
    scrolled.current = true;
    document.getElementById(target)?.scrollIntoView({ block: 'start' });
  }, [target, lesson]);

  const all = pointsOf(lesson);
  // Rebuilt when the lesson, filter or account data changes, not on every mark, so a card does not
  // vanish right after you mark it.
  const { points, fellBack } = useMemo(() => {
    const m = markRef.current;
    const res = filterPoints(all, filter, (k) => (m[k] && m[k].s) || '');
    if (target && lessonOf(target) === lesson && !res.points.some((p) => p.id === target)) {
      return { points: all.filter((p) => p.id === target || res.points.includes(p)), fellBack: res.fellBack };
    }
    return res;
    // marks are read on purpose only when the view is rebuilt
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [all, filter, target, lesson, viewVersion]);

  const counts = countPoints(all, getMark);
  const n = { all: counts.n, new: counts.fresh, r: counts.r, k: counts.k };
  const reviewCount = reviewPoints(getMark).length;

  const pickFilter = (f) => {
    setFilter(f);
    saveGrammarFilter(f);
    setTarget(null);
  };
  const pickLesson = (l) => {
    setTarget(null);
    setPicked(null);
    selectLesson(l);
  };
  const shown = points.filter((p) => matchesText([p.title, p.pattern, p.meaning], query));
  const current = POINT_BY_ID[picked] && lessonOf(picked) === lesson ? POINT_BY_ID[picked] : wide ? shown[0] : null;
  const detail = current && <GrammarPoint point={current} mark={getMark(grammarKey(current.id))} onMark={(s) => toggleMark(grammarKey(current.id), s)} speech={speech} />;

  return (
    <div className="list-page">
      <div className="list-toolbar">
        <label className="search-box">
          <Icon name="search" />
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Tìm điểm ngữ pháp trong bài…" aria-label="Tìm điểm ngữ pháp" />
        </label>
        <LessonSelect lesson={lesson} getMark={getMark} onSelect={pickLesson} progress={grammarProgress(getMark)} />
      </div>
      {all.length > 0 && (
        <div className="list-filters">
          <div className="filter-chips" role="group" aria-label="Lọc điểm ngữ pháp theo trạng thái">
            {GRAMMAR_FILTERS.map(([f, label]) => (
              <button key={f} type="button" className={'chip' + (f === filter ? ' active' : '')} onClick={() => pickFilter(f)}>
                {FILTER_ICON[f] && <><Icon name={FILTER_ICON[f]} />{' '}</>}
                {label}
                <span className="n">{n[f]}</span>
              </button>
            ))}
          </div>
          <div className="list-actions">
            {reviewCount > 0 && (
              <Link to="/grammar/review" className="btn secondary small">
                <Icon name="retry" /> Ôn điểm cần ôn ({reviewCount})
              </Link>
            )}
            <Link to="/grammar/practice" className="btn small">
              <Icon name="pencil" /> Luyện tập bài này
            </Link>
          </div>
        </div>
      )}
      {fellBack && <div className="audio-note filter-note">Chưa có điểm nào ở mục này nên đang hiện cả bài.</div>}
      {all.length === 0 ? (
        <div className="empty-note">Nội dung bài này đang được soạn.</div>
      ) : (
        <div className="split">
          <div className="split-main">
            {!shown.length && <div className="empty-note">Không có điểm ngữ pháp nào khớp.</div>}
            <div className="item-list">
              {shown.map((p) => {
                const m = getMark(grammarKey(p.id));
                const sel = current && current.id === p.id;
                return (
                  <button key={p.id} id={p.id} type="button" className={'item-card' + (sel ? ' selected' : '')} aria-pressed={!!sel} onClick={() => setPicked(p.id)}>
                    <span className={'dot' + (m ? ' dot-' + m : '')} aria-label={m === 'k' ? 'Đã nắm' : m === 'r' ? 'Cần ôn' : 'Chưa học'} />
                    <span className="item-text">
                      <span className="item-title">{p.title}{p.v3 && <span className="badge-v3">3.0</span>}</span>
                      <span className="item-sub">{p.pattern}</span>
                    </span>
                  </button>
                );
              })}
            </div>
            <div className="list-foot">
              Đã nắm {counts.k}/{counts.n} điểm ngữ pháp của bài này
            </div>
          </div>
          {wide && <aside className="split-side card">{detail || <div className="muted">Chọn một điểm ngữ pháp để xem chi tiết.</div>}</aside>}
        </div>
      )}
      {!wide && (
        <Sheet open={!!picked && !!current} onClose={() => setPicked(null)} title="Ngữ pháp">
          {detail}
        </Sheet>
      )}
    </div>
  );
}
