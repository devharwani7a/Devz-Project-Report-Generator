import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatFYLabel,
  formatFYMonth,
  formatIndianNumber,
  formatINR,
  getFYDateSpan,
} from './indian';

test('formatFYLabel formats Indian April-March years', () => {
  assert.equal(formatFYLabel(2026), 'FY 2026-27');
  assert.equal(formatFYLabel(2025), 'FY 2025-26');
  assert.equal(formatFYLabel(1999), 'FY 1999-00');
});

test('getFYDateSpan handles regular and leap years', () => {
  const fy26 = getFYDateSpan(2026);
  assert.equal(fy26.start, '01 Apr 2026');
  assert.equal(fy26.end, '31 Mar 2027');
  assert.equal(fy26.days, 365);

  // FY 2027-28 includes Feb 29, 2028
  const fy27 = getFYDateSpan(2027);
  assert.equal(fy27.days, 366);
});

test('formatFYMonth maps month indices 1..12 to Apr..Mar', () => {
  assert.equal(formatFYMonth(2026, 1), 'Apr 2026');
  assert.equal(formatFYMonth(2026, 9), 'Dec 2026');
  assert.equal(formatFYMonth(2026, 10), 'Jan 2027');
  assert.equal(formatFYMonth(2026, 12), 'Mar 2027');
});

test('formatIndianNumber groups lakhs and crores properly', () => {
  assert.equal(formatIndianNumber(100000), '1,00,000');
  assert.equal(formatIndianNumber(2500000), '25,00,000');
  assert.equal(formatIndianNumber(12500000), '1,25,00,000');
  assert.equal(formatIndianNumber(-12500000), '-1,25,00,000');
  assert.equal(formatIndianNumber(1234.56, 2), '1,234.56');
});

test('formatINR scales accurately without mutating source value', () => {
  assert.equal(formatINR(12500000, { scale: 'RUPEES' }), '₹1,25,00,000');
  assert.equal(formatINR(12500000, { scale: 'THOUSANDS' }), '₹12,500.00');
  assert.equal(formatINR(12500000, { scale: 'LAKHS' }), '₹125.00');
  assert.equal(formatINR(12500000, { scale: 'CRORES' }), '₹1.25');
  assert.equal(formatINR(-500000, { scale: 'LAKHS', showParensForNegative: true }), '(₹5.00)');
});
