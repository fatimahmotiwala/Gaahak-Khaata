const test = require('node:test');
const assert = require('node:assert/strict');
const { toPaisa, toRupees } = require('./money');

test('rupees.paisa become whole paisa', () => {
  assert.equal(toPaisa(450.25), 45025);
  assert.equal(toPaisa(450), 45000);
  assert.equal(toPaisa(12.5), 1250);
  assert.equal(toPaisa(0.01), 1);
  assert.equal(toPaisa(19.99), 1999);     // 19.99 * 100 is 1998.9999999999998 in floating point
  assert.equal(toPaisa(1.1), 110);
  assert.equal(toPaisa(0.07), 7);
});

test('invalid money is rejected', () => {
  for (const bad of [0, -5, 0.001, 0.004, 1.005, 12.345, '500', '12.5', null, undefined,
                     NaN, Infinity, { $gt: 0 }, [5], 1e21]) {
    assert.equal(toPaisa(bad), null, `should reject ${String(bad)}`);
  }
});

test('paisa go back to rupees exactly', () => {
  assert.equal(toRupees(45025), 450.25);
  assert.equal(toRupees(1999), 19.99);
  assert.equal(toRupees(0), 0);
  assert.equal(toRupees(-10000), -100);          // an advance shows as a negative balance
  assert.equal(toRupees(undefined), undefined);  // fields that do not apply stay absent
});

test('every amount survives the round trip', () => {
  for (let p = 1; p <= 200000; p++) assert.equal(toPaisa(toRupees(p)), p);
});
