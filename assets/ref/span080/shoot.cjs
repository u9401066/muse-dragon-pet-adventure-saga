const {chromium}=require('playwright'),fs=require('node:fs');
const [out,...selected]=process.argv.slice(2);
if(!out)throw Error('請傳入截圖目錄');
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium'});
 try{
  const p=await b.newPage({viewport:{width:390,height:620},isMobile:true,hasTouch:true});
  p.on('pageerror',e=>console.error(e.stack));
  p.on('response',r=>{if(r.status()>=400)console.error(r.status(),r.url())});
  await p.goto('http://127.0.0.1:'+(process.env.PORT||5086));
  await p.waitForFunction(()=>!!window.points,null,{timeout:20000});
  const records=[];
  for(const id of selected.length?selected:await p.evaluate(()=>window.points)){
   const {src,unoccupied,...row}=await p.evaluate(id=>window.shoot(id),id);
   fs.writeFileSync(out+'/'+id+'.jpg',Buffer.from(src.split(',')[1],'base64'));
   if(unoccupied)fs.writeFileSync(out+'/empty-'+id+'.jpg',Buffer.from(unoccupied.split(',')[1],'base64'));
   records.push(row);
   console.log(id,row.keys.length,row.packs.length,row.times.length);
  }
  fs.writeFileSync(out+'/result.json',JSON.stringify(records));
 }finally{await b.close()}
})()
