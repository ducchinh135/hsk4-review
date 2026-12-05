import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import Icon from './Icon.jsx';

// A bottom sheet (phones): backdrop click and Escape close it; focus moves in on open and back on close.
// `wide`: also used on large screens, where it shows as a centred panel.
export default function Sheet({ open, onClose, title, wide = false, children }) {
  const box = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const before = document.activeElement;
    box.current?.focus();
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      before?.focus?.();
    };
  }, [open, onClose]);
  if (!open) return null;
  // on <body>, so a transformed parent (a card's hover lift, an animation) cannot hold it in place
  return createPortal(
    <div className={'sheet-backdrop' + (wide ? ' wide' : '')} onClick={onClose}>
      <div className={'sheet' + (wide ? ' wide' : '')} role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} ref={box} onClick={(e) => e.stopPropagation()}>
        <div className="sheet-grip" aria-hidden="true" />
        <div className="sheet-title">
          {title}
          {wide && (
            <button type="button" className="icon-btn sheet-close" aria-label="Đóng" onClick={onClose}>
              <Icon name="close" />
            </button>
          )}
        </div>
        {children}
      </div>
    </div>,
    document.body
  );
}

// A sheet is open: a page's own keys (flip, answer 1–4, next) wait until it closes.
export const sheetOpen = () => typeof document !== 'undefined' && !!document.querySelector('.sheet-backdrop');
