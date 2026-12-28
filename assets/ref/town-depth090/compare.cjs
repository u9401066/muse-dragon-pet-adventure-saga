// 兩個目錄須由同一版 probe.js 產生。相同原畫在不同地圖分開計算。
const {readFileSync,writeFileSync}=require('node:fs');
const {strict:assert}=require('node:assert');
const [before,after,dest]=process.argv.slice(2);
const read=(root,id,state)=>JSON.parse(readFileSync(root+'/'+id+'-'+state+'.json','utf8'));
const review=readFileSync(__dirname+'/review.jsonl','utf8').trim().split('\n').map(s=>JSON.parse(s));
const results=require('./results.cjs');
assert.deepEqual(Object.keys(results).sort(),review.filter(x=>x.priority==='高').map(x=>x.id).sort());
const totals={},lines=[];
assert.equal(new Set(review.map(x=>x.id)).size,32);
const header=['地圖','地名','狀態','原建築','背景街景','借圖街景','出入口','修改前遮路物件','修改後遮路物件','修改前帶路風險條數','修改後帶路風險條數','剩餘帶路風險','原圖審查優先度','原狀','審查建議','高優先處理結果'];
function count(z){
  assert.equal(z.missing.length,0,z.id+' 有未載入圖');
  const via=new Set(z.rows.flatMap(o=>o.via));
  for(const g of z.routes)assert(g.steps.length,z.id+' 無法抵達 '+g.id);
  const impacted=z.routes.filter(g=>g.steps.some(cell=>via.has(cell)));
  return {road:z.rows.filter(o=>o.road.length).length,via:impacted.length,paths:impacted.map(g=>g.id).join('、')};
}
for(const item of review)for(const state of ['before','after']){
  const a=read(before,item.id,state),b=read(after,item.id,state);
  assert.equal(a.id,b.id);
  assert.deepEqual(a.routes.map(g=>g.id),b.routes.map(g=>g.id));
  const was=count(a),now=count(b),street=b.rows.filter(o=>o.type==='street');
  const data=[b.rows.filter(o=>o.type==='building').length,street.length,street.filter(o=>o.source==='借圖').length,b.routes.length,was.road,now.road,was.via,now.via];
  totals[state]=data.map((n,i)=>n+(totals[state]?.[i]??0));
  lines.push([item.id,b.name,state==='before'?'任務前':'任務後',...data,now.paths,item.priority,item.issue,item.fix,results[item.id]??"另列中優先追蹤"]);
}
console.log(header.slice(3,11),totals);
writeFileSync(dest,'\ufeff'+[header,...lines].map(row=>row.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\n')+'\n');
