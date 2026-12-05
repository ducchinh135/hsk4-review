import { useMemo } from 'react';
import StrokeOrder from '../components/StrokeOrder.jsx';
import WordDetail from '../components/WordDetail.jsx';
import { useApp } from '../context/AppContext.jsx';
import { pairTitle } from '../compare.js';
import { getIndex, wordInfo } from '../dictionary.js';
import { LESSON_LABELS } from '../lessons.js';
import { Link, navigate } from '../router.jsx';
import { testName, testByNo } from '../exam.js';
import Icon from '../components/Icon.jsx';

// /word/<hanzi> : one word with its meaning, examples, confusable groups, grammar and exam sentences.
export default function WordPage({ hanzi }) {
  const { marks, speech, selectLesson } = useApp();
  const info = useMemo(() => wordInfo(getIndex(), hanzi), [hanzi]);
  const { word, lesson, pairs, points, exam } = info;
  const related = pairs.length + points.length + exam.length > 0;
  return (
    <div className="word-page">
      <p className="back-row"><Link to="/search" className="link-btn">← Tra từ</Link></p>
      {word ? (
        <div className="card word-hero">
          <WordDetail word={word} mark={marks.getMark(word[0])} onMark={(s) => marks.toggleMark(word[0], s)} speech={speech} />
          {lesson && (
            <button
              type="button"
              className="btn secondary small"
              onClick={() => {
                selectLesson(lesson);
                navigate('/vocab/words');
              }}
            >
              <Icon name="vocab" /> {LESSON_LABELS[lesson]} — xem trong danh sách
            </button>
          )}
        </div>
      ) : (
        <div className="card search-none">
          <div className="han wd-hanzi">{hanzi}</div>
          <p>Không có trong dữ liệu HSK4.</p>
          {!related && <p className="hint">Chưa có từ điển ngoài; ứng dụng chỉ tra trong dữ liệu HSK4.</p>}
        </div>
      )}
      <StrokeOrder key={hanzi} word={hanzi} />
      {pairs.length > 0 && (
        <section className="search-group">
          <h2>Từ dễ nhầm</h2>
          {pairs.map((p) => (
            <Link key={p.id} to={'/compare#' + p.id} className="card search-row">
              <b className="han">{pairTitle(p)}</b>
              <span className="sr-sub">{p.common}</span>
            </Link>
          ))}
        </section>
      )}
      {points.length > 0 && (
        <section className="search-group">
          <h2>Ngữ pháp có từ này</h2>
          {points.map((p) => (
            <Link key={p.id} to={'/grammar#' + p.id} className="card search-row">
              <b className="han">{p.title}</b>
              <span className="sr-sub">{p.meaning}</span>
            </Link>
          ))}
        </section>
      )}
      {exam.length > 0 && (
        <section className="search-group">
          <h2>Câu trong đề <span className="count">{exam.length}</span></h2>
          {exam.map((s, i) => (
            <div key={i} className="card search-sentence still">
              <span className="zh han">{s.zh}</span>
              {s.vi && <span className="vi">{s.vi}</span>}
              <span className="sr-src">{testByNo(s.test) ? testName(testByNo(s.test)) : 'Đề ' + s.test} · câu {s.no}</span>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}
