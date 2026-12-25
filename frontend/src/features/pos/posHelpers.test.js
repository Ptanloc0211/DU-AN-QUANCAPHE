import test from 'node:test'
import assert from 'node:assert/strict'
import {
  computeOrderItemLineTotal,
  countOrdersByTab,
  filterPosOrders,
} from './posHelpers.js'

const sampleOrders = [
  {
    id: '1',
    orderCode: 'CF-20261225-AAA111',
    status: 'Pending',
    orderType: 'DineIn',
    customerName: 'Minh Anh',
    customerPhone: '0901234567',
  },
  {
    id: '2',
    orderCode: 'CF-20261225-BBB222',
    status: 'Brewing',
    orderType: 'TakeAway',
    customerName: 'Khách quầy',
    customerPhone: '',
  },
  {
    id: '3',
    orderCode: 'CF-20261225-CCC333',
    status: 'Completed',
    orderType: 'Delivery',
    customerName: 'Tuấn',
    customerPhone: '0987654321',
  },
]

test('countOrdersByTab counts active tabs and history correctly', () => {
  const counts = countOrdersByTab(sampleOrders)
  assert.equal(counts.ALL, 3)
  assert.equal(counts.Pending, 1)
  assert.equal(counts.Brewing, 1)
  assert.equal(counts.Confirmed, 0)
  assert.equal(counts.Ready, 0)
  assert.equal(counts.HISTORY, 1)
})

test('filterPosOrders filters by tab, orderType and search term', () => {
  assert.equal(filterPosOrders(sampleOrders, { tab: 'HISTORY' }).length, 1)
  assert.equal(filterPosOrders(sampleOrders, { orderType: 'TakeAway' }).length, 1)
  assert.equal(filterPosOrders(sampleOrders, { search: 'aaa111' }).length, 1)
  assert.equal(filterPosOrders(sampleOrders, { search: '098765' }).length, 1)
  assert.equal(filterPosOrders(sampleOrders, { tab: 'Pending', orderType: 'TakeAway' }).length, 0)
})

test('computeOrderItemLineTotal includes toppings in line total', () => {
  const total = computeOrderItemLineTotal({
    unitPrice: 35000,
    quantity: 2,
    toppings: [{ toppingPrice: 10000 }, { toppingPrice: 8000 }],
  })
  assert.equal(total, 106000)
})
