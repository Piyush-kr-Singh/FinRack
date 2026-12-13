import React, { useEffect, useState } from 'react';
import { TYPES } from '../utils/constants';
import {
  cls,
  compact,
  fmtDateOnly,
  fmtDateTime,
  fmtMonth,
  fmtTime,
  money,
  monthKey,
  pct,
  signed,
} from '../utils/format';
import { HIST_SCOPES, P, aggregate, typesInUse } from '../utils/portfolio';
import { GrowthChart } from './Charts';
import { Icon, MarketBadge, Pill } from './Icon';

function CompareCard({ history, baseCur, todayFx }) {
  const [cmpA, setCmpA] = useState(null);
  const [cmpB, setCmpB] = useState(null);

  useEffect(() => {
    if (history.length < 2) return;
    if (!history.some(r => r.id === cmpA)) {
      setCmpA(history[history.length - 2].id);
    }
    if (!history.some(r => r.id === cmpB)) {
      setCmpB(history[history.length - 1].id);
    }
  }, [history, cmpA, cmpB]);

  if (history.length < 2) {
    return (
      <div className="card" id="cmp-card">
        <div className="card-head">
          <div>
            <h3>Compare records</h3>
            <div className="sub">What changed between any two months</div>
          </div>
        </div>
        <div className="card-body muted sm">
          You can compare once there are at least two monthly records.
        </div>
      </div>
    );
  }

  const selA = history.some(r => r.id === cmpA) ? cmpA : history[history.length - 2].id;
  const selB = history.some(r => r.id === cmpB) ? cmpB : history[history.length - 1].id;
  const A = history.find(r => r.id === selA);
  const B = history.find(r => r.id === selB);
  const types = [...new Set([...typesInUse(A), ...typesInUse(B)])];
  const secs = new Map();
  [...A.sections, ...B.sections].forEach(s => secs.set(s.id, s));

  const defs = [
    { key: 'g-port', g: 'Portfolio' },
    { key: 'p-ex', l: 'Total · excl. demat cash', p: P.all, total: true },
    { key: 'p-in', l: 'Total · incl. demat cash', p: P.all, wd: true, total: true },
    { key: 'p-cash', l: 'Demat cash', p: P.all, cash: true },
    { key: 'g-mkt', g: 'Market' },
    { key: 'm-in', l: 'India', p: P.m('IN') },
    { key: 'm-us', l: 'United States', p: P.m('US') },
    { key: 'g-cls', g: 'Asset class' },
    ...types.map(t => ({ key: `t-${t}`, l: TYPES[t].all, p: P.t(t) })),
    { key: 'g-sec', g: 'Sections' },
    ...[...secs.values()].map(s => ({ key: `s-${s.id}`, l: s.name, p: P.id(s.id), sec: s })),
  ];

  const revHistory = history.slice().reverse();

  return (
    <div className="card" id="cmp-card">
      <div className="card-head">
        <div>
          <h3>Compare records</h3>
          <div className="sub">What changed between any two months</div>
        </div>
        <div className="cmp-pick">
          <select
            className="input"
            aria-label="From month"
            value={selA}
            onChange={e => setCmpA(e.target.value)}
          >
            {revHistory.map(r => (
              <option key={r.id} value={r.id}>
                {fmtMonth(r.period)}
              </option>
            ))}
          </select>
          <span className="muted">→</span>
          <select
            className="input"
            aria-label="To month"
            value={selB}
            onChange={e => setCmpB(e.target.value)}
          >
            {revHistory.map(r => (
              <option key={r.id} value={r.id}>
                {fmtMonth(r.period)}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div className="table-wrap">
        <table className="t">
          <thead>
            <tr>
              <th>Category</th>
              <th className="r">{fmtMonth(A.period, true)}</th>
              <th className="r">{fmtMonth(B.period, true)}</th>
              <th className="r">Change</th>
              <th className="r">Change %</th>
              <th className="r">New money</th>
            </tr>
          </thead>
          <tbody>
            {defs.map(d => {
              if (d.g) {
                return (
                  <tr key={d.key} className="group">
                    <th colSpan={6}>{d.g}</th>
                  </tr>
                );
              }
              const a = aggregate(d.p, !!d.wd, A, baseCur, todayFx);
              const z = aggregate(d.p, !!d.wd, B, baseCur, todayFx);
              const va = d.cash ? a.cash : a.cur;
              const vb = d.cash ? z.cash : z.cur;
              const ch = vb - va;
              const missA = d.sec && !a.secs;
              const missB = d.sec && !z.secs;
              return (
                <tr key={d.key} className={d.total ? 'total' : ''}>
                  <td>
                    {d.l}
                    {d.sec ? (
                      <>
                        {' '}
                        <MarketBadge market={d.sec.market} />
                      </>
                    ) : null}
                  </td>
                  <td className="r num">
                    {missA ? <span className="faint">—</span> : money(va, baseCur, 0)}
                  </td>
                  <td className="r num">
                    {missB ? <span className="faint">—</span> : money(vb, baseCur, 0)}
                  </td>
                  <td className={`r num ${cls(ch)}`} style={{ fontWeight: 600 }}>
                    {signed(ch, baseCur, 0)}
                  </td>
                  <td className="r">
                    {va ? <Pill p={ch / va} /> : <span className="pill flat">—</span>}
                  </td>
                  <td className="r num muted">
                    {d.cash ? '—' : signed(z.inv - a.inv, baseCur, 0)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function HistoryView({
  data,
  baseCur,
  todayFx,
  histScope,
  withDemat,
  onSetHistScope,
  onToggleDemat,
  onSnapNow,
  onViewRecord,
  onDeleteRecord,
}) {
  const scope = HIST_SCOPES[histScope] ? histScope : 'all';
  const [scopeLabel, pred, cashable] = HIST_SCOPES[scope];
  const wd = cashable && withDemat;
  const ser = data.history.map(rec =>
    Object.assign({ rec }, aggregate(pred, wd, rec, baseCur, todayFx))
  );
  const n = ser.length;

  const head = (
    <div className="page-head">
      <div>
        <h2>History</h2>
        <p>
          One record per month, saved automatically when you update values. All values in {baseCur}.
        </p>
      </div>
      <div className="actions">
        <button type="button" className="btn primary" onClick={onSnapNow}>
          <Icon name="history" cls="sm" /> Save snapshot now
        </button>
      </div>
    </div>
  );

  if (!n) {
    return (
      <div className="view">
        {head}
        <div className="card">
          <div className="empty">
            <div className="ico">
              <Icon name="history" />
            </div>
            <h3>No history yet</h3>
            <p>
              Once you add holdings, FinRack saves a record for every month automatically. You can
              also save one right now.
            </p>
            <div className="actions">
              <button type="button" className="btn primary" onClick={onSnapNow}>
                Save snapshot now
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const last = ser[n - 1];
  const prev = ser[n - 2];
  const first = ser[0];
  const mom = prev ? last.cur - prev.cur : 0;
  const growth = last.cur - first.cur;
  const newMoney = last.inv - first.inv;
  const mkt = last.pnl - first.pnl;
  const thisMonth = monthKey();

  return (
    <div className="view">
      {head}

      <div className="toolbar">
        <div className="seg scroll" role="group" aria-label="Scope">
          {Object.entries(HIST_SCOPES).map(([k, [l]]) => (
            <button
              key={k}
              type="button"
              className={scope === k ? 'on' : ''}
              onClick={() => onSetHistScope(k)}
            >
              {l}
            </button>
          ))}
        </div>
        {cashable ? (
          <div className="seg" role="group" aria-label="Demat cash">
            <button
              type="button"
              className={!withDemat ? 'on' : ''}
              onClick={() => onToggleDemat(false)}
            >
              Excl. demat cash
            </button>
            <button
              type="button"
              className={withDemat ? 'on' : ''}
              onClick={() => onToggleDemat(true)}
            >
              Incl. demat cash
            </button>
          </div>
        ) : null}
      </div>

      <div className="stat-grid">
        <div className="card stat">
          <div className="l">Latest · {fmtMonth(last.rec.period)}</div>
          <div className="v">{compact(last.cur, baseCur)}</div>
          <div className="s">
            {prev ? (
              <>
                <span className={cls(mom)} style={{ fontWeight: 600 }}>
                  {signed(mom, baseCur, 0)}
                </span>{' '}
                vs {fmtMonth(prev.rec.period, true)}
              </>
            ) : (
              'First record'
            )}
          </div>
        </div>
        <div className="card stat">
          <div className="l">Growth since {fmtMonth(first.rec.period, true)}</div>
          <div className={`v ${cls(growth)}`}>{signed(growth, baseCur, 0)}</div>
          <div className="s">
            {first.cur ? pct(growth / first.cur) : '—'} change in value
          </div>
        </div>
        <div className="card stat">
          <div className="l">New money invested</div>
          <div className="v">{signed(newMoney, baseCur, 0)}</div>
          <div className="s">since {fmtMonth(first.rec.period, true)}</div>
        </div>
        <div className="card stat">
          <div className="l">Market gain</div>
          <div className={`v ${cls(mkt)}`}>{signed(mkt, baseCur, 0)}</div>
          <div className="s">growth excluding new money</div>
        </div>
      </div>

      <div className="card">
        <div className="card-head">
          <div>
            <h3>Growth · {scopeLabel}</h3>
            <div className="sub">
              {n} monthly record{n === 1 ? '' : 's'}
              {cashable ? (withDemat ? ' · incl. demat cash' : ' · excl. demat cash') : ''}
            </div>
          </div>
          <div className="chart-legend">
            <span>
              <i className="sw cur" />
              Current value
            </span>
            <span>
              <i className="sw inv" />
              Invested
            </span>
          </div>
        </div>
        <div className="card-body">
          <GrowthChart ser={ser} baseCur={baseCur} />
          {n < 2 ? (
            <p className="muted sm" style={{ marginTop: '10px' }}>
              The chart fills in as a new record is added each month.
            </p>
          ) : null}
        </div>
      </div>

      <div className="card">
        <div className="card-head">
          <div>
            <h3>Records</h3>
            <div className="sub">{scopeLabel} · newest first</div>
          </div>
        </div>
        <div className="table-wrap">
          <table className="t">
            <thead>
              <tr>
                <th>Month</th>
                <th>Added on</th>
                <th className="r">Invested</th>
                <th className="r">Current value</th>
                <th className="r">P&amp;L</th>
                <th className="r">Return</th>
                <th className="r">vs previous</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {ser
                .map((p, i) => ({ p, i }))
                .reverse()
                .map(({ p, i }) => {
                  const r = p.rec;
                  const pr = ser[i - 1];
                  const d = pr ? p.cur - pr.cur : 0;
                  const [y, m] = r.period.split('-').map(Number);
                  const mShort = new Date(y, m - 1, 1).toLocaleDateString('en-IN', {
                    month: 'short',
                  });
                  const edited = r.updatedAt && r.updatedAt !== r.createdAt;
                  return (
                    <tr key={r.id}>
                      <td>
                        <div className="h-name">
                          <span className="h-ico cal">
                            <b>{mShort}</b>
                            <small>{y}</small>
                          </span>
                          <div style={{ minWidth: 0 }}>
                            <div className="nm">
                              {fmtMonth(r.period)}
                              {r.period === thisMonth ? (
                                <span className="badge" style={{ marginLeft: '6px' }}>
                                  This month
                                </span>
                              ) : null}
                            </div>
                            <div className="sub">
                              {new Set(r.holdings.map(h => h.sectionId)).size} of{' '}
                              {r.sections.length} sections updated
                            </div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <div className="main" style={{ fontWeight: 500 }}>
                          {fmtDateOnly(r.createdAt)}
                        </div>
                        <div className="sub">
                          {fmtTime(r.createdAt)}
                          {edited ? ` · updated ${fmtDateTime(r.updatedAt)}` : ''}
                        </div>
                      </td>
                      <td className="r">
                        <div className="main">{money(p.inv, baseCur, 0)}</div>
                      </td>
                      <td className="r">
                        <div className="main">{money(p.cur, baseCur, 0)}</div>
                      </td>
                      <td className="r">
                        <div className={`main ${cls(p.pnl)}`}>{signed(p.pnl, baseCur, 0)}</div>
                      </td>
                      <td className="r">
                        <Pill p={p.pct} has={p.has} />
                      </td>
                      <td className="r">
                        {pr ? (
                          <>
                            <div className={`main ${cls(d)}`}>{signed(d, baseCur, 0)}</div>
                            <div className="sub">{pr.cur ? pct(d / pr.cur) : '—'}</div>
                          </>
                        ) : (
                          <span className="faint">—</span>
                        )}
                      </td>
                      <td className="r">
                        <div className="row-actions">
                          <button
                            type="button"
                            className="icon-btn plain sm"
                            onClick={() => onViewRecord(r.id)}
                            title="View details"
                            aria-label={`View ${fmtMonth(r.period)}`}
                          >
                            <Icon name="eye" cls="sm" />
                          </button>
                          <button
                            type="button"
                            className="icon-btn plain sm danger"
                            onClick={() => onDeleteRecord(r.id)}
                            title="Delete record"
                            aria-label={`Delete ${fmtMonth(r.period)}`}
                          >
                            <Icon name="trash" cls="sm" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>
      </div>

      <CompareCard history={data.history} baseCur={baseCur} todayFx={todayFx} />

      <div className="note">
        <Icon name="info" cls="sm" />
        <span>
          <b>How history works:</b> FinRack keeps one record per calendar month. The first change
          you make in a month creates that month's record, and further changes in the same month
          update it, so updating between the 5th and 10th gives you a clean month-by-month history.
          Past months are never changed. "Save snapshot now" records the current state without
          editing anything.
        </span>
      </div>
    </div>
  );
}
