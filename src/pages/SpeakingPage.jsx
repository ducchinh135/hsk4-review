import { useState } from 'react';
import { useApp } from '../context/AppContext.jsx';
import { LESSON_LABELS, LESSON_ORDER } from '../lessons.js';
import SpeakRecorder from '../components/SpeakRecorder.jsx';
import { WRITE_MIN, countHan, loadDraft, outputOf, saveDraft } from '../output.js';
import Icon from '../components/Icon.jsx';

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
              <Icon name="audio" />
            </button>
          )}
        </div>
        {pinyin && <div className="gp-pinyin">{l.pinyin}</div>}
        <div className="vi">{l.vi}</div>
      </div>
    );
  });
}

// The writing box: the draft is kept in the browser per lesson, with a count of Chinese characters.
function WriteBox({ lesson }) {
  const [text, setText] = useState(() => loadDraft(lesson));
  const n = countHan(text);
  const change = (v) => {
    setText(v);
    saveDraft(lesson, v);
  };
  return (
    <div className="sp-write">
      <textarea value={text} onChange={(e) => change(e.target.value)} rows={8} placeholder="Viết bài của bạn ở đây (chữ Hán)…" aria-label="Bài viết" lang="zh-Hans" />
      <div className="sp-count">
        <span className={n >= WRITE_MIN ? 'ok' : ''}>
          {n}/{WRITE_MIN} chữ Hán {n >= WRITE_MIN && <Icon name="check" />}
        </span>
        <span className="sp-saved">Tự lưu trên máy này</span>
        {text && (
          <button type="button" className="link-btn" onClick={() => window.confirm('Xóa bài viết này?') && change('')}>
            Xóa
          </button>
        )}
      </div>
    </div>
  );
}

// One task: the prompt, a place to do it, then hints and a model answer behind a button so the learner tries first.
function Task({ title, children, work, hint, sample, pinyin, speech, id }) {
  const [open, setOpen] = useState(false);
  return (
    <section className="panel sp-task">
      <h3>{title}</h3>
      {children}
      {work}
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
          <Task title={<><Icon name="speaking" /> 说一说 · Nói (2 phút)</>} work={<SpeakRecorder key={lesson} />} hint={o.speak.hint} sample={o.speak.sample} pinyin={pinyin} speech={speech} id={'sp-' + lesson + '-s'}>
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
          <Task title={<><Icon name="writing" /> 写一写 · Viết (từ 80 chữ)</>} work={<WriteBox key={lesson} lesson={lesson} />} hint={o.write.hint} sample={o.write.sample} pinyin={pinyin} speech={speech} id={'sp-' + lesson + '-w'}>
            <div className="zh">{o.write.prompt.zh}</div>
            <div className="vi">{o.write.prompt.vi}</div>
            <div className="sp-title">Đề bài: 《{o.write.title}》</div>
          </Task>
        </>
      )}
    </div>
  );
}
