// 從同一份試接地磚跑全程。錯誤圖也要寫出來，供人員比對。
const {spawnSync}=require('node:child_process'),path=require('node:path'),assert=require('node:assert/strict'),fs=require('node:fs');
const out=process.argv[2];
if(!out)throw Error('請指定驗收圖目錄');
function take(key,label,status,...args){
  const to=path.resolve(out,label);
  const run=spawnSync(process.execPath,[path.join(__dirname,'preview.cjs'),key,to,...args],{stdio:'inherit'});
  assert.equal(run.status,status);
  const entry=JSON.parse(fs.readFileSync(to+'.json','utf8'));
  if(!status)assert(entry.position.path.length>0&&entry.position.errors.length===0);
  else assert(entry.locked&&entry.chosen.every((n,i)=>Math.abs(n-entry.anchor[i])<.0001));
  return entry;
}
const door=take('door','door',0),wall=take('tickle','wall',0);
assert(door.outside&&door.original.errors.includes('畫面遮擋'));
assert(wall.original.errors.includes('門口'));
assert(take('door','road',2,'956.6','1192.1').position.errors.includes('壓路'));
assert(take('tickle','stand',2,...wall.chosen.map(String),'--stand').position.errors.includes('測試站位'));
assert.deepEqual(take('躺在地上的門','replay',0),door);
