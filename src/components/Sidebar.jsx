import React from 'react';
import { MARKETS } from '../utils/constants';
import { secColor } from '../utils/format';
import { Avatar, Icon, Logo } from './Icon';

export function Sidebar({
  open,
  view,
  sections,
  profileMeta,
  showInstall,
  onNav,
  onAddSection,
  onInstallApp,
  onLockOrSignOut,
}) {
  const navItem = (targetView, iconEl, label, extra = null) => (
    <a
      key={targetView}
      className={`nav-item ${view === targetView ? 'active' : ''}`}
      onClick={e => {
        e.preventDefault();
        onNav(targetView);
      }}
      href={`#${targetView}`}
    >
      {iconEl}
      <span className="label">{label}</span>
      {extra}
    </a>
  );

  return (
    <aside className={`sidebar ${open ? 'open' : ''}`} id="sidebar">
      <div className="brand">
        <div className="logo">
          <Logo />
        </div>
        <div>
          <div className="brand-name">FinRack</div>
          <div className="brand-sub">Private wealth tracker</div>
        </div>
      </div>
      <nav className="nav">
        <div className="nav-label">Overview</div>
        {navItem('dashboard', <Icon name="dashboard" />, 'Dashboard')}
        {navItem('aggregation', <Icon name="layers" />, 'Aggregation')}
        {navItem('history', <Icon name="history" />, 'History')}
        <div className="nav-label">
          Portfolios{' '}
          <button
            type="button"
            onClick={onAddSection}
            title="Add section"
            aria-label="Add section"
          >
            <Icon name="plus" cls="sm" />
          </button>
        </div>
        {sections.map(s =>
          navItem(
            'section:' + s.id,
            <span className="dot" style={{ background: secColor(s, sections) }} />,
            s.name,
            <span className="meta">{MARKETS[s.market].short}</span>
          )
        )}
        <div style={{ flex: 1 }} />
        <div className="nav-label">Account</div>
        {navItem('settings', <Icon name="settings" />, 'Settings')}
        {showInstall ? (
          <button
            type="button"
            className="nav-item"
            style={{ width: '100%', textAlign: 'left', border: 0, background: 'transparent' }}
            onClick={onInstallApp}
          >
            <Icon name="smartphone" />
            <span className="label">Install app</span>
            <span className="meta">App</span>
          </button>
        ) : null}
      </nav>
      <div className="side-foot">
        <div className="me">
          <Avatar profile={profileMeta} />
          <div className="who">
            <b>{profileMeta.name || 'Profile'}</b>
            <span>
              <Icon name={profileMeta.enc ? 'lock' : 'shield'} cls="sm" />
              {profileMeta.enc ? 'Encrypted · Cloud' : 'Cloud synced'}
            </span>
          </div>
          <button
            type="button"
            className="icon-btn plain sm"
            onClick={onLockOrSignOut}
            title={profileMeta.enc ? 'Lock' : 'Sign out'}
            aria-label={profileMeta.enc ? 'Lock' : 'Sign out'}
          >
            <Icon name={profileMeta.enc ? 'lock' : 'swap'} cls="sm" />
          </button>
        </div>
      </div>
    </aside>
  );
}
