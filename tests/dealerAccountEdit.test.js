import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { api, startDb, stopDb, clearDb, createAdmin, createDealer } from './helpers.js';

before(startDb);
after(stopDb);
beforeEach(clearDb);

test('admin edits dealer owner name and login phone', async () => {
  const admin = await createAdmin();
  const d = await createDealer();
  const res = await api.patch(`/api/v1/admin/dealers/${d.dealer._id}`)
    .set('Authorization', `Bearer ${admin.token}`)
    .send({ name: 'নতুন মালিক', phone: '01999999999' });
  assert.equal(res.status, 200, JSON.stringify(res.body));
  assert.equal(res.body.data.dealer.user.name, 'নতুন মালিক');
  assert.equal(res.body.data.dealer.user.phone, '01999999999');
  const login = await api.post('/api/v1/auth/login').send({ phone: '01999999999', password: 'Dealer@123' });
  assert.equal(login.status, 200);
});

test('phone already used by another account is rejected', async () => {
  const admin = await createAdmin();
  const a = await createDealer();
  const b = await createDealer();
  const res = await api.patch(`/api/v1/admin/dealers/${b.dealer._id}`)
    .set('Authorization', `Bearer ${admin.token}`)
    .send({ phone: a.phone, shopName: 'Should Not Save' });
  assert.equal(res.status, 409);
  assert.equal(res.body.errors[0].field, 'phone');
  const after = await api.get(`/api/v1/admin/dealers/${b.dealer._id}`).set('Authorization', `Bearer ${admin.token}`);
  assert.equal(after.body.data.dealer.shopName, b.dealer.shopName);
});
