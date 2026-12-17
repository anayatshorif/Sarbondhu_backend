import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import StockMovement from '../src/models/StockMovement.js';
import { api, startDb, stopDb, clearDb, createAdmin, createDealer, createFertilizer } from './helpers.js';

before(startDb);
after(stopDb);
beforeEach(clearDb);

test('admin sets, adjusts and reads dealer stock', async () => {
  const admin = await createAdmin();
  const auth = `Bearer ${admin.token}`;
  const fert = await createFertilizer(admin.user._id, { pricePerUnit: 27 });
  const other = await createFertilizer(admin.user._id, { pricePerUnit: 45 });
  const d = await createDealer();
  const base = `/api/v1/admin/dealers/${d.dealer._id}/stock`;

  const set = await api.put(`${base}/${fert._id}`).set('Authorization', auth).send({ quantity: 150, sellingPrice: 30 });
  assert.equal(set.status, 200, JSON.stringify(set.body));

  const list = await api.get(base).set('Authorization', auth);
  assert.equal(list.status, 200);
  const rows = Object.fromEntries(list.body.data.stock.map((r) => [r.fertilizer._id, r]));
  assert.deepEqual(
    [rows[String(fert._id)].quantity, rows[String(fert._id)].sellingPrice, rows[String(fert._id)].hasStock],
    [150, 30, true]
  );
  assert.deepEqual(
    [rows[String(other._id)].quantity, rows[String(other._id)].sellingPrice, rows[String(other._id)].hasStock],
    [0, 45, false]
  );

  const adj = await api.post(`${base}/${fert._id}/adjust`).set('Authorization', auth).send({ delta: -60 });
  assert.equal(adj.status, 200, JSON.stringify(adj.body));
  assert.equal(adj.body.data.quantity, 90);

  const dash = await api.get('/api/v1/admin/reports/dashboard').set('Authorization', auth);
  assert.equal(dash.status, 200);
  assert.equal(dash.body.data.lowStock.length, 1);
  assert.equal(dash.body.data.lowStock[0].quantity, 90);
  assert.equal(dash.body.data.lowStock[0].dealer.shopName, d.dealer.shopName);
  assert.equal(dash.body.data.lowStock[0].fertilizer.name, fert.name);
  assert.equal(dash.body.data.counts.activeDealers, 1);

  const bad = await api.post(`${base}/${fert._id}/adjust`).set('Authorization', auth).send({ delta: -200 });
  assert.equal(bad.status, 400);
  assert.match(bad.body.message, /below zero/);
  const after = await api.get(base).set('Authorization', auth);
  assert.equal(after.body.data.stock.find((r) => r.fertilizer._id === String(fert._id)).quantity, 90);

  assert.equal(await StockMovement.countDocuments({ dealer: d.dealer._id, fertilizer: fert._id }), 2);

  const act = await api.get('/api/v1/admin/activity').set('Authorization', auth);
  assert.deepEqual(act.body.data.activities.slice(0, 2).map((a) => a.action), ['stock_adjusted', 'stock_set']);
});

test('setting the same quantity only changes price and logs no movement', async () => {
  const admin = await createAdmin();
  const auth = `Bearer ${admin.token}`;
  const fert = await createFertilizer(admin.user._id);
  const d = await createDealer();
  const url = `/api/v1/admin/dealers/${d.dealer._id}/stock/${fert._id}`;
  await api.put(url).set('Authorization', auth).send({ quantity: 50 });
  const res = await api.put(url).set('Authorization', auth).send({ quantity: 50, sellingPrice: 29 });
  assert.equal(res.status, 200);
  assert.equal(res.body.data.sellingPrice, 29);
  assert.equal(await StockMovement.countDocuments({ dealer: d.dealer._id }), 1);
});

test('negative quantity is rejected', async () => {
  const admin = await createAdmin();
  const fert = await createFertilizer(admin.user._id);
  const d = await createDealer();
  const res = await api.put(`/api/v1/admin/dealers/${d.dealer._id}/stock/${fert._id}`)
    .set('Authorization', `Bearer ${admin.token}`).send({ quantity: -5 });
  assert.equal(res.status, 400);
});
