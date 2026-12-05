import { hanViet } from '../hanviet.js';
import { isV3 } from '../lessons.js';
import { Link } from '../router.jsx';
import Icon from './Icon.jsx';

const MARKS = [
  ['k', 'Đã thuộc', 'correct'],
  ['r', 'Cần ôn', 'retry'],
];

// Everything about one word: pinyin, meaning, marks, phrases and example sentences.
export default function WordDetail({ word, mark, onMark, speech, pageLink = false }) {
  const [hanzi, pinyin, meaning, zh, vi, phrases = [], extraSentences = []] = word;
  const id = 'wd-' + hanzi;
  const speaking = (x) => (speech.speakingId === x ? ' speaking' : '');
  const sentences = [[zh, vi], ...extraSentences].filter(([s]) => s);
  return (
    <div className="word-detail-box">
      <div className="wd-head">
        <div className="wd-hanzi">{hanzi}</div>
        {isV3(hanzi) && <span className="badge-v3">3.0</span>}
        {speech.supported && (
          <button type="button" className={'speak-btn mini' + speaking(id)} aria-label={'Nghe ' + hanzi} onClick={() => speech.speak(hanzi, id)}>
            <Icon name="audio" />
          </button>
        )}
      </div>
      <div className="wd-pinyin">
        {pinyin}
        {hanViet(hanzi) && <span className="hv">{hanViet(hanzi)}</span>}
      </div>
      <div className="wd-meaning">{meaning}</div>
      {pageLink && <Link to={'/word/' + encodeURIComponent(hanzi)} className="link-btn">Mở trang từ →</Link>}
      <div className="wd-marks">
        {MARKS.map(([s, label, icon]) => (
          <button key={s} type="button" className={'mark-btn' + (mark === s ? ' active' : '')} data-s={s} onClick={() => onMark(s)}>
            <Icon name={icon} /> {label}
          </button>
        ))}
      </div>
      {phrases.length > 0 && (
        <>
          <div className="wd-label">Cụm từ</div>
          <div className="word-phrases">
            {phrases.map(([ph, py, m], i) => (
              <button key={ph} type="button" className={'phrase-chip' + speaking(id + 'p' + i)} onClick={() => speech.supported && speech.speak(ph, id + 'p' + i)}>
                <b>{ph}</b> ({py}) — {m}
              </button>
            ))}
          </div>
        </>
      )}
      {sentences.length > 0 && <div className="wd-label">Ví dụ</div>}
      {sentences.map(([sZh, sVi], i) => (
        <div key={i} className="wd-sentence">
          <div className="zh">
            {sZh}{' '}
            {speech.supported && (
              <button type="button" className={'link-btn' + speaking(id + 's' + i)} aria-label="Nghe câu" onClick={() => speech.speak(sZh, id + 's' + i)}>
                <Icon name="audio" />
              </button>
            )}
          </div>
          <div className="vi">{sVi}</div>
        </div>
      ))}
    </div>
  );
}
