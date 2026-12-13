import React from 'react';
import { MARKETS, TYPES } from '../utils/constants';
import { curOf } from '../utils/format';
import { Icon } from './Icon';

export function Topbar({
  view,
  sections,
  baseCur,
  todayFx,
  todayFxSrc,
  isDark,
  onOpenSidebar,
  onSetBase,
  onToggleTheme,
}) {
  let t = 'Dashboard';
  let sub = '';
  const d = new Date().toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  if (view === 'dashboard') {
    t = 'Dashboard';
    sub = d;
  } else if (view === 'aggregation') {
    t = 'Aggregation';
    sub = 'Every combination of market, asset class and cash';
  } else if (view === 'history') {
    t = 'History';
    sub = 'Monthly records, growth and comparisons';
  } else if (view === 'settings') {
    t = 'Settings';
    sub = 'Profile, security, sections and backups';
  } else {
    const s = sections.find(x => 'section:' + x.id === view);
    if (s) {
      t = s.name;
      sub = `${MARKETS[s.market].label} · ${TYPES[s.type].label} · ${curOf(s)}`;
    }
  }

  return (
    <header className="topbar" id="topbar">
      <button
        type="button"
        className="icon-btn"
        id="menuBtn"
        onClick={onOpenSidebar}
        aria-label="Menu"
      >
        <Icon name="menu" />
      </button>
      <div className="title">
        <h1>{t}</h1>
        <p>{sub}</p>
      </div>
      <div className="tools">
        <span
          className="fx-chip"
          title={
            todayFx
              ? `USD→INR today${todayFxSrc && todayFxSrc !== 'cache' ? ' · ' + todayFxSrc : ''}`
              : 'Live rate unavailable'
          }
        >
          <span className={`live ${todayFxSrc ? '' : 'off'}`} />
          <span className="lbl">USD/INR</span>
          <b>{todayFx ? '₹' + todayFx.toFixed(2) : '—'}</b>
        </span>
        <div className="seg" role="group" aria-label="Reporting currency">
          <button
            type="button"
            className={baseCur === 'INR' ? 'on' : ''}
            onClick={() => onSetBase('INR')}
          >
            ₹ INR
          </button>
          <button
            type="button"
            className={baseCur === 'USD' ? 'on' : ''}
            onClick={() => onSetBase('USD')}
          >
            $ USD
          </button>
        </div>
        <button
          type="button"
          className="icon-btn"
          onClick={onToggleTheme}
          aria-label="Toggle theme"
          title="Toggle theme"
        >
          <Icon name={isDark ? 'sun' : 'moon'} />
        </button>
      </div>
    </header>
  );
}
