import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateLength as length, calculateQuote as quote } from 'textile-yardage-calculator';

test('exact yard definition in both directions', () => {
  assert.equal(length({amount: 1}).netMeters, 0.9144);
  assert.equal(length({amount: '91.44', unit: 'm'}).netYards, 100);
  assert.equal(length({amount: 0}).rollCount, 0);
});
for (const [roll, boundary, below, above] of [
  ['15yd','13.716','13.715999999999999999','13.716000000000000001'],
  ['30m','30','29.999999999999999999','30.000000000000000001'],
  ['50yd','45.72','45.719999999999999999','45.720000000000000001'],
  ['100yd','91.44','91.439999999999999999','91.440000000000000001']
]) {
  test(roll + ' immediately below, on and above a roll boundary', () => {
    for (const [amount,count] of [[below,1],[boundary,1],[above,2]]) {
      assert.equal(length({amount,unit:'m',roll}).rollCount,count);
    }
  });
}
test('every whole shrinkage percentage from 0 through 20', () => {
  for (let shrinkage = 0; shrinkage <= 20; shrinkage++) {
    const r = length({amount: (100-shrinkage)*3, unit:'m', shrinkage, roll:'30m'});
    assert.equal(r.grossMeters,300);
    assert.equal(r.rollCount,10);
    assert.equal(r.surplusMeters,0);
  }
  assert.equal(length({amount:'29.625',unit:'m',roll:'30m',shrinkage:'1.25'}).rollCount,1);
});
test('cut orders round upward to hundredths', () => {
  const r = length({amount:'0.010001',unit:'m',roll:'cut'});
  assert.equal(r.cutOrderMeters,0.02);
  assert.equal(r.rollCount,null);
  assert.equal(r.surplusMeters,0);
});
test('quotes normalize reciprocal rates and calculate totals', () => {
  const r = quote({perYard:'0.9144',perMeter:'1.2',netMeters:100});
  assert.deepEqual(r,{aPerMeter:1,bPerYard:1.09728,cheaper:'a',differencePer1000:200,orderDifference:20,aTotal:100,bTotal:120});
  assert.equal(quote({perYard:'0.9144',perMeter:1}).cheaper,'equal');
  assert.equal(quote({perYard:'0.914400000000000001',perMeter:1}).cheaper,'b');
  assert.equal(quote({perYard:0,perMeter:0}).orderDifference,null);
  assert.equal(quote({perYard:0,perMeter:0,netMeters:0}).orderDifference,0);
});
test('reject invalid and out-of-range fields', () => {
  for (const amount of ['', ' ', -1, Infinity, NaN, '1e2', '1,2', false, null, '1'.repeat(513),1e25]) assert.equal(length({amount}),null);
  for (const shrinkage of [-1,'20.00001','']) assert.equal(length({amount:1,shrinkage}),null);
  for (const bad of [{unit:'ft'},{roll:'60m'}]) assert.equal(length({amount:1,...bad}),null);
  for (const bad of [{perYard:-1},{perMeter:''},{netMeters:'abc'}]) assert.equal(quote({perYard:1,perMeter:1,...bad}),null);
});
