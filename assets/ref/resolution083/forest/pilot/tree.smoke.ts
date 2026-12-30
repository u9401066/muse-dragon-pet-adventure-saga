import {test,expect} from 'bun:test';
import {readFileSync} from 'node:fs';
import {dimensions} from '../../../../../scripts/webp.ts';
import {parts, W,H,shape,candidates,layers,fit,type Recipe} from './tree.ts';
import {stems} from './parts.ts';
import {assign} from './layout.ts';
import {stock} from './stock.ts';

const signature=(r:Recipe)=>r[0]*4096+shape(r);
test('單株不靠換色、前景、鏡射或重複側枝湊數',()=>{
  const pool=new Set([...candidates()].map(signature));
  expect(pool.size).toBe(4224);
  expect(new Set(stock.map(signature)).size).toBe(1000);
  expect(new Set(stock.map(shape)).size).toBe(528);
  for(const r of stock){
    expect(pool.has(signature(r))).toBe(true);
    expect(r[2]).not.toBe(r[3]);
    expect(shape(r)).toBe(shape([r[0],r[1],r[3],r[2],0]));
  }
  expect(new Set(stock.flatMap(r=>layers(r).map(([p])=>p.file))).size).toBe(parts.length);
});

test('分件入框，翻轉、改變大小和低解析度下根心仍對準原樹位',()=>{
  for(const p of parts){
    const img=readFileSync(import.meta.dir+'/art/'+p.file);
    expect(dimensions(img)).toEqual([p.w,p.h]);
    expect(p.x>=0&&p.y>=0&&p.x+p.w<=W&&p.y+p.h<=H).toBe(true);
  }
  for(const r of stock)for(const flip of [true,false]){
    const [span,cx,y]=stems[r[0]]!.root;
    const {x,w,h,foot,base}=fit(r,{x:388,w:172,h:183,flip});
    expect(x+(flip?-1:1)*(cx/W-.5)*w).toBeCloseTo(388,8);
    expect(w+Math.abs(388-x)*2<=172.001&&h<=183).toBe(true);
    expect(foot*H).toBeCloseTo(y,8);
    expect(base*W).toBeCloseTo(span,8);
  }
});

test('分岔、換磚和沿原路折返後仍是同一棵。超出可用樹形時要報錯',()=>{
  const trees=Array.from({length:190},(_,i)=>({x:i*93,y:i*10,old:0,id:i}));
  const paths=[{name:'甲',trees:trees.slice(0,147)},{name:'乙',trees:trees.slice(139)}];
  const picks=assign(paths,stock);
  expect(picks.size).toBe(trees.length);
  const back=assign(paths.toReversed().map(p=>({...p,trees:p.trees.toReversed()})),stock);
  for(const p of paths){
    const ids=p.trees.map(t=>picks.get(t.id)!);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toEqual(p.trees.map(t=>back.get(t.id)!));
    expect(new Set(ids.map(id=>shape(stock[id]!))).size).toBe(ids.length);
  }
  expect(()=>assign(paths,stock.slice(0,2))).toThrow('已用盡');
});
test('已登錄的四季道路樣本沒有同路重複幹冠',()=>{
  const rows=readFileSync(import.meta.dir+'/routes.tsv','utf8').trim().split('\n').slice(1);
  expect(rows.length).toBe(63);
  expect(rows.every(s=>s.endsWith('\t0\t0'))).toBe(true);
});
