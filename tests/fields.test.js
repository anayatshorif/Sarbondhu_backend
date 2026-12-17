import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import DealerStock from '../src/models/DealerStock.js';
import { api, startDb, stopDb, clearDb, createAdmin, createDealer, createFertilizer } from './helpers.js';

before(startDb);
after(stopDb);
beforeEach(clearDb);

test('admin creates fertilizer with bangla fields', async () => {
  const admin = await createAdmin();
  const res = await api
    .post('/api/v1/admin/fertilizers')
    .set('Authorization', `Bearer ${admin.token}`)
    .send({
      name: 'ইউরিয়া',
      type: 'Urea',
      pricePerUnit: 27,
      category: 'নাইট্রোজেন',
      npkRatio: '৪৬-০-০',
      usage: 'প্রতি হেক্টরে ২৫০ কেজি',
      recommendedCrops: ['ধান']
    });
  assert.equal(res.status, 201, JSON.stringify(res.body));
  const id = res.body.data.fertilizer._id;
  const pub = await api.get(`/api/v1/farmer/fertilizers/${id}`);
  const f = pub.body.data.fertilizer;
  assert.equal(f.category, 'নাইট্রোজেন');
  assert.equal(f.npkRatio, '৪৬-০-০');
  assert.equal(f.usage, 'প্রতি হেক্টরে ২৫০ কেজি');
  assert.deepEqual(f.recommendedCrops, ['ধান']);
});

test('admin updates fertilizer bangla fields', async () => {
  const admin = await createAdmin();
  const fert = await createFertilizer(admin.user._id);
  const res = await api
    .patch(`/api/v1/admin/fertilizers/${fert._id}`)
    .set('Authorization', `Bearer ${admin.token}`)
    .send({ category: 'ফসফেট', recommendedCrops: ['গম', 'ভুট্টা'] });
  assert.equal(res.status, 200, JSON.stringify(res.body));
  const pub = await api.get(`/api/v1/farmer/fertilizers/${fert._id}`);
  assert.equal(pub.body.data.fertilizer.category, 'ফসফেট');
  assert.deepEqual(pub.body.data.fertilizer.recommendedCrops, ['গম', 'ভুট্টা']);
});

test('admin creates dealer with district and upazila', async () => {
  const admin = await createAdmin();
  const res = await api
    .post('/api/v1/admin/dealers')
    .set('Authorization', `Bearer ${admin.token}`)
    .send({
      name: 'Rahman',
      phone: '01711234567',
      password: 'dealer1234',
      shopName: 'Rahman Traders',
      licenseNumber: 'LIC-1',
      shopAddress: 'Bus stand, Sherpur',
      district: 'বগুড়া',
      upazila: 'শেরপুর'
    });
  assert.equal(res.status, 201, JSON.stringify(res.body));
  const id = res.body.data.dealer._id;
  const upd = await api
    .patch(`/api/v1/admin/dealers/${id}`)
    .set('Authorization', `Bearer ${admin.token}`)
    .send({ upazila: 'ধুনট' });
  assert.equal(upd.status, 200, JSON.stringify(upd.body));
  assert.equal(upd.body.data.dealer.district, 'বগুড়া');
  assert.equal(upd.body.data.dealer.upazila, 'ধুনট');
});

test('farmer list includes dealerCount', async () => {
  const admin = await createAdmin();
  const fert = await createFertilizer(admin.user._id);
  const other = await createFertilizer(admin.user._id);
  const d = await createDealer();
  await DealerStock.create({ dealer: d.dealer._id, fertilizer: fert._id, availableQuantity: 50 });
  const res = await api.get('/api/v1/farmer/fertilizers');
  assert.equal(res.status, 200);
  const byId = Object.fromEntries(res.body.data.fertilizers.map((f) => [f._id, f]));
  assert.equal(byId[String(fert._id)].dealerCount, 1);
  assert.equal(byId[String(other._id)].dealerCount, 0);
});

test('farmer dealers show sellingPrice with fallback', async () => {
  const admin = await createAdmin();
  const fert = await createFertilizer(admin.user._id, { pricePerUnit: 27 });
  const d1 = await createDealer({ district: 'ঢাকা', upazila: 'মিরপুর' });
  const d2 = await createDealer();
  await DealerStock.create({ dealer: d1.dealer._id, fertilizer: fert._id, availableQuantity: 50, sellingPrice: 30 });
  await DealerStock.create({ dealer: d2.dealer._id, fertilizer: fert._id, availableQuantity: 20 });
  const res = await api.get(`/api/v1/farmer/fertilizers/${fert._id}/dealers`);
  assert.equal(res.status, 200);
  const byDealer = Object.fromEntries(res.body.data.dealers.map((x) => [x.dealer._id, x]));
  assert.equal(byDealer[String(d1.dealer._id)].sellingPrice, 30);
  assert.equal(byDealer[String(d1.dealer._id)].dealer.district, 'ঢাকা');
  assert.equal(byDealer[String(d2.dealer._id)].sellingPrice, 27);
});

test('inactive dealer hidden and blocked', async () => {
  const admin = await createAdmin();
  const fert = await createFertilizer(admin.user._id);
  const d = await createDealer();
  await DealerStock.create({ dealer: d.dealer._id, fertilizer: fert._id, availableQuantity: 50 });
  const off = await api
    .patch(`/api/v1/admin/dealers/${d.dealer._id}`)
    .set('Authorization', `Bearer ${admin.token}`)
    .send({ isActive: false });
  assert.equal(off.status, 200, JSON.stringify(off.body));

  const dealers = await api.get(`/api/v1/farmer/fertilizers/${fert._id}/dealers`);
  assert.equal(dealers.body.data.dealers.length, 0);
  const list = await api.get('/api/v1/farmer/fertilizers');
  assert.equal(list.body.data.fertilizers[0].dealerCount, 0);

  const login = await api.post('/api/v1/auth/login').send({ phone: d.phone, password: 'Dealer@123' });
  assert.equal(login.status, 403);
  const profile = await api.get('/api/v1/dealer/profile').set('Authorization', `Bearer ${d.token}`);
  assert.equal(profile.status, 401);
});
