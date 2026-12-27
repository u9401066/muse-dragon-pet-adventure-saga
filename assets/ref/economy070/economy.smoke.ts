/** 先套用 balance.patch。 */
import { expect, test } from 'bun:test';
import '../../../src/ui/packs-all.ts';
import { gearPoints } from '../../../src/engine/duel.ts';
import { forgeQuote, perksOf } from '../../../src/engine/gear.ts';
import { apply } from '../../../src/save/actions.ts';
import { defaultSave } from '../../../src/save/types.ts';
import { content } from '../../../src/ui/content.ts';

test('昂貴長劍打磨仍是二十枚，刻銘顯示與結算同價，差一枚不扣材料',()=>{
 const id='faded-side-sword', sword=content.item(id)!;
 const game=defaultSave();
 game.inventory=[{item:id,count:1},{item:'gate-bar-chip',count:6}];
 const now=new Date();
 const first=forgeQuote(sword,0)!,second=forgeQuote(sword,1)!;
 expect([first.coins,second.coins,forgeQuote(sword,2)]).toEqual([20,225,undefined]);
 game.player.coins=first.coins+second.coins-1;
 const hammer=(s:typeof game,n:number)=>apply(s,{type:'temper',item:id,with:Array(n).fill('gate-bar-chip')},now,content);
 const one=hammer(game,2);
 expect(one.refused).toBeNull();
 const failed=hammer(one.save,4);
 expect(failed.refused).toBe('poor');
 expect(failed.save.inventory).toEqual(one.save.inventory);
 one.save.player.coins++;
 const two=hammer(one.save,4);
 expect(two.refused).toBeNull();
 expect(two.save.player.coins).toBe(0);
 expect(two.save.progress.tempered[id]).toBe(2);
});
test('超過兩成的護具仍能提高實際減傷，受擊累計與顯示相符',()=>{
 function rate(amount:number) {
   const g=content.item('faded-side-sword')!;
   if(g.kind!=='gear')throw new Error('缺練習用劍');
   return perksOf({weapon:g.id},()=>({...g,perk:{kind:'guard',amount}})).guard;
 }
 expect(rate(.2)).toBe(.2);
 expect(rate(.45)).toBeGreaterThan(rate(.35));
 expect(rate(.8)).toBeLessThan(.35);
 const guard=rate(.48);
 let total=0,credit=0;
 for(let n=0;n<100;n++){
   const r=gearPoints(10,guard,credit);
   total+=r.points; credit=r.credit;
 }
 expect(total).toBe(Math.round(1000*guard));
});
