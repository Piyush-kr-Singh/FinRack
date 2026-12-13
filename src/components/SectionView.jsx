import React from 'react';
import { TYPES } from '../utils/constants';
import {
  cls,
  compact,
  curOf,
  fmtDate,
  fmtDateTime,
  money,
  signed,
  sum,
} from '../utils/format';
import { P, aggregate, dematBase, holdingsOf } from '../utils/portfolio';
import { Icon, MarketBadge, Pill } from './Icon';

export function SectionView({
  sec,
  data,
  baseCur,
  todayFx,
  onEditSection,
  onUpdateValues,
}) {
  const c = curOf(sec);
  const hs = holdingsOf(sec.id, data);
  const has = hs.length > 0;
  const a = aggregate(P.id(sec.id), false, data, baseCur, todayFx);
  const aw = aggregate(P.id(sec.id), true, data, baseCur, todayFx);
  const nInv = sum(hs, h => +h.invested || 0);
  const nCur = sum(hs, h => +h.current || 0);
  const nPnl = nCur - nInv;
  const diff = c !== baseCur;
  const demat = sec.hasDemat ? +sec.demat.amount || 0 : 0;
  const last = has
    ? hs
        .slice()
        .sort((x, y) => (x.currentDate || '').localeCompare(y.currentDate || ''))
        .pop()
    : null;

  const conv2 = v => (diff ? <div className="s">≈ {compact(v, baseCur)}</div> : null);

  return (
    <div className="view">
      <div className="page-head">
        <div>
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginBottom: '6px' }}>
            <MarketBadge market={sec.market} />
            <span className="badge">{TYPES[sec.type].plural}</span>
            <span className="badge">{c}</span>
          </div>
          <h2>{sec.name}</h2>
          <p>
            Values in {c === 'INR' ? 'Indian Rupees' : 'US Dollars'}
            {diff ? ` · converted to ${baseCur} at the rate on the as-of date` : ''}.
          </p>
        </div>
        <div className="actions">
          <button type="button" className="btn" onClick={() => onEditSection(sec.id)}>
            <Icon name="edit" cls="sm" /> Edit section
          </button>
          <button
            type="button"
            className="btn primary"
            onClick={() => onUpdateValues(sec.id)}
          >
            <Icon name="edit" cls="sm" /> Update values
          </button>
        </div>
      </div>

      <div className="stat-grid">
        <div className="card stat">
          <div className="l">Invested</div>
          <div className="v">{money(nInv, c)}</div>
          {conv2(a.inv)}
        </div>
        <div className="card stat">
          <div className="l">Current value</div>
          <div className="v">{money(nCur, c)}</div>
          {conv2(a.cur)}
        </div>
        <div className="card stat">
          <div className="l">Profit / Loss</div>
          <div className={`v ${cls(nPnl)}`}>{signed(nPnl, c)}</div>
          {diff ? <div className="s">≈ {signed(a.pnl, baseCur, 0)}</div> : null}
        </div>
        <div className="card stat">
          <div className="l">Return</div>
          <div className="v">
            <Pill p={nInv ? nPnl / nInv : 0} has={nInv > 0} />
          </div>
          <div className="s">{last ? 'as of ' + fmtDate(last.currentDate) : 'no values yet'}</div>
        </div>
        {sec.hasDemat ? (
          <>
            <div className="card stat cash">
              <div className="l">
                Demat cash balance{' '}
                <button
                  type="button"
                  className="icon-btn plain sm"
                  onClick={() => onUpdateValues(sec.id)}
                  aria-label="Update demat cash"
                  title="Update values"
                >
                  <Icon name="edit" cls="sm" />
                </button>
              </div>
              <div className="v">{money(demat, c)}</div>
              <div className="s">
                as of {fmtDate(sec.demat.date)}
                {diff && demat
                  ? ' · ≈ ' + compact(dematBase(sec, baseCur, todayFx), baseCur)
                  : ''}
              </div>
            </div>
            <div className="card stat">
              <div className="l">Total incl. demat cash</div>
              <div className="v">{money(nCur + demat, c)}</div>
              {conv2(aw.cur)}
            </div>
          </>
        ) : null}
      </div>

      {has || demat ? (
        <div className="card">
          <div className="card-head">
            <div>
              <h3>Latest values</h3>
              <div className="sub">Totals for the whole section</div>
            </div>
            <button
              type="button"
              className="btn sm primary"
              onClick={() => onUpdateValues(sec.id)}
            >
              <Icon name="edit" cls="sm" /> Update values
            </button>
          </div>
          {hs.length > 1 ? (
            <div style={{ padding: '16px 20px 0' }}>
              <div className="note">
                <Icon name="info" cls="sm" />
                <span>
                  This section has {hs.length} older individual entries. They're added together
                  above, and your next update will save them as one total.
                </span>
              </div>
            </div>
          ) : null}
          <div className="set-row">
            <div className="t">
              <b>As of</b>
              <span>The date these totals were entered for</span>
            </div>
            <div className="c">
              <b className="num">{last ? fmtDate(last.currentDate) : '—'}</b>
            </div>
          </div>
          <div className="set-row">
            <div className="t">
              <b>USD → INR rate</b>
              <span>Captured for that date and used for currency conversion</span>
            </div>
            <div className="c">
              <b className="num">
                {last && last.currentFx ? '₹' + (+last.currentFx).toFixed(2) : '—'}
              </b>
            </div>
          </div>
          {last && last.notes ? (
            <div className="set-row">
              <div className="t">
                <b>Notes</b>
                <span>{last.notes}</span>
              </div>
            </div>
          ) : null}
          <div className="set-row">
            <div className="t">
              <b>Last updated</b>
              <span>When you last saved values for this section</span>
            </div>
            <div className="c">
              <span className="muted sm">
                {last && last.updatedAt ? fmtDateTime(last.updatedAt) : '—'}
              </span>
            </div>
          </div>
        </div>
      ) : (
        <div className="card">
          <div className="empty">
            <div className="ico">
              <Icon name="plus" />
            </div>
            <h3>No values yet</h3>
            <p>
              Enter the total amount you've invested in {sec.name} and what it's worth today.
              P&amp;L and return are calculated for you.
            </p>
            <div className="actions">
              <button
                type="button"
                className="btn primary"
                onClick={() => onUpdateValues(sec.id)}
              >
                <Icon name="plus" cls="sm" /> Add values
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
