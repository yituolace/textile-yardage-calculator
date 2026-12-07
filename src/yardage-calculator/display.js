import { calculateLength, calculateQuote } from './math.js';

export const packSizes = { '100yd': '100 yd', '50yd': '50 yd', '30m': '30 m', '15yd': '15 yd' };

export function calculatorDisplay(locale, words) {
  const normal = new Intl.NumberFormat(locale, { maximumFractionDigits: 2, useGrouping: true });
  const small = new Intl.NumberFormat(locale, { maximumSignificantDigits: 3 });
  const formatLength = value => value > 0 && value < 0.01 ? small.format(value) : normal.format(value);
  const price = new Intl.NumberFormat(locale, { style: 'currency', currency: 'USD', minimumFractionDigits: 4, maximumFractionDigits: 4 });
  const total = new Intl.NumberFormat(locale, { style: 'currency', currency: 'USD' });
  const moneyDifference = value => value > 0 && value < 0.005 ? '< ' + total.format(0.01) : total.format(value);
  const decimalMark = normal.formatToParts(1.1).find(part => part.type === 'decimal').value;
  const localInput = value => {
    const [whole, fraction = ''] = String(value).split('.');
    const digits = fraction.replace(/0+$/, '');
    return (whole.replace(/^0+/, '') || '0') + (digits ? decimalMark + digits : '');
  };
  const meterConversion = new Intl.NumberFormat(locale, { maximumFractionDigits: 4 });
  const packLength = new Intl.NumberFormat(locale, { maximumFractionDigits: 3 });
  const metre = (value) => formatLength(value) + ' m';
  const yard = (value) => formatLength(value) + ' yd';
  const say = (key, values) => words[key].replace(/\{(\w+)\}/g, (_, name) => values[name]);
  return {
    length(inputs) {
      const {amount, unit, roll, shrinkage} = inputs;
      const data = calculateLength(inputs);
      if (!data) return null;
      const netM = data.netMeters >= 0.01 ? meterConversion.format(data.netMeters) : formatLength(data.netMeters);
      const netY = formatLength(data.netYards);
      const shipped = packLength.format(data.shippedMeters);
      const note = [say('lengthNote', {netM: unit === 'm' ? localInput(amount) : netM, netY: unit === 'yd' ? localInput(amount) : netY})];
      if (Number(shrinkage) > 0) note.push(say('washNote', {shrink: localInput(shrinkage), gross: formatLength(data.grossMeters)}));
      note.push(data.rollCount === null
        ? say('cutNote', {cut: formatLength(data.cutOrderMeters)})
        : say('rollsNote', {count: formatLength(data.rollCount), pack: packSizes[roll], shipped}));
      note.push(words.ask);
      return {
        converted: unit === 'yd' ? netM : netY, convertedUnit: unit === 'yd' ? 'm' : 'yd',
        whole: unit === 'm' ? yard(data.wholeYards) : '',
        gross: Number(shrinkage) > 0 ? metre(data.grossMeters) + ' · ' + yard(data.grossYards) : '',
        rolls: data.rollCount === null ? '' : formatLength(data.rollCount) + ' × ' + packSizes[roll],
        shipped: data.rollCount === null ? metre(data.cutOrderMeters) : shipped + ' m',
        surplus: data.rollCount === null ? '' : metre(data.surplusMeters),
        short: data.shortfallMeters > 0 ? say('short', {n: localInput(amount), gap: formatLength(data.shortfallMeters)}) : '',
        note: note.join(' ')
      };
    },
    prices(inputs) {
      const data = calculateQuote(inputs);
      if (!data) return null;
      const am = price.format(data.aPerMeter), by = price.format(data.bPerYard);
      const comparison = words[{a: 'cheaperA', b: 'cheaperB', equal: 'equal'}[data.cheaper]];
      const note = [say('priceNote', {a: localInput(inputs.perYard), b: localInput(inputs.perMeter), am, by})];
      if (data.aTotal !== null) note.push(say('orderNote', {order: localInput(inputs.netMeters), aTotal: total.format(data.aTotal), bTotal: total.format(data.bTotal)}));
      note.push(words.ask);
      return {
        aRate: am, bRate: by, comparison, savings: moneyDifference(data.differencePer1000),
        total: data.orderDifference === null ? '' : moneyDifference(data.orderDifference),
        note: note.join(' ')
      };
    }
  };
}
