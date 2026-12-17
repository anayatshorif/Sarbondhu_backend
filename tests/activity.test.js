import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { api, startDb, stopDb, clearDb, createAdmin, createDealer } from './helpers.js';

before(startDb);
after(stopDb);
beforeEach(clearDb);

test('admin actions are listed newest first', async () => {
  const admin = await createAdmin();
  const auth = `Bearer ${admin.token}`;
  const f = await api.post('/api/v1/admin/fertilizers').set('Authorization', auth)
    .send({ name: 'ইউরিয়া', type: 'Urea', pricePerUnit: 27 });
  assert.equal(f.status, 201);
  const d = await api.post('/api/v1/admin/dealers').set('Authorization', auth).send({
    name: 'Rahman', phone: '01711234567', password: 'dealer1234',
    shopName: 'Rahman Traders', licenseNumber: 'LIC-1', shopAddress: 'Bus stand, Sherpur'
  });
  assert.equal(d.status, 201);
  const off = await api.patch(`/api/v1/admin/dealers/${d.body.data.dealer._id}`).set('Authorization', auth)
    .send({ isActive: false });
  assert.equal(off.status, 200);

  const res = await api.get('/api/v1/admin/activity').set('Authorization', auth);
  assert.equal(res.status, 200, JSON.stringify(res.body));
  const list = res.body.data.activities;
  assert.deepEqual(list.map((a) => a.action), ['dealer_deactivated', 'dealer_created', 'fertilizer_created']);
  assert.equal(list[0].targetName, 'Rahman Traders');
  assert.equal(list[2].targetName, 'ইউরিয়া');
  assert.ok(list[0].createdAt);
});

test('fertilizer update and deactivate are logged', async () => {
  const admin = await createAdmin();
  const auth = `Bearer ${admin.token}`;
  const f = await api.post('/api/v1/admin/fertilizers').set('Authorization', auth)
    .send({ name: 'TSP', type: 'TSP', pricePerUnit: 30 });
  const id = f.body.data.fertilizer._id;
  await api.patch(`/api/v1/admin/fertilizers/${id}`).set('Authorization', auth).send({ pricePerUnit: 31 });
  await api.delete(`/api/v1/admin/fertilizers/${id}`).set('Authorization', auth);
  const res = await api.get('/api/v1/admin/activity?limit=2').set('Authorization', auth);
  assert.deepEqual(res.body.data.activities.map((a) => a.action), ['fertilizer_deactivated', 'fertilizer_updated']);
});

test('dealer cannot read activity', async () => {
  const d = await createDealer();
  const res = await api.get('/api/v1/admin/activity').set('Authorization', `Bearer ${d.token}`);
  assert.equal(res.status, 403);
});
