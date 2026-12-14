import React from 'react';
import { TYPES } from '../utils/constants';
import { bigMoney, cls, compact, curOf, fmtDate, secColor, signed, sum } from '../utils/format';
import { P, aggregate, dematBase, holdingsOf, typesInUse } from '../utils/portfolio';
import { DonutChart, SplitBar } from './Charts';
import { Icon, MarketBadge, Pill } from './Icon';

export function DashboardView({
  data,
  profileMeta,
  withDemat,
  baseCur,
  todayFx,
  onToggleDemat,
  onNav,
  onUpdateValues,
  onAddSection,
}) {
  const tot = aggregate(P.all, withDemat, data, baseCur, todayFx);
  const ind = aggregate(P.m('IN'), withDemat, data, baseCur, todayFx);
  const us = aggregate(P.m('US'), withDemat, data, baseCur, todayFx);
  const st = aggregate(P.t('stock'), false, data, baseCur, todayFx);
  const fu = aggregate(P.t('fund'), false, data, baseCur, todayFx);

  const hour = new Date().getHours();
  const greet = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const first = (profileMeta.name || '').split(' ')[0];

  const allocItems = data.sections.map(s => ({
    label: s.name,
    value: aggregate(P.id(s.id), false, data, baseCur, todayFx).cur,
    color: secColor(s, data.sections),
  }));
  if (withDemat && tot.cash > 0) {
    allocItems.push({ label: 'Demat cash', value: tot.cash, color: 'var(--c-cash)' });
  }
  const allocTotal = sum(allocItems, i => i.value);

  const typeItems = typesInUse(data).map((t, i) => ({
    label: TYPES[t].plural,
    value: aggregate(P.t(t), false, data, baseCur, todayFx).cur,
    color: ['var(--c1)', 'var(--c2)', 'var(--c3)'][i],
  }));
  if (withDemat && tot.cash > 0) {
    typeItems.push({ label: 'Demat cash', value: tot.cash, color: 'var(--c-cash)' });
  }

  const cardKeyDown = (e, targetView) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onNav(targetView);
    }
  };

  const kpi = (label, badge, a, view) => (
    <div
      className="card kpi"
      role="button"
      tabIndex={0}
      onClick={() => onNav(view)}
      onKeyDown={e => cardKeyDown(e, view)}
    >
      <div className="kpi-head">
        <span className="kpi-label">{label}</span>
        {badge}
      </div>
      <div className="kpi-value">{compact(a.cur, baseCur)}</div>
      <div className="kpi-foot">
        <span>Invested {compact(a.inv, baseCur)}</span>
        <Pill p={a.pct} has={a.has} />
      </div>
    </div>
  );

  return (
    <div className="view">
      <div className="page-head">
        <div>
          <h2>
            {greet}
            {first ? ', ' + first : ''}
          </h2>
          <p>
            Here's how your investments stand today, in{' '}
            {baseCur === 'INR' ? 'Indian Rupees' : 'US Dollars'}.
          </p>
        </div>
        <div className="actions">
          <button type="button" className="btn" onClick={() => onNav('aggregation')}>
            <Icon name="layers" cls="sm" /> Full breakdown
          </button>
        </div>
      </div>

      <div className="g-hero">
        <div className="hero">
          <div className="hero-top">
            <div className="eyebrow">
              <Icon name="wallet" cls="sm" /> Total portfolio value ·{' '}
              {withDemat ? 'incl. demat cash' : 'excl. demat cash'}
            </div>
            <div className="seg" role="group" aria-label="Demat cash">
              <button
                type="button"
                className={!withDemat ? 'on' : ''}
                onClick={() => onToggleDemat(false)}
              >
                Investments
              </button>
              <button
                type="button"
                className={withDemat ? 'on' : ''}
                onClick={() => onToggleDemat(true)}
              >
                + Demat cash
              </button>
            </div>
          </div>
          <div className="big">{bigMoney(tot.cur, baseCur)}</div>
          <div className="delta">
            <span>{signed(tot.pnl, baseCur)}</span>
            <Pill p={tot.pct} has={tot.has} />
            <span style={{ color: 'var(--on-hero-2)', fontWeight: 500 }}>all-time</span>
          </div>
          <div className="stats">
            <div>
              <span>Invested</span>
              <b>{compact(tot.inv, baseCur)}</b>
            </div>
            <div>
              <span>Sections updated</span>
              <b>
                {data.sections.filter(s => holdingsOf(s.id, data).length).length} /{' '}
                {data.sections.length}
              </b>
            </div>
            <div>
              <span>Demat cash</span>
              <b>{compact(tot.cash, baseCur)}</b>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-head">
            <h3>Exposure</h3>
            <span className="sub">{withDemat ? 'incl.' : 'excl.'} demat cash</span>
          </div>
          <div className="card-body">
            <SplitBar
              title="By market"
              items={[
                { label: 'India', value: ind.cur, color: 'var(--c8)' },
                { label: 'United States', value: us.cur, color: 'var(--c5)' },
              ]}
              baseCur={baseCur}
            />
            <SplitBar title="By asset class" items={typeItems} baseCur={baseCur} />
          </div>
        </div>
      </div>

      <div className="g-4">
        {kpi('Indian market', <MarketBadge market="IN" />, ind, 'aggregation')}
        {kpi('US market', <MarketBadge market="US" />, us, 'aggregation')}
        {kpi(
          'Stocks · both markets',
          <span className="badge">Stocks</span>,
          st,
          'aggregation'
        )}
        {kpi(
          'Funds & ETFs · both markets',
          <span className="badge">Funds</span>,
          fu,
          'aggregation'
        )}
      </div>

      <div className="g-2">
        <div className="card">
          <div className="card-head">
            <h3>Allocation</h3>
            <span className="sub">by section · current value</span>
          </div>
          <div className="card-body">
            <div className="alloc">
              <DonutChart
                items={allocItems}
                centerLabel="Total"
                centerValue={compact(allocTotal, baseCur)}
                baseCur={baseCur}
              />
              <div className="legend">
                {allocItems.map((i, idx) => (
                  <div key={i.label + idx} className="legend-row">
                    <i style={{ background: i.color }} />
                    <span className="n">{i.label}</span>
                    <span className="v">{compact(i.value, baseCur)}</span>
                    <span className="p">
                      {allocTotal ? ((i.value / allocTotal) * 100).toFixed(1) : '0.0'}%
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-head">
            <h3>Sections</h3>
            <button type="button" className="btn sm" onClick={onAddSection}>
              <Icon name="plus" cls="sm" /> Add section
            </button>
          </div>
          <div className="card-body">
            <div
              className="g-sections"
              style={{ gridTemplateColumns: 'repeat(auto-fill,minmax(220px,1fr))' }}
            >
              {data.sections.length ? (
                data.sections.map(s => {
                  const a = aggregate(P.id(s.id), false, data, baseCur, todayFx);
                  const hs = holdingsOf(s.id, data);
                  const n = hs.length;
                  const c = curOf(s);
                  const natCur = sum(hs, h => +h.current || 0);
                  const targetView = 'section:' + s.id;
                  const lastDate = n ? hs.map(h => h.currentDate).sort().pop() : '';

                  return (
                    <div
                      key={s.id}
                      className="card sec-card"
                      role="button"
                      tabIndex={0}
                      onClick={() => onNav(targetView)}
                      onKeyDown={e => cardKeyDown(e, targetView)}
                    >
                      <span className="bar" style={{ background: secColor(s, data.sections) }} />
                      <div className="top">
                        <div>
                          <h4>{s.name}</h4>
                          <div className="tags">
                            <MarketBadge market={s.market} />
                            <span className="badge">{TYPES[s.type].plural}</span>
                          </div>
                        </div>
                        <Pill p={a.pct} has={a.has} />
                      </div>
                      <div className="val">{compact(a.cur, baseCur)}</div>
                      <div className="muted sm num">
                        {c !== baseCur ? `${compact(natCur, c)} · ` : ''}Invested{' '}
                        {compact(a.inv, baseCur)}
                      </div>
                      <div className="foot">
                        <span>{n ? 'As of ' + fmtDate(lastDate) : 'No values yet'}</span>
                        {s.hasDemat ? (
                          <span>
                            Demat cash{' '}
                            <b className="num" style={{ color: 'var(--text)' }}>
                              {compact(dematBase(s, baseCur, todayFx), baseCur)}
                            </b>
                          </span>
                        ) : (
                          <span className={`${cls(a.pnl)} num`} style={{ fontWeight: 600 }}>
                            {signed(a.pnl, baseCur, 0)}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })
              ) : (
                <p className="muted">No sections yet.</p>
              )}
            </div>
          </div>
        </div>
      </div>

      {!data.holdings.length ? (
        <div className="card">
          <div className="empty">
            <div className="ico">
              <Icon name="trend" />
            </div>
            <h3>Add your first values</h3>
            <p>
              For each section, enter the total invested and current value as of today. Values are
              converted at the USD/INR rate on that date.
            </p>
            <div className="actions">
              {data.sections.slice(0, 4).map(s => (
                <button
                  key={s.id}
                  type="button"
                  className="btn sm"
                  onClick={() => onUpdateValues(s.id)}
                >
                  <Icon name="plus" cls="sm" /> {s.name}
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
