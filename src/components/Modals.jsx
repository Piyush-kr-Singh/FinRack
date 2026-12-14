import React, { useEffect, useRef, useState } from 'react';
import { MARKETS, TYPES } from '../utils/constants';
import {
  cls,
  compact,
  curOf,
  fmtDate,
  fmtDateTime,
  fmtMonth,
  money,
  monthKey,
  num,
  pct,
  secColor,
  signed,
  sum,
  symOf,
  todayISO,
} from '../utils/format';
import { FX } from '../utils/fx';
import { P, aggregate, holdingsOf } from '../utils/portfolio';
import { Icon, MarketBadge, Pill } from './Icon';
import { Modal } from './Modal';
import { PivotTable } from './PivotTable';

export function ConfirmModal({
  title,
  message,
  ok = 'Confirm',
  danger = false,
  onConfirm,
  onClose,
}) {
  return (
    <Modal
      title={title}
      onClose={onClose}
      foot={
        <>
          <button type="button" className="btn" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className={`btn ${danger ? 'danger solid' : 'primary'}`}
            onClick={() => {
              onConfirm();
            }}
          >
            {ok}
          </button>
        </>
      }
    >
      <p className="muted" style={{ fontSize: '13.5px' }}>
        {message}
      </p>
    </Modal>
  );
}

export function PassPromptModal({ title, sub = '', onSubmit, onClose }) {
  const [pass, setPass] = useState('');
  return (
    <Modal
      title={title}
      sub={sub}
      onClose={onClose}
      foot={
        <>
          <button type="button" className="btn" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" form="pp-f" className="btn primary">
            Continue
          </button>
        </>
      }
    >
      <form
        id="pp-f"
        className="stack"
        onSubmit={e => {
          e.preventDefault();
          onSubmit(pass);
        }}
      >
        <div className="field">
          <label htmlFor="pp">Passcode</label>
          <input
            className="input"
            id="pp"
            type="password"
            autoComplete="current-password"
            value={pass}
            onChange={e => setPass(e.target.value)}
          />
        </div>
      </form>
    </Modal>
  );
}

export function ValuesModal({
  sec,
  holdings,
  todayFx,
  onSave,
  onClear,
  onClose,
}) {
  const c = curOf(sec);
  const y = symOf(c);
  const t = todayISO();
  const has = holdings.length > 0;
  const kind =
    sec.type === 'fund'
      ? 'mutual funds / ETFs'
      : sec.type === 'stock'
      ? 'stocks'
      : 'investments';

  const initInv = has ? String(sum(holdings, h => +h.invested || 0)) : '';
  const initCur = has ? String(sum(holdings, h => +h.current || 0)) : '';
  const initNotes = holdings.length === 1 ? holdings[0].notes || '' : '';
  const initDm = sec.hasDemat ? (sec.demat.amount ? String(+sec.demat.amount) : '') : '';

  const [invStr, setInvStr] = useState(initInv);
  const [curStr, setCurStr] = useState(initCur);
  const [date, setDate] = useState(t);
  const [dmStr, setDmStr] = useState(initDm);
  const [fxStr, setFxStr] = useState('');
  const [fxStatus, setFxStatus] = useState({ text: 'Fetching…', cls: '' });
  const [notes, setNotes] = useState(initNotes);
  const [errs, setErrs] = useState({});
  const [errMsg, setErrMsg] = useState('');

  const tokRef = useRef(0);
  const fxStrRef = useRef(fxStr);
  fxStrRef.current = fxStr;

  useEffect(() => {
    if (!date) return;
    const tok = ++tokRef.current;
    setFxStatus({ text: 'Fetching rate…', cls: '' });
    FX.get(date).then(r => {
      if (tok !== tokRef.current) return;
      if (r) {
        setFxStr(String(r.rate));
        setFxStatus({
          text: r.src === 'cache' ? 'Rate from cache' : `Live rate · ${r.src}`,
          cls: 'ok',
        });
        setErrs(prev => ({ ...prev, fx: false }));
      } else {
        const l = FX.latest() || todayFx;
        setFxStatus({
          text: `Couldn't fetch — check or enter manually${l ? ` (last known ₹${l})` : ''}`,
          cls: 'warn',
        });
        if (!fxStrRef.current && l) setFxStr(String(l));
      }
    });
  }, [date, todayFx]);

  const handleSubmit = e => {
    e.preventDefault();
    const inv = num(invStr);
    const cur = num(curStr);
    const dmv = sec.hasDemat && dmStr.trim() ? num(dmStr) : 0;
    const fx = num(fxStr);

    const badInv = !(inv >= 0);
    const badCur = !(cur >= 0);
    const badDm = sec.hasDemat ? !(dmv >= 0) : false;
    const badDate = !date || date > t;
    const badFx = !(fx > 0);

    setErrs({
      inv: badInv,
      cur: badCur,
      demat: badDm,
      date: badDate,
      fx: badFx,
    });

    if (badInv || badCur || badDm || badDate || badFx) {
      setErrMsg(
        badFx
          ? 'Please provide a valid USD→INR rate (it may still be loading).'
          : 'Please fix the highlighted fields.'
      );
      return;
    }

    onSave({
      sec,
      inv,
      cur,
      dmv,
      date,
      fx,
      notes: notes.trim(),
    });
  };

  return (
    <Modal
      title="Update values"
      sub={`${sec.name} · totals in ${c}`}
      onClose={onClose}
      foot={
        <>
          {has || initDm ? (
            <>
              <button
                type="button"
                className="btn danger"
                onClick={() => onClear(sec)}
              >
                <Icon name="trash" cls="sm" /> Clear values
              </button>
              <span className="spacer" />
            </>
          ) : null}
          <button type="button" className="btn" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" form="vf" className="btn primary">
            Save values
          </button>
        </>
      }
    >
      <form id="vf" className="stack" noValidate onSubmit={handleSubmit}>
        <div className="note">
          <Icon name="info" cls="sm" />
          <span>
            Enter the <b>total</b> for all your {kind} in this section on this date, not each{' '}
            {sec.type === 'fund' ? 'fund' : 'stock'} separately.
          </span>
        </div>

        <div className="row2">
          <div className="field">
            <label htmlFor="v-inv">Total invested</label>
            <div className="affix">
              <span>{y}</span>
              <input
                className={`input num ${errs.inv ? 'err' : ''}`}
                id="v-inv"
                inputMode="decimal"
                placeholder="0.00"
                value={invStr}
                onChange={e => setInvStr(e.target.value)}
              />
            </div>
            <span className="hint">Everything you have put in so far</span>
          </div>

          <div className="field">
            <label htmlFor="v-cur">Current value</label>
            <div className="affix">
              <span>{y}</span>
              <input
                className={`input num ${errs.cur ? 'err' : ''}`}
                id="v-cur"
                inputMode="decimal"
                placeholder="0.00"
                value={curStr}
                onChange={e => setCurStr(e.target.value)}
              />
            </div>
            <span className="hint">What it is worth on this date</span>
          </div>
        </div>

        <div className="row2">
          <div className="field">
            <label htmlFor="v-date">As of</label>
            <input
              className={`input ${errs.date ? 'err' : ''}`}
              id="v-date"
              type="date"
              max={t}
              value={date}
              onChange={e => {
                if (e.target.value) setDate(e.target.value);
                else setDate('');
              }}
            />
            <span className="hint">Usually today</span>
          </div>
          {sec.hasDemat ? (
            <div className="field">
              <label htmlFor="v-demat">Demat cash balance</label>
              <div className="affix">
                <span>{y}</span>
                <input
                  className={`input num ${errs.demat ? 'err' : ''}`}
                  id="v-demat"
                  inputMode="decimal"
                  placeholder="0.00"
                  value={dmStr}
                  onChange={e => setDmStr(e.target.value)}
                />
              </div>
              <span className="hint">Uninvested cash in the account</span>
            </div>
          ) : (
            <div />
          )}
        </div>

        <div className="fx-row">
          <div className="fx-info">
            <span className="fx-label">
              USD → INR on <b id="v-fxd">{fmtDate(date)}</b>
            </span>
            <span className={`fx-status ${fxStatus.cls}`} id="v-fxs">
              {fxStatus.text}
            </span>
          </div>
          <div className="affix">
            <span>₹</span>
            <input
              className={`input num ${errs.fx ? 'err' : ''}`}
              id="v-fx"
              inputMode="decimal"
              placeholder="0.00"
              aria-label="USD to INR rate"
              value={fxStr}
              onChange={e => setFxStr(e.target.value)}
            />
          </div>
        </div>

        <div className="field">
          <label htmlFor="v-notes">
            Notes{' '}
            <span className="faint" style={{ fontWeight: 500 }}>
              (optional)
            </span>
          </label>
          <textarea
            className="input"
            id="v-notes"
            maxLength={500}
            rows={2}
            value={notes}
            onChange={e => setNotes(e.target.value)}
          />
        </div>

        <div className="err-text" id="v-err">
          {errMsg}
        </div>
      </form>
    </Modal>
  );
}

export function SectionModal({ sec, holdingsCount, onSave, onDelete, onClose }) {
  const lockMarket = holdingsCount > 0;
  const [name, setName] = useState(sec ? sec.name : '');
  const [market, setMarket] = useState(sec ? sec.market : 'IN');
  const [type, setType] = useState(sec ? sec.type : 'stock');
  const [hasDemat, setHasDemat] = useState(sec ? !!sec.hasDemat : true);
  const [nameErr, setNameErr] = useState(false);
  const [errMsg, setErrMsg] = useState('');

  const handleSubmit = e => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setNameErr(true);
      setErrMsg('Please enter a name.');
      return;
    }
    onSave({
      sec,
      name: trimmed,
      market: lockMarket && sec ? sec.market : market,
      type,
      hasDemat,
    });
  };

  return (
    <Modal
      title={sec ? 'Edit section' : 'Add section'}
      sub={sec ? '' : 'Sections group holdings by market and asset class.'}
      onClose={onClose}
      foot={
        <>
          {sec ? (
            <>
              <button
                type="button"
                className="btn danger"
                onClick={() => onDelete(sec)}
              >
                <Icon name="trash" cls="sm" /> Delete
              </button>
              <span className="spacer" />
            </>
          ) : null}
          <button type="button" className="btn" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" form="sf" className="btn primary">
            {sec ? 'Save' : 'Add section'}
          </button>
        </>
      }
    >
      <form id="sf" className="stack" noValidate onSubmit={handleSubmit}>
        <div className="field">
          <label htmlFor="s-name">Section name</label>
          <input
            className={`input ${nameErr ? 'err' : ''}`}
            id="s-name"
            maxLength={40}
            placeholder="e.g. Indian Small-caps"
            value={name}
            onChange={e => {
              setName(e.target.value);
              setNameErr(false);
            }}
          />
        </div>

        <div className="field">
          <label>Market</label>
          <div className="seg block" id="s-mkt">
            {Object.entries(MARKETS).map(([k, m]) => {
              const disabled = lockMarket && market !== k;
              return (
                <button
                  key={k}
                  type="button"
                  className={market === k ? 'on' : ''}
                  disabled={disabled}
                  style={disabled ? { opacity: 0.4 } : undefined}
                  onClick={() => {
                    if (!disabled) setMarket(k);
                  }}
                >
                  {m.label} · {m.cur}
                </button>
              );
            })}
          </div>
          {lockMarket ? (
            <span className="hint">Market (currency) can't change while the section has values.</span>
          ) : null}
        </div>

        <div className="field">
          <label>Asset class</label>
          <div className="seg block" id="s-type">
            {Object.entries(TYPES).map(([k, ty]) => (
              <button
                key={k}
                type="button"
                className={type === k ? 'on' : ''}
                onClick={() => {
                  setType(k);
                  if (!sec) setHasDemat(k === 'stock');
                }}
              >
                {ty.plural}
              </button>
            ))}
          </div>
          <span className="hint">Used to group totals, e.g. "Stocks across both markets".</span>
        </div>

        <label className="check">
          <input
            type="checkbox"
            id="s-demat"
            checked={hasDemat}
            onChange={e => setHasDemat(e.target.checked)}
          />
          <span>
            <b>Track demat cash balance</b>
            <br />
            <span className="muted">
              Uninvested cash held in your demat / brokerage account for this section.
            </span>
          </span>
        </label>

        <div className="err-text" id="s-err">
          {errMsg}
        </div>
      </form>
    </Modal>
  );
}

export function PassModal({ mode, onVerifyOld, onComplete, onClose }) {
  const needOld = mode !== 'set';
  const needNew = mode !== 'remove';

  const [oldPass, setOldPass] = useState('');
  const [n1, setN1] = useState('');
  const [n2, setN2] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async e => {
    e.preventDefault();
    setErr('');
    setBusy(true);
    try {
      if (needOld) {
        const ok = await onVerifyOld(oldPass);
        if (!ok) throw new Error('Current passcode is incorrect.');
      }
      if (needNew) {
        if (n1.length < 4) throw new Error('Passcode must be at least 4 characters.');
        if (n1 !== n2) throw new Error('Passcodes do not match.');
        await onComplete(n1);
      } else {
        await onComplete(null);
      }
    } catch (x) {
      setErr(x.message);
      setBusy(false);
    }
  };

  return (
    <Modal
      title={
        mode === 'set'
          ? 'Set a passcode'
          : mode === 'change'
          ? 'Change passcode'
          : 'Remove passcode'
      }
      sub={
        mode === 'remove'
          ? 'Your data will be stored unencrypted in your Firebase account.'
          : 'Encrypts your portfolio with AES-256 before syncing to Firebase. Forgotten passcodes cannot be recovered.'
      }
      onClose={onClose}
      foot={
        <>
          <button type="button" className="btn" onClick={onClose}>
            Cancel
          </button>
          <button
            type="submit"
            form="pf"
            id="p-ok"
            className={`btn ${mode === 'remove' ? 'danger solid' : 'primary'}`}
            disabled={busy}
          >
            {mode === 'remove' ? 'Remove passcode' : 'Save passcode'}
          </button>
        </>
      }
    >
      <form id="pf" className="stack" noValidate onSubmit={handleSubmit}>
        {needOld ? (
          <div className="field">
            <label htmlFor="p-old">Current passcode</label>
            <input
              className="input"
              id="p-old"
              type="password"
              autoComplete="current-password"
              value={oldPass}
              onChange={e => setOldPass(e.target.value)}
            />
          </div>
        ) : null}
        {needNew ? (
          <>
            <div className="field">
              <label htmlFor="p-n1">New passcode</label>
              <input
                className="input"
                id="p-n1"
                type="password"
                autoComplete="new-password"
                placeholder="At least 4 characters"
                value={n1}
                onChange={e => setN1(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="p-n2">Confirm new passcode</label>
              <input
                className="input"
                id="p-n2"
                type="password"
                autoComplete="new-password"
                value={n2}
                onChange={e => setN2(e.target.value)}
              />
            </div>
          </>
        ) : null}
        <div className="err-text" id="p-err">
          {err}
        </div>
      </form>
    </Modal>
  );
}

export function RenameModal({ currentName, onSave, onClose }) {
  const [name, setName] = useState(currentName || '');
  const [err, setErr] = useState(false);

  const handleSubmit = e => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setErr(true);
      return;
    }
    onSave(trimmed);
  };

  return (
    <Modal
      title="Rename profile"
      onClose={onClose}
      foot={
        <>
          <button type="button" className="btn" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" form="rf" className="btn primary">
            Save
          </button>
        </>
      }
    >
      <form id="rf" className="stack" onSubmit={handleSubmit}>
        <div className="field">
          <label htmlFor="r-name">Name</label>
          <input
            className={`input ${err ? 'err' : ''}`}
            id="r-name"
            maxLength={40}
            value={name}
            onChange={e => {
              setName(e.target.value);
              setErr(false);
            }}
          />
        </div>
      </form>
    </Modal>
  );
}

export function HistoryViewModal({ record, baseCur, todayFx, onDeleteClick, onClose }) {
  const t = aggregate(P.all, false, record, baseCur, todayFx);
  const tw = aggregate(P.all, true, record, baseCur, todayFx);
  const edited = record.updatedAt && record.updatedAt !== record.createdAt;

  return (
    <Modal
      title={fmtMonth(record.period)}
      sub={`Added on ${fmtDateTime(record.createdAt)}${
        edited ? ` · last updated ${fmtDateTime(record.updatedAt)}` : ''
      } · values in ${baseCur}`}
      wide="x"
      onClose={onClose}
      foot={
        <>
          <button
            type="button"
            className="btn danger"
            onClick={() => onDeleteClick(record.id)}
          >
            <Icon name="trash" cls="sm" /> Delete record
          </button>
          <span className="spacer" />
          <button type="button" className="btn primary" onClick={onClose}>
            Close
          </button>
        </>
      }
    >
      <div className="kv kv-auto">
        <div>
          <span>Invested</span>
          <b>{compact(t.inv, baseCur)}</b>
        </div>
        <div>
          <span>Current value</span>
          <b>{compact(t.cur, baseCur)}</b>
        </div>
        <div>
          <span>P&amp;L</span>
          <b className={cls(t.pnl)}>{signed(t.pnl, baseCur, 0)}</b>
        </div>
        <div>
          <span>Return</span>
          <b className={cls(t.pct)}>{pct(t.pct)}</b>
        </div>
        <div>
          <span>Demat cash</span>
          <b>{compact(t.cash, baseCur)}</b>
        </div>
        <div>
          <span>Total incl. cash</span>
          <b>{compact(tw.cur, baseCur)}</b>
        </div>
      </div>

      <PivotTable ds={record} baseCur={baseCur} todayFx={todayFx} />

      <div className="card" style={{ marginTop: '16px' }}>
        <div className="card-head">
          <h3>Sections in this record</h3>
          <span className="sub">in each section's own currency</span>
        </div>
        <div className="table-wrap">
          <table className="t">
            <thead>
              <tr>
                <th>Section</th>
                <th className="r">Invested</th>
                <th className="r">Current</th>
                <th className="r">Return</th>
                <th className="r">Demat cash</th>
              </tr>
            </thead>
            <tbody>
              {record.sections.map(s => {
                const c = curOf(s);
                const hs = holdingsOf(s.id, record);
                const inv = sum(hs, h => +h.invested || 0);
                const cur = sum(hs, h => +h.current || 0);
                const asOf = hs.map(h => h.currentDate).sort().pop();
                const dm = s.hasDemat ? +s.demat.amount || 0 : 0;

                return (
                  <tr key={s.id}>
                    <td>
                      <div className="h-name" style={{ minWidth: '200px' }}>
                        <span
                          style={{
                            width: '9px',
                            height: '9px',
                            borderRadius: '3px',
                            background: secColor(s, record.sections, record.sections),
                            flex: 'none',
                          }}
                        />
                        <div>
                          <div className="main">
                            {s.name} <MarketBadge market={s.market} />
                          </div>
                          <div className="sub">
                            {hs.length ? 'as of ' + fmtDate(asOf) : 'no values'}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="r">
                      <div className="main">{hs.length ? money(inv, c) : '—'}</div>
                    </td>
                    <td className="r">
                      <div className="main">{hs.length ? money(cur, c) : '—'}</div>
                    </td>
                    <td className="r">
                      <Pill p={inv ? (cur - inv) / inv : 0} has={inv > 0} />
                    </td>
                    <td className="r">
                      <div className="main">
                        {s.hasDemat ? money(dm, c) : <span className="faint">—</span>}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </Modal>
  );
}

export function HistoryDeleteModal({ record, baseCur, todayFx, onConfirmDelete, onClose }) {
  const [ack, setAck] = useState(false);
  const a = aggregate(P.all, false, record, baseCur, todayFx);
  const isCur = record.period === monthKey();

  return (
    <Modal
      title="Delete history record?"
      onClose={onClose}
      foot={
        <>
          <button type="button" className="btn" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="btn danger solid"
            disabled={!ack}
            onClick={() => {
              if (ack) onConfirmDelete(record.id);
            }}
          >
            <Icon name="trash" cls="sm" /> Delete permanently
          </button>
        </>
      }
    >
      <div className="danger-hero">
        <div className="danger-ico">
          <Icon name="alert" />
        </div>
        <div>
          <b>{fmtMonth(record.period)}</b>
          <span>Added on {fmtDateTime(record.createdAt)}</span>
        </div>
      </div>

      <div className="kv">
        <div>
          <span>Invested</span>
          <b>{compact(a.inv, baseCur)}</b>
        </div>
        <div>
          <span>Current value</span>
          <b>{compact(a.cur, baseCur)}</b>
        </div>
        <div>
          <span>Sections updated</span>
          <b>
            {new Set(record.holdings.map(h => h.sectionId)).size} / {record.sections.length}
          </b>
        </div>
        <div>
          <span>Demat cash</span>
          <b>{compact(a.cash, baseCur)}</b>
        </div>
      </div>

      <p className="muted" style={{ fontSize: '13px', marginBottom: '14px' }}>
        This permanently removes the record from your history, charts and comparisons. Your
        current portfolio is <b>not</b> affected. <b className="loss">This cannot be undone.</b>
      </p>

      {isCur ? (
        <div className="note" style={{ marginBottom: '14px' }}>
          <Icon name="info" cls="sm" />
          <span>
            This is the current month. A new record for it will be created the next time you change
            a value.
          </span>
        </div>
      ) : null}

      <label className="check">
        <input type="checkbox" checked={ack} onChange={e => setAck(e.target.checked)} />
        <span>I understand this record will be deleted permanently.</span>
      </label>
    </Modal>
  );
}

export function ImportModal({
  name,
  sectionsCount,
  historyCount,
  onReplace,
  onClose,
}) {
  return (
    <Modal
      title="Import backup"
      sub={`${name} · ${sectionsCount} sections · ${historyCount} history records`}
      onClose={onClose}
      foot={
        <>
          <button type="button" className="btn" onClick={onClose}>
            Cancel
          </button>
          <button type="button" className="btn primary" onClick={onReplace}>
            Restore into cloud account
          </button>
        </>
      }
    >
      <p className="muted" style={{ fontSize: '13.5px' }}>
        Replace your current cloud portfolio with this backup?
      </p>
    </Modal>
  );
}

export function InstallGuideModal({ isIos, onClose }) {
  return (
    <Modal
      title="Install FinRack on your phone"
      sub={isIos ? 'iPhone & iPad (Safari)' : 'Mobile & desktop browser'}
      onClose={onClose}
      foot={
        <button type="button" className="btn primary" onClick={onClose}>
          Got it
        </button>
      }
    >
      {isIos ? (
        <div className="stack" style={{ gap: '12px', fontSize: '13.5px', color: 'var(--text-2)' }}>
          <p>Install FinRack to your Home Screen so it launches full-screen like a native app:</p>
          <ol style={{ margin: 0, paddingLeft: '20px', display: 'grid', gap: '8px' }}>
            <li>
              Open this page in <b>Safari</b> and tap the <b>Share</b> button in the toolbar.
            </li>
            <li>
              Scroll down and tap <b>Add to Home Screen</b>.
            </li>
            <li>
              Tap <b>Add</b> in the top-right corner.
            </li>
          </ol>
        </div>
      ) : (
        <div className="stack" style={{ gap: '12px', fontSize: '13.5px', color: 'var(--text-2)' }}>
          <p>You can install FinRack as an app directly from your browser menu:</p>
          <ol style={{ margin: 0, paddingLeft: '20px', display: 'grid', gap: '8px' }}>
            <li>
              Open your browser menu (<b>⋮</b> on Android Chrome, or the address bar install icon on
              desktop).
            </li>
            <li>
              Choose <b>Install app</b> or <b>Add to Home screen</b>.
            </li>
          </ol>
        </div>
      )}
    </Modal>
  );
}
