import {readFileSync,writeFileSync} from 'node:fs';
import {stock,version,nearest} from './stock.ts';
import {parts} from './tree.ts';
import {shapes} from '../../../../maps/grounding/variants.ts';
import {roadFile} from '../../../../../src/ui/road/art.ts';
const dir=process.argv[2];
if(!dir)throw Error('請指定 survey.ts 的輸出目錄');
const {rows,assignment,version:surveyVersion}=JSON.parse(readFileSync(dir+'/routes.json','utf8'));
if(surveyVersion!==version)throw Error('分件或配方已更新，請重跑 survey.ts');
const dataURL=(file:string)=>'data:image/webp;base64,'+readFileSync(file).toString('base64');
const pictures=Object.fromEntries(parts.map(p=>[p.file,dataURL(import.meta.dir+'/art/'+p.file)]));
async function bundle(file:string,prior:string[]){
  const build=await Bun.build({entrypoints:[import.meta.dir+'/'+file+'.ts'],format:'iife',target:'browser',minify:true});
  if(!build.success)throw new AggregateError(build.logs);
  return '(()=>{const NEAREST='+JSON.stringify(prior.length?nearest:[])+',DATA='+JSON.stringify({stock,assignment,pictures,rows:prior.length?rows:[],prior}).replaceAll('<','\\u003c')+';'+await build.outputs[0]!.text()+'})();';
}
writeFileSync(dir+'/trial.js',await bundle('game',[]));
if(process.argv[3]!=='game'){
  const prior=shapes.banyan!.map(s=>dataURL(roadFile(s.art)));
  const script=await bundle('gallery',prior);
  const html=readFileSync(import.meta.dir+'/gallery.html','utf8').replace('/*展開*/',()=>script);
  writeFileSync(dir+'/banyan.html',html);
}
