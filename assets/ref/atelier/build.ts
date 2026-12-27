/** 只在美術端產生可攜式單檔，不加入玩家圖包。從專案根目錄執行。 */
import { resolve } from 'node:path';
import saved from '../../battle/worn/armor/fittings.ts';
import { armors } from '../../battle/worn/armor/atlas.ts';
import { directions, poses, validate } from '../../battle/worn/armor/fitting.ts';
import { wardrobe } from '../../../src/ui/battle-art.ts';

const here=import.meta.dir;
const target=process.argv[2] ?? 'dist/atelier.html';
const file='assets/battle/worn/armor/fittings.ts';
const ids=Object.keys(armors);
if (target==='--apply') {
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
  for(const suit of ['road-3-coat','road-3']){
    for(const pose of poses) art[suit+pose]=await data('assets/battle/worn/'+suit+'-'+pose+'.webp');
    for(const face of directions){
      art[suit+face]=await data('assets/map/party/frames/'+suit+'/'+suit+'-'+face+'.webp');
      art[suit+face+'-still']=await data('assets/map/party/'+suit+(face==='front'?'':'-'+face)+'.webp');
    }
  }
  const names=Object.fromEntries(ids.map(id=>[id,wardrobe.find(o=>o.id===id)!.name]));
  const html=await Bun.file(resolve(here,'index.html')).text();
  const js=await bundle.outputs[0]!.text();
  const css=await Bun.file(resolve(here,'style.css')).text();
  const output=html.replace('/*css*/',()=>css).replace('/*script*/',()=>
    'window.studio='+JSON.stringify({art,names}).replaceAll('<','\\u003c')+';\n'+js);
  console.log(target,await Bun.write(target,output),'位元組');
}
