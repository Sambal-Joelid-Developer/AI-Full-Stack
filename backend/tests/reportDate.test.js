import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getOperationalDate, shiftDate } from '../src/utils/reportDate.js';

test('hari operasional berganti jam 4 pagi WIB', () => {
  assert.equal(getOperationalDate(new Date('2026-12-15T22:30:00+07:00')), '2026-12-15');
  assert.equal(getOperationalDate(new Date('2026-12-16T00:30:00+07:00')), '2026-12-15');
  assert.equal(getOperationalDate(new Date('2026-12-16T04:00:00+07:00')), '2026-12-16');
});

test('tanggal bisa digeser melewati pergantian bulan', () => {
  assert.equal(shiftDate('2026-03-01', -1), '2026-02-28');
  assert.equal(shiftDate('2026-12-31', 1), '2027-01-01');
});
