(() => {
  'use strict';
  const promotion = document.querySelector('[data-country-promotion]');
  const entry = document.querySelector('.cp-entry');
  const original = entry?.querySelector('a.cp-entry-link');
  if (!promotion || !original || entry.querySelector('.cp-account')) return;

  // Retain the regional campaign URL, attribution, disclosure, and analytics.
  const country = promotion.dataset.countryPromotion;
  const filipino = /^(fil|tl)(-|$)/i.test(document.documentElement.lang);
  const labels = {
    ID: ['Masuk', 'Daftar'],
    PH: filipino ? ['Mag-log in', 'Magrehistro'] : ['Log in', 'Sign up'],
    BD: ['লগইন', 'নিবন্ধন'],
    BR: ['Entrar', 'Cadastrar']
  }[country];
  if (!labels) return;
  const actions = document.createElement('div');
  actions.className = 'cp-account';
  for (const [index, label] of labels.entries()) {
    const a = original.cloneNode(false);
    a.classList.add(index ? 'cp-register' : 'cp-login');
    a.textContent = label;
    a.setAttribute('aria-label', label + ' · ' + JSON.parse(promotion.dataset.copy).notice);
    actions.append(a);
  }
  original.replaceWith(actions);

  if (location.hostname.replace(/^www\./, '') !== 'embunreel.com') return;
  const base = '/_country-promotion/slots-gallery-20261217/';
  // File numbers refer to the published gallery's source manifest.
  const guides = [
    ['ponsel/memeriksa-keamanan-unduhan', 'Memeriksa keamanan unduhan', 117],
    ['akun/daftar-periksa-pendaftaran-akun', 'Daftar periksa pendaftaran akun', 351],
    ['akun/akses-dan-keamanan-akun', 'Akses dan keamanan akun', 106],
    ['panduan/cara-membandingkan-platform', 'Cara membandingkan platform', 342],
    ['penawaran/memahami-syarat-penawaran', 'Memahami syarat penawaran', 199],
    ['panduan/ketentuan-dan-batas-pribadi', 'Ketentuan dan batas pribadi', 193],
    ['panduan/pertanyaan-dan-jawaban', 'Pertanyaan dan jawaban', 7],
    ['panduan/menyiapkan-masukan-yang-berguna', 'Menyiapkan masukan yang berguna', 68],
    ['panduan/ajuda-online', 'Panduan praktis', 364],
    ['ketentuan/termos', 'Ketentuan penggunaan informasi', 295],
    ['ketentuan/privacidade', 'Privasi dan statistik kunjungan', 232]
  ];
  const coverMap = new Map(guides.map(([path,,id]) => ['/' + path, base + id + '.webp']));
  for (const a of document.querySelectorAll('main .r-card-image[href]')) {
    const src = coverMap.get(a.pathname);
    const img = a.querySelector('img');
    if (!img || !src) continue;
    img.src = src;
    a.classList.add('er-guide-image');
  }
  const story = document.querySelector('main .r-journal-article-title');
  const storyCover = coverMap.get(location.pathname.replace(/\/$/, ''));
  if (story && storyCover) {
    const img = new Image(520,407);
    img.src = storyCover;
    img.alt = '';
    img.className = 'er-article-cover';
    story.classList.add('er-article-head');
    story.prepend(img);
  }
  if (!['/', '/index.html'].includes(location.pathname)) return;

  const main = document.querySelector('main.ed-main');
  const front = main?.querySelector('.ed-front.ed-check');
  const archive = main?.querySelector('.ed-archive');
  const gallery = promotion.querySelector('.cp-gallery');
  if (!front || !archive || !gallery) return;
  const make = (tag, cls, text) => {
    const el = document.createElement(tag);
    el.className = cls;
    if (text) el.textContent = text;
    return el;
  };
  const anchor = (path, cls, title) => {
    const a = make('a', cls, title);
    a.href = path;
    return a;
  };
  const topics = {ponsel:'Panduan ponsel', akun:'Keamanan akun', panduan:'Panduan praktis', penawaran:'Penawaran'};
  const section = make('section', 'er-guides');
  const head = make('div', 'er-heading');
  head.append(make('h1', 'er-title', 'Panduan Embun Reel'), anchor('/guides','er-all','Semua panduan →'));
  const grid = make('div', 'er-grid');
  for (const [slug,title] of guides.slice(0,8)) {
    const category = slug.split('/')[0];
    const card = make('article', 'er-card');
    const link = anchor('/'+slug, 'er-story');
    const image = make('img','er-cover');
    image.loading = 'lazy';
    image.decoding = 'async';
    image.alt = '';
    image.width = 520;
    image.height = 407;
    image.src = coverMap.get('/'+slug);
    link.append(image, make('h2','er-caption',title));
    card.append(link,anchor('/topics/'+category, 'er-topic', topics[category]));
    grid.append(card);
  }
  section.append(head, grid);
  // Keep both ad placements and all unique article destinations. Fail open on new CMS entries.
  const kept = new Set(Array.from(section.querySelectorAll('a'), a=>a.href));
  for (const a of document.querySelectorAll('header a,footer a')) kept.add(a.href);
  const extra = make('div','er-more');
  for (const a of archive.querySelectorAll('a[href]')) {
    if (a.origin !== location.origin || kept.has(a.href) || !a.textContent.trim()) continue;
    kept.add(a.href);
    extra.append(anchor(a.href, 'er-all', a.textContent.trim()));
  }
  if (extra.children.length) section.append(extra);
  for (const aside of archive.querySelectorAll('[data-promotion-placement]')) main.append(aside);
  front.remove();
  archive.replaceWith(section);
  section.before(promotion);
  main.classList.add('er-home');
  // Keep this game's artwork separate from the editorial covers.
  const picks=[360,113,333];
  const images=gallery.querySelectorAll('img[data-slot]');
  if (images.length===picks.length) {
    images.forEach((img,i) => {
      img.src=base+picks[i]+'.webp';
      img.dataset.slot=picks[i];
    });
    promotion.dataset.creative=promotion.dataset.adCreative='covers-'+picks.join('-');
  }
  document.title='Embun Reel — Panduan permainan untuk Indonesia';
  const meta=document.querySelector('meta[name="description"]');
  if(meta) meta.content='Baca panduan Embun Reel tentang keamanan akun, unduhan di ponsel, pilihan platform, dan syarat penawaran.';
})();
