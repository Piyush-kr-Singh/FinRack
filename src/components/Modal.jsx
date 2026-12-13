import React, { useEffect, useRef } from 'react';
import { Icon } from './Icon';

export function Modal({ title, sub = '', wide = false, onClose, foot, children }) {
  const modalRef = useRef(null);

  useEffect(() => {
    const onKeyDown = e => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    const first = modalRef.current?.querySelector(
      'input:not([type=hidden]):not([disabled]),select,textarea'
    );
    const timer = first ? setTimeout(() => first.focus(), 30) : null;
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      if (timer) clearTimeout(timer);
    };
  }, [onClose]);

  const wideClass = wide === 'x' ? 'wide xwide' : wide ? 'wide' : '';

  return (
    <div id="modal-root">
      <div
        className="modal-backdrop"
        onMouseDown={e => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <div
          ref={modalRef}
          className={`modal ${wideClass}`.trim()}
          role="dialog"
          aria-modal="true"
          aria-labelledby="m-title"
        >
          <div className="modal-head">
            <div>
              <h3 id="m-title">{title}</h3>
              {sub ? <p>{sub}</p> : null}
            </div>
            <button
              className="icon-btn plain sm"
              type="button"
              onClick={onClose}
              aria-label="Close"
            >
              <Icon name="x" />
            </button>
          </div>
          <div className="modal-body">{children}</div>
          {foot ? <div className="modal-foot">{foot}</div> : null}
        </div>
      </div>
    </div>
  );
}
