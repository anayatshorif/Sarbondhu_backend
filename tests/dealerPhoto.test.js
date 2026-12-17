import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { env } from '../src/config/env.js';
import { api, startDb, stopDb, clearDb, createAdmin, createDealer, createFertilizer } from './helpers.js';

// Smallest JPEG header bytes are enough: the server checks the content signature.
const JPEG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(60, 1)]);

let root;
let originalDir;

before(async () => {
  originalDir = env.uploadDir;
  root = fs.mkdtempSync(path.join(os.tmpdir(), 'sb-photo-'));
  env.uploadDir = root;
  await startDb();
});
after(async () => {
  env.uploadDir = originalDir;
  fs.rmSync(root, { recursive: true, force: true });
  await stopDb();
});
beforeEach(clearDb);

function onDisk(secureUrl) {
  return path.join(root, secureUrl.replace(/^\/uploads\//, ''));
}

function adminUpload(auth, dealerId) {
  return api
    .post(`/api/v1/admin/dealers/${dealerId}/photo`)
    .set('Authorization', auth)
    .attach('profilePicture', JPEG, { filename: 'photo.jpg', contentType: 'image/jpeg' });
}

test('admin uploads a dealer photo and farmers see it', async () => {
  const admin = await createAdmin();
  const auth = `Bearer ${admin.token}`;
  const d = await createDealer();
  const fert = await createFertilizer(admin.user._id);

  const res = await adminUpload(auth, d.dealer._id);
  assert.equal(res.status, 200, JSON.stringify(res.body));
  const url = res.body.data.profilePicture.secureUrl;
  assert.match(url, new RegExp(`^/uploads/dealers/${d.dealer._id}/profile/[0-9a-f-]{36}\\.jpg$`));
  assert.ok(fs.existsSync(onDisk(url)));

  const detail = await api.get(`/api/v1/admin/dealers/${d.dealer._id}`).set('Authorization', auth);
  assert.equal(detail.body.data.dealer.profilePicture.secureUrl, url);

  const stock = await api
    .put(`/api/v1/admin/dealers/${d.dealer._id}/stock/${fert._id}`)
    .set('Authorization', auth)
    .send({ quantity: 10, sellingPrice: 27 });
  assert.equal(stock.status, 200, JSON.stringify(stock.body));

  const farmer = await api.get(`/api/v1/farmer/fertilizers/${fert._id}/dealers`);
  assert.equal(farmer.status, 200, JSON.stringify(farmer.body));
  assert.equal(farmer.body.data.dealers[0].dealer.profilePicture.secureUrl, url);
});

test('admin removes a dealer photo', async () => {
  const admin = await createAdmin();
  const auth = `Bearer ${admin.token}`;
  const d = await createDealer();
  const url = (await adminUpload(auth, d.dealer._id)).body.data.profilePicture.secureUrl;

  const res = await api.delete(`/api/v1/admin/dealers/${d.dealer._id}/photo`).set('Authorization', auth);
  assert.equal(res.status, 200, JSON.stringify(res.body));
  assert.equal(res.body.data.profilePicture, null);
  assert.equal(fs.existsSync(onDisk(url)), false);

  const again = await api.delete(`/api/v1/admin/dealers/${d.dealer._id}/photo`).set('Authorization', auth);
  assert.equal(again.status, 200, 'removing a photo that is not there is fine');
});

test('a dealer cannot use the admin photo route', async () => {
  const d = await createDealer();
  const res = await adminUpload(`Bearer ${d.token}`, d.dealer._id);
  assert.equal(res.status, 403);
});

test('unknown dealer gives 404', async () => {
  const admin = await createAdmin();
  const res = await adminUpload(`Bearer ${admin.token}`, '64b000000000000000000000');
  assert.equal(res.status, 404, JSON.stringify(res.body));
});

test('dealer self upload still works and replaces the admin one', async () => {
  const admin = await createAdmin();
  const d = await createDealer();
  const first = (await adminUpload(`Bearer ${admin.token}`, d.dealer._id)).body.data.profilePicture.secureUrl;

  const res = await api
    .post('/api/v1/dealer/profile/picture')
    .set('Authorization', `Bearer ${d.token}`)
    .attach('profilePicture', JPEG, { filename: 'me.jpg', contentType: 'image/jpeg' });
  assert.equal(res.status, 200, JSON.stringify(res.body));
  const second = res.body.data.profilePicture.secureUrl;
  assert.notEqual(second, first);
  assert.equal(fs.existsSync(onDisk(first)), false);
  assert.ok(fs.existsSync(onDisk(second)));
});
