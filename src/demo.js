import { calculatorDisplay } from './yardage-calculator/display.js';

const display = calculatorDisplay('en', {
  cheaperA: 'Supplier A costs less', cheaperB: 'Supplier B costs less', equal: 'Equal unit prices',
  lengthNote: '{netM} m ({netY} yd) net.', washNote: '{gross} m before washing.',
  rollsNote: '{count} × {pack} rolls.', cutNote: 'Order {cut} m.', ask: '',
  short: '{gap} m short of {n} m.', priceNote: 'A: {am}/m. B: {by}/yd.',
  orderNote: 'Totals: {aTotal} and {bTotal}.'
});
function inputs(names) {
  return Object.fromEntries(names.map(name => [name, document.getElementById(name).value]));
}
function show(id, rows, error) {
  const output = document.getElementById(id);
  output.replaceChildren();
  if (!rows) { output.textContent = error; return; }
  for (const [label, value] of rows.filter(([, value]) => value)) {
    const list = document.createElement('dl');
    const term = document.createElement('dt');
    const detail = document.createElement('dd');
    term.textContent = label;
    detail.textContent = value;
    list.append(term, detail);
    output.append(list);
  }
}
function render() {
  const l = display.length(inputs(['amount','unit','roll','shrinkage']));
  show('length-result', l && [
    ['Converted length', l.converted + ' ' + l.convertedUnit], ['Before washing', l.gross],
    ['Full rolls', l.rolls], ['Order length', l.shipped], ['Surplus before washing', l.surplus]
  ], 'Check the length and enter shrinkage from 0 to 20%.');
  const p = display.prices(inputs(['perYard','perMeter','netMeters']));
  show('price-result', p && [
    ['A per meter', p.aRate], ['B per yard', p.bRate], ['Comparison', p.comparison],
    ['Difference per 1,000 m', p.savings], ['Order difference', p.total]
  ], 'Enter non-negative decimal values within the supported range.');
}
document.addEventListener('input', render);
render();
