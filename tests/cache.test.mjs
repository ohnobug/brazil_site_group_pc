import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createDomainCache } from '../server/utils/domain-cache.mjs';
test('domains never share cached content and expiry fetches fresh content', async () => {
  let now = 0;
  const read = createDomainCache({ ttl: 60, now: () => now });
  assert.equal(await read('a.example.com', async () => 'A'), 'A');
  assert.equal(await read('b.example.com', async () => 'B'), 'B');
  assert.equal(await read('a.example.com', async () => 'new A'), 'A');
  now = 61;
  assert.equal(await read('a.example.com', async () => 'new A'), 'new A');
});
test('concurrent fetches deduplicate and failed expired fetches never serve stale data', async () => {
  const read = createDomainCache({ ttl: 0 }); let calls = 0;
  const loader = async () => { calls++; return 'data'; };
  await Promise.all([read('a.example.com', loader), read('a.example.com', loader)]);
  assert.equal(calls, 1);
  await assert.rejects(read('a.example.com', async () => { throw new Error('offline'); }));
});
