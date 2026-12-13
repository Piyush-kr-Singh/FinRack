import { MARKETS } from './constants';

export const uid = () =>
  window.crypto && crypto.randomUUID
    ? crypto.randomUUID()
    : 'id' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);

export const todayISO = () => {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};

export const num = v => {
  const n = parseFloat(String(v ?? '').replace(/[,\s₹$]/g, ''));
  return Number.isFinite(n) ? n : NaN;
};

export const sum = (arr, f) => arr.reduce((a, x) => a + (f ? f(x) : x), 0);

export const curOf = sec => MARKETS[sec.market].cur;
export const symOf = cur => (cur === 'INR' ? '₹' : '$');

const nfs = {};
function nf(cur, dp) {
  const k = cur + dp;
  return (
    nfs[k] ||
    (nfs[k] = new Intl.NumberFormat(cur === 'INR' ? 'en-IN' : 'en-US', {
      style: 'currency',
      currency: cur,
      minimumFractionDigits: dp,
      maximumFractionDigits: dp,
    }))
  );
}

export function money(v, cur = 'INR', dp = 2) {
  return nf(cur, dp).format(Number.isFinite(v) ? v : 0);
}

export function bigMoney(v, cur = 'INR') {
  return money(v, cur, Math.abs(v) >= 100000 ? 0 : 2);
}

export function compact(v, cur = 'INR') {
  const a = Math.abs(v);
  const s = v < 0 ? '−' : '';
  const y = symOf(cur);
  if (cur === 'INR') {
    if (a >= 1e7) return `${s}${y}${(a / 1e7).toFixed(2)} Cr`;
    if (a >= 1e5) return `${s}${y}${(a / 1e5).toFixed(2)} L`;
    return money(v, cur, a >= 1000 ? 0 : 2);
  }
  if (a >= 1e9) return `${s}${y}${(a / 1e9).toFixed(2)}B`;
  if (a >= 1e6) return `${s}${y}${(a / 1e6).toFixed(2)}M`;
  if (a >= 1e4) return `${s}${y}${(a / 1e3).toFixed(1)}K`;
  return money(v, cur, 2);
}

export function signed(v, cur = 'INR', dp = 2) {
  const z = Math.abs(v) < 0.005;
  return (z ? '' : v > 0 ? '+' : '−') + money(Math.abs(v), cur, dp);
}

export function pct(p) {
  if (!Number.isFinite(p)) return '—';
  return (p > 0 ? '+' : '') + (p * 100).toFixed(2) + '%';
}

export function cls(v) {
  return Math.abs(v) < 1e-9 ? 'flat' : v > 0 ? 'gain' : 'loss';
}

export function fmtDate(iso) {
  if (!iso) return '—';
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function secColor(sec, allSections = [], list = []) {
  let i = allSections.findIndex(s => s.id === sec.id);
  if (i < 0) i = list.findIndex(s => s.id === sec.id);
  return `var(--c${(Math.max(0, i) % 8) + 1})`;
}

export const monthKey = () => todayISO().slice(0, 7);

export function fmtMonth(p, short = false) {
  const [y, m] = p.split('-').map(Number);
  const d = new Date(y, m - 1, 1);
  return short
    ? `${d.toLocaleDateString('en-IN', { month: 'short' })} '${String(y).slice(2)}`
    : d.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
}

export const fmtDateOnly = iso =>
  iso
    ? new Date(iso).toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : '—';

export const fmtTime = iso =>
  iso
    ? new Date(iso).toLocaleTimeString('en-IN', {
        hour: 'numeric',
        minute: '2-digit',
      })
    : '';

export const fmtDateTime = iso => (iso ? `${fmtDateOnly(iso)}, ${fmtTime(iso)}` : '—');
