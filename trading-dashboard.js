// The data and all the arithmetic for a sample trading dashboard. No libraries.
// Every company, ticker and price is invented. Money is kept in whole cents, so sums are exact.
const TradingDashboard = (() => {
  const RANGES = ['1D', '1W', '1M', '1Y'], TYPES = ['Shares', 'Funds', 'Bonds', 'Property', 'Cash'];
  const AS_OF = '2026-12-18'; // the sample trading day, a Friday
  const MINUS = '\u2212', NONE = '\u2013';

  // ---- Sample data -------------------------------------------------------------------------
  // Small seeded random number source: the same seed always gives the same data.
  const random = seed => { let s = seed >>> 0; return () => { s = (s + 0x9E3779B9) >>> 0; let x = s; x = Math.imul(x ^ (x >>> 16), 0x21F0AAAD); x = Math.imul(x ^ (x >>> 15), 0x735A2D97); return ((x ^ (x >>> 15)) >>> 0) / 4294967296; }; };
  const bell = r => (r() + r() + r() + r() + r() + r() - 3) * Math.SQRT2; // roughly normal, spread of 1

  // ticker, name, type, sector, quantity, starting price in dollars, yearly drift, daily movement
  const BOOK = [
    ['SWORLD', 'Sample World Fund', 'Funds', 'Global shares', 420, 118, 0.11, 0.007],
    ['VELQRN', 'Velquarn Systems', 'Shares', 'Technology', 185, 164, 0.24, 0.015],
    ['SGOV31', 'Sample Government Bond 2031', 'Bonds', 'Government', 310, 97, 0.02, 0.002],
    ['OSTRAN', 'Ostrana Health', 'Shares', 'Health care', 240, 88, 0.13, 0.011],
    ['KESTLY', 'Kestaly Semiconductors', 'Shares', 'Technology', 96, 205, 0.2, 0.019],
    ['SBROAD', 'Sample Broad Market Fund', 'Funds', 'Home shares', 260, 74, 0.09, 0.008],
    ['MERPRO', 'Merrowdale Property', 'Property', 'Commercial property', 540, 31, -0.05, 0.009],
    ['QUILLM', 'Quillmere Foods', 'Shares', 'Consumer goods', 310, 46, 0.04, 0.008],
    ['SCORPB', 'Sample Corporate Bond Fund', 'Bonds', 'Corporate', 205, 52, 0.03, 0.003],
    ['TARNVK', 'Tarnvik Energy', 'Shares', 'Energy', 275, 39, -0.16, 0.015],
    ['HALVRN', 'Halvoren Logistics', 'Shares', 'Industrials', 130, 63, 0.06, 0.013],
    ['BRNDLW', 'Brindlewick Retail', 'Shares', 'Consumer services', 390, 18, -0.2, 0.018]
  ];
  const WATCH = [['ORLTHE', 'Orlithe Robotics', 142, 0.3, 0.02], ['CORVSA', 'Corvessa Marine', 57, 0.1, 0.013], ['DUNMRW', 'Dunmarrow Water', 34, 0.05, 0.007], ['PELVNE', 'Pellvane Air', 22, -0.15, 0.018], ['YARWCK', 'Yarrowick Bank', 71, 0.12, 0.011], ['SNDREY', 'Sundrey Media', 48, 0.08, 0.016], ['FENQLL', 'Fenquill Paper', 26, 0.02, 0.009]];
  const MARKETS = [['Sample 100', 'Large companies', 5120, 0.1, 0.007], ['Sample Small Cap', 'Small companies', 1840, 0.05, 0.011], ['Sample Global', 'World shares', 2965, 0.09, 0.007], ['Sample Bond', 'Government bonds', 412, 0.02, 0.002], ['Sample Property', 'Property companies', 968, -0.03, 0.008]];

  // Weekdays from one year before the sample day up to the sample day. Public holidays are ignored.
  const DAY = 864e5, stamp = iso => Date.parse(iso + 'T00:00:00Z'), iso = t => new Date(t).toISOString().slice(0, 10);
  const back = (from, months) => { const d = new Date(stamp(from)); d.setUTCMonth(d.getUTCMonth() - months); return iso(d); };
  const DAYS = []; for (let t = stamp(back(AS_OF, 12)); t <= stamp(AS_OF); t += DAY) if (new Date(t).getUTCDay() % 6) DAYS.push(iso(t));
  // The first point of the day is the previous close, then every ten minutes from 09:30 to 16:00.
  const TIMES = ['Previous close']; for (let m = 570; m <= 960; m += 10) TIMES.push(String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'));

  function sample(seed = 378) {
    const r = random(seed), market = DAYS.map(() => bell(r));
    const walk = (start, drift, move) => { let p = start * 100; return DAYS.map((_, i) => { if (i) p = Math.max(1, p * (1 + drift / DAYS.length + move * (0.45 * market[i] + 0.85 * bell(r)))); return Math.round(p); }); };
    // A wandering line that starts at the previous close and ends exactly at today's price.
    const bridge = (from, to, move) => { const n = TIMES.length - 1, w = [0]; for (let i = 1; i <= n; i++) w.push(w[i - 1] + bell(r)); return w.map((v, i) => i === n ? to : i === 0 ? from : Math.max(1, Math.round(from + (to - from) * i / n + (v - w[n] * i / n) * from * move * 0.09))); };
    const holdings = BOOK.map(([ticker, name, type, sector, qty, start, drift, move]) => {
      const history = walk(start, drift, move), price = history.at(-1), prev = history.at(-2);
      const a = history[Math.floor(r() * 120)], b = history[Math.floor(60 + r() * 160)]; // as if bought in two equal parts
      return { ticker, name, type, sector, qty, cost: Math.round((a + b) / 2), prev, price, history, intraday: bridge(prev, price, move) };
    });
    const cash = 1864250;
    holdings.push({ ticker: 'CASH', name: 'Cash balance', type: 'Cash', sector: 'Cash', qty: 1, cost: cash, prev: cash, price: cash, history: DAYS.map(() => cash), intraday: TIMES.map(() => cash) });
    const quote = (name, note, [start, drift, move]) => { const history = walk(start, drift, move); return { name, note, price: history.at(-1), prev: history.at(-2), history }; };
    return { asOf: AS_OF, days: DAYS.slice(), times: TIMES.slice(), holdings, watchlist: WATCH.map(([t, n, ...x]) => quote(n, t, x)), markets: MARKETS.map(([n, note, ...x]) => quote(n, note, x)) };
  }

  // ---- Arithmetic --------------------------------------------------------------------------
  const sum = (list, f) => list.reduce((t, x) => t + f(x), 0);
  const ratio = (part, whole) => Number.isFinite(part) && Number.isFinite(whole) && whole > 0 ? part / whole * 100 : null;

  // Splits `units` into whole numbers in proportion to `values`. The parts always add up to `units`.
  // Each part is rounded down, then the largest remainders get the units that are left.
  function apportion(values, units = 1000) {
    if (!Array.isArray(values) || values.some(v => !Number.isFinite(v) || v < 0)) throw new TypeError('apportion needs a list of numbers, zero or more');
    if (!Number.isSafeInteger(units) || units < 0) throw new TypeError('units must be a whole number, zero or more');
    const total = sum(values, v => v); if (!total) return values.map(() => 0);
    const exact = values.map(v => v / total * units), parts = exact.map(Math.floor);
    const order = exact.map((e, i) => i).sort((a, b) => (exact[b] - parts[b]) - (exact[a] - parts[a]) || values[b] - values[a] || a - b);
    for (let left = units - sum(parts, p => p), i = 0; left > 0; left--, i++) parts[order[i % order.length]]++;
    return parts;
  }

  function check(h, i) {
    const who = h && typeof h.ticker === 'string' && h.ticker ? h.ticker : 'row ' + (i + 1);
    if (!h || typeof h !== 'object') throw new TypeError(who + ': not a holding');
    for (const k of ['ticker', 'name']) if (typeof h[k] !== 'string' || !h[k].trim()) throw new TypeError(`${who}: ${k} is missing`);
    if (!TYPES.includes(h.type)) throw new TypeError(who + ': unknown type');
    for (const k of ['qty', 'cost', 'prev', 'price']) if (!Number.isSafeInteger(h[k]) || h[k] < 0) throw new TypeError(`${who}: ${k} must be a whole number, zero or more`);
    if (!Number.isSafeInteger(h.qty * Math.max(h.cost, h.prev, h.price))) throw new RangeError(who + ': amount is too large');
  }

  // The one summary that every panel reads. Shares are in tenths of a percent: 125 means 12.5%.
  // Types are rounded first, then each type is split between its holdings, so both lists agree.
  function summarise(holdings) {
    if (!Array.isArray(holdings)) throw new TypeError('holdings must be a list');
    holdings.forEach(check);
    if (new Set(holdings.map(h => h.ticker)).size !== holdings.length) throw new TypeError('the same ticker appears twice');
    const rows = holdings.map(h => { const value = h.qty * h.price, costTotal = h.qty * h.cost, before = h.qty * h.prev, day = value - before, pl = value - costTotal; return { ...h, value, costTotal, before, day, dayPct: ratio(day, before), pl, plPct: ratio(pl, costTotal), share: 0 }; });
    const types = TYPES.map(type => { const own = rows.filter(r => r.type === type); return { type, count: own.length, value: sum(own, r => r.value), share: 0 }; }).filter(t => t.count);
    apportion(types.map(t => t.value)).forEach((s, i) => { types[i].share = s; const own = rows.filter(r => r.type === types[i].type); apportion(own.map(r => r.value), s).forEach((p, j) => { own[j].share = p; }); });
    return { rows, types, ...totals(rows) };
  }
  // Totals of any set of summary rows, such as the ones left after filtering.
  function totals(rows) {
    const value = sum(rows, r => r.value), cost = sum(rows, r => r.costTotal), before = sum(rows, r => r.before), day = value - before, pl = value - cost;
    if (![value, cost, before].every(Number.isSafeInteger)) throw new RangeError('total is too large');
    return { value, cost, before, day, dayPct: ratio(day, before), pl, plPct: ratio(pl, cost), share: sum(rows, r => r.share) };
  }

  // Value over time, using today's quantities at past prices. The last point is the current value.
  function series(data, holdings, range) {
    if (!RANGES.includes(range)) throw new RangeError('unknown range');
    const day = range === '1D', labels = day ? data.times : data.days, key = day ? 'intraday' : 'history';
    const from = range === '1M' ? back(data.asOf, 1) : iso(stamp(data.asOf) - 7 * DAY);
    const first = day || range === '1Y' ? 0 : labels.findIndex(d => d >= from);
    return labels.slice(first).map((label, i) => ({ label, value: sum(holdings, h => h.qty * h[key][first + i]) }));
  }
  const change = points => { if (!points.length) return { amount: 0, pct: null }; const a = points[0].value, amount = points.at(-1).value - a; return { amount, pct: ratio(amount, a) }; };

  // ---- Table -------------------------------------------------------------------------------
  const KEYS = ['name', 'type', 'qty', 'cost', 'price', 'value', 'day', 'pl', 'share'];
  function sortRows(rows, key, dir = 'asc') {
    if (!KEYS.includes(key)) throw new RangeError('unknown column');
    const turn = dir === 'desc' ? -1 : 1, text = (a, b) => a.localeCompare(b, 'en');
    return rows.slice().sort((a, b) => turn * (typeof a[key] === 'string' ? text(a[key], b[key]) : a[key] - b[key]) || text(a.name, b.name));
  }
  // Plain text search: every word must appear in the name, ticker, type or sector.
  function filterRows(rows, typed) {
    const words = String(typed ?? '').toLowerCase().split(/\s+/).filter(Boolean);
    return rows.filter(r => { const all = [r.name, r.ticker, r.type, r.sector].join(' ').toLowerCase(); return words.every(w => all.includes(w)); });
  }

  // ---- Text --------------------------------------------------------------------------------
  const digits = cents => { const a = Math.abs(cents); return '$' + Math.floor(a / 100).toLocaleString('en-US') + '.' + String(a % 100).padStart(2, '0'); };
  const money = cents => Number.isSafeInteger(cents) ? (cents < 0 ? MINUS : '') + digits(cents) : NONE;
  const signed = cents => Number.isSafeInteger(cents) ? (cents > 0 ? '+' : cents < 0 ? MINUS : '') + digits(cents) : NONE;
  // Two decimals with a sign. Anything that rounds to zero has no sign, so "-0.00%" never appears.
  const percent = n => { if (!Number.isFinite(n)) return NONE; const t = Math.abs(n).toFixed(2); return (+t === 0 ? '' : n > 0 ? '+' : MINUS) + t + '%'; };
  const share = tenths => Number.isSafeInteger(tenths) ? (tenths / 10).toFixed(1) + '%' : NONE;
  const direction = n => n > 0 ? 'up' : n < 0 ? 'down' : 'flat';

  // Round axis steps that cover the lowest and highest value.
  function ticks(low, high, count = 4) {
    if (!Number.isFinite(low) || !Number.isFinite(high) || low > high) throw new RangeError('ticks needs a low and a high number');
    if (low === high) { const pad = Math.max(100, Math.abs(low) * 0.01); low -= pad; high += pad; }
    const rough = (high - low) / count, ten = 10 ** Math.floor(Math.log10(rough)), step = Math.max(1, [1, 2, 2.5, 5, 10].find(m => m * ten >= rough * 0.999) * ten);
    const out = [], a = Math.floor(low / step), b = Math.ceil(high / step); for (let i = a; i <= b; i++) out.push(Math.round(i * step)); return out;
  }
  return { RANGES, TYPES, KEYS, sample, summarise, totals, apportion, series, change, sortRows, filterRows, money, signed, percent, share, direction, ticks, ratio };
})();
if (typeof module !== 'undefined') module.exports = TradingDashboard;
