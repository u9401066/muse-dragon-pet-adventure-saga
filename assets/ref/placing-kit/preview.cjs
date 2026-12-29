// 一次量一個地點。素材只從本機 assets 讀取，不發網路請求。
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process');
const [name,out,...args]=process.argv.slice(2);
const coords=args.filter(s=>s!=='--stand').map(Number);
if(!out||!name||!['door','tickle','躺在地上的門','怕癢的老牆'].includes(name)
 ||![0,2].includes(coords.length)||coords.some(v=>!Number.isFinite(v)||v<0||v>2000))
 throw Error('請指定 door 或 tickle、輸出路徑前綴，可加兩個地圖座標或 --stand');
const root=fs.realpathSync(path.resolve(__dirname,'../..'));
const bundle=execFileSync('bun',[path.join(__dirname,'pack.ts')],{maxBuffer:64*1024*1024});
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium'});
 try{
  const p=await b.newPage({viewport:{width:1040,height:650},locale:'zh-TW'}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.route('**/*',async request=>{
    const url=new URL(request.request().url());
    if(url.origin==='http://local.test'){
      if(url.pathname==='/')return request.fulfill({contentType:'text/html',body:'<!doctype html><html lang="zh-Hant-TW"><meta charset="utf-8"><style>body{margin:0}canvas{display:block}</style><script src="/preview.js"></script></html>'});
      if(url.pathname==='/preview.js')return request.fulfill({contentType:'text/javascript',body:bundle});
      const file=path.resolve(root,'.'+decodeURIComponent(url.pathname));
      if(file.endsWith('.webp')&&fs.existsSync(file)&&fs.realpathSync(file).startsWith(root+path.sep))
        return request.fulfill({path:file});
    }
    errors.push(url.href);return request.abort();
  });
  await p.goto('http://local.test/');
  if(errors.length)throw Error(errors.join(' '));
  const result=await p.evaluate(a=>window.scene(...a),[name,coords.length?coords:null,args.includes('--stand')]);
  if(errors.length)throw Error(errors.join(' '));
  fs.mkdirSync(path.dirname(out),{recursive:true});
  fs.writeFileSync(out+'.json',JSON.stringify(result,null,2)+'\n');
  await p.screenshot({path:out+'.png'});
  console.log(result.name,result.anchor,'→',result.chosen,result.position.errors);
  if(result.position.errors.length)process.exitCode=2;
 }finally{await b.close()}
})();
