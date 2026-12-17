import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import DealerStock from '../src/models/DealerStock.js';
import Sale from '../src/models/Sale.js';
import { api, startDb, stopDb, clearDb, createAdmin, createDealer, createFertilizer } from './helpers.js';

before(startDb);
after(stopDb);
beforeEach(clearDb);

test('dashboard shows today and month figures, stock and recent invoices', async () => {
  const admin = await createAdmin();
  const urea = await createFertilizer(admin.user._id, { pricePerUnit: 27 });
  const dap = await createFertilizer(admin.user._id, { pricePerUnit: 45 });
  const d = await createDealer();
  await DealerStock.create({ dealer: d.dealer._id, fertilizer: urea._id, availableQuantity: 100, sellingPrice: 30 });
  await DealerStock.create({ dealer: d.dealer._id, fertilizer: dap._id, availableQuantity: 50 });
  const auth = `Bearer ${d.token}`;

  const sold = await api.post('/api/v1/dealer/invoices').set('Authorization', auth).send({
    items: [{ fertilizerId: String(urea._id), quantity: 10 }, { fertilizerId: String(dap._id), quantity: 5 }]
  });
  assert.equal(sold.status, 201);

  // Legacy single-line sale from 40 days ago: outside today and this month.
  await Sale.create({
    dealer: d.dealer._id, fertilizer: urea._id, quantity: 1, unitPrice: 27, totalPrice: 27,
    soldAt: new Date(Date.now() - 40 * 24 * 3600 * 1000), recordedBy: d.user._id
  });

  const res = await api.get('/api/v1/dealer/dashboard').set('Authorization', auth);
  assert.equal(res.status, 200, JSON.stringify(res.body));
  const data = res.body.data;
  assert.deepEqual(data.today, { count: 1, revenue: 525 });
  assert.deepEqual(data.month, { count: 1, revenue: 525 });
  // Recent list is newest first and includes the legacy sale (it has no invoice number).
  assert.equal(data.recentInvoices.length, 2);
  assert.equal(data.recentInvoices[0].invoiceNo, 'SB-0001');
  assert.equal(data.recentInvoices[1].invoiceNo, null);
  const ureaRow = data.stock.find((row) => row.fertilizer._id === String(urea._id));
  assert.deepEqual([ureaRow.quantity, ureaRow.sellingPrice], [90, 30]);
});

test('legacy sales today count one each', async () => {
  const admin = await createAdmin();
  const urea = await createFertilizer(admin.user._id);
  const d = await createDealer();
  for (const total of [27, 54]) {
    await Sale.create({
      dealer: d.dealer._id, fertilizer: urea._id, quantity: total / 27, unitPrice: 27, totalPrice: total,
      soldAt: new Date(), recordedBy: d.user._id
    });
  }
  const res = await api.get('/api/v1/dealer/dashboard').set('Authorization', `Bearer ${d.token}`);
  assert.deepEqual(res.body.data.today, { count: 2, revenue: 81 });
});
