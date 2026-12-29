const {test}=require('node:test');
const assert=require('node:assert/strict');
const {EventEmitter}=require('node:events');
const {mkdtempSync,readFileSync}=require('node:fs');
const {join}=require('node:path');
const {tmpdir}=require('node:os');
const {report,fileOf}=require('./measure.cjs');

test('同圖不同版本只比對檔名，非素材與網址參數不寫到報告',()=>{
  assert.equal(fileOf('https://example.org/game/img/tree.webp?secret=1'),'img/tree.webp');
  assert.equal(fileOf('https://example.org/game/part.js?v=2'),null);
  assert.equal(fileOf('blob:https://example.org/1234'),null);
});
test('試玩跨階段仍歸到原請求，取消、失敗、待回應及超時分開',()=>{
  const dir=mkdtempSync(join(tmpdir(),'read-map-'));
  const page=new EventEmitter(), stats=report(dir,{dpr:1,slow:1,readyLimit:5000});
  const asset=()=>({url:()=> 'https://example.org/img/tree.webp?secret=1'});
  const a=asset(),b=asset(),c=asset();
  stats.attach(page);
  page.emit('request',a);
  page.emit('response',{request:()=>a,status:()=>404});
  stats.begin('離開');
  page.emit('requestfinished',a);
  page.emit('request',b);
  b.failure=()=>({errorText:'net::ERR_ABORTED'});
  page.emit('requestfailed',b);
  page.emit('request',c);
  stats.end({readyMs:5001,ok:true,longFrames:3,worstFrameMs:93});
  assert.equal(stats.close(),1);
  const raw=readFileSync(join(dir,'play.json'),'utf8'),data=JSON.parse(raw);
  assert.equal(raw.includes('secret'),false);
  assert.equal(data.rows[0].failed[0].status,404);
  assert.equal(data.rows[1].repeats,2);
  assert.equal(data.rows[1].cancelled,1);
  assert.equal(data.rows[1].failed.length,0);
  assert.equal(data.pending,1);
  assert.equal(data.complete,false);
  assert.match(readFileSync(join(dir,'play.md'),'utf8'),/5001\|超標\|3\|93/);
});
