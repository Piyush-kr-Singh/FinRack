import React from 'react';
import { AVATAR_COLORS, MARKETS } from '../utils/constants';
import { cls, pct } from '../utils/format';

export function Icon({ name, cls: extra = '' }) {
  const paths = {
    dashboard: (
      <>
        <rect x="3" y="3" width="7" height="9" rx="1.6" />
        <rect x="14" y="3" width="7" height="5" rx="1.6" />
        <rect x="14" y="12" width="7" height="9" rx="1.6" />
        <rect x="3" y="16" width="7" height="5" rx="1.6" />
      </>
    ),
    layers: (
      <>
        <path d="M12 2 2 7l10 5 10-5-10-5Z" />
        <path d="m2 17 10 5 10-5" />
        <path d="m2 12 10 5 10-5" />
      </>
    ),
    settings: (
      <path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6" />
    ),
    plus: <path d="M12 5v14M5 12h14" />,
    edit: (
      <>
        <path d="M12 20h9" />
        <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
      </>
    ),
    trash: (
      <path d="M3 6h18M8 6V4h8v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6M10 11v6M14 11v6" />
    ),
    sun: (
      <>
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
      </>
    ),
    moon: <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79Z" />,
    lock: (
      <>
        <rect x="4" y="11" width="16" height="10" rx="2" />
        <path d="M8 11V7a4 4 0 0 1 8 0v4" />
      </>
    ),
    unlock: (
      <>
        <rect x="4" y="11" width="16" height="10" rx="2" />
        <path d="M8 11V7a4 4 0 0 1 7.75-1.4" />
      </>
    ),
    menu: <path d="M4 6h16M4 12h16M4 18h16" />,
    x: <path d="M18 6 6 18M6 6l12 12" />,
    download: <path d="M12 3v12m0 0-4-4m4 4 4-4M4 21h16" />,
    upload: <path d="M12 15V3m0 0-4 4m4-4 4 4M4 21h16" />,
    wallet: (
      <>
        <path d="M19 7V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-3" />
        <path d="M21 9h-5a3 3 0 0 0 0 6h5V9Z" />
      </>
    ),
    swap: <path d="M16 3h5v5M21 3l-7 7M8 21H3v-5M3 21l7-7" />,
    chevron: <path d="m9 18 6-6-6-6" />,
    back: <path d="m15 18-6-6 6-6" />,
    shield: <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />,
    info: (
      <>
        <circle cx="12" cy="12" r="10" />
        <path d="M12 16v-4M12 8h.01" />
      </>
    ),
    trend: (
      <>
        <path d="m3 17 6-6 4 4 8-8" />
        <path d="M14 7h7v7" />
      </>
    ),
    globe: (
      <>
        <circle cx="12" cy="12" r="10" />
        <path d="M2 12h20M12 2a15 15 0 0 1 0 20M12 2a15 15 0 0 0 0 20" />
      </>
    ),
    user: (
      <>
        <circle cx="12" cy="8" r="4" />
        <path d="M4 21a8 8 0 0 1 16 0" />
      </>
    ),
    refresh: (
      <>
        <path d="M21 12a9 9 0 1 1-2.64-6.36L21 8" />
        <path d="M21 3v5h-5" />
      </>
    ),
    history: (
      <>
        <path d="M3 12a9 9 0 1 0 2.64-6.36L3 8" />
        <path d="M3 3v5h5" />
        <path d="M12 7v5l3 2" />
      </>
    ),
    alert: (
      <>
        <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z" />
        <path d="M12 9v4M12 17h.01" />
      </>
    ),
    eye: (
      <>
        <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
        <circle cx="12" cy="12" r="3" />
      </>
    ),
    smartphone: (
      <>
        <rect x="6" y="2" width="12" height="20" rx="2.5" />
        <path d="M12 18h.01" />
      </>
    ),
  };

  return (
    <svg className={extra ? `i ${extra}` : 'i'} viewBox="0 0 24 24" aria-hidden="true">
      {paths[name] || null}
    </svg>
  );
}

export function Logo() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect x="4" y="13" width="3.6" height="7" rx="1" fill="#fff" />
      <rect x="10.2" y="8.5" width="3.6" height="11.5" rx="1" fill="#fff" opacity=".9" />
      <rect x="16.4" y="4" width="3.6" height="16" rx="1" fill="#fff" opacity=".8" />
    </svg>
  );
}

export function Pill({ p, has = true }) {
  if (!has) return <span className="pill flat">—</span>;
  const c = cls(p);
  return (
    <span className={`pill ${c}`}>
      {c === 'gain' ? '▲' : c === 'loss' ? '▼' : ''} {pct(p)}
    </span>
  );
}

export function MarketBadge({ market }) {
  return <span className={`badge ${market.toLowerCase()}`}>{MARKETS[market].short}</span>;
}

export function Avatar({ profile, size = 34 }) {
  const initial = (profile?.name || '?').trim().charAt(0).toUpperCase() || '?';
  return (
    <span
      className="avatar"
      style={{
        background: profile?.color || AVATAR_COLORS[0],
        width: `${size}px`,
        height: `${size}px`,
      }}
    >
      {initial}
    </span>
  );
}
