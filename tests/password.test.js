import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { api, startDb, stopDb, clearDb, createAdmin, createDealer } from './helpers.js';

before(startDb);
after(stopDb);
beforeEach(clearDb);

const login = (phone, password) => api.post('/api/v1/auth/login').send({ phone, password });

test('dealer changes own password', async () => {
  const d = await createDealer();
  const res = await api.patch('/api/v1/auth/password').set('Authorization', `Bearer ${d.token}`)
    .send({ currentPassword: 'Dealer@123', newPassword: 'newpass123' });
  assert.equal(res.status, 200, JSON.stringify(res.body));
  assert.equal((await login(d.phone, 'Dealer@123')).status, 401);
  assert.equal((await login(d.phone, 'newpass123')).status, 200);
});

test('wrong current password is rejected', async () => {
  const d = await createDealer();
  const res = await api.patch('/api/v1/auth/password').set('Authorization', `Bearer ${d.token}`)
    .send({ currentPassword: 'wrongpass1', newPassword: 'newpass123' });
  assert.equal(res.status, 400);
  assert.equal(res.body.errors[0].field, 'currentPassword');
});

test('short new password is rejected', async () => {
  const d = await createDealer();
  const res = await api.patch('/api/v1/auth/password').set('Authorization', `Bearer ${d.token}`)
    .send({ currentPassword: 'Dealer@123', newPassword: 'short' });
  assert.equal(res.status, 400);
  assert.equal(res.body.errors[0].field, 'newPassword');
});

test('admin resets dealer password and it is logged', async () => {
  const admin = await createAdmin();
  const d = await createDealer();
  const res = await api.patch(`/api/v1/admin/dealers/${d.dealer._id}/password`)
    .set('Authorization', `Bearer ${admin.token}`).send({ newPassword: 'reset1234' });
  assert.equal(res.status, 200, JSON.stringify(res.body));
  assert.equal((await login(d.phone, 'reset1234')).status, 200);
  const act = await api.get('/api/v1/admin/activity').set('Authorization', `Bearer ${admin.token}`);
  assert.equal(act.body.data.activities[0].action, 'dealer_password_reset');
});

test('dealer password change is logged', async () => {
  const admin = await createAdmin();
  const d = await createDealer();
  await api.patch('/api/v1/auth/password').set('Authorization', `Bearer ${d.token}`)
    .send({ currentPassword: 'Dealer@123', newPassword: 'newpass123' });
  const act = await api.get('/api/v1/admin/activity').set('Authorization', `Bearer ${admin.token}`);
  assert.equal(act.body.data.activities[0].action, 'dealer_password_changed');
  assert.equal(act.body.data.activities[0].targetName, d.dealer.shopName);
});
