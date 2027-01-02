import { afterEach, expect, test } from 'bun:test';
import { giveBack, lend } from './kit/borrow.ts';
import { parseSave, flawsOf } from '../src/save/schema.ts';
import { apart } from '../src/engine/company.ts';
import { safePosition } from '../src/engine/map.ts';
import { zoneById, zones } from '../src/ui/content.ts';
import { storyTerm } from '../assets/map/daylight/calendar.ts';
import { standing } from '../src/ui/realm.ts';
import { metNoOne } from '../src/ui/met.ts';
import list from '../scripts/play/landscape/scenes.json';

const { fixture, attach, viewpoint } = require('../scripts/play/landscape/capture.cjs') as {
  fixture: (scene: typeof list[number]) => unknown;
  attach: () => boolean;
  viewpoint: (scene: typeof list[number], options: Record<string,string>) => typeof list[number] & {variant?: string};
};
afterEach(giveBack);

test('折返慢幀按時間戳切開遊戲更新與繪圖，排程空隙另外列', () => {
  const {traceLaps}=require('../scripts/play/landscape/review.cjs');
  const timeline=[[4,'prestep'],[18,'poststep'],[18,'prerender'],[30,'postrender'],
    [31,'raf',10],[40,'keydown ArrowLeft'],[78,'prestep'],[90,'poststep'],[91,'prerender'],
    [150,'postrender'],[152,'raf',110],[154,'raf',130]];
  const d={variant:'laps',ok:true,metrics:{max:100,profile:{timeline}}};
  expect(traceLaps(d)).toEqual({max:100,step:20,draw:31,other:49,key:'keydown ArrowLeft',longAnimationFrames:null});
  d.metrics.max=80;
  expect(()=>traceLaps(d)).toThrow();
});

test('十景都能從合法位置進場，沒有設定到旅伴離隊的段落', () => {
  expect(list.map(s => s.id)).toEqual(Array.from({length:10}, (_, i) => String(i + 1).padStart(2, '0')));
  for (const scene of list) {
    const save = parseSave(fixture(scene));
    if (scene.id === '04') expect(storyTerm(zones,save.progress)).toBe('winter');
    expect(flawsOf(save)).toEqual([]);
    expect(metNoOne(save.progress) || apart(save.progress) || save.dragon.stage === 'egg').toBe(false);
    const at = save.player.mapPos!.at;
    expect(scene.at).toEqual(scene.zone === 'kingdom' ? standing(save, at).at : safePosition(zoneById(scene.zone), at));
    expect(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown']).toContain(scene.key);
    expect(scene.ms > 0 && scene.ms <= 3000 && !!scene.gap && !!scene.check).toBe(true);
  }
});

test('樹冠只計可見、實際出現在視口的掛載物，沒有著色器仍可觀察長卷', () => {
  const tree = (x: number) => ({
    visible:true, alpha:1, customRenderNodes:{Transformer:{name:'KingdomCrown'}},
    getBounds:()=>({x,y:0,right:x+12,bottom:22}),
  });
  const vista = {x:20,scrollFactorX:0,texture:{key:'vista-millstone'},visible:true,alpha:1,depth:-9};
  const rendered = [tree(36),tree(470),{...tree(50),alpha:0},vista];
  const body = {x:10,y:200,visible:true,alpha:1,texture:{key:'actor'}};
  const main = {scrollX:10,zoom:1,worldView:{x:10,y:0,width:390,height:844,right:400,bottom:844}, renderList:rendered};
  const zoneScene = {
    scene:{isActive:()=>true},children:{getChildren:()=>[...rendered,tree(90)]},
    party:{...body,hero:body,guide:body,dragon:body},cameras:{main},
  };
  const game = {renderer:{gl:{},renderNodes:{hasNode:(name:string)=>name==='KingdomCrown'}} as object};
  const read = () => ({walk:{where:'zone',zone:{id:'millstone'},world:{zoneScene,game}}});
  const host = {} as {readLandscape:()=>{layers:{crown:object,vista:{screenX:number},ridge:null}}};
  lend('document',{getElementById:()=>({__reactContainer:{memoizedProps:{read}}}),
    querySelector:()=>null,documentElement:{hasAttribute:()=>false}});
  lend('window',host);
  lend('innerWidth',390); lend('innerHeight',844);
  lend('matchMedia',()=>({matches:false}));
  lend('localStorage',{getItem:()=>null});
  expect(attach()).toBe(true);
  const {layers} = host.readLandscape();
  expect(layers.crown).toEqual({supported:true,attached:4,visible:1});
  expect(layers.vista.screenX).toBe(20);
  expect(layers.ridge).toBeNull();
  game.renderer = {};
  zoneScene.children.getChildren = () => [vista];
  expect(host.readLandscape().layers.crown).toEqual({supported:false,attached:0,visible:0});
});

test('林地及北街獨立取景，未改寫十景資料', () => {
  const forest = viewpoint(list[0]!, {FOREST:'1'}), north = viewpoint(list[1]!, {NORTH:'1'});
  expect(forest.variant).toBe('forest');
  expect(north.variant).toBe('north');
  expect(viewpoint(list[0]!, {NORTH:'1'})).toBe(list[0]!);
  expect(viewpoint(list[1]!, {FOREST:'1'})).toBe(list[1]!);
  const melt = viewpoint(list[3]!, {MELT:'1'});
  expect(melt.variant).toBe('melt');
  const trees = [0,1,8].map(i=>viewpoint(list[i]!, {CANOPY:'1'}));
  expect(trees.every(s=>s.variant==='canopy')).toBe(true);
  expect(()=>viewpoint(list[2]!, {CANOPY:'1'})).toThrow();
  const grove=viewpoint(list[0]!,{GROVE:'1'});
  expect(grove.variant).toBe('grove');
  for (const scene of [forest,north,melt,grove,...trees]) {
    const save = parseSave(fixture(scene)), at = save.player.mapPos!.at;
    expect(scene.at).toEqual(scene.zone === 'kingdom' ? standing(save, at).at : safePosition(zoneById(scene.zone), at));
    expect(scene.at).not.toEqual(list.find(row => row.id === scene.id)!.at);
  }
});

const {checkWalk,checkDepth} = require('../scripts/play/landscape/review.cjs') as {
  checkWalk:(scene: typeof list[number], data: unknown)=>{movement:number};
  checkDepth:(north:unknown,forest:unknown,calm:unknown)=>unknown;
};

test('實景不得拿空畫面、少旅伴或走錯方向的紀錄代替', () => {
  const scene = list[1]!;
  const shot = (x:number) => {
    const actor = (texture:string)=>({visible:true,texture,at:[x,50],screen:[200,400]});
    return {zone:scene.zone,renderer:'canvas',reducedMotion:false,rich:'full',overlay:null,
      party:{hero:actor('player'),sylvie:actor('party-zone-sylvie-side'),dragon:actor('dragon')}, camera:{x,y:50}};
  };
  const d={scene,variant:'plate',ok:true,errors:[],renderer:'canvas',start:shot(50),end:shot(100),metrics:{frames:18,p95:33}};
  expect(checkWalk(scene,d).movement).toBe(50);
  const canopy = {...d,variant:'canopy',scene:{...scene,variant:'canopy'}};
  const layers={trees:[{key:'town-camphor',size:[120,131],alpha:1}]};
  const grove={...canopy,start:{...d.start,layers},end:{...d.end,layers}};
  expect(checkWalk(grove.scene,grove).movement).toBe(50);
  expect(()=>checkWalk(grove.scene,{...grove,end:d.end})).toThrow();
  expect(()=>checkWalk(scene,grove)).toThrow();
  for (const x of [50,25]) expect(()=>checkWalk(scene,{...d,end:shot(x)})).toThrow();
  d.end.party.sylvie.visible=false;
  expect(()=>checkWalk(scene,d)).toThrow();
  d.end.party.sylvie.visible=true;
  d.start.party.dragon.screen[1]=902;
  expect(()=>checkWalk(scene,d)).toThrow();
});

test('只下雪的夏季、不同版的實拍或同版雪槽，都不能當成融雪帶', () => {
  const {checkMelt}=require('../scripts/play/landscape/review.cjs');
  const scene=viewpoint(list[3]!,{MELT:'1'});
  const frame=(x:number)=>{
    const person=(texture:string)=>({visible:true,texture,at:[x,100],screen:[100,200]});
    return {sky:'故事裡是冬天的白天。這裡正在下雪。',zone:scene.zone,renderer:'canvas',rich:'full',
      reducedMotion:false,overlay:null,camera:{x,y:100},
      party:{hero:person('player'),sylvie:person('party-sylvie'),dragon:person('dragon')}};
  };
  const d={ok:true,scene,errors:[],build:'A',variant:'melt',clock:'native',renderer:'canvas',
    start:frame(5),end:frame(25),metrics:{frames:12,p95:33}};
  expect(checkMelt(d,'A').movement).toBe(20);
  expect(()=>checkMelt(d,'B')).toThrow();
  expect(()=>checkMelt({...d,variant:'plate',scene:list[3]},'A')).toThrow();
  expect(()=>checkWalk(list[3]!,d)).toThrow();
  d.end.sky='故事裡是夏天的白天。這裡正在下雪。';
  expect(()=>checkMelt(d,'A')).toThrow();
});

test('北街視差有遠近次序，減少動態回原位，林地必須真有樹在畫面上', () => {
  const sample = (variant:string,reducedMotion=false) => {
    const frame = (x:number) => ({
      zone:variant, camera:{width:390,x},
      layers:{camphor:{behind:true},vista:{screenX:reducedMotion ? 0 : -x*.16,visible:true},ridge:{screenX:reducedMotion ? -x : -x*.84,visible:true},
        crown:{visible:variant==='forest' ? 2 : 0,attached:reducedMotion ? 0 : 3}},
    });
    return {variant,scene:{zone:variant},renderer:'webgl',reducedMotion,rich:'full',ok:true,errors:[],start:frame(0),end:frame(40)};
  };
  const n=sample('north'), f=sample('forest'), c=sample('north',true);
  expect(()=>checkDepth(n,f,c)).not.toThrow();
  f.start.layers.camphor.behind=false;
  expect(()=>checkDepth(n,f,c)).toThrow();
  f.start.layers.camphor.behind=true;
  n.end.layers.vista.screenX=-40;
  expect(()=>checkDepth(n,f,c)).toThrow();
  f.start.layers.crown.visible=f.end.layers.crown.visible=0;
  expect(()=>checkDepth(sample('north'),f,c)).toThrow();
});
