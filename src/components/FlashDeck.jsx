import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { cardSides } from '../deck.js';
import { hanViet } from '../hanviet.js';
import { shuffle } from '../lessons.js';
import { store } from '../store.js';
import Icon from './Icon.jsx';
import { sheetOpen } from './Sheet.jsx';
import WordSheet from './WordSheet.jsx';

const PREFS_KEY = 'hsk4_deck';
const AUTO_STEP = 3000; // ms a side stays up in "Tự động"

function loadPrefs() {
  try {
    const p = JSON.parse(store.getItem(PREFS_KEY) || '{}');
    return { dir: p.dir === 'vi' ? 'vi' : 'zh', show: p.show === 'example' ? 'example' : 'word' };
  } catch {
    return { dir: 'zh', show: 'word' };
  }
}

// The lesson's words as flip cards: front / back, previous / next, switch the side shown first (ZH ↔ VI),
// the word or its example sentence, shuffle, and "Tự động" (flips and moves on by itself). Space flips,
// ← → move. Each card can be marked "Cần ôn" / "Đã thuộc" (the same marks as everywhere else).
export default function FlashDeck({ words, speech, marks }) {
  const [prefs, setPrefs] = useState(loadPrefs);
  const [mixed, setMixed] = useState(false);
  const [seed, setSeed] = useState(0);
  const [pos, setPos] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [auto, setAuto] = useState(false);
  const [detail, setDetail] = useState(null); // hanzi shown in the word sheet
  const deckRef = useRef(null);
  // speech changes on every word read (its speakingId); a ref keeps the timers below from restarting
  const speechRef = useRef(speech);
  speechRef.current = speech;

  const order = useMemo(() => (mixed ? shuffle(words) : words), [words, mixed, seed]); // eslint-disable-line react-hooks/exhaustive-deps
  const n = order.length;
  const w = order[Math.min(pos, n - 1)];
  const sides = w ? cardSides(w, prefs.dir, prefs.show) : null;

  const setPref = (k, v) => {
    const next = { ...prefs, [k]: v };
    setPrefs(next);
    setFlipped(false);
    try {
      store.setItem(PREFS_KEY, JSON.stringify(next));
    } catch {
      /* ignore */
    }
  };
  const go = useCallback(
    (d) => {
      speechRef.current.cancel();
      setFlipped(false);
      setPos((p) => (p + d + n) % n);
    },
    [n]
  );
  const say = useCallback(() => {
    if (!w) return;
    speech.speak(sides.example ? w[3] : w[0], 'deck');
  }, [w, sides, speech]);

  // the Chinese side is read when it comes up, if the user turned on auto-read (always in "Tự động")
  const zhUp = sides && (prefs.dir === 'zh') !== flipped;
  useEffect(() => {
    if (zhUp && (auto || speech.auto)) say();
    // once per side shown
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pos, flipped, order, prefs.dir, prefs.show]);

  // "Tự động": front, then back, then the next card; stops after the last one
  useEffect(() => {
    if (!auto || !n) return undefined;
    const t = setTimeout(() => {
      if (!flipped) setFlipped(true);
      else if (pos + 1 < n) go(1);
      else setAuto(false);
    }, AUTO_STEP);
    return () => clearTimeout(t);
  }, [auto, flipped, pos, n, go]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.target.closest('input,select,textarea,[contenteditable]') || e.metaKey || e.ctrlKey || e.altKey || sheetOpen()) return;
      if (!deckRef.current || !deckRef.current.isConnected) return;
      if (e.key === ' ') setFlipped((f) => !f);
      else if (e.key === 'ArrowRight') go(1);
      else if (e.key === 'ArrowLeft') go(-1);
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [go]);

  if (!n) return null;
  const face = flipped ? sides.back : sides.front;
  const mark = marks.getMark(w[0]);

  return (
    <section className="deck" ref={deckRef} aria-label="Thẻ từ">
      <div className="deck-tools">
        <Seg label="Mặt trước" value={prefs.dir} onChange={(v) => setPref('dir', v)} options={[['zh', 'Chữ Hán'], ['vi', 'Nghĩa Việt']]} />
        <Seg label="Thẻ hiện" value={prefs.show} onChange={(v) => setPref('show', v)} options={[['word', 'Từ'], ['example', 'Câu ví dụ']]} />
        <button
          type="button"
          className={'chip' + (mixed ? ' active' : '')}
          aria-pressed={mixed}
          onClick={() => {
            setMixed(!mixed);
            setSeed((x) => x + 1);
            setPos(0);
            setFlipped(false);
          }}
        >
          <Icon name="shuffle" /> Xáo trộn
        </button>
        <button type="button" className={'chip' + (auto ? ' active' : '')} aria-pressed={auto} onClick={() => setAuto(!auto)}>
          <Icon name={auto ? 'pause' : 'play'} /> Tự động
        </button>
      </div>

      <div
        className={'deck-card' + (flipped ? ' back' : '') + (sides.example ? ' example' : '')}
        role="button"
        tabIndex={0}
        aria-label={flipped ? 'Mặt sau, bấm để lật lại' : 'Mặt trước, bấm để lật'}
        onClick={() => setFlipped((f) => !f)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') setFlipped((f) => !f);
        }}
      >
        <span className="deck-side">{flipped ? 'Mặt sau' : 'Mặt trước'}</span>
        {speech.supported && (
          <button
            type="button"
            className={'speak-btn mini deck-speak' + (speech.speakingId === 'deck' ? ' speaking' : '')}
            aria-label="Nghe"
            onClick={(e) => {
              e.stopPropagation();
              say();
            }}
          >
            <Icon name="audio" />
          </button>
        )}
        <div className={'deck-big' + (face.han ? ' han' : '')}>{face.big}</div>
        {face.small && <div className="deck-small">{face.small}</div>}
        {flipped && !sides.example && hanViet(w[0]) && <div className="deck-hv hv">{hanViet(w[0])}</div>}
        {!flipped && <div className="deck-hint">Bấm thẻ hoặc Space để lật</div>}
      </div>

      <div className="deck-nav">
        <button type="button" className="icon-btn" aria-label="Thẻ trước" onClick={() => go(-1)}>
          <Icon name="back" />
        </button>
        <b className="deck-count">
          {pos + 1} / {n}
        </b>
        <button type="button" className="icon-btn" aria-label="Thẻ sau" onClick={() => go(1)}>
          <Icon name="forward" />
        </button>
        <span className="deck-marks">
          <button type="button" className={'chip' + (mark === 'r' ? ' active' : '')} aria-pressed={mark === 'r'} onClick={() => marks.toggleMark(w[0], 'r')}>
            <span className="dot dot-r" aria-hidden="true" /> Cần ôn
          </button>
          <button type="button" className={'chip' + (mark === 'k' ? ' active' : '')} aria-pressed={mark === 'k'} onClick={() => marks.toggleMark(w[0], 'k')}>
            <span className="dot dot-k" aria-hidden="true" /> Đã thuộc
          </button>
          <button
            type="button"
            className="chip deck-detail"
            onClick={() => {
              setAuto(false);
              speechRef.current.cancel();
              setDetail(w[0]);
            }}
          >
            <Icon name="detail" /> Chi tiết · Cách viết
          </button>
        </span>
      </div>
      <WordSheet hanzi={detail} onClose={() => setDetail(null)} />
      <div className="bar deck-bar" aria-hidden="true">
        <i style={{ width: ((pos + 1) / n) * 100 + '%' }} />
      </div>
    </section>
  );
}

// A labelled choice of one option, drawn as one joined bar ("Mặt trước: [Chữ Hán | Nghĩa Việt]").
function Seg({ label, value, options, onChange }) {
  return (
    <div className="deck-opt">
      <span className="deck-opt-label">{label}</span>
      <div className="deck-seg" role="radiogroup" aria-label={label}>
        {options.map(([v, text]) => (
          <button key={v} type="button" role="radio" aria-checked={value === v} className={value === v ? 'on' : ''} onClick={() => onChange(v)}>
            {value === v && <Icon name="check" />} {text}
          </button>
        ))}
      </div>
    </div>
  );
}
