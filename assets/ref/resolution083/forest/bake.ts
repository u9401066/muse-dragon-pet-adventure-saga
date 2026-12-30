// 製圖端才需要 ImageMagick 7。原件留在 kits，不讓玩家下載分件或重算像素。
import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { dimensions } from '../../../../scripts/webp.ts';
import { sharpen } from '../material.ts';

type Size=[number,number];
import { kits, type Foot, type Tree, type Kit } from './parts.ts';
// 第一株兼作勘地的量尺。保持既有寬高比，連城鎮共用的圖也不改畫布。
const bases:Record<string,Size>={
  banyan:[624,542],camphor:[648,632],'rain-tree':[567,560],'fern-tree':[646,648],
  cypress:[610,648],'red-cypress':[520,588],taiwania:[498,848],fir:[364,399],
  juniper:[438,318],'fir-snow':[455,567],
};
const root=import.meta.dir, assets=resolve(root,'../../..');
const catalog:Record<string,{art:string;green?:string;winter?:string;family:number}[]>={};
const feet:Record<string,Foot>={};
const outputs=new Map<string,Buffer>();
const trace=[['樹鍵','株號','樹冠組','外觀','圖鍵','輸入圖層','寬','高','根盤寬','根心','接地線','位元組']];
const rounded=(n:number)=>Math.round(n*1000)/1000;
const file=(key:string)=>key.startsWith('form-')?'map/woodland/'+key+'.webp':
  key==='fir'?'maps/depth/fir.webp':'map/millstone/'+key+'.webp';
const opts={maxBuffer:12*1024*1024,env:{...process.env,MAGICK_THREAD_LIMIT:'1'}};
function draw(folder:string,kit:Kit,tree:Tree,parts:number[],key:string,species:string,slot:number,family:number,phase:string){
  if(parts.length!==kit.layers.length||feet[key])throw Error('配方長度或重複鍵 '+key);
  const files=parts.flatMap((n,i)=>{
    if(n===-1)return [];
    const part=kit.layers[i]?.[n];
    if(!part||!/^[\w-]+\.webp$/.test(part))throw Error('缺少分件 '+key+' '+n);
    return [part];
  });
  const paths=files.map(p=>folder+'/'+p);
  const sizes=paths.map(p=>dimensions(readFileSync(p)));
  if(!sizes[0]||sizes.some(s=>String(s)!==String(sizes[0])))throw Error(key+' 透明畫布未對齊');
  const [width,height]=sizes[0];
  const frame=bases[key==='fir-snow-bare'?'fir-snow':key]??(key.startsWith('form-')?undefined:bases[species]);
  const limit=species==='taiwania'?564:species==='juniper'?352:species==='fir'?475:450;
  const shrink=Math.min(1,limit/Math.max(width,height));
  const [w,h]=frame??[Math.round(width*shrink),Math.round(height*shrink)];
  const scale=Math.min(w/width,h/height);
  const dw=Math.round(width*scale), dh=Math.round(height*scale);
  const [span,cx,bottom]=tree.root;
  if(!tree.root.every(x=>x>0&&x<=1)||bottom<.78)throw Error(key+' 根盤位置異常');
  const foot:Foot=[rounded(span*dw/w),rounded(.5+(cx-.5)*dw/w),rounded(1-(1-bottom)*dh/h)];
  const raw=execFileSync('magick',[...paths,'-background','none','-layers','merge','+repage',
    '-resize',dw+'x'+dh+'!','-gravity','south','-extent',w+'x'+h,'-depth','8','rgba:-'],opts);
  const encoded=execFileSync('magick',['-size',w+'x'+h,'-depth','8','rgba:-','-quality','82',
    '-define','webp:alpha-quality=85','-define','webp:method=4','webp:-'],{...opts,input:sharpen(raw,w,h)});
  if(key!=='fir-snow-bare')feet[key]=foot;
  outputs.set(file(key),encoded);
  trace.push([species,String(slot+1),String(family+1),phase,key,files.map(p=>folder.slice(folder.lastIndexOf('/')+1)+'/'+p).join('、'),String(w),String(h),...foot.map(String),String(encoded.length)]);
}
for(const species of Object.keys(bases)){
  if(species==='fir-snow')continue;
  const rows=catalog[species]=[] as (typeof catalog)[string];
  for(const suffix of ['','-plus','-more']){
    const folder=root+'/kits/'+species+suffix;
    const kit=kits[species+suffix];
    if(!kit&&suffix)continue;
    if(!kit)throw Error('缺少原件 '+species);
    for(const tree of kit.trees){
      const slot=rows.length;
      const id=slot===1?'form-'+species:slot===0?species:'form-'+species+'-'+(slot+1);
      const rain=species==='rain-tree';
      const art=rain&&slot===1?'form-autumn':id;
      const green=rain?(slot===1?id:slot===0?'form-leaf':id+'-leaf'):undefined;
      const winter=species==='fir'?(slot===0?'fir-snow':slot===1?'form-snow':id+'-snow'):
        rain&&slot===1?'form-winter':rain||species==='camphor'?id+'-winter':undefined;
      const family=tree.family??slot;
      draw(folder,kit,tree,tree.parts,art,species,slot,family,rain?'秋果':'常態');
      if(green)draw(folder,kit,tree,tree.green!,green,species,slot,family,'綠葉');
      if(winter)draw(folder,kit,tree,(tree.snow??tree.winter)!,winter,species,slot,family,rain?'冬枝':'覆雪');
      // 北倉鎮的積雪圖沿用野外冷杉，融雪時也必須用同一棵、同一個畫布。
      if(species==='fir'&&slot===0)draw(folder,kit,tree,tree.parts,'fir-snow-bare',species,slot,family,'城鎮退雪');
      rows.push({art,...(green?{green}:{}),...(winter?{winter}:{}),family});
    }
  }
  if(rows.length<2)throw Error('至少兩株 '+species);
}
const head='// 由 assets/ref/resolution083/forest/bake.ts 依已選取的配方產生。請修改分件表，再重建。\n';
const record=(entries:Record<string,unknown>)=>'{\n'+Object.entries(entries).map(([k,v])=>'  '+JSON.stringify(k)+': '+JSON.stringify(v)+',').join('\n')+'\n}';
const meta=head+
  'export type Profile={art:string; green?:string; winter?:string; family:number};\n'+
  'export const shapes:Readonly<Record<string,readonly Profile[]>>='+record(catalog)+';\n'+
  'export const footprints:Readonly<Record<string,readonly [number,number,number]>>='+record(feet)+';\n';
const parts=[...Object.keys(feet).filter(k=>k.startsWith('form-')),'ground-humus','ground-litter'];
const sheet=head+parts.map((k,i)=>"import t"+i+" from './"+k.replace(/^ground-/,'')+".webp';").join('\n')+
  '\nexport const woodlandArt={\n'+parts.map((k,i)=>"  '"+k+"':t"+i+",").join('\n')+'\n};\n';
outputs.set('map/woodland/sheet.ts',Buffer.from(sheet));
outputs.set('maps/grounding/variants.ts',Buffer.from(meta));
outputs.set('ref/resolution083/forest/build.tsv',Buffer.from(trace.map(r=>r.join('\t')).join('\n')+'\n'));
for(const [name,data] of outputs){
  const dest=assets+'/'+name;
  if(process.argv.includes('--check')){
    if(!readFileSync(dest).equals(data))throw Error('需重建 '+name);
  }else writeFileSync(dest,data);
}
console.log('樹種',Object.keys(catalog).length,'組合',Object.values(catalog).flat().length,'野外含季節圖',Object.keys(feet).length,'連城鎮',trace.length-1);
