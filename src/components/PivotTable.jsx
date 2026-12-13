import React from 'react';
import { TYPES } from '../utils/constants';
import { compact } from '../utils/format';
import { P, aggregate, typesInUse } from '../utils/portfolio';
import { Pill } from './Icon';

export function PivotTable({ ds, baseCur, todayFx }) {
  const types = typesInUse(ds);
  const mk = ['IN', 'US'];
  const A = (pred, wd = false) => aggregate(pred, wd, ds, baseCur, todayFx);

  const cell = (a, has = a.secs > 0, k = '') =>
    has ? (
      <td className={k}>
        <div className="pc-cur">{compact(a.cur, baseCur)}</div>
        <div className="pc-sub">
          Inv {compact(a.inv, baseCur)} <Pill p={a.pct} has={a.has} />
        </div>
      </td>
    ) : (
      <td className={k}>
        <span className="faint">—</span>
      </td>
    );

  const cashCell = (a, k = '') => (
    <td className={k}>
      <div className="pc-cur">{compact(a.cash, baseCur)}</div>
      <div className="pc-sub">cash</div>
    </td>
  );

  return (
    <div className="card">
      <div className="card-head">
        <div>
          <h3>Market × asset class</h3>
          <div className="sub">Current value, invested and return for each combination (in {baseCur})</div>
        </div>
      </div>
      <div className="table-wrap">
        <table className="pivot">
          <thead>
            <tr>
              <th></th>
              <th>India</th>
              <th>United States</th>
              <th className="col-all">Both markets</th>
            </tr>
          </thead>
          <tbody>
            {types.map(t => (
              <tr key={t}>
                <th>{TYPES[t].plural}</th>
                {cell(A(P.mt('IN', t)))}
                {cell(A(P.mt('US', t)))}
                {cell(A(P.t(t)), undefined, 'col-all')}
              </tr>
            ))}
            <tr className="sep">
              <th>Total investments</th>
              {mk.map(m => (
                <React.Fragment key={m}>{cell(A(P.m(m)), true)}</React.Fragment>
              ))}
              {cell(A(P.all), true, 'col-all')}
            </tr>
            <tr>
              <th>Demat cash</th>
              {mk.map(m => (
                <React.Fragment key={m}>{cashCell(A(P.m(m)))}</React.Fragment>
              ))}
              {cashCell(A(P.all), 'col-all')}
            </tr>
            <tr className="grand">
              <th>Total incl. demat cash</th>
              {mk.map(m => (
                <React.Fragment key={m}>{cell(A(P.m(m), true), true)}</React.Fragment>
              ))}
              {cell(A(P.all, true), true, 'col-all')}
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
