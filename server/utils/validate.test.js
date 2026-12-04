const test = require('node:test');
const assert = require('node:assert/strict');
const v = require('./validate');

test('shop name: 1 to 75 characters', () => {
  assert.equal(v.checkShopName(''), 'Shop name is required');
  assert.equal(v.checkShopName('A'), null);
  assert.equal(v.checkShopName('a'.repeat(75)), null);
  assert.match(v.checkShopName('a'.repeat(76)), /at most 75/);
});

test('phone: 11 digits starting with 03, dashes and spaces removed first', () => {
  assert.equal(v.cleanPhone('0300-123 4567'), '03001234567');
  assert.equal(v.cleanPhone(' 03001234567 '), '03001234567');
  assert.equal(v.cleanPhone(undefined), '');
  assert.equal(v.cleanPhone({ $gt: '' }), '');
  assert.equal(v.checkPhone('03001234567'), null);
  for (const bad of ['', '0400-1234567', '04001234567', '3001234567', '0300123456', '030012345678', '+923001234567', '0300abc4567']) {
    assert.ok(v.checkPhone(v.cleanPhone(bad)), `should reject ${bad}`);
  }
});

test('customer phone is optional, but must be valid when given', () => {
  assert.equal(v.checkOptionalPhone(''), null);
  assert.equal(v.checkOptionalPhone('03001234567'), null);
  assert.ok(v.checkOptionalPhone('12345'));
});

test('PIN: 6 to 10 digits, numbers only', () => {
  const phone = '03001234567';
  for (const ok of ['482913', '4829137', '48291375', '482913756', '4829137560']) assert.equal(v.checkPin(ok, phone), null, ok);
  for (const bad of ['', '48291', '48291375601', 'abcdef', '48291a', '48 2913', '١٢٣٤٥٦', 'goodpassword1']) {
    assert.match(v.checkPin(bad, phone), /6 to 10 digits/, `should reject "${bad}"`);
  }
});

test('PIN may not be the owner\'s phone number or a piece of it', () => {
  const phone = '03001234567';
  assert.equal(v.checkPin('001234', phone), 'PIN cannot be your phone number');      // middle
  assert.equal(v.checkPin('234567', phone), 'PIN cannot be your phone number');      // last 6
  assert.equal(v.checkPin('0300123', phone), 'PIN cannot be your phone number');     // first 7
  assert.equal(v.checkPin('3001234567', phone), 'PIN cannot be your phone number');  // phone without the 0
  assert.equal(v.checkPin('123457', phone), null);                                   // similar but not in it
});

test('customer name 50, notes 300, void reason 100', () => {
  assert.equal(v.checkCustomerName(''), 'Name is required');
  assert.equal(v.checkCustomerName('n'.repeat(50)), null);
  assert.match(v.checkCustomerName('n'.repeat(51)), /at most 50/);
  assert.equal(v.checkCustomerNotes(''), null);
  assert.equal(v.checkCustomerNotes('n'.repeat(300)), null);
  assert.match(v.checkCustomerNotes('n'.repeat(301)), /at most 300/);
  assert.equal(v.checkVoidReason(''), 'A reason is required');
  assert.equal(v.checkVoidReason('r'.repeat(100)), null);
  assert.match(v.checkVoidReason('r'.repeat(101)), /at most 100/);
});

test('urdu text counts one per character', () => {
  assert.equal(v.checkCustomerName('حفصہ'.repeat(12)), null);   // 48 characters
  assert.ok(v.checkCustomerName('حفصہ'.repeat(13)));            // 52 characters
});

test('today is a YYYY-MM-DD string in Pakistan time, and the future is rejected', () => {
  const today = v.todayInPakistan();
  assert.match(today, /^\d{4}-\d{2}-\d{2}$/);
  assert.equal(v.isFutureDay(today), false);
  assert.equal(v.isFutureDay('2000-01-01'), false);
  assert.equal(v.isFutureDay('2999-01-01'), true);
  const [y, m, d] = today.split('-').map(Number);
  const tomorrow = new Date(Date.UTC(y, m - 1, d + 1)).toISOString().slice(0, 10);
  assert.equal(v.isFutureDay(tomorrow), true);
});
