import { useEffect, useRef, useState } from 'react';
import { strokeChars } from '../hanviet.js';
import Icon from './Icon.jsx';

const SIZE = 132;
const css = (name, fallback) => getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;

// Stroke order of each character of a word (hanzi-writer, loaded only when this shows up; the stroke data comes
// from its CDN). "Xem cách viết" plays the strokes one after another, "Tập viết" lets the learner trace them.
export default function StrokeOrder({ word }) {
  const chars = strokeChars(word);
  const [pick, setPick] = useState(0);
  const [mode, setMode] = useState('idle'); // idle | play | quiz | done
  const [state, setState] = useState('loading'); // loading | ready | error
  const [miss, setMiss] = useState(0);
  const boxRef = useRef(null);
  const writerRef = useRef(null);
  const char = chars[Math.min(pick, chars.length - 1)];

  useEffect(() => {
    if (!char || !boxRef.current) return undefined;
    let gone = false;
    setState('loading');
    setMode('idle');
    setMiss(0);
    boxRef.current.innerHTML = '';
    import('hanzi-writer').then(({ default: HanziWriter }) => {
      if (gone) return;
      writerRef.current = HanziWriter.create(boxRef.current, char, {
        width: SIZE,
        height: SIZE,
        padding: 8,
        showOutline: true,
        strokeColor: css('--ink', '#2B2B2B'),
        radicalColor: css('--accent', '#BB3A30'),
        outlineColor: css('--ink-300', '#CDBBA6'),
        drawingColor: css('--accent', '#BB3A30'),
        highlightColor: css('--gold', '#F0B85D'),
        strokeAnimationSpeed: 1.2,
        delayBetweenStrokes: 220,
        onLoadCharDataSuccess: () => !gone && setState('ready'),
        onLoadCharDataError: () => !gone && setState('error'),
      });
    }, () => !gone && setState('error'));
    return () => {
      gone = true;
      writerRef.current = null;
    };
  }, [char]);

  if (!chars.length) return null;
  const w = writerRef.current;
  const play = () => {
    if (!w) return;
    setMode('play');
    w.showCharacter();
    w.animateCharacter({ onComplete: () => setMode('idle') });
  };
  const quiz = () => {
    if (!w) return;
    setMode('quiz');
    setMiss(0);
    w.quiz({
      showHintAfterMisses: 2,
      onMistake: () => setMiss((m) => m + 1),
      onComplete: ({ totalMistakes }) => {
        setMiss(totalMistakes);
        setMode('done');
      },
    });
  };

  return (
    <section className="card stroke" aria-label="Thứ tự nét">
      <h2 className="stroke-title">
        <Icon name="pencil" /> Cách viết
      </h2>
      {chars.length > 1 && (
        <div className="stroke-chars" role="tablist" aria-label="Chọn chữ">
          {chars.map((c, i) => (
            <button key={c + i} type="button" role="tab" aria-selected={i === pick} className={'stroke-char' + (i === pick ? ' on' : '')} onClick={() => setPick(i)}>
              {c}
            </button>
          ))}
        </div>
      )}
      <div className="stroke-body">
        <div className={'stroke-box' + (mode === 'quiz' ? ' quiz' : '')} ref={boxRef} />
        <div className="stroke-side">
          {state === 'error' ? (
            <p className="muted">Không tải được nét chữ (cần mạng).</p>
          ) : (
            <>
              <div className="stroke-btns">
                <button type="button" className="btn small" disabled={state !== 'ready'} onClick={play}>
                  <Icon name="play" /> Xem cách viết
                </button>
                <button type="button" className="btn secondary small" disabled={state !== 'ready'} onClick={quiz}>
                  <Icon name="pencil" /> Tập viết
                </button>
              </div>
              <p className="stroke-hint">
                {state === 'loading'
                  ? 'Đang tải nét chữ…'
                  : mode === 'quiz'
                    ? `Vẽ từng nét theo đúng thứ tự vào ô bên cạnh. Sai 2 lần sẽ có gợi ý.${miss ? ` Sai ${miss} lần.` : ''}`
                    : mode === 'done'
                      ? miss === 0
                        ? 'Viết đúng hết, không sai nét nào!'
                        : `Xong! Sai ${miss} lần, thử lại cho nhớ nhé.`
                      : 'Nét màu đỏ là bộ thủ.'}
              </p>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
