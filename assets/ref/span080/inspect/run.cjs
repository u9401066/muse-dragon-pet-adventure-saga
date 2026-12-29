const {chromium}=require('playwright'), fs=require('node:fs');
const [folder, mode, photos]=process.argv.slice(2);
if(!folder || !['current','plan'].includes(mode))throw Error('請指定輸出資料夾以及 current 或 plan');
fs.mkdirSync(folder,{recursive:true});
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium'});
 try{
  const p=await b.newPage({viewport:{width:390,height:844},isMobile:true});
  const err=[];
  p.on('requestfailed',r=>err.push(r.url()+' '+r.failure()?.errorText));
  p.on('pageerror',e=>{console.error(e);err.push(String(e))});
  p.on('response',r=>{if(r.status()>=400){console.error(r.status(),r.url());err.push(r.url())}});
  p.on('console',m=>{if(m.type()==='error'){console.error(m.text());err.push(m.text())}});
  const url='http://127.0.0.1:'+(process.env.PORT||5086)+'/?'+mode;
  await p.goto(url);
  await p.waitForFunction(()=>!!window.result,null,{timeout:15000});
  const capture=async(v,name)=>{
    const pic=await p.evaluate(({x,y,w,h,field})=>window.photo(x,y,w,h,field),v);
    fs.writeFileSync(folder+'/'+name+'.jpg',Buffer.from(pic,'base64'));
  };
  if(photos){
    const fields=photos==='fields'||photos==='walks';
    const list=fields ? await p.evaluate(k=>window.result()[k].map(field=>({field,h:536})),photos) : JSON.parse(fs.readFileSync(photos,'utf8'));
    if(fields&&!list.length)throw Error('地圖上沒有觀察點');
    for(const [i,v] of list.entries()) {
      try {await capture(v,fields?v.field:i)}catch(e){console.error(e);err.push(String(e))}
    }
    if(fields)console.log('觀察位置與景物',list.length,'錯誤',err.length);
  }else {
    const size=await p.evaluate(()=>window.result().tiles);
    for(let i=0;i<size;i+=24){
      await p.evaluate(i=>window.batch(i,24),i);
      if(i%120===0)console.log(i,size);
      if(err.length)break;
    }
    const data=await p.evaluate(()=>window.result());
    // 相同破口附近往往會有數十個失敗樣點。報表完整保留，照片按位置去重。
    const review=[];
    for(const v of [...data.seams,...data.holes,...data.blocked,...data.junctions,...data.bends.filter(b=>b.turn>=30)]){
      if(review.length>=64)break;
      if(!review.some(r=>Math.hypot(r.x-v.x,r.y-v.y)<115))review.push(v);
    }
    data.photos=review.map((v,i)=>({...v,file:mode+'-'+i+'.jpg'}));
    data.errors=err;
    fs.writeFileSync(folder+'/'+mode+'.json',JSON.stringify(data));
    if(!err.length&&!data.failed.length)for(const [i,v] of review.entries())await capture(v,mode+'-'+i);
    console.log(data.tiles,'塊，接縫疑點',data.seams.length,'缺漏或突出樣點',data.holes.length,'前景擋路',data.blocked.length,'錯誤',data.failed.length);
    if(data.failed.length)throw Error(JSON.stringify(data.failed.slice(0,3)));
    if(!data.tested||!data.checks||!data.joins||data.holes.length||data.seams.length||data.sharp||data.blocked.length)throw Error("地磚巡檢有待查點，請檢視輸出目錄內的 JSON");
  }
  if(err.length)throw Error(err[0]);
 }finally{await b.close()}
})();
