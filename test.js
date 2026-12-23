// node test.js
const assert = require('assert'), fs = require('fs'), path = require('path'), T = require('./trading-dashboard.js');
let passed = 0; const test = (name, f) => { f(); passed++; console.log('ok  ' + name); };
const add = (list, k) => list.reduce((t, x) => t + x[k], 0), row = o => ({ ticker: 'AAAAAA', name: 'Made Up', type: 'Shares', sector: 'Test', qty: 10, cost: 100, prev: 100, price: 110, ...o });

test('same seed, same data; another seed, other data', () => {
  assert.deepStrictEqual(T.sample(7), T.sample(7)); assert.notDeepStrictEqual(T.sample(7), T.sample(8));
});
test('all totals agree over 200 seeds and every range', () => {
  for (let seed = 1; seed <= 200; seed++) {
    const d = T.sample(seed), s = T.summarise(d.holdings);
    assert.strictEqual(s.value, d.holdings.reduce((t, h) => t + h.qty * h.price, 0));
    for (const k of ['value', 'day', 'pl']) assert.strictEqual(add(s.rows, k), s[k], k);
    assert.strictEqual(add(s.types, 'value'), s.value);
    assert.strictEqual(add(s.types, 'share'), 1000); assert.strictEqual(add(s.rows, 'share'), 1000);
    for (const t of s.types) assert.strictEqual(add(s.rows.filter(r => r.type === t.type), 'share'), t.share);
    for (const r of T.RANGES) assert.strictEqual(T.series(d, d.holdings, r).at(-1).value, s.value, r);
    const day = T.change(T.series(d, d.holdings, '1D')); assert.strictEqual(day.amount, s.day); assert.strictEqual(day.pct, s.dayPct);
  }
});
test('the five largest holdings plus the rest equal the portfolio', () => {
  const s = T.summarise(T.sample().holdings), rows = T.sortRows(s.rows, 'value', 'desc'), a = T.totals(rows.slice(0, 5)), b = T.totals(rows.slice(5));
  for (const k of ['value', 'day', 'pl', 'share']) assert.strictEqual(a[k] + b[k], k === 'share' ? 1000 : s[k]);
});
test('ranges start on the right day', () => {
  const d = T.sample(), first = r => T.series(d, d.holdings, r)[0].label;
  assert.deepStrictEqual(T.RANGES.map(first), ['Previous close', '2026-12-11', '2026-11-18', '2025-12-18']);
  assert.throws(() => T.series(d, d.holdings, '5Y'), RangeError);
});
test('zero holdings: zeros, no crash, no made-up percentages', () => {
  const s = T.summarise([]); assert.deepStrictEqual([s.value, s.day, s.pl, s.dayPct, s.plPct, s.rows.length, s.types.length], [0, 0, 0, null, null, 0, 0]);
  assert.strictEqual(T.percent(s.dayPct), '\u2013'); assert.strictEqual(T.series(T.sample(), [], '1M').at(-1).value, 0); assert.deepStrictEqual(T.change([]), { amount: 0, pct: null });
});
test('zero quantity and zero cost do not divide by zero', () => {
  const s = T.summarise([row({ qty: 0 }), row({ ticker: 'BBBBBB', cost: 0 })]);
  assert.strictEqual(s.rows[0].plPct, null); assert.strictEqual(s.rows[1].plPct, null); assert.strictEqual(s.pl, 1100); assert.strictEqual(add(s.rows, 'share'), 1000);
});
test('bad holdings are refused by name, never skipped', () => {
  for (const bad of [undefined, null, 'x', {}, 5]) assert.throws(() => T.summarise(bad), /must be a list/);
  for (const bad of [null, 5, {}, row({ ticker: '' })]) assert.throws(() => T.summarise([bad]), /row 1/);
  assert.throws(() => T.summarise([row({ name: ' ' })]), /AAAAAA: name is missing/);
  for (const o of [{ qty: -1 }, { qty: 1.5 }, { price: NaN }, { price: '110' }, { cost: Infinity }, { prev: undefined }, { type: 'Coins' }, { qty: 1e12, price: 1e12 }]) assert.throws(() => T.summarise([row(o)]), /AAAAAA/);
  assert.throws(() => T.summarise([row(), row()]), /twice/);
});
test('rounded shares always add up', () => {
  assert.deepStrictEqual(T.apportion([1, 1, 1], 1000), [334, 333, 333]); assert.deepStrictEqual(T.apportion([0, 0], 1000), [0, 0]); assert.deepStrictEqual(T.apportion([]), []);
  assert.deepStrictEqual(T.apportion([1, 0], 1000), [1000, 0]);
  for (const bad of [[-1], [NaN], ['1'], 'x']) assert.throws(() => T.apportion(bad), TypeError);
});
test('money and percent text', () => {
  assert.deepStrictEqual([0, 5, -5, 123456789].map(T.money), ['$0.00', '$0.05', '\u2212$0.05', '$1,234,567.89']);
  assert.deepStrictEqual([0, -0, 1, -100].map(T.signed), ['$0.00', '$0.00', '+$0.01', '\u2212$1.00']);
  assert.deepStrictEqual([0, -0.001, 0.004, 1.5, -2.345].map(T.percent), ['0.00%', '0.00%', '0.00%', '+1.50%', '\u22122.35%']);
  for (const bad of [NaN, undefined, null, '5', Infinity, 1.5]) assert.strictEqual(T.money(bad), '\u2013');
  assert.strictEqual(T.percent(NaN), '\u2013'); assert.strictEqual(T.share(1000), '100.0%');
});
test('sorting works both ways and leaves the original alone', () => {
  const rows = T.summarise(T.sample().holdings).rows, before = rows.map(r => r.ticker).join();
  for (const k of T.KEYS) { const up = T.sortRows(rows, k), down = T.sortRows(rows, k, 'desc'); for (let i = 1; i < up.length; i++) { assert(up[i - 1][k] <= up[i][k], k); assert(down[i - 1][k] >= down[i][k], k); } }
  assert.strictEqual(rows.map(r => r.ticker).join(), before); assert.throws(() => T.sortRows(rows, 'constructor'), RangeError);
});
test('filter: words, blanks, symbols and HTML are plain text', () => {
  const rows = T.summarise(T.sample().holdings).rows, n = t => T.filterRows(rows, t).length;
  assert.strictEqual(n('  VELQ '), 1); assert.strictEqual(n('shares technology'), 2);
  for (const all of ['', '   ', null, undefined]) assert.strictEqual(n(all), rows.length);
  for (const none of ['.*', '[', '\\', '<img src=x onerror=alert(1)>', 'zzz']) assert.strictEqual(n(none), 0);
  const some = T.filterRows(rows, 'bonds'); assert.strictEqual(T.totals(some).value, add(some, 'value'));
});
test('axis steps are round and cover the data', () => {
  for (const [a, b] of [[0, 0], [5, 5], [24512345, 24987654], [1, 2], [0, 1e10]]) { const t = T.ticks(a, b); assert(t[0] <= a && t.at(-1) >= b && t.length >= 2 && t.length <= 8, t.join()); assert.strictEqual(new Set(t).size, t.length); }
  assert.throws(() => T.ticks(NaN, 1), RangeError); assert.throws(() => T.ticks(2, 1), RangeError);
});
test('page: label shown, no trade buttons, no unsafe HTML, only the brand fonts are requested', () => {
  const page = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
  assert(page.includes('Sample data. Design example, not a trading service or advice.'));
  assert(!/innerHTML|outerHTML|insertAdjacentHTML|document\.write|\beval\(/.test(page)); assert(!/fetch\(|XMLHttpRequest|WebSocket|sendBeacon/.test(page)); assert(!/>\s*(buy|sell|trade)\b/i.test(page));
  const hosts = [...page.matchAll(/<(?:link|script|img|iframe)[^>]*(?:href|src)="https?:\/\/([^/"]+)/g)].map(m => m[1]);
  assert(hosts.every(h => ['fonts.googleapis.com', 'fonts.gstatic.com'].includes(h)), hosts.join());
});
console.log(`sample-trading-dashboard: all ${passed} tests passed`);
