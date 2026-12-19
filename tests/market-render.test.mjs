import { test } from 'node:test';
import assert from 'node:assert/strict';
import { renderFile } from 'ejs';
import { marketFor } from '../dist/src/market.js';

const site = { id: 'id-site', name: 'Portal Nusantara', domain: 'portal.example', language: 'id-ID', description: 'Panduan untuk pembaca Indonesia.' };
const base = {
  site,
  market: marketFor(site.language, site.domain),
  automotive: false,
  title: site.name,
  description: site.description,
  canonical: 'https://portal.example/',
  pathname: '/',
  noindex: false,
  q: '',
  category: '',
  categories: [],
  articles: [],
  ads: [],
  date: () => '19 Desember 2026',
  json: value => JSON.stringify(value),
};

test('generic SSR renders the target-country language and identity', async () => {
  const html = await renderFile('views/generic.ejs', base);
  assert.match(html, /<html lang="id-ID">/);
  assert.match(html, /Indonesia/);
  assert.match(html, /id_ID/);
  assert.match(html, /Konten editorial untuk pembaca di Indonesia/);
  assert.doesNotMatch(html, /Edição Brasil/);
});
