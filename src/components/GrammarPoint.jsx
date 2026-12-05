import Icon from './Icon.jsx';

const MARKS = [
  ['k', 'Đã nắm', 'correct'],
  ['r', 'Cần ôn', 'retry'],
];

// Everything about one grammar point: pattern, meaning, examples (with speech), notes and the
// known / needs-review marks.
export default function GrammarPoint({ point, mark, onMark, speech }) {
  const speaking = (id) => (speech.speakingId === id ? ' speaking' : '');
  return (
    <div className="detail-box">
      <div className="detail-title">{point.title}{point.v3 && <span className="badge-v3">3.0</span>}</div>
      <div className="gp-pattern">{point.pattern}</div>
      <div className="gp-meaning">{point.meaning}</div>
      <div className="wd-marks">
        {MARKS.map(([s, label, icon]) => (
          <button key={s} type="button" className={'mark-btn' + (mark === s ? ' active' : '')} data-s={s} onClick={() => onMark(s)}>
            <Icon name={icon} /> {label}
          </button>
        ))}
      </div>
      <div className="wd-label">Ví dụ</div>
      {point.examples.map(([zh, py, vi], i) => {
        const id = `gp-${point.id}-${i}`;
        return (
          <div key={i} className="wd-sentence">
            <div className="zh">
              {zh}{' '}
              {speech.supported && (
                <button type="button" className={'link-btn' + speaking(id)} aria-label="Nghe câu" onClick={() => speech.speak(zh, id)}>
                  <Icon name="audio" />
                </button>
              )}
            </div>
            <div className="gp-pinyin">{py}</div>
            <div className="vi">{vi}</div>
          </div>
        );
      })}
      {point.notes.length > 0 && (
        <div className="gp-notes">
          <div className="wd-label"><Icon name="warning" /> Lưu ý</div>
          <ul>
            {point.notes.map((n, i) => (
              <li key={i}>{n}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
