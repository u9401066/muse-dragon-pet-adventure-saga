// 以實際解碼的顏色核對單色、外框、縮圖與登記。只需 Node 和 ImageMagick。
const {readFileSync} = require('node:fs');
const {execFileSync} = require('node:child_process');
const {join} = require('node:path');
const {createHash} = require('node:crypto');
const assert = require('node:assert/strict');
const root=join(__dirname,'../..');
const ids=readFileSync(join(root,'../docs/stations.md'),'utf8').split('\n').filter(s=>s.startsWith('| `')).map(s=>s.split('`')[1]);
const rows=readFileSync(join(root,'MANIFEST.md'),'utf8').split('\n');
const hashes=new Set();
const tiny=[];
let bytes=0;
assert.equal(ids.length,30);
assert.deepEqual(Object.keys(require('./blocks.cjs')).sort(),[...ids].sort());
for (const id of ids) {
  const key='maps/stations/'+id+'-stamp.webp', file=join(root,key);
  const data=readFileSync(file);
  assert(data.length<90000,key);
  bytes+=data.length;
  const hash=createHash('sha256').update(data).digest('hex');
  hashes.add(hash);
  const registered=rows.filter(s=>s.startsWith('| `'+key+'` |'));
  assert.equal(registered.length,1,key);
  assert(registered[0].includes('| '+data.length+' | `'+hash+'` |'),key);
  assert.equal(execFileSync('identify',['-format','%m %wx%h',file]).toString(),'WEBP 256x256',key);
  for (const n of [256,48]) {
    const rgba=execFileSync('convert',[file,'-resize',n+'x'+n,'-depth','8','rgba:-']);
    const shape=[];
    for(let k=0;k<rgba.length;k+=4) {
      const a=rgba[k+3];
      if(n===256&&a>0) assert(rgba[k]===76&&rgba[k+1]===44&&rgba[k+2]===29,key);
      shape.push(a>118?1:0);
    }
    const ratio=shape.reduce((a,b)=>a+b,0)/(n*n);
    assert(ratio>.16&&ratio<.66,key+' 墨面比例 '+ratio);
    if(n===48) tiny.push(shape);
  }
}
assert.equal(hashes.size,30);
let min=Infinity;
for(let a=0;a<tiny.length;a++) for(let b=0;b<a;b++) {
  min=Math.min(min,tiny[a].filter((v,i)=>v!==tiny[b][i]).length);
}
assert(min>160,'請檢查過於接近的縮圖');
console.log('30 枚尺寸、透明單色、清單與摘要值相符。共 '+bytes+' 位元組，48 像素縮圖至少相差 '+min+' 個墨點。');
