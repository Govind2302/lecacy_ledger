'use strict';

var test = require('node:test');
var assert = require('node:assert/strict');
var invoice = require('../lib/invoice');
var pricing = require('../lib/pricing');

function compare(order) {
  return {
    invoice: invoice.computeInvoiceFigures(order),
    checkout: pricing.computeTotals(order.items, order.coupon)
  };
}

function assertInvoiceFigures(actual, expected) {
  assert.deepEqual({
    subtotal: actual.subtotal,
    discount: actual.discount,
    tax: actual.tax,
    cgst: actual.cgst,
    sgst: actual.sgst,
    total: actual.total,
    rows: actual.rows.map(function (row) {
      return { gstPercent: row.gstPercent, line: row.line, lineTax: row.lineTax };
    })
  }, expected);
}

test('CURRENT BEHAVIOUR: #1001 mixed 5% and 18% HSN lines invoice at the default rate', function () {
  var result = compare({
    id: 1001,
    coupon: '',
    items: [
      { name: 'Assam CTC Masala Chai', price: 140, qty: 2, hsn: '0902', gstRate: undefined },
      { name: 'Unpolished Toor Dal', price: 165, qty: 2, hsn: '0713', gstRate: undefined }
    ]
  });

  assertInvoiceFigures(result.invoice, {
    subtotal: 610, discount: 0, tax: 109.8, cgst: 54.9, sgst: 54.9, total: 719.8,
    rows: [
      { gstPercent: 18, line: 280, lineTax: 50.4 },
      { gstPercent: 18, line: 330, lineTax: 59.4 }
    ]
  });
  assert.deepEqual(
    { subtotal: result.checkout.subtotal, discount: result.checkout.discount, tax: result.checkout.tax, total: result.checkout.total },
    { subtotal: 610, discount: 0, tax: 66.9, total: 676.9 }
  );
});

test('CURRENT BEHAVIOUR: #1002 SAVE10 discounts gross invoice tax at 18%', function () {
  var result = compare({
    id: 1002,
    coupon: 'SAVE10',
    items: [
      { name: 'Indrayani Basmati Rice', price: 640, qty: 1, hsn: '1006', gstRate: undefined },
      { name: 'Cold-Pressed Sunflower Oil', price: 190, qty: 2, hsn: '1512', gstRate: undefined }
    ]
  });

  assertInvoiceFigures(result.invoice, {
    subtotal: 1020, discount: 120.36, tax: 183.6, cgst: 91.8, sgst: 91.8, total: 1083.24,
    rows: [
      { gstPercent: 18, line: 640, lineTax: 115.2 },
      { gstPercent: 18, line: 380, lineTax: 68.4 }
    ]
  });
  assert.deepEqual(
    { subtotal: result.checkout.subtotal, discount: result.checkout.discount, tax: result.checkout.tax, total: result.checkout.total },
    { subtotal: 1020, discount: 102, tax: 45.9, total: 963.9 }
  );
});

test('CURRENT BEHAVIOUR: #1004 invoice ignores SAVE10 max discount cap', function () {
  var result = compare({
    id: 1004,
    coupon: 'SAVE10',
    items: [
      { name: 'Cold-Pressed Groundnut Oil', price: 1120, qty: 2, hsn: '1508', gstRate: undefined }
    ]
  });

  assertInvoiceFigures(result.invoice, {
    subtotal: 2240, discount: 264.32, tax: 403.2, cgst: 201.6, sgst: 201.6, total: 2378.88,
    rows: [{ gstPercent: 18, line: 2240, lineTax: 403.2 }]
  });
  assert.deepEqual(
    { subtotal: result.checkout.subtotal, discount: result.checkout.discount, tax: result.checkout.tax, total: result.checkout.total },
    { subtotal: 2240, discount: 150, tax: 104.5, total: 2194.5 }
  );
});

test('CURRENT BEHAVIOUR: #1008 all 18% HSN lines match checkout', function () {
  var result = compare({
    id: 1008,
    coupon: '',
    items: [
      { name: 'Assam CTC Masala Chai', price: 140, qty: 1, hsn: '0902', gstRate: undefined },
      { name: 'Kokum Sherbet Concentrate', price: 180, qty: 2, hsn: '2106', gstRate: undefined }
    ]
  });

  assertInvoiceFigures(result.invoice, {
    subtotal: 500, discount: 0, tax: 90, cgst: 45, sgst: 45, total: 590,
    rows: [
      { gstPercent: 18, line: 140, lineTax: 25.2 },
      { gstPercent: 18, line: 360, lineTax: 64.8 }
    ]
  });
  assert.deepEqual(
    { subtotal: result.checkout.subtotal, discount: result.checkout.discount, tax: result.checkout.tax, total: result.checkout.total },
    { subtotal: 500, discount: 0, tax: 90, total: 590 }
  );
});
