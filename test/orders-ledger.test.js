'use strict';

var test = require('node:test');
var assert = require('node:assert');

var dates = require('../lib/dates');
var orders = require('../lib/orders');
var ledger = require('../lib/ledger');

function ordersDb() {
  return {
    orders: [
      { id: 1008, date: '15/03/2022', customer: 'Walk-in', status: 'completed' },
      { id: 1004, date: '30/01/2022', customer: 'Kalyani Foods', status: 'completed' },
      { id: 1001, date: '28/12/2021', customer: 'Meera Joshi', status: 'completed' }
    ]
  };
}

function settlementDb() {
  return {
    customers: [{
      id: 1,
      name: 'Meera Joshi',
      openingBalance: 450,
      totalBilled: 1982.01,
      totalSettled: 1200,
      balance: 1232.01
    }],
    settlements: [],
    nextSettlementId: 505
  };
}

test('orders.list sorts mixed DD/MM/YYYY dates newest first', function () {
  var result = orders.list(ordersDb());
  assert.deepStrictEqual(result.map(function (order) { return order.date; }), [
    '15/03/2022', '30/01/2022', '28/12/2021'
  ]);
});

test('orders.list from YYYY-MM-DD includes dates on or after the picker date', function () {
  var result = orders.list(ordersDb(), { from: '2022-03-15' });
  assert.deepStrictEqual(result.map(function (order) { return order.date; }), ['15/03/2022']);
});

test('orders.list to YYYY-MM-DD includes dates on or before the picker date', function () {
  var result = orders.list(ordersDb(), { to: '2022-03-15' });
  assert.deepStrictEqual(result.map(function (order) { return order.date; }), [
    '15/03/2022', '30/01/2022', '28/12/2021'
  ]);
});

test('dates.normalizeDateKey returns sortable ISO keys for both supported date formats', function () {
  assert.strictEqual(dates.normalizeDateKey('2022-03-15'), '2022-03-15');
  assert.strictEqual(dates.normalizeDateKey('15/03/2022'), '2022-03-15');
  assert.strictEqual(dates.normalizeDateKey(''), '');
});

test('CURRENT BEHAVIOUR: numeric settlement amount updates Meera to 732.01', function () {
  var db = settlementDb();
  var result = ledger.recordSettlement(db, 1, 500, 'upi', 'counter');

  assert.strictEqual(result.ok, true);
  assert.strictEqual(result.customer.totalSettled, 1700);
  assert.strictEqual(result.customer.balance, 732.01);
  assert.strictEqual(result.settlement.amount, 500);
});

test('settlement accepts a numeric string as a number', function () {
  var db = settlementDb();
  var result = ledger.recordSettlement(db, 1, '500', 'upi', 'counter');

  assert.strictEqual(result.ok, true);
  assert.strictEqual(result.customer.totalSettled, 1700);
  assert.strictEqual(result.customer.balance, 732.01);
  assert.strictEqual(result.settlement.amount, 500);
});

test('CURRENT BEHAVIOUR: zero settlement amount is rejected without changing the ledger', function () {
  var db = settlementDb();
  var result = ledger.recordSettlement(db, 1, 0, 'cash', '');

  assert.strictEqual(result.ok, false);
  assert.strictEqual(result.error, 'Settlement amount must be greater than zero');
  assert.strictEqual(db.customers[0].totalSettled, 1200);
  assert.strictEqual(db.settlements.length, 0);
});

test('CURRENT BEHAVIOUR: negative settlement amount is rejected without changing the ledger', function () {
  var db = settlementDb();
  var result = ledger.recordSettlement(db, 1, -1, 'cash', '');

  assert.strictEqual(result.ok, false);
  assert.strictEqual(result.error, 'Settlement amount must be greater than zero');
  assert.strictEqual(db.customers[0].totalSettled, 1200);
  assert.strictEqual(db.settlements.length, 0);
});

test('non-numeric settlement amount is rejected without changing the ledger', function () {
  var db = settlementDb();
  var result = ledger.recordSettlement(db, 1, 'not-a-number', 'cash', '');

  assert.strictEqual(result.ok, false);
  assert.strictEqual(result.error, 'Settlement amount must be greater than zero');
  assert.strictEqual(db.customers[0].totalSettled, 1200);
  assert.strictEqual(db.customers[0].balance, 1232.01);
  assert.strictEqual(db.settlements.length, 0);
});

test('orders list sorts by real date and applies inclusive YYYY-MM-DD date picker filters', function () {
  var db = ordersDb();
  assert.deepStrictEqual(orders.list(db).map(function (order) { return order.date; }), [
    '15/03/2022', '30/01/2022', '28/12/2021'
  ]);
  assert.deepStrictEqual(orders.list(db, { from: '2022-01-01', to: '2022-02-01' })
    .map(function (order) { return order.date; }), ['30/01/2022']);
});

test('settlements normalize numeric strings and reject invalid amounts', function () {
  var db = settlementDb();
  var result = ledger.recordSettlement(db, 1, '500', 'upi', 'counter');
  assert.strictEqual(result.ok, true);
  assert.strictEqual(result.customer.totalSettled, 1700);
  assert.strictEqual(result.customer.balance, 732.01);
  assert.strictEqual(result.settlement.amount, 500);

  ['not-a-number', 0, -1].forEach(function (amount) {
    var invalidDb = settlementDb();
    var invalid = ledger.recordSettlement(invalidDb, 1, amount, 'cash', '');
    assert.strictEqual(invalid.ok, false);
    assert.strictEqual(invalidDb.customers[0].totalSettled, 1200);
    assert.strictEqual(invalidDb.customers[0].balance, 1232.01);
    assert.strictEqual(invalidDb.settlements.length, 0);
  });
});
