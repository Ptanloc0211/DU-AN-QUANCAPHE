import test from 'node:test'
import assert from 'node:assert/strict'
import {
  buildTableQrUrl,
  formatShortDate,
  summarizeRevenueSeries,
} from './adminHelpers.js'

test('formatShortDate formats ISO date to DD/MM', () => {
  assert.equal(formatShortDate('2026-12-25'), '25/12')
  assert.equal(formatShortDate('2026-01-05'), '05/01')
  assert.equal(formatShortDate(''), '')
})

test('buildTableQrUrl trims trailing slash and encodes tableId', () => {
  const url = buildTableQrUrl('http://localhost:5173/', 'table-123')
  assert.equal(url, 'http://localhost:5173/?tableId=table-123')
})

test('summarizeRevenueSeries computes totals and finds peak day', () => {
  const summary = summarizeRevenueSeries([
    { date: '2026-12-23', revenue: 120000, ordersCount: 3 },
    { date: '2026-12-24', revenue: 450000, ordersCount: 10 },
    { date: '2026-12-25', revenue: 200000, ordersCount: 4 },
  ])

  assert.equal(summary.totalRevenue, 770000)
  assert.equal(summary.totalOrders, 17)
  assert.equal(summary.peakDay.date, '2026-12-24')
})
