// Local visual QA using public site snapshots. No production state is changed.
const http = require('node:http');
const { createApp } = require('../dist/src/main.js');
const { ContentService } = require('../dist/src/content.service.js');
const domains = ['exploraslots.com', 'centraldogiro.com', 'jogosradar.com', 'brasilgiro.com', 'faroldoslots.com.br', 'rotadosjogos.com.br', 'universogiro.com.br', 'mapadosslots.com.br'];
const snapshots = new Map();
process.env.DEV_DOMAIN = 'centraldogiro.com';
const originalDomain = ContentService.prototype.domain;
ContentService.prototype.domain = function(host) {
  const port = Number(String(host).split(':').pop());
  return domains[port - 8890] || originalDomain.call(this, host);
};
ContentService.prototype.read = async function(host) {
  const domain = this.domain(host);
  if (!snapshots.has(domain)) throw new Error('Unknown preview domain');
  return snapshots.get(domain);
};
(async () => {
  await Promise.all(domains.map(async domain => {
    const response = await fetch('https://admin.brasilgiro.com/api/v1/public/site?domain=' + domain, {signal: AbortSignal.timeout(20000)});
    if (!response.ok) throw new Error(domain + ': ' + response.status);
    const data = await response.json();
    data.site = {...data.site, umami: null, analyticsCode: ''};
    data.ads = [];
    snapshots.set(domain, data);
    console.log(domain + ': ' + data.articles.length + ' published articles');
  }));
  const app = await createApp();
  const handler = app.getHttpAdapter().getInstance();
  domains.forEach((domain, index) => http.createServer(handler).listen(8890 + index, '127.0.0.1', () => console.log(domain + ' Local: http://127.0.0.1:' + (8890 + index))));
})().catch(error => { console.error(error); process.exitCode = 1; });
