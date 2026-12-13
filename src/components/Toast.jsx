import React from 'react';

export function ToastContainer({ toasts }) {
  return (
    <div id="toast-root" aria-live="polite">
      {toasts.map(t => (
        <div
          key={t.id}
          className={`toast ${t.type}`}
          style={t.fading ? { transition: 'opacity .3s', opacity: 0 } : undefined}
        >
          <span className="d"></span>
          <span>{t.msg}</span>
        </div>
      ))}
    </div>
  );
}
