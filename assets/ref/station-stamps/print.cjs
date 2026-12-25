// 使用系統的 Inkscape 和 ImageMagick 將自製 SVG 線稿轉成透明的單色印記。
const { readFileSync, writeFileSync, mkdirSync } = require('node:fs');
const { execFileSync } = require('node:child_process');
const { createHash } = require('node:crypto');
const { join } = require('node:path');
const cards = require('./blocks.cjs');
const root=join(__dirname,'../..'), folder=join(root,'maps/stations');
const list=readFileSync(join(root,'../docs/stations.md'),'utf8').split('\n').filter(s=>s.startsWith('| `')).map(s=>s.split('|').slice(1,3).map(v=>v.replaceAll('`','').trim()));
const polygon=(n,r,a=0)=>Array.from({length:n},(_,i)=>{
  const t=2*Math.PI*(i+a)/n;
  return [128+r*Math.cos(t),128+r*Math.sin(t)].join(',');
}).join(' ');
function border(i) {
  const region=i<6?0:i<11?1:i<16?2:i<21?3:i<28?4:5;
  const shape=(r,w)=>{
    const pars=`fill="none" stroke="#000" stroke-width="${w}" stroke-linejoin="round"`;
    if(region===0 || region===5) return `<polygon points="${polygon(region===0?10:8,r,.5)}" ${pars}/>`;
    if(region===3) return `<rect x="${128-r+4}" y="${128-r+4}" width="${2*r-8}" height="${2*r-8}" rx="${r*.52}" ${pars}/>`;
    return `<circle cx="128" cy="128" r="${r-3}" ${pars}/>`;
  };
  const count=[10,28,12,0,40,8][region];
  let out=shape(122,8)+shape(111,3);
  for(let j=0;j<count;j++) {
    const what=region===1 ? '<path d="M125 17Q125 5 133 9Q130 15 125 17"/>'
      : region===4 ? '<circle cx="128" cy="13" r="2.25"/>'
      : region===2 ? '<path d="M117 18L128 9L135 18L128 15Z"/>'
      : '<path d="M121 16L128 10L135 16L128 22Z"/>';
    out+=`<g transform="rotate(${j*360/count} 128 128)">${what}</g>`;
  }
  if(region===3) for(let j=0;j<4;j++) out+=`<g transform="rotate(${90*j} 128 128)"><path d="M29 47Q24 24 47 29L34 34Z M20 73L21 109 26 63Z M73 20L109 21 63 26Z"/></g>`;
  return out;
}
function imprint(id,i) {
  const svg=`<svg width="256" height="256" viewBox="0 0 256 256" xmlns="http://www.w3.org/2000/svg"><rect width="256" height="256" fill="white"/>${cards[id]}${border(i)}</svg>`;
  const proc={maxBuffer:1<<23,env:{...process.env,LC_ALL:'C.UTF-8'}};
  const png=execFileSync('inkscape',['--pipe','--export-type=png','--export-width=1024','--export-filename=-'],{...proc,input:svg});
  const mono=execFileSync('convert',['png:-','-resize','256x256!','-colorspace','gray','-depth','8','gray:-'],{...proc,input:png});
  const rgba=Buffer.alloc(256*256*4);
  // 同一版可重現的木表紋理、缺墨與細小刀痕，僅改變透明度。
  let seed=(i+1)*271823;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  for(let y=0;y<256;y++)for(let x=0;x<256;x++){
    const u=x+.25*y+.7*Math.sin(.13*y+i)+3.7*Math.sin(.035*y+.019*x+i);
    const grain=Math.pow(Math.max(0,Math.cos(u*1.85+.7*Math.sin(1.2*u))),7);
    const fade=grain*(.16+.13*Math.cos(y*.24))+rand()*.08+(rand()>.985?rand()*.85:0);
    const t=256*y+x,a=255-mono[t];
    rgba.set([76,44,29,a<6?0:Math.round(a*(1-fade))],t*4);
  }
  return execFileSync('convert',['-size','256x256','-depth','8','rgba:-','-define','webp:lossless=true','-define','webp:method=6','webp:-'],{...proc,input:rgba});
}
mkdirSync(folder,{recursive:true});
const table=join(root,'MANIFEST.md');
const rows=[];
for (const [i,[id,name]] of list.entries()) if(cards[id]) {
  const file=id+'-stamp.webp', ink=imprint(id,i);
  writeFileSync(join(folder,file),ink);
  const hash=createHash('sha256').update(ink).digest('hex');
  rows.push(`| \`maps/stations/${file}\` | ${name}旅行木章 | 256×256 WebP，單色透明背景 | ${ink.length} | \`${hash}\` | 原創向量刻紋，Inkscape 與 ImageMagick 轉檔 |`);
}
const source=readFileSync(table,'utf8').replace(/^\| `maps\/stations\/[a-z-]+-stamp\.webp` .*\n/gm,'');
if(!source.includes('| `ui/travel-kit.webp`')) throw Error('清單找不到手札素材');
writeFileSync(table,source.replace('| `ui/travel-kit.webp`',rows.join('\n')+'\n| `ui/travel-kit.webp`'));
console.log(`已刻製 ${rows.length} 枚木章。`);
