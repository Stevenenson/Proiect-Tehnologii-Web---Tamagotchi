// Accessible dialog: traps Tab inside, closes on Escape (when allowed) and returns focus to whatever opened it.
import { useEffect, useId, useRef } from 'react';

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export default function Modal({ title, onClose, canClose = true, className = '', as: Tag = 'div', children, ...rest }) {
  const ref = useRef(null);
  const titleId = useId();
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  const canCloseRef = useRef(canClose);
  canCloseRef.current = canClose;

  useEffect(() => {
    const opener = document.activeElement;
    const box = ref.current;
    // Focus the first field (or the first control) unless something inside already has focus.
    if (!box.contains(document.activeElement)) {
      (box.querySelector('[autofocus], input, select, textarea') || box.querySelector(FOCUSABLE) || box).focus();
    }
    const onKey = (e) => {
      if (e.key === 'Escape' && canCloseRef.current) {
        e.stopPropagation();
        closeRef.current();
        return;
      }
      if (e.key !== 'Tab') return;
      const items = [...box.querySelectorAll(FOCUSABLE)].filter((el) => el.offsetParent !== null);
      if (items.length === 0) { e.preventDefault(); return; }
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
      if (opener && typeof opener.focus === 'function' && document.contains(opener)) opener.focus();
    };
  }, []);

  return (
    <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget && canClose) onClose(); }}>
      <Tag ref={ref} className={`modal card ${className}`} role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1} {...rest}>
        <h2 id={titleId} className="modal-title">{title}</h2>
        {children}
      </Tag>
    </div>
  );
}
