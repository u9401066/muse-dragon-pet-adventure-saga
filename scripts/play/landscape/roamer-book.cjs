// 由兩批獨立實拍產生離線圖冊。用法：node scripts/play/landscape/roamer-book.cjs 舊版目錄 新版目錄 實拍.html
const assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs');
const {roamers}=require('../../../src/content/haunts.json');
const gait={walk:'步行',hop:'跳躍',swim:'游水',heave:'挪動',float:'漂浮'};
function pair(before,after){
  const load=dir=>{
    const result=JSON.parse(fs.readFileSync(path.join(dir,'audit.json'),'utf8'));
    assert.deepEqual(result.errors,[]);
    assert(result.build);
    assert.equal(result.shots.length,roamers.length);
    return result;
  };
  const old=load(before),fresh=load(after);
  const list=roamers.map(({id,gait:motion})=>{
    const a=old.shots.find(s=>s.id===id),b=fresh.shots.find(s=>s.id===id);
    assert(a&&b&&a.name===b.name&&a.shade&&b.shade);
    assert.equal(b.key,'map-'+id+'-blank');
    assert.deepEqual(a.site,b.site);
    assert.equal(a.site.wet,motion==='swim');
    const model=a.key==='roam-steps-'+id;
    assert(model||a.key===b.key);
    const pics=[before,after].map(dir=>'data:image/jpeg;base64,'+fs.readFileSync(path.join(dir,id+'.jpg'),'base64'));
    return {id,name:b.name,model,meters:b.meters,gait:gait[motion],wet:a.site.wet,pics};
  });
  return {old:old.build,fresh:fresh.build,mode:fresh.mode,list};
}
function make(data){
  const src=fs.readFileSync(path.join(__dirname,'roamer-book.html'),'utf8');
  return src.replace('/*DATA*/',()=>JSON.stringify(data).replaceAll('<','\\u003c'));
}
if(require.main===module){
  const [before,after,dest]=process.argv.slice(2);
  fs.writeFileSync(dest,make(pair(before,after)));
}
module.exports={pair,make};
