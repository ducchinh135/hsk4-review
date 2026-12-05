import { useEffect, useRef, useState } from 'react';
import { navigate } from '../router.jsx';
import Icon from './Icon.jsx';

const isTyping = (el) => el && (el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName));

// The search box of the top bar: suggestions while typing (words first), Enter opens /search?q=, and the
// "/" key focuses it from anywhere outside a text field. The index loads on first use.
export default function SearchBox() {
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const [dict, setDict] = useState(null);
  const [active, setActive] = useState(-1);
  const box = useRef(null);
  const input = useRef(null);
  const loading = useRef(false);

  const load = () => {
    if (loading.current) return;
    loading.current = true;
    import('../dictionary.js')
      .then((m) => setDict({ index: m.getIndex(), searchAll: m.searchAll }))
      .catch(() => {
        loading.current = false;
      });
  };

  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey || isTyping(e.target)) return;
      e.preventDefault();
      load();
      input.current?.focus();
    };
    const onDown = (e) => {
      if (box.current && !box.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onDown);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onDown);
    };
  }, []);

  const res = dict && q.trim() ? dict.searchAll(dict.index, q, { limit: 6 }) : null;
  const items = [
    ...(res ? res.words.map((w) => ({ key: 'w' + w[0], to: '/word/' + encodeURIComponent(w[0]), word: w })) : []),
    ...(res ? res.points.slice(0, 3).map((p) => ({ key: 'g' + p.id, to: '/grammar#' + p.id, point: p })) : []),
  ];
  const all = q.trim() ? { key: 'all', to: '/search?q=' + encodeURIComponent(q.trim()), all: true } : null;
  const rows = all ? [...items, all] : items;

  const go = (to) => {
    setOpen(false);
    input.current?.blur();
    navigate(to);
  };
  const onKeyDown = (e) => {
    if (e.nativeEvent?.isComposing || e.keyCode === 229) return;
    if (e.key === 'Escape') {
      setOpen(false);
      input.current?.blur();
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      setOpen(true);
      const d = e.key === 'ArrowDown' ? 1 : -1;
      setActive((a) => (rows.length ? (a + d + rows.length + (a < 0 && d < 0 ? 1 : 0)) % rows.length : -1));
    } else if (e.key === 'Enter' && q.trim()) {
      e.preventDefault();
      go((rows[active] || all).to);
    }
  };

  return (
    <div className="searchbox" ref={box} role="search">
      <span className="searchbox-icon" aria-hidden="true"><Icon name="search" /></span>
      <input
        ref={input}
        type="search"
        className="searchbox-input"
        value={q}
        placeholder="Tra từ… (nhấn /)"
        aria-label="Tra từ"
        autoComplete="off"
        spellCheck="false"
        onFocus={() => {
          load();
          setOpen(true);
        }}
        onChange={(e) => {
          setQ(e.target.value);
          setActive(-1);
          setOpen(true);
        }}
        onKeyDown={onKeyDown}
      />
      {open && q.trim() && (
        <div className="searchbox-drop" role="listbox">
          {!dict && <div className="searchbox-empty">Đang tải…</div>}
          {dict && items.length === 0 && <div className="searchbox-empty">Không thấy từ nào khớp</div>}
          {rows.map((r, i) => (
            <button key={r.key} type="button" role="option" aria-selected={i === active} className={'searchbox-row' + (i === active ? ' active' : '')} onMouseEnter={() => setActive(i)} onClick={() => go(r.to)}>
              {r.word && (
                <>
                  <span className="han sb-hanzi">{r.word[0]}</span>
                  <span className="sb-py">{r.word[1]}</span>
                  <span className="sb-vi">{r.word[2]}</span>
                </>
              )}
              {r.point && (
                <>
                  <span className="sb-tag">Ngữ pháp</span>
                  <span className="han sb-hanzi small">{r.point.title}</span>
                </>
              )}
              {r.all && <span className="sb-all">Xem tất cả kết quả cho “{q.trim()}” →</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
