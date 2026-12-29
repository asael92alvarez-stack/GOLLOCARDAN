import assert from 'node:assert/strict';
import test from 'node:test';
import {
  calcConsumptionCost,
  calcDepositsTotal,
  calcItemsTotal,
  isoDateToDisplayDate,
  nextSequentialId,
  normalizeVePhone,
} from '../src/utils/format';

test('calcItemsTotal sums qty * unitPriceUsd accurately', () => {
  const total = calcItemsTotal([
    { id: '1', type: 'service', description: 'Balanceo', qty: 1, unitPriceUsd: 45 },
    { id: '2', type: 'part', description: 'Cruceta', qty: 2, unitPriceUsd: 28.5 },
  ]);
  assert.equal(total, 102);
  assert.equal(calcItemsTotal([]), 0);
});

test('calcDepositsTotal sums partial order deposits', () => {
  const total = calcDepositsTotal([
    { id: 'd1', date: '01/12/2026', amountUsd: 30, method: 'USD Efectivo' },
    { id: 'd2', date: '02/12/2026', amountUsd: 19.75, method: 'Pago Móvil' },
  ]);
  assert.equal(total, 49.75);
  assert.equal(calcDepositsTotal([]), 0);
});

test('calcConsumptionCost sums qty * costUsd', () => {
  const cost = calcConsumptionCost([
    { id: 'c1', inventoryId: 'p1', name: 'Electrodos', qty: 3, costUsd: 4.5 },
    { id: 'c2', inventoryId: 'p2', name: 'Grasa litio', qty: 2, costUsd: 6 },
  ]);
  assert.equal(cost, 25.5);
  assert.equal(calcConsumptionCost([]), 0);
});

test('nextSequentialId increments strictly above max existing id and floor', () => {
  assert.equal(nextSequentialId('COT', [], 3, 0), 'COT-001');
  assert.equal(nextSequentialId('OT', ['OT-101', 'OT-105', 'OT-102'], 3, 100), 'OT-106');
  assert.equal(nextSequentialId('NE', ['NE-0009'], 4, 0), 'NE-0010');
  assert.equal(nextSequentialId('CIE', ['CIE-0003', 'OT-999'], 4, 0), 'CIE-0004');
});

test('isoDateToDisplayDate converts YYYY-MM-DD to DD/MM/YYYY', () => {
  assert.equal(isoDateToDisplayDate('2026-12-28'), '28/12/2026');
  assert.equal(isoDateToDisplayDate('2026-01-05'), '05/01/2026');
});

test('normalizeVePhone formats local Venezuelan numbers for WhatsApp', () => {
  assert.equal(normalizeVePhone('0414-555-1234'), '584145551234');
  assert.equal(normalizeVePhone('+58 412 111 2233'), '584121112233');
  assert.equal(normalizeVePhone(''), '');
});
