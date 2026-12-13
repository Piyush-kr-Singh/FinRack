import React, { useEffect, useRef, useState } from 'react';
import { cls, compact, fmtMonth, money, pct, signed, sum } from '../utils/format';
import { niceTicks } from '../utils/portfolio';

export function DonutChart({ items, centerLabel, centerValue, baseCur }) {
  const total = sum(items, i => Math.max(0, i.value));
  const R = 64;
  const C = 2 * Math.PI * R;
  const SW = 18;
  let off = 0;
  const visible = total > 0 ? items.filter(i => i.value > 0) : [];

  return (
    <svg className="donut" viewBox="0 0 170 170" role="img" aria-label="Allocation chart">
      <circle cx="85" cy="85" r={R} fill="none" stroke="var(--surface-3)" strokeWidth={SW} />
      {visible.map((i, idx) => {
        const len = (i.value / total) * C;
        const gap = visible.length > 1 ? Math.min(2.5, len * 0.3) : 0;
        const dashOffset = -off;
        off += len;
        return (
          <circle
            key={i.label + idx}
            cx="85"
            cy="85"
            r={R}
            fill="none"
            stroke={i.color}
            strokeWidth={SW}
            strokeDasharray={`${Math.max(0.01, len - gap)} ${C}`}
            strokeDashoffset={dashOffset}
            transform="rotate(-90 85 85)"
          >
            <title>{`${i.label}: ${compact(i.value, baseCur)}`}</title>
          </circle>
        );
      })}
      <text x="85" y="80" textAnchor="middle" fontSize="11" fontWeight="600" style={{ fill: 'var(--muted)' }}>
        {centerLabel}
      </text>
      <text x="85" y="100" textAnchor="middle" fontSize="16" fontWeight="800">
        {centerValue}
      </text>
    </svg>
  );
}

export function SplitBar({ title, items, baseCur }) {
  const total = sum(items, i => Math.max(0, i.value));
  const visible = total > 0 ? items.filter(i => i.value > 0) : [];

  return (
    <div className="split-block">
      <div className="split-title">
        <span>{title}</span>
        <span className="muted num">{compact(total, baseCur)}</span>
      </div>
      <div className="split">
        {visible.map((i, idx) => (
          <span
            key={i.label + idx}
            style={{ width: `${((i.value / total) * 100).toFixed(2)}%`, background: i.color }}
            title={i.label}
          />
        ))}
      </div>
      <div className="split-legend">
        {items.map((i, idx) => (
          <div key={i.label + idx}>
            <i style={{ background: i.color }} />
            {i.label}{' '}
            <b>{total > 0 ? ((Math.max(0, i.value) / total) * 100).toFixed(1) : '0.0'}%</b>
          </div>
        ))}
      </div>
    </div>
  );
}

export function GrowthChart({ ser, baseCur }) {
  const containerRef = useRef(null);
  const svgRef = useRef(null);
  const tipRef = useRef(null);
  const [width, setWidth] = useState(640);
  const [hoverIdx, setHoverIdx] = useState(null);
  const [tipPos, setTipPos] = useState({ left: 0, top: 0 });

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const updateWidth = () => {
      const w = Math.max(280, el.clientWidth);
      setWidth(w);
    };
    updateWidth();

    let ro;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(updateWidth);
      ro.observe(el);
    }
    let rzT;
    const onResize = () => {
      clearTimeout(rzT);
      rzT = setTimeout(updateWidth, 120);
    };
    window.addEventListener('resize', onResize);
    return () => {
      if (ro) ro.disconnect();
      clearTimeout(rzT);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  const n = ser.length;
  if (!n) return <div id="growth" className="chart" ref={containerRef} />;

  const W = width;
  const small = W < 520;
  const H = small ? 220 : 290;
  const pl = small ? 56 : 72;
  const pr = 18;
  const pt = 16;
  const pb = 30;
  const iw = W - pl - pr;
  const ih = H - pt - pb;

  const vals = ser.flatMap(p => [p.inv, p.cur]);
  let lo = Math.min(...vals);
  let hi = Math.max(...vals);
  const pad = (hi - lo) * 0.18 || hi * 0.1 || 1;
  const ticks = niceTicks(Math.max(0, lo - pad), hi + pad, small ? 3 : 4);
  lo = ticks[0];
  hi = ticks[ticks.length - 1];

  const X = i => (n === 1 ? pl + iw / 2 : pl + (i * iw) / (n - 1));
  const Y = v => pt + (1 - (v - lo) / (hi - lo)) * ih;

  const line = k => ser.map((p, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)},${Y(p[k]).toFixed(1)}`).join('');
  const area = n > 1 ? `${line('cur')}L${X(n - 1).toFixed(1)},${pt + ih}L${X(0).toFixed(1)},${pt + ih}Z` : '';
  const step = Math.max(1, Math.ceil(n / Math.max(1, Math.floor(iw / 64))));

  const handlePointer = e => {
    const svg = svgRef.current;
    if (!svg) return;
    const x = e.clientX - svg.getBoundingClientRect().left;
    const i = n === 1 ? 0 : Math.max(0, Math.min(n - 1, Math.round(((x - pl) / iw) * (n - 1))));
    setHoverIdx(i);
  };

  useEffect(() => {
    if (hoverIdx == null || !tipRef.current) return;
    const p = ser[hoverIdx];
    if (!p) return;
    const cx = X(hoverIdx);
    const tw = tipRef.current.offsetWidth || 210;
    const th = tipRef.current.offsetHeight || 90;
    let left = cx + 14;
    if (left + tw > W) left = cx - tw - 14;
    if (left < 0) left = 0;
    const top = Math.max(0, Math.min(Y(p.cur) - th / 2, H - th));
    setTipPos({ left, top });
  }, [hoverIdx, W, H, ser]);

  const hovered = hoverIdx != null ? ser[hoverIdx] : null;
  const hx = hoverIdx != null ? X(hoverIdx) : 0;

  return (
    <div id="growth" className="chart" ref={containerRef}>
      <svg
        ref={svgRef}
        width={W}
        height={H}
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label="Growth of current value versus invested amount"
        onPointerMove={handlePointer}
        onPointerDown={handlePointer}
        onPointerLeave={() => setHoverIdx(null)}
      >
        <defs>
          <linearGradient id="gArea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="var(--accent)" stopOpacity=".26" />
            <stop offset="1" stopColor="var(--accent)" stopOpacity="0" />
          </linearGradient>
        </defs>
        {ticks.map(t => (
          <React.Fragment key={t}>
            <line x1={pl} x2={W - pr} y1={Y(t)} y2={Y(t)} className="grid" />
            <text x={pl - 10} y={Y(t) + 4} textAnchor="end" className="ax">
              {compact(t, baseCur)}
            </text>
          </React.Fragment>
        ))}
        {area ? <path d={area} fill="url(#gArea)" /> : null}
        {n > 1 ? (
          <>
            <path d={line('inv')} className="ln-inv" />
            <path d={line('cur')} className="ln-cur" />
          </>
        ) : null}
        {ser.map((p, i) => (
          <circle
            key={p.rec.id}
            cx={X(i)}
            cy={Y(p.cur)}
            r={n > 24 ? 2 : 3.5}
            className="pt"
          />
        ))}
        {ser.map((p, i) =>
          (n - 1 - i) % step === 0 ? (
            <text key={p.rec.id + 'lbl'} x={X(i)} y={H - 8} textAnchor="middle" className="ax">
              {fmtMonth(p.rec.period, true)}
            </text>
          ) : null
        )}
        <g className="hover" style={{ display: hovered ? undefined : 'none' }}>
          <line className="xh" x1={hx} x2={hx} y1={pt} y2={pt + ih} />
          <circle className="hp-inv" r="4.5" cx={hx} cy={hovered ? Y(hovered.inv) : 0} />
          <circle className="hp-cur" r="5.5" cx={hx} cy={hovered ? Y(hovered.cur) : 0} />
        </g>
      </svg>
      <div
        ref={tipRef}
        className="chart-tip"
        hidden={!hovered}
        style={hovered ? { left: `${tipPos.left}px`, top: `${tipPos.top}px` } : undefined}
      >
        {hovered ? (
          <>
            <b>{fmtMonth(hovered.rec.period)}</b>
            <div>
              <i className="sw cur" />
              Current<span>{money(hovered.cur, baseCur, 0)}</span>
            </div>
            <div>
              <i className="sw inv" />
              Invested<span>{money(hovered.inv, baseCur, 0)}</span>
            </div>
            <div className={cls(hovered.pnl)}>
              P&amp;L<span>{`${signed(hovered.pnl, baseCur, 0)} · ${pct(hovered.pct)}`}</span>
            </div>
          </>
        ) : null}
      </div>
    </div>
  );
}
