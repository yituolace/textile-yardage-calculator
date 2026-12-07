# Textile yardage calculator

[Live Calculator](https://www.yituolace.com/yards-to-meters-lace-trim/) · EN / ES / FR / DE

A cutting sheet may specify finished meters while a trim supplier quotes by the yard and ships full rolls. This ESM package converts the net requirement, accounts for measured wash shrinkage, and calculates the purchase quantity. A second function compares two unit prices in the same currency.

![Length planning and unit price comparison in the offline demo](docs/preview.png)

## Why fractions matter

One 15-yard roll contains exactly 13.716 meters. An order for that length needs one roll. An order for 13.716000000000000001 meters needs two. Both decimal inputs collapse to the same JavaScript Number. Pass decimal strings to preserve that distinction. The core represents each decimal as a BigInt numerator and denominator, applies shrinkage and unit conversion, then computes the ceiling by integer division. Display rounding happens after the purchasing decision.

## Formulas

Let M be the net requirement in meters, s the measured shrinkage percentage (0–20 inclusive), G the pre-wash requirement in meters, and R the length of one roll in meters.

| Quantity | Calculation |
| --- | --- |
| Meters from yards | yards × 0.9144 |
| Yards from meters | meters ÷ 0.9144 |
| Pre-wash requirement | G = M ÷ (1 − s/100) |
| Full rolls | N = ceil(G/R) |
| Shipped length and surplus | N × R and N × R − G |
| Cut order in meters or yards | ceil(100 × pre-wash length in that unit) ÷ 100 |
| Price per meter from price per yard | price/yd ÷ 0.9144 |
| Price per yard from price per meter | price/m × 0.9144 |
| Order price difference | absolute difference between per-meter rates × comparison length in meters |

## JavaScript API

From the repository root, a Node ES module can import the package by name.

```js
import { calculateLength, calculateQuote } from 'textile-yardage-calculator';

const order = calculateLength({
  amount: '114', unit: 'm', shrinkage: '5', roll: '30m'
});
console.log(order.grossMeters, order.rollCount); // 120, 4

const quotes = calculateQuote({
  perYard: '0.9144', perMeter: '1.20', netMeters: '120'
});
console.log(quotes.cheaper, quotes.orderDifference); // 'a', 24
```

To use a local checkout in another Node project, run `npm install ../textile-yardage-calculator` with the path to the checkout. Browser modules served over HTTP can import directly from `./src/yardage-calculator/math.js`.

- `calculateLength` accepts a non-negative amount in `yd` (default) or `m`. Shrinkage defaults to zero. Roll options are `15yd`, `30m`, `50yd`, `100yd` (default), and `cut`. Cut orders return a null roll count and separate upward-rounded purchase quantities in each unit.
- `calculateQuote` compares A per yard with B per meter. Supply the optional comparison length in meters for order totals. Both prices must use the same currency. The demo labels prices in USD.
- Supply non-negative numbers or decimal strings with a period and no grouping separators. Invalid fields and unsupported numeric ranges return `null`. Numeric result fields are JavaScript Numbers. The exact internal comparisons determine the roll count and the cheaper quote.

## Run locally

Open `index.html` directly in a modern browser. The English demo works offline and requires no installation or server. With Node.js 18 or newer, run:

```sh
node --test
npm run build:demo
```

The second command regenerates the checked-in browser script after edits to the core, display formatter or demo controls. Both commands use only Node built-ins.

## Related Free Tools

The [3D lace color visualizer](https://www.yituolace.com/tools/lace-color-visualizer/) is available online only. Its code and assets are outside this repository.

## Maintainer

[YiTuo Lace](https://www.yituolace.com/) · MIT license
