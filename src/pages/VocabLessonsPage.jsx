import { useApp } from '../context/AppContext.jsx';
import { LESSON_ORDER, VOCAB } from '../lessons.js';
import { Link } from '../router.jsx';
import Icon from '../components/Icon.jsx';

// "Bài 1 — 简单的爱情 (Tình yêu giản đơn)" → { zh: '简单的爱情', vi: 'Tình yêu giản đơn' }
export function lessonName(title) {
  const rest = String(title).split(' — ')[1] || String(title);
  const m = rest.match(/^(.*?)\s*\((.*)\)\s*$/);
  return m ? { zh: m[1], vi: m[2] } : { zh: rest, vi: '' };
}

// Known / to-review words of a lesson.
export function lessonCounts(lesson, getMark) {
  const ws = VOCAB[lesson].words;
  let k = 0;
  let r = 0;
  for (const w of ws) {
    const m = getMark(w[0]);
    if (m === 'k') k++;
    else if (m === 'r') r++;
  }
  return { n: ws.length, k, r };
}

// The 20 lessons of the book, one row each: number, title, words, how many are known (bar) and to review.
export default function VocabLessonsPage() {
  const { marks, lesson: current } = useApp();
  const rows = LESSON_ORDER.map((l) => ({ l, name: lessonName(VOCAB[l].title), c: lessonCounts(l, marks.getMark) }));
  const known = rows.reduce((s, r) => s + r.c.k, 0);
  const total = rows.reduce((s, r) => s + r.c.n, 0);

  return (
    <div className="vlessons">
      <div className="vlessons-head">
        <div>
          <h1 className="vlessons-title">Từ vựng HSK 4</h1>
          <p className="muted">
            {LESSON_ORDER.length} bài · {total} từ · đã thuộc {known}
          </p>
        </div>
        <Link to={`/vocab/${current}`} className="btn">
          <Icon name="play" /> Học tiếp Bài {current.slice(1)}
        </Link>
      </div>
      <ol className="vlesson-list">
        {rows.map(({ l, name, c }) => (
          <li key={l}>
            <Link to={`/vocab/${l}`} className={'vlesson-row' + (l === current ? ' current' : '')}>
              <span className="vlesson-num">{l.slice(1)}</span>
              <span className="vlesson-name">
                <b className="han">{name.zh}</b>
                <span>{name.vi}</span>
              </span>
              <span className="vlesson-stat">
                <span className="vlesson-words">{c.n} từ</span>
                {c.r > 0 && (
                  <span className="vlesson-review">
                    <span className="dot dot-r" aria-hidden="true" /> {c.r} cần ôn
                  </span>
                )}
              </span>
              <span className="vlesson-progress" aria-label={`Đã thuộc ${c.k}/${c.n}`}>
                <span className="bar">
                  <i style={{ width: (c.k / c.n) * 100 + '%' }} />
                </span>
                <small>
                  {c.k}/{c.n}
                </small>
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );
}
