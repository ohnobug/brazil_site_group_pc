const fs=require('fs'),{ssh}=require('./batch3-tools.cjs');
const file='E:/brazil_site_group/.codex-tmp/indonesia-batch3-translation-cache-20261212.json';
const code="from pathlib import Path\nimport json\np=Path('/opt/brazil-site-group/translation-work/indonesia-batch3-20261212/translations.jsonl');cache={}\nfor line in p.read_text().splitlines():\n try:cache.update(json.loads(line).get('values',{}))\n except:pass\nprint(json.dumps(cache,ensure_ascii=False))\n";
const cache={...JSON.parse(fs.readFileSync(file)),...JSON.parse(ssh('46.250.237.49',code))};
fs.writeFileSync(file,JSON.stringify(cache));
const required=new Set(JSON.parse(fs.readFileSync('E:/brazil_site_group/.codex-tmp/indonesia-batch3-required-keys-20261212.json')));
console.log(JSON.stringify({translated:[...required].filter(k=>Object.hasOwn(cache,k)).length,total:required.size}));
