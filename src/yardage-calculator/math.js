// Keep decimal inputs as fractions until purchasing decisions are made. An
// exact roll boundary and a tiny genuine shortfall must give different answers.
const METERS_PER_YARD = [1143n, 1250n];
const HUNDRED = [100n, 1n];
const ROLL_METERS = new Map([
  ['100yd', [9144n, 100n]],
  ['50yd', [4572n, 100n]],
  ['30m', [30n, 1n]],
  ['15yd', [13716n, 1000n]],
]);

function decimal(value) {
  if (typeof value !== 'number' && typeof value !== 'string') return null;
  const text = String(value).trim();
  if (text.length > 512 || !Number.isFinite(Number(text))) return null;
  // A Number can stringify in scientific notation. String inputs come from
  // localized form controls after their decimal separator has been normalized.
  if (typeof value === 'string' && /e/i.test(text)) return null;
  const parts = /^(\d+|(?=\.\d))(?:\.(\d*))?(?:e([+-]?\d+))?$/.exec(text);
  if (!parts) return null;
  const fraction = parts[2] || '';
  const places = fraction.length - Number(parts[3] || 0);
  const digits = BigInt(parts[1] + fraction);
  if (places < 0) return [digits * 10n ** BigInt(-places), 1n];
  return [digits, 10n ** BigInt(places)];
}

function multiply([a, b], [c, d]) { return [a * c, b * d]; }
function divide([a, b], [c, d]) { return [a * d, b * c]; }
function subtract([a, b], [c, d]) { return [a * d - b * c, b * d]; }
function numeric([n, d]) {
  const result = Number(n) / Number(d);
  return result === 0 && n !== 0n ? NaN : result;
}
function roundUp([n, d]) { return (n + d - 1n) / d; }
function orderHundredths(length) {
  const cents = roundUp(multiply(length, HUNDRED));
  // Above this range a Number can skip a hundredth altogether. Do not return
  // a rounded-down purchase quantity when displaying a decimal cut order.
  if (cents > (1n << 52n)) return NaN;
  return Number(cents) / 100;
}
function validResult(result) {
  return Object.values(result).some(value => typeof value === 'number' && !Number.isFinite(value)) ? null : result;
}

export function calculateLength({amount, unit = 'yd', roll = '100yd', shrinkage = 0} = {}) {
  const quantity = decimal(amount);
  const loss = decimal(shrinkage);
  if (!quantity || !loss || loss[0] > 20n * loss[1]) return null;
  if (unit !== 'yd' && unit !== 'm') return null;
  const pack = ROLL_METERS.get(roll);
  if (roll !== 'cut' && !pack) return null;

  const meters = unit === 'm' ? quantity : multiply(quantity, METERS_PER_YARD);
  const yards = unit === 'yd' ? quantity : divide(meters, METERS_PER_YARD);
  const retention = divide(subtract(HUNDRED, loss), HUNDRED);
  const gross = divide(meters, retention);
  const grossYards = divide(yards, retention);
  const rolls = pack ? roundUp(divide(gross, pack)) : null;
  const shipped = pack ? multiply([rolls, 1n], pack) : gross;
  const wholeYards = Number(roundUp(yards));
  if (!Number.isSafeInteger(wholeYards) || (pack && !Number.isSafeInteger(Number(rolls)))) return null;

  return validResult({
    netMeters: numeric(meters), netYards: numeric(yards), wholeYards,
    grossMeters: numeric(gross), grossYards: numeric(grossYards),
    cutOrderMeters: orderHundredths(gross), cutOrderYards: orderHundredths(grossYards),
    rollCount: pack ? Number(rolls) : null, shippedMeters: numeric(shipped),
    surplusMeters: numeric(subtract(shipped, gross)),
    shortfallMeters: unit === 'yd' && loss[0] === 0n ? numeric(subtract(quantity, meters)) : null,
  });
}

export function calculateQuote({perYard, perMeter, netMeters = null} = {}) {
  const a = decimal(perYard);
  const b = decimal(perMeter);
  const hasOrder = netMeters !== null && !(typeof netMeters === 'string' && netMeters.trim() === '');
  const quantity = hasOrder ? decimal(netMeters) : null;
  if (!a || !b || (hasOrder && !quantity)) return null;

  const aRate = divide(a, METERS_PER_YARD);
  const [delta, scale] = subtract(aRate, b);
  const difference = [delta < 0n ? -delta : delta, scale];
  const cheaper = delta === 0n ? 'equal' : delta < 0n ? 'a' : 'b';
  return validResult({
    aPerMeter: numeric(aRate), bPerYard: numeric(multiply(b, METERS_PER_YARD)), cheaper,
    differencePer1000: numeric(multiply(difference, [1000n, 1n])),
    orderDifference: quantity ? numeric(multiply(difference, quantity)) : null,
    aTotal: quantity ? numeric(multiply(aRate, quantity)) : null,
    bTotal: quantity ? numeric(multiply(b, quantity)) : null,
  });
}
