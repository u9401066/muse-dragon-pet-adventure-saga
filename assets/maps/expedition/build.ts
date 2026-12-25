/** 單檔離線試走。與正式遊戲包、題庫和進度隔離。 */
import { resolve, basename } from 'node:path';
import { readdirSync, existsSync } from 'node:fs';
import {townData, extraFiles} from './town-build.ts';
const here = import.meta.dir, root = resolve(here, '../..');
const output = await Bun.build({define:{__TOWN_DATA__:JSON.stringify(townData)},entrypoints:[resolve(here,'main.ts')], target:'browser', format:'iife', minify:true});
if (!output.success) throw new AggregateError(output.logs);
const images:Record<string,string> = {};
async function embed(folder:string, files?:string[]){
  const path=resolve(root,folder);
  for(const f of files??readdirSync(path).filter(name=>name.endsWith('.webp'))){
    const bytes=await Bun.file(resolve(path,f)).arrayBuffer();
    images[basename(f,'.webp')]='data:image/webp;base64,'+Buffer.from(bytes).toString('base64');
  }
}
await embed('maps/depth',['basalt','fir','stone-bridge','rope-bridge'].map(k=>k+'.webp'));
await embed('maps',['kingdom.webp']);
await embed('ref/expedition');
await embed('map','ground-cobble bld-old-beacon bld-stable prop-cart prop-dorn-cart prop-fishrack prop-lamp-lit prop-signpost prop-haystack prop-sheep-gray prop-stone-wall prop-driftwood prop-crate prop-anchor prop-net prop-bell prop-big-scale prop-dead-tree prop-well prop-milestone prop-boat-hull prop-letter-bag'.split(' ').map(k=>k+'.webp'));
await embed('map/millstone');
await embed('map',extraFiles);
await embed('map', 'sylvie sylvie-side sylvie-back dragon dragon-side dragon-back ground-grass ground-snow ground-dirt rock-a rock-b'.split(' ').map(s=>s+'.webp'));
await embed('maps/life',['boat-side.webp','whale.webp']);
await embed('icons',['pin-read.webp','place-inn.webp']);
if(existsSync(resolve(root,'ref/expedition/muse'))) await embed('ref/expedition/muse');
const html=await Bun.file(resolve(here,'index.html')).text();
const out=process.argv[2]??'dist/expedition.html';
const js=await output.outputs[0]!.text();
await Bun.write(out, html.replace('<!--試走-->',()=>'<script>window.plates='+JSON.stringify(images)+';'+js+'</script>'));
console.log('已輸出', out, Bun.file(out).size);
