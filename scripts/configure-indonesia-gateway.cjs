// The native Site.nginxConfig field persists apex TLS and www canonical redirects.
// Install these records only after both certificate names have been issued.
const fs=require('node:fs'),path=require('node:path');
const file=path.resolve('reports/indonesia-portals-2026-12-07/seed.json');
const seed=JSON.parse(fs.readFileSync(file,'utf8'));
if(seed.sites.length!==30||seed.sites.some(s=>!s.id.startsWith('indo_')||!/^[a-z]+\.(com|id)$/.test(s.domain)))throw Error('Unexpected site scope');
for(const site of seed.sites){const d=site.domain;site.nginxConfig=`server {
    listen 80;
    server_name ${d};
    location ^~ /.well-known/acme-challenge/ { root /var/www/certbot; try_files $uri =404; }
    location / { return 301 https://${d}$request_uri; }
}
server {
    listen 80;
    server_name www.${d};
    location ^~ /.well-known/acme-challenge/ { root /var/www/certbot; try_files $uri =404; }
    location / { return 301 https://${d}$request_uri; }
}
server {
    listen 443 ssl;
    server_name ${d};
    ssl_certificate /etc/letsencrypt/live/${d}/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/${d}/privkey.pem;
    ssl_protocols TLSv1.2 TLSv1.3;
    client_max_body_size 10m;
    location / {
        resolver 127.0.0.11 valid=10s ipv6=off;
        set $upstream pc:3000;
        proxy_pass http://$upstream;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
server {
    listen 443 ssl;
    server_name www.${d};
    ssl_certificate /etc/letsencrypt/live/${d}/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/${d}/privkey.pem;
    ssl_protocols TLSv1.2 TLSv1.3;
    return 301 https://${d}$request_uri;
}
`;}
fs.writeFileSync(file,JSON.stringify(seed,null,2)+'\n');
console.log(JSON.stringify({sites:seed.sites.length,apexAndWww:true,certificateRequiredBeforeImport:true}));
