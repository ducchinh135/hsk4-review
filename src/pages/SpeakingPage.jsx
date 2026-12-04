import { useState } from 'react';
import { useApp } from '../context/AppContext.jsx';
import { LESSON_LABELS, LESSON_ORDER } from '../lessons.js';
import { outputOf } from '../output.js';

// A model answer, shown line by line with an optional pinyin line and the Vietnamese translation.
function Sample({ lines, pinyin, speech, idPrefix }) {
  return lines.map((l, i) => {
    const id = idPrefix + i;
    return (
      <div key={i} className="word-sentence-item">
        <div className="zh">
          {l.zh}{' '}
          {speech.supported && (
            <button type="button" className={'link-btn' + (speech.speakingId === id ? ' speaking' : '')} aria-label="Nghe câu" onClick={() => speech.speak(l.zh, id)}>
              🔊
            </button>
          )}
        </div>
        {pinyin && <div className="gp-pinyin">{l.pinyin}</div>}
        <div className="vi">{l.vi}</div>
      </div>
    );
  });
}

// One task: the prompt, then hints and a model answer behind a button so the learner tries first.
function Task({ title, children, hint, sample, pinyin, speech, id }) {
  const [open, setOpen] = useState(false);
  return (
    <section className="panel sp-task">
      <h3>{title}</h3>
      {children}
      <button type="button" className="btn secondary" aria-expanded={open} onClick={() => setOpen(!open)}>
        {open ? 'Ẩn gợi ý và bài mẫu' : 'Xem gợi ý và bài mẫu'}
      </button>
      {open && (
        <div className="sp-answer">
          <div className="wd-label">Cách làm</div>
          <ol className="sp-hint">
            {hint.map((h, i) => (
              <li key={i}>{h}</li>
            ))}
          </ol>
          <div className="wd-label">Bài mẫu của sách</div>
          <Sample lines={sample} pinyin={pinyin} speech={speech} idPrefix={id} />
        </div>
      )}
    </section>
  );
}

// 说一说 and 写一写 of the HSK 3.0 upgrade guide, lesson by lesson.
export default function SpeakingPage() {
  const { lesson, selectLesson, speech } = useApp();
  const [pinyin, setPinyin] = useState(true);
  const o = outputOf(lesson);
  return (
    <div className="panel">
      <div className="lesson-tabs">
        {LESSON_ORDER.map((l) => (
          <button key={l} className={'lesson-tab' + (l === lesson ? ' active' : '')} onClick={() => selectLesson(l)}>
            <span>{LESSON_LABELS[l]}</span>
            <span className="tab-sub">{outputOf(l) ? 'Có đề' : '—'}</span>
          </button>
        ))}
      </div>
      <div className="exercise-top">
        <span className="exercise-summary">Nói & Viết · HSK 3.0 · {LESSON_LABELS[lesson]}</span>
        <label className="sp-toggle">
          <input type="checkbox" checked={pinyin} onChange={(e) => setPinyin(e.target.checked)} /> Pinyin
        </label>
      </div>
      {!o && <div className="empty-note">Bài này chưa có đề Nói & Viết. Chọn bài khác ở trên.</div>}
      {o && (
        <>
          <Task title="🗣️ 说一说 · Nói (2 phút)" hint={o.speak.hint} sample={o.speak.sample} pinyin={pinyin} speech={speech} id={'sp-' + lesson + '-s'}>
            <div className="sp-intro">
              {o.speak.intro.zh.map((z, i) => (
                <p key={i} className="zh">{z}</p>
              ))}
              <p className="vi">{o.speak.intro.vi}</p>
            </div>
            <ol className="sp-prompt">
              {o.speak.prompt.map((p, i) => (
                <li key={i}>
                  <div className="zh">{p.zh}</div>
                  <div className="vi">{p.vi}</div>
                </li>
              ))}
            </ol>
          </Task>
          <Task title="✍️ 写一写 · Viết (từ 80 chữ)" hint={o.write.hint} sample={o.write.sample} pinyin={pinyin} speech={speech} id={'sp-' + lesson + '-w'}>
            <div className="zh">{o.write.prompt.zh}</div>
            <div className="vi">{o.write.prompt.vi}</div>
            <div className="sp-title">Đề bài: 《{o.write.title}》</div>
          </Task>
        </>
      )}
    </div>
  );
}
