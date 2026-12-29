import {test,expect} from 'bun:test';
import {verify,checks} from './evidence.ts';
import {digest,inspect,ruler} from './contract.ts';
import {files} from '../../../src/content/maps/index.ts';
import {zoneSchema} from '../../../src/content/schema.ts';
import {present} from '../../../src/engine/map.ts';

const zones=files.map(f=>zoneSchema.parse(f));
test('城鎮製圖尺、原點、門檻和室內外出入口',()=>{
  expect(ruler).toMatchObject({tile:48,metre:32,source:128});
  for(const z of zones)for(const stage of [false,true]){
    for(const room of [null,...(z.rooms??[]).map(r=>r.id)]){
      const view=inspect(present(z,stage),room,new Map());
      expect(view.gates.filter(g=>!g.reachable).map(g=>view.scene+g.id)).toEqual([]);
      expect(view.places.filter(o=>!o.stand).map(o=>view.scene+o.id)).toEqual([]);
    }
  }
},60000);
test('移動物件或替換圖檔，實景簽核失效；船艙門仍是獨立定位',()=>{
  const zone=zones.find(z=>z.id==='evening-bell')!;
  const first=inspect(zone,null,new Map());
  const door=first.places.find(p=>p.id==='galley-house')!;
  expect(door).toMatchObject({base:720,x:408,y:722,depth:714,door:[8,14]});
  expect(inspect(zone,null,new Map([[door.file!,{sha:'new'}]])).signature).not.toBe(first.signature);
  const moved=structuredClone(zone);
  moved.objects[0]!.at[0]++;
  expect(inspect(moved,null,new Map()).signature).not.toBe(first.signature);
  const s={id:first.scene,signature:first.signature}, data=Buffer.from('example');
  const mark={...s,note:'船艙門前',reviewer:'測試',status:'pass' as const,checks,shots:[digest(data)+'.jpg']};
  expect(verify(s,undefined,()=>data)).toBe('待實景複核');
  expect(verify(s,mark,()=>undefined)).toBe('缺圖或截圖已變');
  expect(verify(s,{...mark,checks:[]},()=>data)).toBe('缺審查項目');
  expect(verify(s,mark,()=>data)).toBe('實景通過');
  expect(verify({...s,signature:'old'},mark,()=>data)).toBe('擺位或素材已變');
});

test('一張圖換版會找到室內外及任務，連用兩次只排一場，簽核不自動通過', async()=>{
  const {impact}=await import('./impact.ts');
  const art={file:'a.webp',sha:'a',state:'pass'};
  const p={id:'櫃',file:art.file,stand:[1,1]};
  const scenes=['港/@/before','港/店/after'].map(id=>({id,signature:'1',places:[p,{...p,id:'架'}],gates:[]}));
  const v=[{id:'箱',scene:'港/店/quest/借東西',file:art.file,signature:'2'}];
  const ok=new Map(scenes.map(s=>[s.id,'實景通過']));
  const old=impact([art],scenes,v,ok).snapshot;
  expect(impact([art],scenes,v,ok,old).queue).toEqual([]);
  const changed=impact([{...art,sha:'b'}],scenes,v,ok,old);
  expect(changed.queue).toHaveLength(3);
  expect(changed.byFile[art.file]).toHaveLength(3);
  expect(impact([art],scenes,[],ok,old).queue[0]?.why).toContain('任務物件已移除');
  expect(impact([art],scenes,[{...v[0]!,signature:'3'}],ok,old).queue).toHaveLength(1);
  expect(impact([],scenes,v,ok,old).queue[0]?.why).toContain('找不到圖檔');
  expect(impact([art],scenes,v,new Map(),old).queue).toHaveLength(2);
});
