// 離線編圖。每個環境格都使用遊戲的地形與氣候，避免另外手描分水嶺。
import { mkdirSync } from 'node:fs';
import { heights } from '../../../../src/engine/landform/index.ts';
import { climate } from '../../../../src/engine/landform/climate.ts';
import { realm } from '../../../../src/ui/realm.ts';
import { drainage } from '../runoff.ts';
import k from '../../../../src/content/maps/kingdom.json';

const dir=process.argv[2];
if(!dir) throw Error('請指定輸出資料夾');
mkdirSync(dir,{recursive:true});
const t=heights(), r=realm(), [w,h]=k.size as [number,number];
const z=new Uint16Array(w*h), basin=new Uint8Array(w*h), cover=new Uint8Array(w*h);
const weather=new Int16Array(w*h/16*7);
for(let j=0;j<h;j+=4)for(let i=0;i<w;i+=4){
  const x=i+2,y=j+2;
  const c=climate(t,x,y);
  weather.set([c.mean*10,c.rain,c.runoff,...c.seasons].map(Math.round),(j/4*w/4+i/4)*7);
}
for(let p=0;p<w*h;p++){
  const x=p%w+.5,y=Math.floor(p/w)+.5;
  z[p]=Math.round(t.elevation(x,y));
  cover[p]=!r.isLand(x,y)?0:r.isLake(x,y)?1:r.isWoods(x,y)?3:2;
}
for(const [name,data] of Object.entries({weather,z,cover}))await Bun.write(dir+'/'+name,data);
console.log('高程與氣候已寫出');
drainage(1,({order,parent,owner})=>{
  for(const p of order){
    const q=parent[p]!;
    basin[p]=p!==q?basin[q]!:owner[p]!>=0?owner[p]!:r.isLake(p%w+.5,Math.floor(p/w)+.5)?5:6;
  }
});
await Bun.write(dir+'/basin',basin);
console.log('分水區已寫出');
