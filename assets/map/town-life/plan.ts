/** 離線排景。讀完整故事一次，遊戲只需載入選定的位置。 */
import '../../../src/ui/packs-all.ts';
import { plotAt, quests, traceFiles, zones } from '../../../src/ui/content.ts';
import type { Zone } from '../../../src/content/schema.ts';
import { gatesOf, TILE } from '../../../src/engine/map.ts';
import { plotObject } from '../../../src/engine/plots.ts';
import { sites } from './clearance.ts';
import { plan, positions } from '../after049/plan.ts';
import { pieces } from '../route-depth/banks.ts';
import { plotsOf } from '../streets/index.ts';
import type { Setting, Trade } from './atlas.ts';

// 先找有關聯的店面，再退往相鄰的院子。數字是為地圖中不同區位保留的第二選擇。
const briefs: Record<string, string> = {
  'everlight': 'bread:bakery herb:herb-house lamp:shop-house paper:school',
  'everlight-market': 'lamp:south-inn dye:cloth-shop clay:pot-shop bread:noodle-house barrel:honey-shop',
  'everlight-eastgate': 'dye:dye-yard timber:cooperage barrel:cooperage bread:cake-house wool:weaver-house smith:smithy',
  'everlight-oldwall': 'stone:wall-row-east timber:sweep-house herb:goat-house grain:bean-house clay:odds-shop',
  'millstone': 'grain:mill clay:house-b herb:school',
  'three-lamps-harbor': 'fish:net-house barrel:boat-shed salt:lost-found bread:inn',
  'lamp-harbor-quay': 'salt:fish-hall barrel:warehouse timber:crane fish:paint-shed tea:trade-shop',
  'lamp-harbor-hill': 'tea:lookout clay:pickle-house herb:gaia-house bread:danny-house',
  'crossroads-inn': 'smith:smithy bread:inn barrel:stable timber:relay-house lamp:inn',
  'chime-watch': 'wool:sheep-hut lamp:watch-tower timber:tower-stair herb:sheep-hut tea:watch-tower',
  'east-post': 'dye:laundry smith:post-smithy bread:mess-hall lamp:guard-house timber:old-beacon',
  'seven-wells': 'smith:mine-gate stone:hemm-shed clay:kitchen timber:row-house-a barrel:dirk-house herb:mira-house',
  'evening-bell': 'lamp:light-room fish:net-hut salt:net-hut barrel:galley-house timber:galley-house',
  'parchment-mill': 'paper:paper-mill dye:store-barn timber:cellar clay:hather-house herb:dorm paper:store-barn',
  'cloud-pasture': 'wool:house-weaver dye:house-weaver grain:barn clay:house-cheese barrel:barken-house herb:house-kids',
  'old-ferry': 'barrel:ferry-hut timber:empty-house fish:ferry-hut lamp:soldier-hut clay:soldier-hut',
  'north-store': 'grain:north-granary bread:pancake-house barrel:carter-house timber:carter-house lamp:scale-tower',
  'silent-granary': 'grain:bin-1 barrel:bin-5 grain:bin-4 timber:bin-6',
  'thunder-cliff': 'lamp:star-hut stone:stone-house timber:old-beacon barrel:stone-house',
  'sealed-library': 'paper:scribe-house dye:bindery lamp:library herb:notice-door clay:bindery',
  'turnback-reef': 'fish:hella-house salt:fisher-house barrel:captain-house lamp:lighthouse timber:wreck fish:fisher-house',
  'east-bridge': 'stone:mason-shed bread:bridge-inn timber:mason-shed tea:corly-house clay:north-house',
  'scale-tower': 'grain:weigh-shed clay:soup-shed barrel:weigh-shed bread:soup-shed lamp:side-stair',
  'star-tower': 'barrel:barrel-shop timber:fire-hut lamp:tower-door bread:market-house wool:market-house',
  'book-tower': 'paper:stair-tower dye:back-house herb:guest-house lamp:tower-door tea:guest-house',
  'tide-tower': 'fish:net-house salt:net-house barrel:ship-shed lamp:lamp-stairs timber:ship-shed',
  'road-tower': 'dye:store-house smith:boot-shop timber:guard-house lamp:tower-door barrel:store-house',
  'pear-pass': 'pear:gate-tower tea:rest-house barrel:gate-tower timber:rest-house lamp:gate-tower',
  'late-pear': 'pear:opal-house clay:potter-house wool:weaver-house barrel:cooper-house pear:second-inn dye:weaver-house paper:village-school',
  'greyford': 'smith:smith-house bread:bakery7 grain:first-mill timber:old-granary lamp:lamp-tower barrel:blue-house',
  'everlight-tower': 'paper:copy-house lamp:candle-shop7 bread:bread-shop7 herb:court-school clay:palace-7',
  'tower-square': 'lamp:last-tower paper:last-copy-house bread:last-bread-shop herb:last-school tea:palace-7 clay:last-candle-shop',
};
const width: Record<Trade,number> = {
  tea:36, pear:32, dye:39, wool:46, grain:37, fish:53, paper:43, clay:32, smith:37,
  timber:43, salt:46, lamp:27, barrel:44, herb:27, stone:42, bread:30,
};

// 沿用街景已經畫在地上的木材、陶罐和岸邊物件。
const fixed: Record<string,number[][]> = {
  millstone: [[10,22],[3.4,17],[1.5,10],[9.6,18.3],[12,16.5]], everlight: [[23,28]],
  'three-lamps-harbor': [[13.2,7.3],[17,18],[13.5,19.5]], 'thunder-cliff': [[7.37,12.08],[4.9,4.12]],
  'silent-granary': [[6.59,17.49],[10.68,19.65]], 'crossroads-inn': [[6.29,6.19],[17.12,7.12]], 'sealed-library': [[5.28,10.22],[14.73,10.23]],
};
export function reserve(zone: Zone): Zone {
  const adds = quests.filter(q => q.zone===zone.id).flatMap(q=>q.adds??[]).filter(o=>!o.room);
  const plot = plotAt(zone.id);
  return {...zone, objects:[...zone.objects,...adds,...(plot ? [plotObject(plot,undefined,0)] : [])]};
}
export function choose(zone:Zone) {
  const full = reserve(zone), gates = gatesOf(zone,null);
  const traces = traceFiles.filter(f=>f.zone===zone.id).flatMap(f=>f.traces).filter(t=>!t.room && t.at);
  const old = [
    ...(pieces[zone.id]??[]).map(([,u,v,w])=>[u*TILE,v*TILE,w] as const),
    ...(fixed[zone.id]??[]).map(a=>[a[0]!*TILE,a[1]!*TILE,42] as const),
    ...traces.map(t=>[(t.at![0]+.5)*TILE,(t.at![1]+1)*TILE,48] as const),
  ];
  // 未開門的建物也會在牆腳標記互動。回訪擺設在任務前就先留位，避免布景突然挪動。
  const halos = full.objects.filter(o=>o.kind==='building').map(o=>({
    x:(o.at[0]+(o.size?.[0]??1)/2)*TILE, y:(o.at[1]+(o.size?.[1]??1))*TILE-5, width:60, height:17,
  }));
  const returns = positions(zone,null,(plan[zone.id]??[]).map(a=>a.after??zone.story));
  const keep = [...halos,...returns.map(o=>({...o,height:o.width+6}))];
  // 背景房屋的門前也要空著，不堆東西
  const porch = plotsOf(zone.id);
  const chosen: Setting[] = [], memo = new Map<number,ReturnType<typeof sites>>();
  for (const part of briefs[zone.id]!.split(' ')) {
    const [kind, home] = part.split(':') as [Trade,string];
    const building = zone.objects.find(o=>o.id===home);
    if (!building) throw Error(zone.id+' '+home);
    const [c,r] = building.at, [w,h] = building.size ?? [1,1];
    const mx=(c+w/2)*TILE, my=(r+h)*TILE;
    const options = [width[kind],Math.round(width[kind]*.8)];
    let best: Setting | undefined, rank = -Infinity;
    for (const size of options) {
      if(!memo.has(size)) memo.set(size,sites(full,size,size));
      for(const {x,y,score} of memo.get(size)!) {
        const gap = (a:number,b:number,span:number)=>Math.hypot(Math.max(0,Math.abs(x-a)-(size+span)/2),y-b);
        if (keep.some(b=>Math.abs(b.x-x)<(b.width+size)/2+3 && b.y-y<b.height && y-b.y<size+5)) continue;
        if (old.some(([u,v,n])=>gap(u,v,n)<36) ||
            gates.some(g=>gap(g.x,g.y,0)<56) ||
            chosen.some(([k,u,v,n])=>gap(u,v,n)<(kind===k?210:60))) continue;
        if ([-size/2,0,size/2].some(dx=>porch.has(`${Math.floor((x+dx)/TILE)},${Math.floor((y-2)/TILE)}`))) continue;
        const d = Math.hypot(x-mx, y-my);
        // 太遠就捨棄。讓晒網架留在漁戶附近，別搬到城的另一頭。
        if (d>365) continue;
        const value = score - d*.34 - (y<my-6 ? 33 : 0) - (size<width[kind]?24:0);
        if(value>rank) {rank=value; best=[kind,x,y,size];}
      }
    }
    if (best) chosen.push(best);
  }
  return chosen;
}
if (import.meta.main) {
  const lines = zones.map(z=>'  '+JSON.stringify(z.id)+': '+JSON.stringify(choose(z))+',');
  console.log("import type { Setting } from './atlas.ts';\n\n// 由 bun assets/map/town-life/plan.ts 選址。座標單位為世界像素。\nexport const layout: Record<string, readonly Setting[]> = {\n"+lines.join('\n')+'\n};');
}
