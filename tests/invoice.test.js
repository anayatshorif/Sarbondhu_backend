import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import DealerStock from '../src/models/DealerStock.js';
import Sale from '../src/models/Sale.js';
import StockMovement from '../src/models/StockMovement.js';
import { api, startDb, stopDb, clearDb, createAdmin, createDealer, createFertilizer } from './helpers.js';

before(startDb);
after(stopDb);
beforeEach(clearDb);

async function setup() {
  const admin = await createAdmin();
  const urea = await createFertilizer(admin.user._id, { name: 'Urea', pricePerUnit: 27 });
  const dap = await createFertilizer(admin.user._id, { name: 'DAP', type: 'DAP', pricePerUnit: 45 });
  const d = await createDealer();
  await DealerStock.create({ dealer: d.dealer._id, fertilizer: urea._id, availableQuantity: 100, sellingPrice: 30 });
  await DealerStock.create({ dealer: d.dealer._id, fertilizer: dap._id, availableQuantity: 50 });
  return { admin, urea, dap, d, auth: `Bearer ${d.token}` };
}

const qty = async (dealer, fert) => (await DealerStock.findOne({ dealer, fertilizer: fert })).availableQuantity;

test('two-line invoice uses dealer price and deducts stock', async () => {
  const { urea, dap, d, auth, admin } = await setup();
  const res = await api.post('/api/v1/dealer/invoices').set('Authorization', auth).send({
    buyerName: 'করিম',
    buyerPhone: '01711000001',
    items: [
      { fertilizerId: String(urea._id), quantity: 10 },
      { fertilizerId: String(dap._id), quantity: 5 }
    ]
  });
  assert.equal(res.status, 201, JSON.stringify(res.body));
  const inv = res.body.data.invoice;
  assert.equal(inv.invoiceNo, 'SB-0001');
  assert.equal(inv.total, 525);
  assert.equal(inv.buyerName, 'করিম');
  assert.deepEqual(inv.items.map((i) => [i.fertilizer.name, i.quantity, i.unitPrice, i.totalPrice]), [
    ['Urea', 10, 30, 300],
    ['DAP', 5, 45, 225]
  ]);
  assert.equal(await qty(d.dealer._id, urea._id), 90);
  assert.equal(await qty(d.dealer._id, dap._id), 45);
  assert.equal(await StockMovement.countDocuments({ type: 'sale' }), 2);

  const act = await api.get('/api/v1/admin/activity').set('Authorization', `Bearer ${admin.token}`);
  assert.equal(act.body.data.activities[0].action, 'sale_created');
  assert.equal(act.body.data.activities[0].targetName, 'SB-0001');
});

test('all or nothing when one line lacks stock', async () => {
  const { urea, dap, d, auth } = await setup();
  const res = await api.post('/api/v1/dealer/invoices').set('Authorization', auth).send({
    items: [
      { fertilizerId: String(urea._id), quantity: 10 },
      { fertilizerId: String(dap._id), quantity: 999 }
    ]
  });
  assert.equal(res.status, 400);
  assert.match(res.body.message, /Insufficient/);
  assert.equal(res.body.errors[0].field, 'items[1].quantity');
  assert.equal(await qty(d.dealer._id, urea._id), 100);
  assert.equal(await Sale.countDocuments(), 0);
});

test('invoice numbers increase and history groups lines', async () => {
  const { urea, dap, auth } = await setup();
  const first = await api.post('/api/v1/dealer/invoices').set('Authorization', auth)
    .send({ items: [{ fertilizerId: String(urea._id), quantity: 1 }, { fertilizerId: String(dap._id), quantity: 1 }] });
  const second = await api.post('/api/v1/dealer/invoices').set('Authorization', auth)
    .send({ items: [{ fertilizerId: String(urea._id), quantity: 2 }] });
  assert.equal(first.body.data.invoice.invoiceNo, 'SB-0001');
  assert.equal(second.body.data.invoice.invoiceNo, 'SB-0002');

  const list = await api.get('/api/v1/dealer/invoices').set('Authorization', auth);
  assert.equal(list.status, 200, JSON.stringify(list.body));
  const invoices = list.body.data.invoices;
  assert.deepEqual(invoices.map((i) => [i.invoiceNo, i.items.length]), [['SB-0002', 1], ['SB-0001', 2]]);
  assert.equal(invoices[1].total, 75);
  assert.equal(list.body.data.pagination.total, 2);
});

test('other dealers do not see my invoices', async () => {
  const { urea, auth } = await setup();
  await api.post('/api/v1/dealer/invoices').set('Authorization', auth)
    .send({ items: [{ fertilizerId: String(urea._id), quantity: 1 }] });
  const other = await createDealer();
  const list = await api.get('/api/v1/dealer/invoices').set('Authorization', `Bearer ${other.token}`);
  assert.equal(list.body.data.invoices.length, 0);
});

test('empty cart and duplicate lines are rejected', async () => {
  const { urea, auth } = await setup();
  const empty = await api.post('/api/v1/dealer/invoices').set('Authorization', auth).send({ items: [] });
  assert.equal(empty.status, 400);
  const dup = await api.post('/api/v1/dealer/invoices').set('Authorization', auth).send({
    items: [{ fertilizerId: String(urea._id), quantity: 1 }, { fertilizerId: String(urea._id), quantity: 2 }]
  });
  assert.equal(dup.status, 400);
});

test('pending dealer cannot sell', async () => {
  const admin = await createAdmin();
  const urea = await createFertilizer(admin.user._id);
  const d = await createDealer({ approvalStatus: 'pending' });
  await DealerStock.create({ dealer: d.dealer._id, fertilizer: urea._id, availableQuantity: 10 });
  const res = await api.post('/api/v1/dealer/invoices').set('Authorization', `Bearer ${d.token}`)
    .send({ items: [{ fertilizerId: String(urea._id), quantity: 1 }] });
  assert.equal(res.status, 403);
});

test('legacy sales without an invoice number still show in history', async () => {
  const { urea, d, auth } = await setup();
  await Sale.create({
    dealer: d.dealer._id, fertilizer: urea._id, quantity: 2, unitPrice: 27, totalPrice: 54,
    soldAt: new Date('2026-12-01T05:00:00Z'), recordedBy: d.user._id
  });
  const res = await api.get('/api/v1/dealer/invoices').set('Authorization', auth);
  assert.equal(res.status, 200, JSON.stringify(res.body));
  assert.equal(res.body.data.invoices.length, 1);
  const inv = res.body.data.invoices[0];
  assert.equal(inv.invoiceNo, null);
  assert.ok(inv.id, 'legacy rows still need a stable id');
  assert.equal(inv.total, 54);
  assert.equal(inv.items[0].fertilizer.name, 'Urea');
});

test('selling decimals leaves no unsellable remainder', async () => {
  const { urea, d, auth } = await setup();
  await DealerStock.updateOne({ dealer: d.dealer._id, fertilizer: urea._id }, { availableQuantity: 50.3 });
  const sell = (quantity) => api.post('/api/v1/dealer/invoices').set('Authorization', auth)
    .send({ items: [{ fertilizerId: String(urea._id), quantity }] });
  assert.equal((await sell(0.1)).status, 201);
  assert.equal(await qty(d.dealer._id, urea._id), 50.2);
  const last = await sell(50.2);
  assert.equal(last.status, 201, JSON.stringify(last.body));
  assert.equal(await qty(d.dealer._id, urea._id), 0);
});

test('the same request sent twice makes one invoice', async () => {
  const { urea, d, auth } = await setup();
  const body = { requestId: '7f1c2b4e-1111-4222-8333-944455556666', items: [{ fertilizerId: String(urea._id), quantity: 10 }] };
  const first = await api.post('/api/v1/dealer/invoices').set('Authorization', auth).send(body);
  const second = await api.post('/api/v1/dealer/invoices').set('Authorization', auth).send(body);
  assert.equal(first.status, 201, JSON.stringify(first.body));
  assert.equal(second.status, 201, JSON.stringify(second.body));
  assert.equal(second.body.data.invoice.invoiceNo, first.body.data.invoice.invoiceNo);
  assert.equal(second.body.data.invoice.total, 300);
  assert.equal(await qty(d.dealer._id, urea._id), 90);
  assert.equal(await Sale.countDocuments({}), 1);
});
