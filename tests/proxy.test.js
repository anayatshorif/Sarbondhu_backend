import { test } from 'node:test';
import assert from 'node:assert/strict';
import app from '../src/app.js';

// Behind nginx every request arrives from 127.0.0.1; the client address is in X-Forwarded-For.
// Trust only the local proxy, so rate limits count each client, not everyone together.
test('trusts the local reverse proxy and nothing else', () => {
  const trust = app.get('trust proxy fn');
  assert.equal(trust('127.0.0.1', 0), true);
  assert.equal(trust('::1', 0), true);
  assert.equal(trust('203.0.113.9', 0), false);
});
