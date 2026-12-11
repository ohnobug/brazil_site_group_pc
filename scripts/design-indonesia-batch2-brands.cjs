const fs=require('fs'),path=require('path');
const profiles=Object.values(require('../src/generated/indonesia-batch2.json'));
// Original geometric marks, inspired by each Indonesian name rather than source branding.
const shapes={
 palm:'<path d="M31 49V23M19 49h25M31 24C20 12 13 19 13 27c7-5 12-5 18-3zm1 0c11-12 18-5 18 3-7-5-12-5-18-3zm0-2c-4-13 5-15 11-12-6 3-9 6-11 12z"/>',
 wind:'<path d="M12 24h28c12 0 12-14 2-14-5 0-7 3-7 6M12 33h36M12 42h24c11 0 12 13 2 13-5 0-7-3-7-6"/>',
 flower:'<path d="M32 31C13 30 12 12 23 12c9 0 9 9 9 19zm0 0c0-19 18-20 18-9 0 9-9 9-18 9zm0 0c19 0 20 18 9 18-9 0-9-9-9-18zm0 0c0 19-18 20-18 9 0-9 9-9 18-9z"/><circle cx="32" cy="31" r="4"/>',
 star:'<path d="m32 10 7 15 16 7-16 7-7 15-7-15-16-7 16-7zM46 11v8m-4-4h8"/>',
 flame:'<path d="M33 9c3 14 19 17 17 31-2 17-31 18-35 1-2-10 5-16 10-22-1 9 1 12 5 15 5-8 5-16 3-25zM32 51c-9-3-11-12-5-19 0 6 5 7 5 12 4-2 6-4 7-8 6 7 2 14-7 15z"/>',
 wave:'<path d="M10 24c8-11 15 11 23 0s15 11 22 0M10 35c8-11 15 11 23 0s15 11 22 0M10 46c8-11 15 11 23 0s15 11 22 0"/>',
 gem:'<path d="m20 13-11 15 23 27 23-27-11-15zM9 28h46M20 13l5 15 7 27 7-27 5-15M25 28l7-15 7 15"/>',
 leaf:'<path d="M13 48C8 22 28 13 51 13c0 24-9 43-34 36M13 52l30-30M23 42V29m0 13h14M32 33V21m0 12h13"/>',
 mountain:'<path d="m7 48 18-29 10 17 7-10 15 22zM18 30l7 3 7-2M13 54h38"/><circle cx="44" cy="14" r="5"/>',
 constellation:'<path d="m13 17 19 9 17-13-4 29-24 7-8-32M32 26l13 16-24 7z"/><circle cx="13" cy="17" r="3"/><circle cx="32" cy="26" r="3"/><circle cx="49" cy="13" r="3"/><circle cx="45" cy="42" r="3"/><circle cx="21" cy="49" r="3"/>',
 feather:'<path d="M18 52C5 32 20 9 42 11c18 18 8 39-18 37M15 54l26-34M27 38c-15-2-11-17 0-16 15 1 14 20 0 16z"/><circle cx="27" cy="29" r="3"/>',
 rice:'<path d="M31 54V13M30 24c-11 0-15-8-13-13 8 1 12 6 13 13zm0 13c-12 0-17-7-15-13 9 1 14 6 15 13zm1-6c11 0 16-7 14-13-8 1-13 6-14 13zm0 14c12 0 17-7 15-13-9 1-14 6-15 13z"/>',
 weave:'<path d="m13 13 38 38M13 27l24 24M27 13l24 24M13 41l10 10M41 13l10 10M13 51l38-38M13 37l24-24M27 51l24-24M13 23l10-10M41 51l10-10"/>',
 bird:'<path d="M12 45c15-2 9-27 26-27 10 0 13 9 10 16l-3 6-12 4-9 8-12-7zM48 27l8 4-9 3M20 41l16-11M30 47v7m7-10v10"/><circle cx="40" cy="26" r="1"/>',
 moon:'<path d="M40 10C11 10 8 49 34 54c11 2 19-5 21-13-20 9-33-16-15-31zM47 12v8m-4-4h8"/>'
};
const motifs=['palm','wind','wind','flower','star','flame','wave','gem','leaf','mountain','constellation','flower','wave','leaf','constellation','feather','gem','rice','flower','palm','constellation','leaf','wave','palm','weave','bird','moon','flower','leaf','mountain'];
for(const [i,p] of profiles.entries()){
 const palette=['#123a33','#163c63','#6b2435','#223442','#205d70','#65451c','#5c304f','#254d41','#253b78','#314a24','#8b3b24','#1a5155','#403566','#48502a','#254657'];
 const glyph=shapes[motifs[i]],svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><title>${p.name}</title><rect width="64" height="64" rx="${i%3===0?18:i%3===1?4:32}" fill="${palette[p.palette%15]}"/><g fill="none" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">${glyph}</g></svg>\n`;
 fs.writeFileSync(path.join(__dirname,'../public/nusantara2/brands',p.key+'.svg'),svg);
}
console.log('Designed thirty original name-specific geometric brand marks');
