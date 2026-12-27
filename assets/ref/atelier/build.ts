import { walkingDetail } from '../../map/party/layers.ts';
import { hatPair } from '../../map/party/caps/sheet.ts';
import { formatVersion, templates } from '../../battle/worn/templates.ts';
/** 只在美術端產生可攜式單檔，不加入玩家圖包。從專案根目錄執行。 */
import { resolve } from 'node:path';
import saved from '../../battle/worn/armor/fittings.ts';
import { armors } from '../../battle/worn/armor/atlas.ts';
import { cuts, directions, validate } from '../../battle/worn/armor/fitting.ts';
import { equipped, type Layer } from '../../battle/worn/placement.ts';
import { actions, bodies, checkPins, pinKeys, slotNames, type Parts } from './parts.ts';
import { baseMount, bladeOf, bladeClip, bodyPiece, wardrobe } from '../../../src/ui/battle-art.ts';

const here=import.meta.dir;
const target=process.argv[2] ?? 'dist/atelier.html';
const file='assets/battle/worn/armor/fittings.ts';
const ids=Object.keys(armors);
const parts:Parts={};
for(const item of wardrobe){
  if(bodyPiece(item)||!Object.hasOwn(slotNames,item.slot))continue;
  const slot=item.slot as Layer, points:Parts[string]['points']={};
  for(const actor of bodies(slot,false))for(const pose of actions(slot)){
    const key=actor+'-'+pose, m=baseMount(key,item);
    if(!m)throw Error('找不到掛點 '+item.id+'/'+key);
    points[key]=m;
  }
  parts[item.id]={name:item.name,slot,points,blade:bladeOf(item.id),clip:bladeClip(item)};
}
const slots=new Map(Object.entries(parts).map(([id,p])=>[id,String(p.slot)]));
for(const id of ids)slots.set(id,'armor');
for(const [id,{from,blade}] of Object.entries(templates)){
  if(!slots.has(id))throw Error('未登記的裝備 '+id);
  if(from!==undefined && (slots.get(id)!==slots.get(from)||id===from||templates[from]?.from!==undefined))
    throw Error('樣板必須是同部位的原始裝備 '+id);
  if(blade && (slots.get(id)!=='weapon'||blade.length!==4||!blade.every(v=>Number.isFinite(v)&&v>=0&&v<=512)
     ||blade[2]-blade[0]<32||blade[1]-blade[3]<32))throw Error('請確認劍鍔與劍尖座標 '+id);
}
checkPins(equipped,parts);
if(target==='--catalog'){
  const entries=[...slots].map(([id,slot])=>({
    id,slot,from:templates[id]?.from,blade:slot==='weapon'?bladeOf(id):undefined,
    keys:slot==='armor'?cuts:pinKeys(parts[id]!,id)
  }));
  const output=process.argv[3]??'dist/atelier-catalog.json';
  if(!output.endsWith('.json'))throw Error('請指定 JSON 檔名');
  await Bun.write(output,JSON.stringify({version:formatVersion,entries},null,2)+'\n');
  console.log('已列出',entries.length,'件可校正裝備');
}else if(target==='--apply-pins'){
  const input=process.argv[3];
  if(!input)throw Error('請指定掛點校正檔');
  const patch:unknown=await Bun.file(input).json();
  checkPins(patch,parts);
  const keys=Object.keys(patch);
  if(!keys.length)throw Error('掛點校正檔沒有裝備');
  await Bun.write('assets/battle/worn/pins.ts',"import type { PinFile } from './placement.ts';\n\nexport default "+JSON.stringify({...equipped,...patch},null,2)+' satisfies PinFile;\n');
  console.log('已套用掛點',keys.join('、'));
}else if (target==='--apply') {
  const input=process.argv[3];
  if (!input) throw Error('請指定校正檔');
  const patch:unknown=await Bun.file(input).json();
  validate(patch,ids);
  validate(saved,ids);
  const keys=Object.keys(patch);
  if (!keys.length) throw Error('校正檔沒有裝備');
  // 每次只替換匯出過的整件甲，保留其他人正在做的裝備。
  await Bun.write(file,"import type { Fittings } from './fitting.ts';\n\nexport default "+JSON.stringify({...saved,...patch},null,2)+' satisfies Fittings;\n' );
  console.log('已套用',keys.join('、'));
} else {
  if (!target.endsWith('.html')) throw Error('請指定輸出的 HTML 檔');
  validate(saved,ids);
  const data=async(path:string)=>'data:image/webp;base64,'+Buffer.from(await Bun.file(path).arrayBuffer()).toString('base64');
  const bundle=await Bun.build({entrypoints:[resolve(here,'editor.ts')],target:'browser',minify:true,plugins:[{
    name:'試衣間原畫',setup(b){
      b.onLoad({filter:/\.webp$/},async({path})=>({loader:'js',contents:'export default '+JSON.stringify(await data(path))}));
    },
  }]});
  if(!bundle.success) throw new AggregateError(bundle.logs,'試衣間編譯失敗');
  const art:Record<string,string>={};
  for(const item of wardrobe){
    if(!parts[item.id])continue;
    art['battle-'+item.id]=await data(item.url);
    const pair=item.slot==='helm' && hatPair(item.id);
    if(pair)art['pair-'+item.id]=await data(pair);
    if(!walkingDetail(parts[item.id]!.slot,'')&&item.url.includes('/worn/'))art['walk-'+item.id]=await data('assets/items/item-'+item.id+'.webp');
  }
  for(const slot of ['weapon','cape'] as const)for(const suit of bodies(slot,false)){
    const road=suit.startsWith('road-');
    for(const pose of actions(slot))art[suit+pose]=await data('assets/battle/'+(road?'worn/':'actors/')+suit+'-'+pose+'.webp');
    if(!bodies(slot,true).includes(suit))continue;

    for(const face of directions){
      art[suit+face]=await data('assets/map/party/frames/'+suit+'/'+suit+'-'+face+'.webp');
      art[suit+face+'-still']=await data('assets/map/'+(road?'party/':'')+suit+(face==='front'?'':'-'+face)+'.webp');
    }
  }
  const names=Object.fromEntries(ids.map(id=>[id,wardrobe.find(o=>o.id===id)!.name]));
  const html=await Bun.file(resolve(here,'index.html')).text();
  const js=await bundle.outputs[0]!.text();
  const css=await Bun.file(resolve(here,'style.css')).text();
  const output=html.replace('/*css*/',()=>css).replace('/*script*/',()=>
    'window.studio='+JSON.stringify({art,names,parts}).replaceAll('<','\\u003c')+';\n'+js);
  console.log(target,await Bun.write(target,output),'位元組');
}
