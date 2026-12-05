import { useEffect, useMemo, useRef, useState } from 'react';
import ComparePair from '../components/ComparePair.jsx';
import LetterTabs from '../components/LetterTabs.jsx';
import Sheet from '../components/Sheet.jsx';
import { useApp } from '../context/AppContext.jsx';
import { useMedia } from '../hooks/useMedia.js';
import {
  COMPARE_FILTERS,
  LETTERS,
  PAIR_BY_ID,
  compareKey,
  countPairs,
  filterPairs,
  loadCompareFilter,
  loadCompareLetter,
  pairIdFromHash,
  pairsOfLetter,
  reviewPairs,
  saveCompareFilter,
  saveCompareLetter,
  searchPairs,
} from '../compare.js';
import { Link } from '../router.jsx';
import Icon from '../components/Icon.jsx';

// Icons shown before the review and learned filter names.
const FILTER_ICON = { r: 'retry', k: 'correct' };

// The confusable-word groups of the chosen letter, filtered by mark, or the search results over every
// group, as a list; the picked group shows beside it (a bottom sheet on phones). A /compare#<id> link
// (from a practice run) switches to that group's letter and opens it even if the filter hides it.
export default function ComparePage() {
  const { marks, speech, viewVersion } = useApp();
  const { getMark, toggleMark, markRef } = marks;
  const [initial] = useState(() => pairIdFromHash(window.location.hash));
  const [filter, setFilter] = useState(loadCompareFilter);
  const [query, setQuery] = useState('');
  const [target, setTarget] = useState(initial);
  const [letter, setLetter] = useState(() => (initial ? PAIR_BY_ID[initial].letter : loadCompareLetter()));
  const [picked, setPicked] = useState(initial);
  const wide = useMedia('(min-width: 1024px)');
  const scrolled = useRef(false);

  useEffect(() => {
    if (letter) saveCompareLetter(letter);
  }, [letter]);
  // navigate() has already scrolled to the top, so scroll once the target card is rendered.
  useEffect(() => {
    if (!target || scrolled.current) return;
    scrolled.current = true;
    document.getElementById(target)?.scrollIntoView({ block: 'start' });
  }, [target]);

  const all = useMemo(() => pairsOfLetter(letter), [letter]);
  // Rebuilt when the letter, filter or account data changes, not on every mark, so a card does not
  // vanish right after you mark it.
  const { points: pairs, fellBack } = useMemo(() => {
    const m = markRef.current;
    const res = filterPairs(all, filter, (k) => (m[k] && m[k].s) || '');
    if (target && !res.points.some((p) => p.id === target) && all.some((p) => p.id === target)) {
      return { points: all.filter((p) => p.id === target || res.points.includes(p)), fellBack: res.fellBack };
    }
    return res;
    // marks are read on purpose only when the view is rebuilt
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [all, filter, target, viewVersion]);

  const searching = query.trim() !== '';
  const results = useMemo(() => (searching ? searchPairs(query) : []), [searching, query]);

  const counts = countPairs(all, getMark);
  const n = { all: counts.n, new: counts.fresh, r: counts.r, k: counts.k };
  const reviewCount = reviewPairs(getMark).length;

  const pickFilter = (f) => {
    setFilter(f);
    saveCompareFilter(f);
    setTarget(null);
  };
  const pickLetter = (l) => {
    setTarget(null);
    setQuery('');
    setPicked(null);
    setLetter(l);
  };
  const list = searching ? results : pairs;
  const current = PAIR_BY_ID[picked] && list.some((p) => p.id === picked) ? PAIR_BY_ID[picked] : wide ? list[0] : null;
  const detail = current && <ComparePair pair={current} mark={getMark(compareKey(current.id))} onMark={(s) => toggleMark(compareKey(current.id), s)} speech={speech} />;
  const card = (p) => {
    const m = getMark(compareKey(p.id));
    const sel = current && current.id === p.id;
    return (
      <button key={p.id} id={p.id} type="button" className={'item-card' + (sel ? ' selected' : '')} aria-pressed={!!sel} onClick={() => setPicked(p.id)}>
        <span className={'dot' + (m ? ' dot-' + m : '')} aria-label={m === 'k' ? 'Đã nắm' : m === 'r' ? 'Cần ôn' : 'Chưa học'} />
        <span className="item-text">
          <span className="item-title han">{p.words.map(([hz]) => hz).join(' ⇄ ')}</span>
          <span className="item-sub">{p.words.map(([, py]) => py).join(' · ')}</span>
        </span>
        <span className="item-code">{searching ? `${p.letter} · ${p.id}` : p.id}</span>
      </button>
    );
  };

  return (
    <div className="list-page">
      <div className="list-toolbar">
        <label className="search-box">
          <Icon name="search" />
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Tìm trên cả 125 nhóm: 刚才, gangcai…" aria-label="Tìm nhóm từ" />
        </label>
      </div>
      {LETTERS.length > 0 && !searching && <LetterTabs letter={letter} getMark={getMark} onSelect={pickLetter} />}
      {searching ? (
        <div className="filter-note list-note">{results.length ? `${results.length} nhóm khớp “${query.trim()}” trên mọi chữ cái` : 'Không tìm thấy nhóm nào.'}</div>
      ) : (
        all.length > 0 && (
          <div className="list-filters">
            <div className="filter-chips" role="group" aria-label="Lọc nhóm từ theo trạng thái">
              {COMPARE_FILTERS.map(([f, label]) => (
                <button key={f} type="button" className={'chip' + (f === filter ? ' active' : '')} onClick={() => pickFilter(f)}>
                  {FILTER_ICON[f] && <><Icon name={FILTER_ICON[f]} />{' '}</>}
                  {label}
                  <span className="n">{n[f]}</span>
                </button>
              ))}
            </div>
            <div className="list-actions">
              {reviewCount > 0 && (
                <Link to="/compare/review" className="btn secondary small">
                  <Icon name="retry" /> Ôn nhóm cần ôn ({reviewCount})
                </Link>
              )}
              <Link to="/compare/practice" className="btn small">
                <Icon name="pencil" /> Luyện tập chữ {letter}
              </Link>
            </div>
          </div>
        )
      )}
      {!searching && fellBack && <div className="audio-note filter-note">Chưa có nhóm nào ở mục này nên đang hiện cả chữ.</div>}
      {!searching && all.length === 0 ? (
        <div className="empty-note">Nội dung đang được soạn.</div>
      ) : (
        <div className="split wide-side">
          <div className="split-main">
            <div className="item-list">{list.map(card)}</div>
            {!searching && (
              <div className="list-foot">
                Đã nắm {counts.k}/{counts.n} nhóm từ của chữ {letter}
              </div>
            )}
          </div>
          {wide && <aside className="split-side card">{detail || <div className="muted">Chọn một nhóm từ để xem chi tiết.</div>}</aside>}
        </div>
      )}
      {!wide && (
        <Sheet open={!!picked && !!current} onClose={() => setPicked(null)} title="Từ dễ nhầm">
          {detail}
        </Sheet>
      )}
    </div>
  );
}
