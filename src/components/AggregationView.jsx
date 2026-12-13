import React from 'react';
import { MARKETS, TYPES } from '../utils/constants';
import { cls, money, signed } from '../utils/format';
import { P, aggregate, typesInUse } from '../utils/portfolio';
import { Icon, Pill } from './Icon';
import { PivotTable } from './PivotTable';

export function AggregationView({ data, baseCur, todayFx }) {
  const types = typesInUse(data);
  const mk = ['IN', 'US'];
  const A = (pred, wd = false) => aggregate(pred, wd, data, baseCur, todayFx);

  const row = (key, label, a, { cash = false, total = false } = {}) => (
    <tr key={key} className={total ? 'total' : ''}>
      <td>{label}</td>
      <td className="r num">{money(a.inv, baseCur)}</td>
      <td className="r num">{money(a.cur, baseCur)}</td>
      <td className={`r num ${cash ? '' : cls(a.pnl)}`}>
        {cash ? '—' : signed(a.pnl, baseCur)}
      </td>
      <td className="r">
        {cash ? <span className="pill flat">cash</span> : <Pill p={a.pct} has={a.has} />}
      </td>
    </tr>
  );

  const cashA = pred => {
    const a = A(pred);
    return { inv: a.cash, cur: a.cash, pnl: 0, pct: 0, has: false };
  };

  const group = title => (
    <tr className="group">
      <th colSpan={5}>{title}</th>
    </tr>
  );

  return (
    <div className="view">
      <div className="page-head">
        <div>
          <h2>Aggregation</h2>
          <p>All values in {baseCur}. Switch the reporting currency from the top bar.</p>
        </div>
      </div>

      <PivotTable ds={data} baseCur={baseCur} todayFx={todayFx} />

      <div className="card">
        <div className="card-head">
          <div>
            <h3>Detailed breakdown</h3>
            <div className="sub">Every aggregation, with and without demat cash</div>
          </div>
        </div>
        <div className="table-wrap">
          <table className="t">
            <thead>
              <tr>
                <th>Combination</th>
                <th className="r">Invested</th>
                <th className="r">Current</th>
                <th className="r">P&amp;L</th>
                <th className="r">Return</th>
              </tr>
            </thead>
            <tbody>
              {group('Market × asset class')}
              {mk.flatMap(m =>
                types
                  .filter(t => data.sections.some(s => s.market === m && s.type === t))
                  .map(t =>
                    row(
                      `mt-${m}-${t}`,
                      `${MARKETS[m].label} · ${TYPES[t].plural}`,
                      A(P.mt(m, t))
                    )
                  )
              )}
              {group('Asset class · both markets')}
              {types.map(t => row(`t-${t}`, TYPES[t].all, A(P.t(t))))}
              {group('By market')}
              {mk.flatMap(m => [
                row(`m-ex-${m}`, `${MARKETS[m].label} · excl. demat cash`, A(P.m(m))),
                row(`m-in-${m}`, `${MARKETS[m].label} · incl. demat cash`, A(P.m(m), true)),
              ])}
              {group('Demat cash')}
              {mk.map(m =>
                row(`cash-${m}`, `${MARKETS[m].label} demat cash`, cashA(P.m(m)), {
                  cash: true,
                })
              )}
              {row('cash-all', 'Total demat cash', cashA(P.all), { cash: true })}
              {group('Portfolio')}
              {row('tot-ex', 'Total · excl. demat cash', A(P.all), { total: true })}
              {row('tot-in', 'Total · incl. demat cash', A(P.all, true), { total: true })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="note">
        <Icon name="info" cls="sm" />
        <span>
          <b>How conversion works:</b> each section's values (invested, current and demat cash)
          are converted at the USD/INR rate on the "as of" date you entered them, so every month in
          History keeps the exchange rate of its own date. "Incl. demat cash" adds the cash to both
          invested and current, so P&amp;L is unchanged while return % is diluted.
        </span>
      </div>
    </div>
  );
}
