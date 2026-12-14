const fs=require('fs'),path=require('path'),root=path.resolve(__dirname,'..'),folder=root+'/reports/regional-140-2026-12-14',mapping=JSON.parse(fs.readFileSync(folder+'/mapping.json')).sites,seed=JSON.parse(fs.readFileSync(folder+'/seed.json'));
fs.mkdirSync(root+'/deploy',{recursive:true});
for(const host of ['46.250.237.49','216.128.173.106']){
 const sites=mapping.filter(s=>s.host===host),services={};
 for(const p of sites){const key='R140_'+p.key.toUpperCase();services['r140-'+p.key]={image:'${'+key+'_IMAGE}',restart:'unless-stopped',user:'1000:1000',read_only:true,cap_drop:['ALL'],security_opt:['no-new-privileges:true'],pids_limit:64,mem_limit:'64m',tmpfs:['/tmp:rw,noexec,nosuid,size=8m'],environment:{SITE_DOMAIN:p.domain,HOST:'0.0.0.0',PORT:'3000',MEDIA_ROOT:'/app/media',PUBLIC_INDEXING:'0',API_BASE:host==='46.250.237.49'?'http://api:8000':'https://46.250.237.49/api',...(host==='216.128.173.106'?{API_CA:'/app/ca/central.pem'}:{})},volumes:[{type:'bind',source:'/opt/brazil-site-group/media/regional140-20261214/'+p.key,target:'/app/media',read_only:true,bind:{create_host_path:false}},...(host==='216.128.173.106'?[{type:'bind',source:'/opt/brazil-site-group/cert-trust/regional140-central.pem',target:'/app/ca/central.pem',read_only:true,bind:{create_host_path:false}}]:[])],networks:['backend'],healthcheck:{test:['CMD','python','-c',"import urllib.request;urllib.request.urlopen('http://127.0.0.1:3000/healthz',timeout=3).read()"],interval:'60s',start_interval:'3s',timeout:'5s',retries:3,start_period:'8s'},logging:{driver:'json-file',options:{'max-size':'5m','max-file':'2'}},labels:{'site-group.batch':'regional140-20261214','site-group.domain':p.domain,'site-group.managed-by':'unified-admin-46','site-group.origin':host}};
 const proxy=`resolver 127.0.0.11 valid=10s ipv6=off;\n        set $r140_upstream r140-${p.key}:3000;\n        proxy_pass http://$r140_upstream;\n        proxy_set_header Host $host;\n        proxy_set_header X-Real-IP $remote_addr;\n        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;\n        proxy_set_header X-Forwarded-Proto $scheme;`;
 const config=`# BEGIN regional140-site ${p.domain}\nserver {\n    listen 80;\n    server_name ${p.domain};\n    location ^~ /.well-known/acme-challenge/ { root /var/www/certbot; try_files $uri =404; }\n    location / { ${proxy} }\n}\nserver {\n    listen 80;\n    server_name www.${p.domain};\n    return 301 http://${p.domain}$request_uri;\n}\n# END regional140-site ${p.domain}\n`;
 seed.sites.find(s=>s.id===p.id).nginxConfig=config;
 }
 fs.writeFileSync(root+'/deploy/compose.regional140-'+host+'.yaml',JSON.stringify({name:'brazil-r140',services,networks:{backend:{external:true,name:host==='46.250.237.49'?'brazil-platform':'brazil-production'}}},null,2));
 fs.writeFileSync(folder+'/nginx-'+host+'.conf',sites.map(p=>seed.sites.find(s=>s.id===p.id).nginxConfig).join('\n'));
}
fs.writeFileSync(folder+'/seed.json',JSON.stringify(seed,null,2));console.log(JSON.stringify({sites:140,origins:[{host:'46.250.237.49',sites:110},{host:'216.128.173.106',sites:30}],centralAdmin:'46.250.237.49',publicIndexing:false,dnsAndTlsPendingRegistration:true}));

const languages={};
for(const article of seed.articles)languages[article.language]=(languages[article.language]||0)+1;
const seedSha256=require('crypto').createHash('sha256').update(fs.readFileSync(folder+'/seed.json')).digest('hex');
fs.writeFileSync(folder+'/content-manifest.json',JSON.stringify({seedSha256,sites:seed.sites.length,articles:seed.articles.length,languages},null,2));
