import { test } from 'node:test';
import assert from 'node:assert/strict';
import pkg from '../dist/scripts/static-render.js';
const { normalizeDomain, routeFile } = pkg;
test('normalizes safe domains', () => { assert.equal(normalizeDomain('Example.COM.'), 'example.com'); assert.throws(() => normalizeDomain('http://example.com')); });
test('maps clean routes to index files', () => { assert.equal(routeFile('/'), 'index.html'); assert.equal(routeFile('/articles/demo'), 'articles/demo/index.html'); assert.equal(routeFile('/sitemap.xml'), 'sitemap.xml'); });
