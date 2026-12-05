import Icon from './Icon.jsx';

const MARKS = [
  ['k', 'Đã nắm', 'correct'],
  ['r', 'Cần ôn', 'retry'],
];

// The sentence with every occurrence of `word` in bold.
function highlight(zh, word) {
  return zh.split(word).flatMap((s, i) => (i ? [<b key={i}>{word}</b>, s] : [s]));
}

// Everything about one group of confusable words: what they share, the comparison table (one column
// per word), examples per word (with speech), the tip and the marks.
export default function ComparePair({ pair, mark, onMark, speech }) {
  const speakBtn = (text, id, label) =>
    speech.supported && (
      <button type="button" className={'link-btn' + (speech.speakingId === id ? ' speaking' : '')} aria-label={label} onClick={() => speech.speak(text, id)}>
        <Icon name="audio" />
      </button>
    );
  return (
    <div className="detail-box">
      <div className="detail-title han">
        {pair.words.map(([hz], i) => (i ? ' ⇄ ' : '') + hz)}
      </div>
          <div className="gp-meaning">{pair.common}</div>
          <div className="cp-table-wrap">
            <table className="cp-table" style={{ minWidth: Math.max(420, 110 * (pair.words.length + 1)) }}>
              <thead>
                <tr>
                  <th scope="col">Tiêu chí</th>
                  {pair.words.map(([hz, py], i) => (
                    <th key={i} scope="col">
                      <span className="cp-hz">{hz}</span> {speakBtn(hz, `cp-${pair.id}-${hz}`, 'Nghe ' + hz)}
                      <div className="gp-pinyin">{py}</div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {pair.rows.map(([label, ...cells], i) => (
                  <tr key={i}>
                    <th scope="row">{label}</th>
                    {cells.map((c, j) => (
                      <td key={j}>{c}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {pair.words.map(([hz], k) => (
            <div key={k} className="cp-examples">
              <div className="wd-label">Ví dụ với {hz}</div>
              {pair.examples.map(([zh, py, vi, w], i) =>
                w !== k ? null : (
                  <div key={i} className="wd-sentence">
                    <div className="zh">
                      {highlight(zh, hz)}
                      {speakBtn(zh, `cp-${pair.id}-ex${i}`, 'Nghe câu')}
                    </div>
                    <div className="gp-pinyin">{py}</div>
                    <div className="vi">{vi}</div>
                  </div>
                )
              )}
            </div>
          ))}
          <div className="cp-tip"><Icon name="hint" /> {pair.tip}</div>
          <div className="wd-marks">
            {MARKS.map(([s, label, icon]) => (
              <button key={s} type="button" className={'mark-btn' + (mark === s ? ' active' : '')} data-s={s} onClick={() => onMark(s)}>
                <Icon name={icon} /> {label}
              </button>
            ))}
          </div>
    </div>
  );
}
