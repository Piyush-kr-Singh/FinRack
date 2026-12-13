import { K } from './constants';
import { LS } from './storage';
import { todayISO } from './format';

async function fetchJSON(url, ms = 7000) {
  const c = new AbortController();
  const t = setTimeout(() => c.abort(), ms);
  try {
    const r = await fetch(url, { signal: c.signal, cache: 'no-store' });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return await r.json();
  } finally {
    clearTimeout(t);
  }
}

export const FX = {
  cache: LS.get(K.fx, {}),
  pending: {},
  sources(date, isToday) {
    const d = isToday ? 'latest' : date;
    return [
      ['Frankfurter', async () => (await fetchJSON(`https://api.frankfurter.dev/v1/${d}?base=USD&symbols=INR`)).rates.INR],
      ['Frankfurter', async () => (await fetchJSON(`https://api.frankfurter.app/${d}?from=USD&to=INR`)).rates.INR],
      ['currency-api', async () => (await fetchJSON(`https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@${d}/v1/currencies/usd.min.json`)).usd.inr],
    ];
  },
  async get(date, { force = false } = {}) {
    const t = todayISO();
    if (!date || date > t) date = t;
    if (!force && this.cache[date]) return { rate: this.cache[date], src: 'cache', date };
    if (this.pending[date]) return this.pending[date];
    const p = (async () => {
      for (const [name, fn] of this.sources(date, date === t)) {
        try {
          const r = Number(await fn());
          if (r > 0) {
            this.cache[date] = Math.round(r * 10000) / 10000;
            LS.set(K.fx, this.cache);
            return { rate: this.cache[date], src: name, date };
          }
        } catch {
          // try next source
        }
      }
      return null;
    })();
    this.pending[date] = p;
    try {
      return await p;
    } finally {
      delete this.pending[date];
    }
  },
  latest() {
    const ds = Object.keys(this.cache).sort();
    return ds.length ? this.cache[ds[ds.length - 1]] : null;
  },
  clear() {
    this.cache = {};
    LS.set(K.fx, {});
  },
};
