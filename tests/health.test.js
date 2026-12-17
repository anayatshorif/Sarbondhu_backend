import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { api, startDb, stopDb } from './helpers.js';

before(startDb);
after(stopDb);

test('health endpoint responds', async () => {
  const res = await api.get('/api/v1/health');
  assert.equal(res.status, 200);
  assert.equal(res.body.success, true);
});
