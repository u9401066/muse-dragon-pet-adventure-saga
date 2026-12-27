/** 依 pace 模擬相同遊玩順序，在不同版本上各跑一次。 */
import { PLAYS, runAll, within3 } from '../../../scripts/pace.ts';
import { KIDS } from '../../../scripts/balance.ts';
function sums(rows: Record<string,number>[]) {
 const all:Record<string,number>={};
 for(const row of rows)for(const [k,v] of Object.entries(row))all[k]=(all[k]??0)+v;
 return all;
}
for(const play of PLAYS)for(const kid of KIDS.filter(k=>k.name!=='熟練')){
 const {chapters:c}=runAll([play],[kid])[0]!;
 const main=c.flatMap(x=>x.bouts).filter(x=>x.where==='main');
 console.log(JSON.stringify({play:play.id,kid:kid.name,coins:c.at(-1)!.coins,min:Math.min(...c.map(x=>x.coins)),hungry:c.reduce((a,b)=>a+b.hungry,0),guard:c.map(x=>Math.round((x.perks.guard??0)*1000)/10),income:sums(c.map(x=>x.coinsIn)),out:sums(c.map(x=>x.coinsOut)),wins:Math.round(1000*Math.min(...main.map(b=>b.win)))/10,three:Math.round(1000*Math.min(...main.map(within3)))/10,bought:c.reduce((n,x)=>n+x.got.filter(i=>i.from==='buy').length,0)}));
}
