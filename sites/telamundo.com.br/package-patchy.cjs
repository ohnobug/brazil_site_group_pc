const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),zlib=require('node:zlib');
const root=__dirname,source=path.resolve(process.argv[2]||path.join(root,'patchy-cache')),out=path.join(root,'patchy-release');
const manifest=require('./patchy-manifest.json');
fs.mkdirSync(out,{recursive:true});
for(const entry of manifest.files){
 const data=fs.readFileSync(path.join(source,entry.path));
 if(data.length!==entry.bytes||crypto.createHash('sha256').update(data).digest('hex')!==entry.sha256)throw Error('Upstream integrity mismatch: '+entry.path);
 const dest=path.join(out,entry.path);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,data);
 if(/\.(wasm|data|mjs|js|onnx)$/.test(entry.path))fs.writeFileSync(dest+'.gz',zlib.gzipSync(data,{level:9}));
}
let shell=fs.readFileSync(path.join(root,'patchy-shell.html'),'utf8').replace(/^\uFEFF/,'');
const replacements={
 '<html lang="en">':'<html lang="pt-BR">',
 '<title>Patchy Image Editor</title>':'<title>TelaMundo · Editor de imagens Patchy</title>',
 '<h1 id="title">Patchy <span>1.45</span></h1>':'<h1 id="title">TelaMundo <span>Patchy 1.45</span></h1>',
 'Free, open-source image editor':'Editor de imagens gratuito e de código aberto',
 '>Source</a>':'>Código-fonte</a>', '>Patchy license</a>':'>Licença do Patchy</a>', '>Third-party notices</a>':'>Licenças de terceiros</a>',
 'alt="Patchy logo"':'alt="Logotipo do Patchy"',
 "'Downloading '":"'Baixando '", "' of '":"' de '",
 "'Contacting server...'":"'Conectando ao servidor...'", "'Starting Patchy...'":"'Iniciando o editor...'",
 'Reload the page to start again.':'Recarregue a página para começar novamente.',
 'Patchy failed to load:':'Não foi possível carregar o editor:',
 'Patchy cannot start: this page is not cross-origin isolated.':'Não foi possível iniciar o editor: o isolamento da página não está ativo.',
 'The server must send the Cross-Origin-Opener-Policy: same-origin and':'O servidor precisa enviar Cross-Origin-Opener-Policy: same-origin e',
 'Cross-Origin-Embedder-Policy: require-corp response headers.':'Cross-Origin-Embedder-Policy: require-corp.',
 'Patchy cannot start: the browser refused to allocate its working memory.':'Não foi possível iniciar o editor: o navegador não reservou a memória necessária.',
 'This device may be low on memory. Close other tabs and reload to try again.':'Feche outras abas e recarregue para tentar novamente.',
 'Smaller documents and fewer open images need less memory.':'Documentos menores e menos imagens abertas usam menos memória.',
 'Loading...':'Carregando...',
 'Preparing...':'Preparando...',
 'Patchy stopped unexpectedly':'O editor foi interrompido inesperadamente',
 'Patchy exited':'O editor foi encerrado',
 ' with code ':' com o código ',
 'The tab likely ran out of memory':'A aba pode estar sem memória',
 ' (heap limit ':' (limite de memória ',
 'JavaScript is disabled. Please enable JavaScript to use Patchy.':'Ative o JavaScript para usar o editor.',
};
for(const [from,to] of Object.entries(replacements))shell=shell.replaceAll(from,to);
shell=shell.replace('</head>','<meta name="description" content="Editor de imagens em português brasileiro com PSD, camadas, máscaras, texto e objetos inteligentes. Baseado no Patchy." /><link rel="canonical" href="https://telamundo.com.br/" /><script src="/locale.js"></script><script src="/download-bridge.js"></script><script defer src="/statistics.js"></script></head>');
for(const name of ['index.html','patchy.html'])fs.writeFileSync(path.join(out,name),shell);
for(const name of ['locale.js','statistics.js','download-bridge.js','sobre-patchy.html'])fs.copyFileSync(path.join(root,name),path.join(out,name==='sobre-patchy.html'?'sobre.html':name));
const webmanifest=JSON.parse(fs.readFileSync(path.join(out,'site.webmanifest'),'utf8').replace(/^\uFEFF/,''));Object.assign(webmanifest,{name:'TelaMundo · Patchy',short_name:'TelaMundo',lang:'pt-BR',start_url:'/',scope:'/'});fs.writeFileSync(path.join(out,'site.webmanifest'),JSON.stringify(webmanifest,null,2));
fs.writeFileSync(path.join(out,'robots.txt'),'User-agent: *\nAllow: /\nDisallow: /_site/\nDisallow: /_analytics/\nSitemap: https://telamundo.com.br/sitemap.xml\n');
fs.writeFileSync(path.join(out,'sitemap.xml'),'<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>https://telamundo.com.br/</loc></url><url><loc>https://telamundo.com.br/sobre.html</loc></url></urlset>');
console.log('Packaged Patchy',manifest.version,'with',manifest.files.length,'verified upstream assets and Brazilian Portuguese defaults.');
