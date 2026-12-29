const {chromium}=require('playwright'),fs=require('node:fs');
const [out,size='phone',...ids]=process.argv.slice(2);
if(!out)throw Error('請傳入截圖目錄');
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium'});
 try{
  const phone=size==='phone',p=await b.newPage({viewport:phone?{width:390,height:844}:{width:1024,height:720},isMobile:phone,hasTouch:phone});
  const errors=[];
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  p.on('pageerror',e=>errors.push(String(e)));
  p.on('requestfailed',r=>errors.push(r.url()));
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
  await p.goto('http://127.0.0.1:'+(process.env.PORT||5086));
  await p.waitForFunction(()=>!!window.routes,null,{timeout:20000});
  if(await p.evaluate(()=>innerWidth)!==(phone?390:1024))throw Error("視窗寬度不符");
  const records=[],list=await p.evaluate(()=>window.routes);
  for(const [i,id] of list.entries()){
   if(ids.length&&!ids.includes(id))continue;
   const {photos,...row}=await p.evaluate(i=>window.ride(i),i);
   photos.forEach((s,k)=>fs.writeFileSync(out+'/'+id+'-'+k+'.jpg',Buffer.from(s,'base64')));
   records.push(row);
   console.log(id,row.frames,row.changes,row.peak,row.total);
  }
  fs.writeFileSync(out+'/walk.json',JSON.stringify({records,errors}));
  if(!records.length||errors.length||records.some(r=>r.peak>80))throw Error('請複查異常畫面 '+errors);
 }finally{await b.close()}
})();
