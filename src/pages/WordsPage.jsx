import { useMemo, useState } from 'react';
import LessonSelect from '../components/LessonSelect.jsx';
import Sheet from '../components/Sheet.jsx';
import WordDetail from '../components/WordDetail.jsx';
import { useApp } from '../context/AppContext.jsx';
import { useMedia } from '../hooks/useMedia.js';
import { LESSON_LABELS, isV3 } from '../lessons.js';
import { Link } from '../router.jsx';
import { matchesWord } from '../search.js';
import Icon from '../components/Icon.jsx';

const CHIPS = [
  ['all', 'Tất cả'],
  ['new', 'Chưa học'],
  ['r', 'Cần ôn'],
  ['k', 'Đã thuộc'],
];

// The lesson's words as a grid of cards with search and a status filter. Picking a card opens its
// details: in a side panel on wide screens, in a bottom sheet on phones.
export default function WordsPage() {
  const { lesson, selectLesson, lessonWords, marks, speech, filter, applyFilter, resetMarks, counts } = useApp();
  const wide = useMedia('(min-width: 1024px)');
  const [query, setQuery] = useState('');
  const [picked, setPicked] = useState(null);
  const [armed, setArmed] = useState(false);
  const { getMark } = marks;

  const n = { all: counts.n, new: counts.fresh, r: counts.r, k: counts.k };
  const shown = useMemo(
    () => lessonWords.filter((w) => matchesWord(w, query) && (filter === 'all' || (filter === 'new' ? getMark(w[0]) === '' : getMark(w[0]) === filter))),
    [lessonWords, query, filter, getMark]
  );
  const current = lessonWords.find((w) => w[0] === picked) || (wide ? shown[0] : null);
  const detail = current && (
    <WordDetail word={current} mark={getMark(current[0])} onMark={(s) => marks.toggleMark(current[0], s)} speech={speech} pageLink />
  );

  return (
    <div className="words-page">
      <div className="list-toolbar">
        <label className="search-box">
          <Icon name="search" />
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={`Tìm trong ${LESSON_LABELS[lesson]}: chữ Hán, pinyin hoặc nghĩa…`} aria-label="Tìm từ" />
        </label>
        <LessonSelect lesson={lesson} getMark={getMark} onSelect={selectLesson} />
      </div>
      <div className="list-filters">
        <div className="filter-chips" role="group" aria-label="Lọc theo trạng thái">
          {CHIPS.map(([f, label]) => (
            <button key={f} type="button" className={'chip' + (f === filter ? ' active' : '')} onClick={() => applyFilter(f)}>
              {f !== 'all' && f !== 'new' && <span className={'dot dot-' + f} aria-hidden="true" />}
              {label}
              <span className="n">{n[f]}</span>
            </button>
          ))}
        </div>
        <Link to="/vocab/review" className="btn small">
          <Icon name="play" /> Ôn thẻ bài này
        </Link>
      </div>

      <div className="split">
        <div className="split-main">
          {!shown.length && <div className="empty-note">Không có từ nào khớp. Thử bỏ bộ lọc hoặc đổi từ khoá.</div>}
          <div className="word-grid">
            {shown.map((w) => {
              const m = getMark(w[0]);
              return (
                <button key={w[0]} type="button" className={'word-card' + (current && current[0] === w[0] ? ' selected' : '')} onClick={() => setPicked(w[0])} aria-pressed={current && current[0] === w[0]}>
                  <span className={'dot' + (m ? ' dot-' + m : '')} aria-label={m === 'k' ? 'Đã thuộc' : m === 'r' ? 'Cần ôn' : 'Chưa học'} />
                  {isV3(w[0]) && <span className="badge-v3">3.0</span>}
                  <span className="wc-hanzi">{w[0]}</span>
                  <span className="wc-pinyin">{w[1]}</span>
                  <span className="wc-meaning">{w[2]}</span>
                </button>
              );
            })}
          </div>
          <div className="list-foot">
            Đã thuộc {counts.k}/{counts.n} từ của bài này ·{' '}
            <button
              type="button"
              className="link-btn"
              onClick={() => {
                if (armed) {
                  resetMarks();
                  setArmed(false);
                } else setArmed(true);
              }}
              onBlur={() => setArmed(false)}
            >
              {armed ? 'Bấm lần nữa để xoá đánh dấu' : 'Xoá đánh dấu bài này'}
            </button>
          </div>
        </div>
        {wide && <aside className="split-side card">{detail || <div className="muted">Chọn một từ để xem chi tiết.</div>}</aside>}
      </div>
      {!wide && (
        <Sheet open={!!picked && !!current} onClose={() => setPicked(null)} title="Chi tiết từ">
          {detail}
        </Sheet>
      )}
    </div>
  );
}
