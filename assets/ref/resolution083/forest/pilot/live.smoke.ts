import {test,expect} from 'bun:test';
import {readFileSync} from 'node:fs';
import {basename} from 'node:path';
import {banyanAt,Banyans} from '../../../../../src/ui/world/banyan.ts';
import {stock as live,positions} from '../../../../../src/ui/world/banyan-stock.ts';
import {urls} from '../../../../maps/banyan/sheet.ts';
import {stock} from './stock.ts';
import {parts,layers,fit,hash,identity} from './tree.ts';

const site={x:21031.3,y:31882.7,w:163,h:181,flip:false};
const tree=banyanAt(site);
const tick=()=>new Promise<void>(resolve=>setTimeout(resolve,0));
function image(url:string) {
  const p=parts.find(t=>t.file===basename(url))!;
  return {naturalWidth:p.w,naturalHeight:p.h} as HTMLImageElement;
}

test('正式分件、千株配方與沿線樹號符合畫單，鏡像仍以通行樹根為準',()=>{
  expect(live).toEqual(stock);
  expect(Object.keys(urls).length).toBe(parts.length);
  for(const {file} of parts){
    const art=readFileSync(import.meta.dir+'/art/'+file);
    expect(readFileSync(urls[file]!).equals(art)).toBe(true);
  }
  expect(positions.size).toBeGreaterThan(0);
  for(const [id,index] of positions){
    const g={...site,x:id%100000,y:Math.floor(id/100000),flip:!!(id%2)};
    const plan=banyanAt(g),r=stock[index]!;
    expect(plan.index).toBe(index);
    expect(plan.parts).toEqual(layers(r).map(([p])=>p));
    expect(plan.x).toBeCloseTo(fit(r,g).x,8);
    expect(plan.x+(plan.root[1]-.5)*(g.flip?-1:1)*plan.w).toBeCloseTo(g.x,8);
    expect(plan.root[2]).toBe(plan.foot);
    expect(banyanAt({...g,flip:!g.flip}).id).toBe(plan.id);
  }
  const id=identity(site.x,site.y);
  expect(tree.index).toBe(positions.get(id)??hash(id)%stock.length);
});

test('只借附近五件，兩磚共用、分幀合成，離開最後一塊才放手',async()=>{
  const requested:string[]=[];
  const grove=new Banyans(async url=>{requested.push(url);return image(url);});
  expect(requested.length).toBe(0);
  let ready=0;
  const left=grove.wait(tree,()=>ready++),right=grove.wait(tree,()=>ready++);
  expect(requested.length).toBe(3);
  grove.step();
  expect(ready).toBe(0);
  await tick();
  expect(requested.length).toBe(5);
  grove.step();
  expect(ready).toBe(1);
  left();left();
  expect(grove.snapshot().parts).toBe(5);
  grove.step();
  expect(ready).toBe(2);
  right();
  expect(grove.snapshot().rawRGBA).toBe(0);
  expect(grove.snapshot().parts).toBe(0);
});

test('缺件不掛殘樹，卸下後重試。退場或超出手機畫布額度時不再上傳', async()=>{
  let miss=true,ready=0;
  const bytes=tree.width*tree.height*4;
  const grove=new Banyans(async url=>{
    if(miss && basename(url)===tree.parts[0]!.file)throw Error('分件未到');
    return image(url);
  },bytes);
  const free=grove.reserve(tree)!;
  const replanted=grove.reserve(tree)!;
  expect(grove.snapshot().activeRGBA).toBe(bytes);
  free();free();
  expect(grove.reserve({...tree,id:'新樹位'})).toBeUndefined();
  const leave=grove.wait(tree,()=>ready++);
  await tick();
  grove.step();
  expect(grove.snapshot().failed).toBe(1);
  expect(ready).toBe(0);
  replanted();leave();
  expect(grove.snapshot().activeRGBA).toBe(0);
  miss=false;
  const stop=grove.wait(tree,()=>ready++);
  await tick();
  grove.step();stop();
  expect(ready).toBe(1);
  grove.wait(tree,()=>ready++);
  grove.clear();
  await tick();
  grove.step();
  expect(ready).toBe(1);
  expect(grove.snapshot().parts).toBe(0);
  expect(grove.snapshot().pending).toBe(0);
});

test('鏡頭前的榕樹先長出枝冠，折返不用借遠處分件，網路中斷由整株備圖接手',async()=>{
  const grove=new Banyans(async url=>image(url));
  const seen:string[]=[];
  const far=grove.approach({...tree,x:1400},300,()=>seen.push('遠'),()=>seen.push('失敗'));
  grove.approach({...tree,x:215},320,()=>seen.push('近'),()=>seen.push('失敗'));
  const view={x:0,y:0,width:390,height:844};
  expect(grove.snapshot().parts).toBe(0);
  grove.step(view);
  await tick();
  grove.step(view);
  expect(seen).toEqual(['近']);
  expect(grove.snapshot().deferred).toBe(1);
  far();grove.step({...view,x:1200});
  expect(grove.snapshot().deferred).toBe(0);
  expect(seen).toEqual(['近']);
  const failed=new Banyans(async()=>{throw Error('缺圖')});
  failed.approach({...tree,x:210},300,()=>seen.push('半棵'),()=>seen.push('備圖'));
  failed.step(view);await tick();
  failed.step(view);failed.step(view);
  expect(seen).toEqual(['近','備圖']);
});
