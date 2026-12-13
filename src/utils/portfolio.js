import { MARKETS, TYPES } from './constants';
import { FX } from './fx';
import { curOf, monthKey, sum, todayISO, uid } from './format';

export const clone = o => JSON.parse(JSON.stringify(o));

export function newSection(name, market, type, hasDemat) {
  return {
    id: uid(),
    name,
    market,
    type,
    hasDemat: !!hasDemat,
    demat: { amount: 0, date: todayISO(), fx: null },
  };
}

export function newData(base = 'INR') {
  return {
    schema: 1,
    createdAt: new Date().toISOString(),
    lastBackup: null,
    settings: { base },
    sections: [
      newSection('Indian Stocks', 'IN', 'stock', true),
      newSection('Indian Mutual Funds', 'IN', 'fund', false),
      newSection('US Stocks', 'US', 'stock', true),
      newSection('US ETFs & Funds', 'US', 'fund', false),
    ],
    holdings: [],
    history: [],
  };
}

export function migrate(raw) {
  if (!raw || typeof raw !== 'object') throw new Error('Invalid data');
  const d = clone(raw);
  d.schema = d.schema || 1;
  d.settings = Object.assign({ base: 'INR' }, d.settings || {});
  if (!['INR', 'USD'].includes(d.settings.base)) d.settings.base = 'INR';
  d.sections = Array.isArray(d.sections) ? d.sections : [];
  d.holdings = Array.isArray(d.holdings) ? d.holdings : [];
  d.sections.forEach(s => {
    s.id = s.id || uid();
    s.name = String(s.name || 'Untitled');
    if (!MARKETS[s.market]) s.market = 'IN';
    if (!TYPES[s.type]) s.type = 'other';
    s.hasDemat = !!s.hasDemat;
    s.demat = Object.assign({ amount: 0, date: todayISO(), fx: null }, s.demat || {});
  });
  const ids = new Set(d.sections.map(s => s.id));
  d.holdings = d.holdings
    .filter(h => h && ids.has(h.sectionId))
    .map(h =>
      Object.assign(
        {
          id: uid(),
          name: 'Holding',
          ticker: '',
          invested: 0,
          current: 0,
          investedDate: todayISO(),
          currentDate: todayISO(),
          investedFx: null,
          currentFx: null,
          notes: '',
        },
        h
      )
    );
  d.history = (Array.isArray(d.history) ? d.history : [])
    .filter(r => r && /^\d{4}-\d{2}$/.test(r.period))
    .map(r =>
      Object.assign(
        {
          id: uid(),
          createdAt: new Date().toISOString(),
          sections: [],
          holdings: [],
        },
        r,
        {
          sections: Array.isArray(r.sections)
            ? r.sections.map(s => ({
                ...s,
                id: s.id || uid(),
                name: String(s.name || 'Untitled'),
                market: MARKETS[s.market] ? s.market : 'IN',
                type: TYPES[s.type] ? s.type : 'other',
                hasDemat: !!s.hasDemat,
                demat: Object.assign({ amount: 0, date: todayISO(), fx: null }, s.demat || {}),
              }))
            : [],
          holdings: Array.isArray(r.holdings) ? r.holdings : [],
        }
      )
    )
    .map(r => Object.assign(r, { updatedAt: r.updatedAt || r.createdAt }))
    .sort((a, b) => a.period.localeCompare(b.period));
  return d;
}

export function conv(amount, cur, fx, baseCur, todayFx) {
  amount = Number(amount) || 0;
  if (cur === baseCur) return amount;
  const r = Number(fx) || FX.latest() || todayFx;
  if (!r) return 0;
  return cur === 'USD' ? amount * r : amount / r;
}

export function holdingBase(h, sec, baseCur, todayFx) {
  const c = curOf(sec);
  return {
    inv: conv(h.invested, c, h.investedFx, baseCur, todayFx),
    cur: conv(h.current, c, h.currentFx, baseCur, todayFx),
  };
}

export function dematBase(sec, baseCur, todayFx) {
  return sec.hasDemat && sec.demat && Number(sec.demat.amount)
    ? conv(sec.demat.amount, curOf(sec), sec.demat.fx, baseCur, todayFx)
    : 0;
}

export function holdingsOf(secId, ds) {
  return ds.holdings.filter(h => h.sectionId === secId);
}

export function aggregate(pred, withDemat = false, ds, baseCur, todayFx) {
  let inv = 0;
  let cur = 0;
  let cash = 0;
  let n = 0;
  let secs = 0;
  for (const sec of ds.sections) {
    if (!pred(sec)) continue;
    secs++;
    for (const h of holdingsOf(sec.id, ds)) {
      const v = holdingBase(h, sec, baseCur, todayFx);
      inv += v.inv;
      cur += v.cur;
      n++;
    }
    cash += dematBase(sec, baseCur, todayFx);
  }
  if (withDemat) {
    inv += cash;
    cur += cash;
  }
  return {
    inv,
    cur,
    cash,
    pnl: cur - inv,
    pct: inv ? (cur - inv) / inv : 0,
    n,
    secs,
    has: inv > 0,
  };
}

export const P = {
  all: () => true,
  m: m => s => s.market === m,
  t: t => s => s.type === t,
  mt: (m, t) => s => s.market === m && s.type === t,
  id: id => s => s.id === id,
};

export const typesInUse = ds => Object.keys(TYPES).filter(t => ds.sections.some(s => s.type === t));

export const hasContent = data =>
  data.holdings.length > 0 || data.sections.some(s => s.hasDemat && +(s.demat && s.demat.amount) > 0);

export function recordSnapshot(data, manual = false) {
  if (!hasContent(data)) return { data, rec: null, changed: false };
  const next = clone(data);
  const period = monthKey();
  const now = new Date().toISOString();
  const content = { sections: clone(next.sections), holdings: clone(next.holdings) };
  let rec = next.history.find(h => h.period === period);
  if (rec) {
    const same =
      JSON.stringify([rec.sections, rec.holdings]) === JSON.stringify([content.sections, content.holdings]);
    if (same && !manual) return { data, rec, changed: false };
    Object.assign(rec, content, { updatedAt: now });
  } else {
    rec = Object.assign({ id: uid(), period, createdAt: now, updatedAt: now }, content);
    next.history.push(rec);
    next.history.sort((a, b) => a.period.localeCompare(b.period));
  }
  return { data: next, rec, changed: true };
}

export function seedHistory(data) {
  if (!data.history.length && hasContent(data)) {
    return recordSnapshot(data, false);
  }
  return { data, rec: null, changed: false };
}

export const HIST_SCOPES = {
  all: ['Total portfolio', P.all, true],
  IN: ['India', P.m('IN'), true],
  US: ['United States', P.m('US'), true],
  stock: ['Stocks', P.t('stock'), false],
  fund: ['Funds & ETFs', P.t('fund'), false],
};

export function niceTicks(lo, hi, count = 4) {
  if (!(hi > lo)) hi = lo + 1;
  const raw = (hi - lo) / count;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const nrm = raw / mag;
  const step = (nrm < 1.5 ? 1 : nrm < 3 ? 2 : nrm < 7 ? 5 : 10) * mag;
  const out = [];
  const end = Math.ceil(hi / step) * step;
  for (let v = Math.floor(lo / step) * step; v <= end + step * 1e-9; v += step) {
    out.push(Math.round(v * 1e6) / 1e6);
  }
  return out;
}

export { sum };
