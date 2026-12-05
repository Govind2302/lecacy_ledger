var test = require('node:test');
var assert = require('node:assert/strict');
var inventory = require('../lib/inventory');
var orders = require('../lib/orders');

test('CURRENT BEHAVIOUR: check accepts a quantity equal to one sellable unit', function () {
  var products = [{ id: 1, name: 'Single unit', stock: 1, reserved: 0 }];
  assert.deepEqual(inventory.check(products, [{ id: 1, qty: 1 }]), { ok: true });
});

test('CURRENT BEHAVIOUR: check rejects a quantity greater than one sellable unit', function () {
  var products = [{ id: 1, name: 'Single unit', stock: 1, reserved: 0 }];
  assert.equal(inventory.check(products, [{ id: 1, qty: 2 }]).ok, false);
});

test('CURRENT BEHAVIOUR: check accepts a zero quantity when stock is available', function () {
  var products = [{ id: 1, name: 'In stock', stock: 4, reserved: 0 }];
  assert.deepEqual(inventory.check(products, [{ id: 1, qty: 0 }]), { ok: true });
});

test('CURRENT BEHAVIOUR: stock 4 reserved 3 permits buying the one sellable unit', function () {
  var products = [{ id: 1, name: 'Held stock', stock: 4, reserved: 3 }];
  assert.equal(inventory.getSellableStock(products[0]), 1);
  assert.equal(inventory.check(products, [{ id: 1, qty: 1 }]).ok, true);
});

test('CURRENT BEHAVIOUR: cancelling a pending order restores stock but preserves reserved units', function () {
  var db = {
    products: [{ id: 7, name: 'Rice', sku: 'RICE-7', stock: 10, reserved: 3 }],
    orders: [{
      id: 21,
      status: 'pending',
      paymentMode: 'cash',
      items: [{ id: 7, sku: 'RICE-7', name: 'Rice', hsn: '1006', price: 12, qty: 2 }]
    }]
  };
  var before = { stock: db.products[0].stock, reserved: db.products[0].reserved };

  inventory.reserve(db.products, db.orders[0].items);
  var afterReserve = { stock: db.products[0].stock, reserved: db.products[0].reserved };
  var result = orders.cancel(db, 21, 'test');
  var afterCancel = { stock: db.products[0].stock, reserved: db.products[0].reserved };

  assert.equal(result.ok, true);
  assert.equal(result.order.status, 'cancelled');
  assert.deepEqual({ before: before, afterReserve: afterReserve, afterCancel: afterCancel }, {
    before: { stock: 10, reserved: 3 },
    afterReserve: { stock: 8, reserved: 3 },
    afterCancel: { stock: 10, reserved: 3 }
  });
});

test('FIX: sell all remaining sellable stock and restore a cancelled order exactly once', function () {
  var products = [{ id: 1, name: 'Rice', stock: 4, reserved: 3 }];
  var lineItems = [{ id: 1, sku: 'RICE-1', name: 'Rice', hsn: '1006', price: 12, qty: 1 }];
  assert.deepEqual(inventory.check(products, lineItems), { ok: true });
  assert.equal(inventory.check(products, [{ id: 1, qty: 2 }]).ok, false);
  assert.equal(inventory.check(products, [{ id: 1, qty: 1 }, { id: 1, qty: 1 }]).ok, false);

  var db = {
    products: [{ id: 1, name: 'Rice', stock: 10, reserved: 3 }],
    orders: [{ id: 22, status: 'pending', paymentMode: 'cash', items: [
      { id: 1, sku: 'RICE-1', name: 'Rice', hsn: '1006', price: 12, qty: 2 }
    ] }]
  };
  inventory.reserve(db.products, db.orders[0].items);
  assert.deepEqual({ stock: db.products[0].stock, reserved: db.products[0].reserved }, { stock: 8, reserved: 3 });

  assert.equal(orders.cancel(db, 22, 'test').ok, true);
  assert.deepEqual({ stock: db.products[0].stock, reserved: db.products[0].reserved }, { stock: 10, reserved: 3 });
  assert.equal(orders.cancel(db, 22, 'again').ok, false);
  assert.deepEqual({ stock: db.products[0].stock, reserved: db.products[0].reserved }, { stock: 10, reserved: 3 });
});
