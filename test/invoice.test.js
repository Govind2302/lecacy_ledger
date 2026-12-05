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

test('invoice matches checkout for #1001 mixed 5% and 18% HSN lines', function () {
  var result = compare({
    id: 1001,
    coupon: '',
    items: [
      { name: 'Assam CTC Masala Chai', price: 140, qty: 2, hsn: '0902', gstRate: undefined },
      { name: 'Unpolished Toor Dal', price: 165, qty: 2, hsn: '0713', gstRate: undefined }
    ]
  });

  assertInvoiceFigures(result.invoice, {
    subtotal: 610, discount: 0, tax: 66.9, cgst: 33.45, sgst: 33.45, total: 676.9,
    rows: [
      { gstPercent: 18, line: 280, lineTax: 50.4 },
      { gstPercent: 5, line: 330, lineTax: 16.5 }
    ]
  });
  assert.deepEqual(
    { subtotal: result.checkout.subtotal, discount: result.checkout.discount, tax: result.checkout.tax, total: result.checkout.total },
    { subtotal: 610, discount: 0, tax: 66.9, total: 676.9 }
  );
});

test('invoice matches checkout for #1002 applies SAVE10 before GST', function () {
  var result = compare({
    id: 1002,
    coupon: 'SAVE10',
    items: [
      { name: 'Indrayani Basmati Rice', price: 640, qty: 1, hsn: '1006', gstRate: undefined },
      { name: 'Cold-Pressed Sunflower Oil', price: 190, qty: 2, hsn: '1512', gstRate: undefined }
    ]
  });

  assertInvoiceFigures(result.invoice, {
    subtotal: 1020, discount: 102, tax: 45.9, cgst: 22.95, sgst: 22.95, total: 963.9,
    rows: [
      { gstPercent: 5, line: 640, lineTax: 28.8 },
      { gstPercent: 5, line: 380, lineTax: 17.1 }
    ]
  });
  assert.deepEqual(
    { subtotal: result.checkout.subtotal, discount: result.checkout.discount, tax: result.checkout.tax, total: result.checkout.total },
    { subtotal: 1020, discount: 102, tax: 45.9, total: 963.9 }
  );
});

test('invoice matches checkout for #1004 applies the SAVE10 discount cap', function () {
  var result = compare({
    id: 1004,
    coupon: 'SAVE10',
    items: [
      { name: 'Cold-Pressed Groundnut Oil', price: 1120, qty: 2, hsn: '1508', gstRate: undefined }
    ]
  });

  assertInvoiceFigures(result.invoice, {
    subtotal: 2240, discount: 150, tax: 104.5, cgst: 52.25, sgst: 52.25, total: 2194.5,
    rows: [{ gstPercent: 5, line: 2240, lineTax: 104.5 }]
  });
  assert.deepEqual(
    { subtotal: result.checkout.subtotal, discount: result.checkout.discount, tax: result.checkout.tax, total: result.checkout.total },
    { subtotal: 2240, discount: 150, tax: 104.5, total: 2194.5 }
  );
});

test('invoice matches checkout for #1008 all 18% HSN lines', function () {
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
