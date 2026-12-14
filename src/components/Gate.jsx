import React, { useEffect, useRef, useState } from 'react';
import { isFirebaseConfigured } from '../config/firebase';
import { CRYPTO_OK } from '../utils/constants';
import { Avatar, Icon, Logo } from './Icon';

function GoogleLogo() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      style={{ flex: 'none' }}
    >
      <path
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
        fill="currentColor"
        opacity="0.95"
      />
      <path
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
        fill="currentColor"
        opacity="0.95"
      />
      <path
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
        fill="currentColor"
        opacity="0.95"
      />
      <path
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
        fill="currentColor"
        opacity="0.95"
      />
    </svg>
  );
}

export function Gate({
  mode,
  user,
  profileMeta,
  authError,
  loadingMessage,
  isDark,
  canInstall,
  onToggleTheme,
  onSignInWithGoogle,
  onSignOut,
  onUnlock,
  onCreate,
  onImport,
  onForgot,
  onRetryLoad,
  onInstallApp,
}) {
  const [pass, setPass] = useState('');
  const [name, setName] = useState(user?.displayName || '');
  const [baseCur, setBaseCur] = useState('INR');
  const [p1, setP1] = useState('');
  const [p2, setP2] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const passRef = useRef(null);
  const nameRef = useRef(null);

  useEffect(() => {
    setErr('');
    setBusy(false);
    setPass('');
    setP1('');
    setP2('');
    if (mode === 'unlock') {
      const t = setTimeout(() => passRef.current?.focus(), 30);
      return () => clearTimeout(t);
    }
    if (mode === 'setup') {
      setName(user?.displayName || '');
      setBaseCur('INR');
      const t = setTimeout(() => nameRef.current?.focus(), 30);
      return () => clearTimeout(t);
    }
  }, [mode, user?.uid, user?.displayName]);

  const handleUnlockSubmit = async e => {
    e.preventDefault();
    setErr('');
    if (!pass) {
      setErr('Enter your passcode.');
      return;
    }
    setBusy(true);
    try {
      await onUnlock(pass);
    } catch (x) {
      setErr(x.message);
      setBusy(false);
      passRef.current?.select();
    }
  };

  const handleCreateSubmit = async e => {
    e.preventDefault();
    setErr('');
    const trimmed = name.trim();
    if (!trimmed) {
      setErr('Please enter a name.');
      nameRef.current?.focus();
      return;
    }
    if (p1 && p1.length < 4) {
      setErr('Passcode must be at least 4 characters.');
      return;
    }
    if (p1 && p1 !== p2) {
      setErr('Passcodes do not match.');
      return;
    }
    setBusy(true);
    try {
      await onCreate(trimmed, baseCur, p1);
    } catch (x) {
      setErr(x.message);
      setBusy(false);
    }
  };

  const brand = (
    <div className="gate-brand">
      <div className="logo">
        <Logo />
      </div>
      <div>
        <div className="brand-name">FinRack</div>
        <div className="brand-sub">Private wealth tracker</div>
      </div>
    </div>
  );

  let inner = null;
  if (mode === 'loading') {
    inner = (
      <>
        {brand}
        <h1>Connecting…</h1>
        <p className="lead" style={{ marginBottom: 0 }}>
          {loadingMessage || 'Checking your session and syncing your portfolio.'}
        </p>
      </>
    );
  } else if (mode === 'error') {
    inner = (
      <>
        {brand}
        <h1>Connection issue</h1>
        <p className="lead">We couldn't load your cloud portfolio from Firebase.</p>
        {authError ? (
          <div className="note warn" style={{ marginBottom: '16px' }}>
            <Icon name="alert" cls="sm" />
            <span>{authError}</span>
          </div>
        ) : null}
        <div className="gate-actions">
          <button type="button" className="btn primary" onClick={onRetryLoad}>
            <Icon name="refresh" cls="sm" /> Try again
          </button>
          <button type="button" className="btn" onClick={onSignOut}>
            Sign out
          </button>
        </div>
      </>
    );
  } else if (mode === 'unlock') {
    const displayProfile = {
      name: profileMeta?.name || user?.displayName || 'Profile',
      color: profileMeta?.color,
    };
    inner = (
      <>
        {brand}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '18px' }}>
          <Avatar profile={displayProfile} size={46} />
          <div style={{ minWidth: 0 }}>
            <h1 style={{ fontSize: '20px' }}>{displayProfile.name}</h1>
            <p className="muted sm" style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {user?.email || 'Enter your passcode to decrypt your cloud portfolio.'}
            </p>
          </div>
        </div>
        <form onSubmit={handleUnlockSubmit} className="stack">
          <div className="field">
            <label htmlFor="g-pass">Passcode</label>
            <input
              ref={passRef}
              className="input"
              id="g-pass"
              type="password"
              autoComplete="current-password"
              value={pass}
              onChange={e => setPass(e.target.value)}
            />
          </div>
          <div className="err-text" id="g-err">
            {err || authError}
          </div>
          <button className="btn primary block" type="submit" id="g-submit" disabled={busy}>
            {busy ? (
              'Unlocking…'
            ) : (
              <>
                <Icon name="unlock" cls="sm" /> Unlock
              </>
            )}
          </button>
        </form>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '16px' }}>
          <button type="button" className="link-btn" onClick={onSignOut}>
            ← Sign out
          </button>
          <button type="button" className="link-btn danger" onClick={onForgot}>
            Forgot passcode?
          </button>
        </div>
      </>
    );
  } else if (mode === 'setup') {
    inner = (
      <>
        {brand}
        <h1>Set up your portfolio</h1>
        <p className="lead">
          Signed in as <b>{user?.email}</b>. Your portfolio will sync securely to your account across
          all devices.
        </p>
        <form onSubmit={handleCreateSubmit} className="stack">
          <div className="field">
            <label htmlFor="g-name">Your name</label>
            <input
              ref={nameRef}
              className="input"
              id="g-name"
              maxLength={40}
              placeholder="e.g. Piyush"
              value={name}
              onChange={e => setName(e.target.value)}
            />
          </div>
          <div className="field">
            <label>Reporting currency</label>
            <div className="seg block" id="g-base">
              <button
                type="button"
                className={baseCur === 'INR' ? 'on' : ''}
                onClick={() => setBaseCur('INR')}
              >
                ₹ Indian Rupee
              </button>
              <button
                type="button"
                className={baseCur === 'USD' ? 'on' : ''}
                onClick={() => setBaseCur('USD')}
              >
                $ US Dollar
              </button>
            </div>
          </div>
          {CRYPTO_OK ? (
            <>
              <div className="field">
                <label htmlFor="g-p1">
                  Passcode{' '}
                  <span className="faint" style={{ fontWeight: 500 }}>
                    (optional, zero-knowledge AES-256 encryption)
                  </span>
                </label>
                <input
                  className="input"
                  id="g-p1"
                  type="password"
                  autoComplete="new-password"
                  placeholder="At least 4 characters"
                  value={p1}
                  onChange={e => setP1(e.target.value)}
                />
              </div>
              <div className="field" id="g-p2w" hidden={!p1}>
                <label htmlFor="g-p2">Confirm passcode</label>
                <input
                  className="input"
                  id="g-p2"
                  type="password"
                  autoComplete="new-password"
                  value={p2}
                  onChange={e => setP2(e.target.value)}
                />
              </div>
            </>
          ) : (
            <div className="note warn">
              <Icon name="info" cls="sm" />
              <span>
                Passcode encryption needs a secure context (https or localhost). You can enable it
                later when hosted.
              </span>
            </div>
          )}
          <div className="err-text" id="g-err">
            {err || authError}
          </div>
          <button className="btn primary block" type="submit" id="g-submit" disabled={busy}>
            {busy ? 'Creating…' : 'Create portfolio'}
          </button>
        </form>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '16px' }}>
          <button type="button" className="link-btn" onClick={onSignOut}>
            ← Sign out
          </button>
          <button type="button" className="link-btn" onClick={onImport}>
            Import a backup
          </button>
        </div>
      </>
    );
  } else {
    // 'auth' mode
    inner = (
      <>
        {brand}
        <h1>Sign in to FinRack</h1>
        <p className="lead">
          Track Indian &amp; US investments in one place and sync securely across any device.
        </p>
        <div className="stack">
          {!isFirebaseConfigured ? (
            <div className="note warn">
              <Icon name="alert" cls="sm" />
              <span>
                <b>Firebase not configured.</b> Add your <code>VITE_FIREBASE_*</code> credentials
                to <code>.env</code> and restart the server.
              </span>
            </div>
          ) : null}
          {authError ? (
            <div className="err-text" id="g-err">
              {authError}
            </div>
          ) : null}
          <button
            type="button"
            className="btn primary block"
            style={{ height: '46px' }}
            disabled={busy || !isFirebaseConfigured}
            onClick={async () => {
              setBusy(true);
              try {
                await onSignInWithGoogle();
              } finally {
                setBusy(false);
              }
            }}
          >
            <GoogleLogo />
            <span>{busy ? 'Signing in…' : 'Continue with Google'}</span>
          </button>
        </div>
      </>
    );
  }

  return (
    <div id="gate">
      <button
        type="button"
        className="icon-btn gate-theme"
        onClick={onToggleTheme}
        aria-label="Toggle theme"
      >
        <Icon name={isDark ? 'sun' : 'moon'} />
      </button>
      <div>
        <div className="gate-card">{inner}</div>
        <div className="gate-foot">
          <Icon name="shield" cls="sm" /> Firebase Auth · Cloud synced · Optional AES-256 passcode
        </div>
        {canInstall ? (
          <div style={{ display: 'flex', justifyContent: 'center', marginTop: '12px' }}>
            <button type="button" className="btn sm" onClick={onInstallApp}>
              <Icon name="smartphone" cls="sm" /> Install FinRack app
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
