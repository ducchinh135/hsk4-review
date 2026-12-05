import { useEffect, useMemo, useState } from 'react';
import { hanViet } from '../hanviet.js';
import FlashDeck from '../components/FlashDeck.jsx';
import { useApp } from '../context/AppContext.jsx';
import { VOCAB, isV3 } from '../lessons.js';
import { QUIZ_TYPES, countQuestions } from '../quiz.js';
import { Link } from '../router.jsx';
import { loadVocabRuns } from '../vocabRuns.js';
import Icon from '../components/Icon.jsx';
import WordSheet from '../components/WordSheet.jsx';
import { lessonCounts, lessonName } from './VocabLessonsPage.jsx';

const TYPE_ICON = { meaning: 'vocab', hanzi: 'letters', 'pick-pinyin': 'number', listen: 'listening', pinyin: 'keyboard', fill: 'pencil', order: 'dialogue' };
const ago = (at) => new Date(at).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' });

// One lesson: flashcards of its words on top, the ways to study it ("Chọn chế độ học", each with where it stands),
// then the word list. Opening it makes it the lesson the other vocabulary pages work on.
export default function VocabLessonPage({ lesson }) {
  const { lesson: active, selectLesson, marks, speech, words: filtered } = useApp();
  const [detail, setDetail] = useState(null); // hanzi shown in the word sheet
  useEffect(() => {
    if (active !== lesson) selectLesson(lesson);
    // only when the page opens on another lesson
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lesson]);

  const words = VOCAB[lesson].words;
  const name = lessonName(VOCAB[lesson].title);
  const c = lessonCounts(lesson, marks.getMark);
  const runs = useMemo(() => loadVocabRuns(lesson), [lesson]);
  const pool = active === lesson ? filtered : words;
  const canSpeak = speech.supported;

  const modes = [
    {
      to: '/vocab/review',
      icon: 'flashcards',
      name: 'Ôn thẻ (Quên / Khó / Nhớ)',
      status: c.k + c.r ? `Đã thuộc ${c.k} · cần ôn ${c.r}` : 'Chưa học',
      done: c.k === c.n,
    },
    ...QUIZ_TYPES.map(([type, label]) => {
      const q = countQuestions(pool, type, { canSpeak });
      const run = runs[type];
      return {
        to: '/vocab/practice/' + type,
        icon: TYPE_ICON[type] || 'pencil',
        name: label,
        off: !q ? (type === 'listen' && !canSpeak ? 'Trình duyệt không đọc được' : 'Không có câu') : '',
        status: run ? `Lần trước đúng ${run.score}/${run.answered}${run.answered < run.n ? ` (làm ${run.answered}/${run.n})` : ''} · ${ago(run.at)}` : `${q} câu · chưa làm`,
        done: !!run && run.answered === run.n && run.score === run.n,
      };
    }),
  ];

  return (
    <div className="vlesson">
      <Link to="/vocab" className="mock-back">
        <Icon name="back" /> Danh sách bài
      </Link>
      <div className="vlesson-head">
        <span className="vlesson-num big">{lesson.slice(1)}</span>
        <div>
          <h1 className="vlesson-title han">{name.zh}</h1>
          <p className="muted">
            {name.vi} · {c.n} từ · đã thuộc {c.k}
          </p>
        </div>
      </div>

      <FlashDeck key={lesson} words={words} speech={speech} marks={marks} />

      <h2 className="vlesson-h2">Chọn chế độ học</h2>
      <div className="vmode-grid">
        {modes.map((m) => {
          const body = (
            <>
              <span className="vmode-icon">
                <Icon name={m.icon} />
              </span>
              <b className="vmode-name">{m.name}</b>
              <span className={'vmode-status' + (m.done ? ' done' : '')}>
                {m.done && <Icon name="check" />} {m.off || m.status}
              </span>
            </>
          );
          return m.off ? (
            <div key={m.to} className="vmode off" aria-disabled="true">
              {body}
            </div>
          ) : (
            <Link key={m.to} to={m.to} className="vmode">
              {body}
            </Link>
          );
        })}
      </div>

      <h2 className="vlesson-h2">
        Danh sách từ <small className="muted">({c.n})</small>
      </h2>
      <div className="vword-list">
        {words.map((w, i) => {
          const m = marks.getMark(w[0]);
          return (
            <div key={w[0]} className="vword-row">
              <span className="vword-i">{i + 1}</span>
              <span className={'dot' + (m ? ' dot-' + m : '')} aria-label={m === 'k' ? 'Đã thuộc' : m === 'r' ? 'Cần ôn' : 'Chưa học'} />
              <button type="button" className="vword-open" aria-label={'Chi tiết ' + w[0]} onClick={() => setDetail(w[0])}>
                <span className="vword-han han">{w[0]}</span>
                <span className="vword-py">
                  {w[1]}
                  {hanViet(w[0]) && <span className="hv">{hanViet(w[0])}</span>}
                </span>
                <span className="vword-mean">
                  {w[2]}
                  {isV3(w[0]) && <span className="badge-v3">3.0</span>}
                </span>
                <span className="vword-go" aria-hidden="true">
                  <Icon name="forward" />
                </span>
              </button>
              {speech.supported && (
                <button type="button" className={'speak-btn mini' + (speech.speakingId === 'vw' + i ? ' speaking' : '')} aria-label={'Nghe ' + w[0]} onClick={() => speech.speak(w[0], 'vw' + i)}>
                  <Icon name="audio" />
                </button>
              )}
            </div>
          );
        })}
      </div>
      <WordSheet hanzi={detail} onClose={() => setDetail(null)} />
    </div>
  );
}
