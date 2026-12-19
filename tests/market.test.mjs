import { test } from 'node:test';
import assert from 'node:assert/strict';
import { marketFor, safeAdvertisementHref } from '../dist/src/market.js';

test('market metadata follows target-country language and domain', () => {
  const cases = [
    ['pt-BR', 'site.com', 'BR', 'pt-BR'],
    ['id-ID', 'site.com', 'ID', 'id-ID'],
    ['fil-PH', 'site.com', 'PH', 'fil-PH'],
    ['bn-BD', 'site.com', 'BD', 'bn-BD'],
    ['en', 'site.id', 'ID', 'id-ID'],
  ];
  for (const [language, domain, code, htmlLang] of cases) {
    const market = marketFor(language, domain);
    assert.equal(market.code, code);
    assert.equal(market.htmlLang, htmlLang);
    assert.ok(market.countryName);
    assert.ok(market.ogLocale);
  }
});

test('advertisement links allow only local paths and approved market destination', () => {
  const market = marketFor('id-ID', 'site.com');
  assert.equal(safeAdvertisementHref('/sobre', market, 'site.com'), '/sobre');
  assert.equal(safeAdvertisementHref('https://site.com/promo', market, 'site.com'), 'https://site.com/promo');
  assert.equal(safeAdvertisementHref('https://s6w5.zh1-j9.com/?ch=12135', market, 'site.com'), 'https://s6w5.zh1-j9.com/?ch=12135');
  assert.equal(safeAdvertisementHref('https://competitor.example/', market, 'site.com'), '');
});
