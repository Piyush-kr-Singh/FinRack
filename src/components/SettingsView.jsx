import React from 'react';
import { CRYPTO_OK, TYPES } from '../utils/constants';
import { fmtDate, secColor } from '../utils/format';
import { FX } from '../utils/fx';
import { Icon, MarketBadge } from './Icon';

export function SettingsView({
  data,
  user,
  profileMeta,
  baseCur,
  theme,
  pwa,
  onRenameProfile,
  onSetBase,
  onSetTheme,
  onSetPass,
  onChangePass,
  onRemovePass,
  onLock,
  onSignOut,
  onAddSection,
  onEditSection,
  onExport,
  onImport,
  onRefreshFx,
  onClearFx,
  onInstallApp,
  onApplyUpdate,
  onDeleteProfile,
}) {
  const lb = data.lastBackup ? fmtDate(data.lastBackup.slice(0, 10)) : 'never';
  const fxN = Object.keys(FX.cache).length;

  return (
    <div className="view">
      <div className="page-head">
        <div>
          <h2>Settings</h2>
          <p>
            Everything here applies to <b>{profileMeta.name}</b>'s synced cloud account.
          </p>
        </div>
      </div>

      <div className="g-2" style={{ alignItems: 'start' }}>
        <div className="stack" style={{ gap: '20px' }}>
          <div className="card">
            <div className="card-head">
              <h3>Profile</h3>
            </div>
            <div className="set-row">
              <div className="t">
                <b>Name</b>
                <span>{profileMeta.name}</span>
              </div>
              <div className="c">
                <button type="button" className="btn sm" onClick={onRenameProfile}>
                  <Icon name="edit" cls="sm" /> Rename
                </button>
              </div>
            </div>
            {user?.email ? (
              <div className="set-row">
                <div className="t">
                  <b>Google account</b>
                  <span>{user.email}</span>
                </div>
                <div className="c">
                  <button type="button" className="btn sm" onClick={onSignOut}>
                    <Icon name="swap" cls="sm" /> Sign out
                  </button>
                </div>
              </div>
            ) : null}
            <div className="set-row">
              <div className="t">
                <b>Reporting currency</b>
                <span>All totals and aggregations are shown in this currency.</span>
              </div>
              <div className="c">
                <div className="seg">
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
              </div>
            </div>
            <div className="set-row">
              <div className="t">
                <b>Appearance</b>
                <span>Follow the system or pick a theme.</span>
              </div>
              <div className="c">
                <div className="seg">
                  {['light', 'dark', 'system'].map(t => (
                    <button
                      key={t}
                      type="button"
                      className={theme === t ? 'on' : ''}
                      onClick={() => onSetTheme(t)}
                    >
                      {t[0].toUpperCase() + t.slice(1)}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-head">
              <h3>Security</h3>
              {profileMeta.enc ? (
                <span className="pill gain">Encrypted</span>
              ) : (
                <span className="pill flat">Standard sync</span>
              )}
            </div>
            <div className="set-row">
              <div className="t">
                <b>Passcode</b>
                <span>
                  {profileMeta.enc
                    ? 'Data is encrypted with AES-256 before syncing to Firebase. Forgotten passcodes cannot be recovered.'
                    : 'Add an optional passcode so your portfolio is end-to-end encrypted before syncing to Firebase.'}
                </span>
              </div>
              <div className="c">
                {!CRYPTO_OK ? (
                  <span className="muted sm">Needs https / localhost</span>
                ) : profileMeta.enc ? (
                  <>
                    <button type="button" className="btn sm" onClick={onChangePass}>
                      Change
                    </button>
                    <button type="button" className="btn sm danger" onClick={onRemovePass}>
                      Remove
                    </button>
                  </>
                ) : (
                  <button type="button" className="btn sm primary" onClick={onSetPass}>
                    <Icon name="lock" cls="sm" /> Set passcode
                  </button>
                )}
              </div>
            </div>
            {profileMeta.enc ? (
              <div className="set-row">
                <div className="t">
                  <b>Lock now</b>
                  <span>Clears decrypted data from memory and requires your passcode again.</span>
                </div>
                <div className="c">
                  <button type="button" className="btn sm" onClick={onLock}>
                    <Icon name="lock" cls="sm" /> Lock
                  </button>
                </div>
              </div>
            ) : null}
          </div>

          <div className="card">
            <div className="card-head">
              <h3>Mobile &amp; desktop app</h3>
              {pwa?.isInstalled ? (
                <span className="pill gain">Installed</span>
              ) : pwa?.canInstall ? (
                <span className="pill gain">Ready to install</span>
              ) : (
                <span className="pill flat">PWA</span>
              )}
            </div>
            <div className="set-row">
              <div className="t">
                <b>Install FinRack</b>
                <span>
                  {pwa?.isInstalled
                    ? 'Running in standalone app mode on this device.'
                    : pwa?.canInstall
                      ? 'Add FinRack to your home screen or desktop for full-screen app access.'
                      : pwa?.isIos
                        ? 'In Safari on iPhone or iPad, tap Share → Add to Home Screen.'
                        : 'Install from your browser menu (Add to Home screen / Install app) when served over HTTPS.'}
                </span>
              </div>
              <div className="c">
                {pwa?.isInstalled ? (
                  <span className="muted sm">Installed</span>
                ) : pwa?.canInstall ? (
                  <button type="button" className="btn sm primary" onClick={onInstallApp}>
                    <Icon name="smartphone" cls="sm" /> Install app
                  </button>
                ) : (
                  <button type="button" className="btn sm" onClick={onInstallApp}>
                    <Icon name="smartphone" cls="sm" /> How to install
                  </button>
                )}
              </div>
            </div>
            {pwa?.updateAvailable ? (
              <div className="set-row">
                <div className="t">
                  <b>App update ready</b>
                  <span>A newer version of FinRack has been downloaded.</span>
                </div>
                <div className="c">
                  <button type="button" className="btn sm primary" onClick={onApplyUpdate}>
                    <Icon name="refresh" cls="sm" /> Reload to update
                  </button>
                </div>
              </div>
            ) : null}
          </div>

          <div className="card">
            <div className="card-head">
              <h3>Cloud sync &amp; privacy</h3>
            </div>
            <div
              className="card-body stack"
              style={{ gap: '10px', fontSize: '13px', color: 'var(--text-2)' }}
            >
              <p>
                Your portfolio is stored under your private account in{' '}
                <b>Firebase Realtime Database</b>, so you can access it from any phone or computer.
              </p>
              <p>
                <b>Zero-knowledge option:</b> set a passcode above to encrypt your portfolio with
                AES-256-GCM in your browser before it is saved to the cloud.
              </p>
              <p>
                <b>Offline backups:</b> export a JSON backup anytime, or import a file from an older
                local FinRack setup.
              </p>
            </div>
          </div>
        </div>

        <div className="stack" style={{ gap: '20px' }}>
          <div className="card">
            <div className="card-head">
              <h3>Sections</h3>
              <button type="button" className="btn sm" onClick={onAddSection}>
                <Icon name="plus" cls="sm" /> Add section
              </button>
            </div>
            {data.sections.length ? (
              data.sections.map(s => (
                <div key={s.id} className="sec-list-item">
                  <span className="dot" style={{ background: secColor(s, data.sections) }} />
                  <span className="nm">{s.name}</span>
                  <MarketBadge market={s.market} />
                  <span className="badge">{TYPES[s.type].plural}</span>
                  <button
                    type="button"
                    className="icon-btn plain sm"
                    onClick={() => onEditSection(s.id)}
                    aria-label={`Edit ${s.name}`}
                  >
                    <Icon name="edit" cls="sm" />
                  </button>
                </div>
              ))
            ) : (
              <div className="card-body muted">No sections.</div>
            )}
          </div>

          <div className="card">
            <div className="card-head">
              <h3>Backup &amp; restore</h3>
              <span className="sub">Last backup: {lb}</span>
            </div>
            {!data.lastBackup && data.holdings.length ? (
              <div style={{ padding: '16px 20px 0' }}>
                <div className="note warn">
                  <Icon name="info" cls="sm" />
                  <span>
                    You haven't exported a local JSON backup yet. Exporting a copy gives you an
                    extra offline safeguard.
                  </span>
                </div>
              </div>
            ) : null}
            <div className="set-row">
              <div className="t">
                <b>Export backup</b>
                <span>
                  Download a JSON file of this portfolio.
                  {profileMeta.enc
                    ? ' The encrypted copy needs your passcode to import.'
                    : ''}
                </span>
              </div>
              <div className="c">
                {profileMeta.enc ? (
                  <button
                    type="button"
                    className="btn sm primary"
                    onClick={() => onExport(true)}
                  >
                    <Icon name="lock" cls="sm" /> Encrypted
                  </button>
                ) : null}
                <button
                  type="button"
                  className={`btn sm ${profileMeta.enc ? '' : 'primary'}`}
                  onClick={() => onExport(false)}
                >
                  <Icon name="download" cls="sm" /> {profileMeta.enc ? 'Plain' : 'Export'}
                </button>
              </div>
            </div>
            <div className="set-row">
              <div className="t">
                <b>Import backup</b>
                <span>Restore a JSON backup into your synced cloud account.</span>
              </div>
              <div className="c">
                <button type="button" className="btn sm" onClick={onImport}>
                  <Icon name="upload" cls="sm" /> Import
                </button>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-head">
              <h3>Currency rates</h3>
            </div>
            <div className="set-row">
              <div className="t">
                <b>Cached USD/INR rates</b>
                <span>
                  {fxN} date{fxN === 1 ? '' : 's'} cached. Rates already saved on your entries are
                  not affected.
                </span>
              </div>
              <div className="c">
                <button type="button" className="btn sm" onClick={onRefreshFx}>
                  <Icon name="refresh" cls="sm" /> Refresh today
                </button>
                <button type="button" className="btn sm" onClick={onClearFx}>
                  Clear cache
                </button>
              </div>
            </div>
          </div>

          <div
            className="card"
            style={{ borderColor: 'color-mix(in srgb,var(--loss) 30%,var(--border))' }}
          >
            <div className="card-head">
              <h3 className="loss">Danger zone</h3>
            </div>
            <div className="set-row">
              <div className="t">
                <b>Delete cloud data</b>
                <span>
                  Permanently erases {profileMeta.name}'s portfolio data from Firebase and this
                  device.
                </span>
              </div>
              <div className="c">
                <button type="button" className="btn sm danger solid" onClick={onDeleteProfile}>
                  <Icon name="trash" cls="sm" /> Delete
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
