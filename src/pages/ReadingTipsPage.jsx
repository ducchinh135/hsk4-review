import { useApp } from '../context/AppContext.jsx';
import { partById, tipAudioUrl, typeCount } from '../reading.js';
import { Link } from '../router.jsx';
import Icon from '../components/Icon.jsx';

// How to do a part of the reading section: the format, the traps and a tip for each type.
export default function ReadingTipsPage({ part: partId }) {
  const { speech } = useApp();
  const part = partById(partId);
  const counts = typeCount(part);
  const { intro, sections } = part.tips;

  const speakBtn = (text, i, k) => {
    const id = `rt-${i}-${k}`;
    return (
      <button type="button" className={'speak-btn mini' + (speech.speakingId === id ? ' speaking' : '')} aria-label="Nghe câu" onClick={() => speech.play(tipAudioUrl(part.id, i, k), id, text)}>
        <Icon name="audio" />
      </button>
    );
  };

  return (
    <div className="panel">
      <div className="exercise-top">
        <Link to={'/reading/' + part.id} className="link-btn">
          ← Part {part.id.slice(1)}
        </Link>
        <span className="exercise-summary">Mẹo làm bài · {part.name}</span>
      </div>
      <div className="fillblank-box lp-tip rd-tip">
        {intro && <p className="gp-meaning">{intro}</p>}
        {sections.map((s, i) => (
          <section key={i} className="lp-tip-section">
            <h3>{s.title}</h3>
            <p className="gp-meaning">{s.body}</p>
            {s.examples.map(([zh, py, vi], k) => (
              <div key={k} className="word-sentence-item">
                <div className="zh">
                  {zh} {speakBtn(zh, i, k)}
                </div>
                <div className="gp-pinyin">{py}</div>
                <div className="vi">{vi}</div>
              </div>
            ))}
          </section>
        ))}
        <h3>Mẹo cho từng dạng</h3>
        {part.types.map((t) => (
          <section key={t.id} className="lp-tip-section">
            <h3>
              <Icon name={t.icon} /> {t.name}
            </h3>
            <p className="gp-meaning">{t.tip}</p>
            {counts[t.id] > 0 && (
              <Link to={`/reading/${part.id}/practice/${t.id}`} className="btn">
                Luyện dạng này →
              </Link>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}
