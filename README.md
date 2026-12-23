# Sample Trading Dashboard

A design example of a trading dashboard and a portfolio overview. Plain JavaScript, no libraries.

**Sample data. Design example, not a trading service or advice.** Every company, ticker and price is invented.

## Open it

Open `index.html` in a browser. The address keeps the view: `#dashboard` or `#portfolio`.

- **Dashboard:** portfolio value and today's profit or loss first, value over time, holdings and allocation below, market trends and watchlist at the side.
- **Portfolio overview:** holdings you can sort and filter, allocation by type, profit or loss for each holding, and a detail panel.
- **Sample states:** shows the normal, loading, empty and error designs.

On the chart, move the pointer, or press Tab to reach it and use the arrow keys, Home and End.

## Use the arithmetic in your code

```js
const T = require('./trading-dashboard.js');

const s = T.summarise([{ ticker: 'SAMPLE', name: 'Sample Fund', type: 'Funds', qty: 10, cost: 9500, prev: 10000, price: 10150 }]);
T.money(s.value);  // '$1,015.00'
T.signed(s.day);   // '+$15.00'
```

Money is in whole cents, so totals are exact. Every panel reads one summary. Percentages of the portfolio are rounded so that they always add up to 100.0%.

## Test it

```
node test.js
```

The tests check that all totals agree over 200 made-up portfolios, and cover zero holdings, bad input and rounding.

## Limits

- No live data, accounts, orders, dividends, fees, taxes or currency conversion.
- Past values use today's holdings and quantities, so the chart is not a record of past trades.
- Trading days are weekdays; public holidays are ignored.
- Designed for desktop. On a narrow screen some table columns move to the detail panel.
- Light theme only.
- The page asks Google Fonts for its two fonts, Syne and Space Grotesk (both under the SIL Open Font License). Without them it uses the system font.

## Licence

MIT. Made by [Axiomyra](https://www.axiomyra.workers.dev).
