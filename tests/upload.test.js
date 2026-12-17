import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { env } from '../src/config/env.js';
import { deleteImage } from '../src/services/upload.service.js';
import { api, startDb, stopDb, clearDb, createAdmin, createFertilizer } from './helpers.js';

// Smallest valid PNG (1x1 transparent pixel).
export const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
  'base64'
);

let root;
let uploadDir;
let originalDir;

before(async () => {
  originalDir = env.uploadDir;
  root = fs.mkdtempSync(path.join(os.tmpdir(), 'sb-upload-'));
  uploadDir = path.join(root, 'uploads');
  fs.mkdirSync(uploadDir);
  env.uploadDir = uploadDir;
  await startDb();
});
after(async () => {
  env.uploadDir = originalDir;
  fs.rmSync(root, { recursive: true, force: true });
  await stopDb();
});
beforeEach(clearDb);

function onDisk(secureUrl) {
  return path.join(uploadDir, secureUrl.replace(/^\/uploads\//, ''));
}

async function setup() {
  const admin = await createAdmin();
  const fert = await createFertilizer(admin.user._id);
  return { auth: `Bearer ${admin.token}`, fert };
}

function upload(auth, id, buffer, filename = 'a.png', contentType = 'image/png') {
  return api
    .post(`/api/v1/admin/fertilizers/${id}/image`)
    .set('Authorization', auth)
    .attach('image', buffer, { filename, contentType });
}

test('admin uploads a png fertilizer image and it is saved and served', async () => {
  const { auth, fert } = await setup();
  const res = await upload(auth, fert._id, PNG);
  assert.equal(res.status, 200, JSON.stringify(res.body));

  const url = res.body.data.fertilizer.image.secureUrl;
  assert.match(url, new RegExp(`^/uploads/fertilizers/${fert._id}/[0-9a-f-]{36}\\.png$`));
  assert.ok(fs.existsSync(onDisk(url)));

  const served = await api.get(url);
  assert.equal(served.status, 200);
  assert.match(served.headers['content-type'], /^image\/png/);
  assert.equal(served.headers['x-content-type-options'], 'nosniff');
});

test('rejects a file whose content is not an image', async () => {
  const { auth, fert } = await setup();
  const res = await upload(auth, fert._id, Buffer.from('<html>hi</html>'), 'a.jpg', 'image/jpeg');
  assert.equal(res.status, 400, JSON.stringify(res.body));
  assert.equal(fs.existsSync(path.join(uploadDir, 'fertilizers', String(fert._id))), false);
});

test('replacing an image deletes the old file', async () => {
  const { auth, fert } = await setup();
  const first = (await upload(auth, fert._id, PNG)).body.data.fertilizer.image.secureUrl;
  const second = (await upload(auth, fert._id, PNG)).body.data.fertilizer.image.secureUrl;
  assert.notEqual(first, second);
  assert.equal(fs.existsSync(onDisk(first)), false);
  assert.ok(fs.existsSync(onDisk(second)));
});

test('deleting the image removes the file', async () => {
  const { auth, fert } = await setup();
  const url = (await upload(auth, fert._id, PNG)).body.data.fertilizer.image.secureUrl;
  const res = await api.delete(`/api/v1/admin/fertilizers/${fert._id}/image`).set('Authorization', auth);
  assert.equal(res.status, 200, JSON.stringify(res.body));
  assert.equal(res.body.data.fertilizer.image, null);
  assert.equal(fs.existsSync(onDisk(url)), false);
});

test('deleteImage refuses paths outside the upload folder', async () => {
  const sentinel = path.join(root, 'outside.txt');
  fs.writeFileSync(sentinel, 'keep me');
  await assert.rejects(deleteImage('../outside.txt'), (error) => error.statusCode === 400);
  await assert.rejects(deleteImage(sentinel), (error) => error.statusCode === 400);
  assert.ok(fs.existsSync(sentinel));
});

test('deleteImage ignores a missing file', async () => {
  await deleteImage('fertilizers/x/missing.jpg');
  await deleteImage('sarbondu/fertilizers/old-cloudinary-id');
});
