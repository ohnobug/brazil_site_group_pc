const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),folder=root+'/reports/indonesia-batch2-2026-12-11/';
const mapping=JSON.parse(fs.readFileSync(folder+'mapping.json')).sites;
const services={};
for(const p of mapping){const name='indo2-'+p.key;services[name]={image:'${INDO2_'+p.key.toUpperCase()+'_IMAGE}',command:['node','dist/src/nusantara2-site.js'],restart:'unless-stopped',user:'1000:1000',read_only:true,cap_drop:['ALL'],security_opt:['no-new-privileges:true'],pids_limit:128,mem_limit:'192m',mem_reservation:'48m',tmpfs:['/tmp:rw,noexec,nosuid,size=16m'],environment:{NODE_ENV:'production',HOST:'0.0.0.0',PORT:'3000',SITE_DOMAIN:p.domain,SITE_VIEW:'rich',API_BASE:'http://api:8000',NODE_OPTIONS:'--max-old-space-size=128'},networks:['backend'],healthcheck:{test:['CMD','node','-e',"fetch('http://127.0.0.1:3000/healthz').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"],interval:'30s',timeout:'5s',retries:3,start_period:'20s'},logging:{driver:'json-file',options:{'max-size':'10m','max-file':'3'}},labels:{'site-group.batch':'indonesia-batch2-20261211','site-group.domain':p.domain,'site-group.managed-by':'unified-brazil-admin'}};}
fs.mkdirSync(root+'/deploy',{recursive:true});
fs.writeFileSync(root+'/deploy/compose.indonesia-batch2.yaml',JSON.stringify({name:'brazil-indo2',services,networks:{backend:{external:true,name:'brazil-platform'}}},null,2)+'\n');
if(process.argv.includes('--compose-only')){console.log(JSON.stringify({independentContainers:30,sharedBackend:true}));process.exit(0);}
const certificates=JSON.parse(fs.readFileSync(folder+'certificates.json'));
if(certificates.passed!==30)throw Error('All thirty certificates must be ready');
const seed=JSON.parse(fs.readFileSync(folder+'seed.json'));
const proxy=p=>`resolver 127.0.0.11 valid=10s ipv6=off;\n        set $upstream indo2-${p.key}:3000;\n        proxy_pass http://$upstream;\n        proxy_set_header Host $host;\n        proxy_set_header X-Real-IP $remote_addr;\n        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;\n        proxy_set_header X-Forwarded-Proto $scheme;`;
for(const p of mapping){const certificate=certificates.results.find(c=>c.domain===p.domain);if(![p.domain,'www.'+p.domain].every(n=>certificate.sans.includes(n)))throw Error('Apex/www certificate mismatch');const tls=`ssl_certificate /etc/letsencrypt/live/${p.domain}/fullchain.pem;\n    ssl_certificate_key /etc/letsencrypt/live/${p.domain}/privkey.pem;\n    ssl_protocols TLSv1.2 TLSv1.3;`;
 seed.sites.find(s=>s.id===p.id).nginxConfig=`server {\n    listen 80;\n    server_name ${p.domain} www.${p.domain};\n    location ^~ /.well-known/acme-challenge/ { root /var/www/certbot; try_files $uri =404; }\n    location / { return 301 https://${p.domain}$request_uri; }\n}\nserver {\n    listen 443 ssl;\n    server_name ${p.domain};\n    ${tls}\n    location / { ${proxy(p)} }\n}\nserver {\n    listen 443 ssl;\n    server_name www.${p.domain};\n    ${tls}\n    return 301 https://${p.domain}$request_uri;\n}\n`;
}
fs.writeFileSync(folder+'seed.json',JSON.stringify(seed,null,2)+'\n');
fs.writeFileSync(folder+'nginx-new-sites.conf',seed.sites.map(s=>'# '+s.domain+'\n'+s.nginxConfig).join('\n'));
console.log(JSON.stringify({independentContainers:30,sharedBackend:true,nginxSites:30,apexAndWww:true}));
