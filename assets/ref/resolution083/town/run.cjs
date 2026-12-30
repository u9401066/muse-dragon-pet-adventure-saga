// 開著 site.mjs 時執行。只收集場景裡的影像，包含走到附近才顯示的遠處房屋，跳過文字。
const {chromium} = require('playwright');
const fs = require('node:fs');
const [out,...take] = process.argv.slice(2);
if (!out) throw Error('請提供輸出目錄');
fs.mkdirSync(out,{recursive:true});

// FOCUS=1 只跑本次換圖的街角，逐一留下實景。須用一般解碼模式。
const scenes = {
  'everlight-market':['south-inn','broom-shop','banyan'],
  'everlight-eastgate':['dye-yard'], everlight:['palace'],
  'road-tower':['tower-door'], 'tide-tower':['lamp-stairs'],
  'cloud-pasture':['street-wind/barn-b-shut'],
};
async function focus(page,target) {
  await page.evaluate(async id=>{
    const z=world.zoneScene, camera=z.cameras.main;
    const obj=z.bodies.get(id)??z.children.list.find(o=>o.texture?.key===id);
    if(!obj) throw Error('街景缺件 '+id);
    camera.stopFollow();
    camera.centerOn(obj.x,obj.y-115);
    await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
  },target);
  await page.screenshot({path:out+'/'+target.split('/').at(-1)+'.jpg',quality:90});
}

function observe(layout){
  const origin = new WeakMap(), pattern = new WeakMap();
  function file(img) {
    const path = img.dataset?.source;
    return path?.startsWith('/assets/') ? path.slice(1) : null;
  }
  function remember(canvas,img,w,h,x,y,method) {
    if (!w || !h || canvas.isConnected || canvas===img) return;
    const path = file(img), entries = origin.get(img);
    if (!path && !entries) return;
    if (!origin.has(canvas)) origin.set(canvas,new Map());
    const dest = origin.get(canvas);
    function save(f,kind,sw,sh,k,l){
      const old=dest.get(f+kind);
      if (!old || Math.max(k,l)>Math.max(old.x,old.y)) dest.set(f+kind,{f,kind,w:sw,h:sh,x:k,y:l});
    }
    if (path) save(path,method,w,h,x,y);
    else for (const s of entries.values()) save(s.f,s.kind,s.w,s.h,x*s.x,y*s.y);
  }
  const proto = CanvasRenderingContext2D.prototype;
  const {drawImage,createPattern} = proto;
  const dot=document.createElement('canvas');
  dot.width=dot.height=1;
  if(layout) {
    for(const fn of ['stroke','strokeRect','fillText','strokeText','putImageData','clip','clearRect','lineTo','moveTo','arc','quadraticCurveTo','bezierCurveTo','ellipse','rect']) proto[fn]=()=>{};
  }
  proto.drawImage = function(img,...n){
    if (!this.canvas.isConnected && (file(img) || origin.has(img))) {
      const m=this.getTransform(), clip=n.length===8;
      const w=clip?n[2]:img.width,h=clip?n[3]:img.height;
      const dx=clip?n[6]:n[2]??w,dy=clip?n[7]:n[3]??h;
      if (this.globalCompositeOperation!=='destination-out')
        remember(this.canvas,img,w,h,Math.hypot(m.a,m.b)*Math.abs(dx/w),Math.hypot(m.c,m.d)*Math.abs(dy/h),clip?'裁切':'合成');
    }
    if(!layout) return drawImage.call(this,img,...n);
  };
  proto.createPattern = function(img,mode){
    const p=createPattern.call(this,layout?dot:img,mode);
    if (p && file(img)) {
      const transform=p.setTransform;
      const item={img,m:new DOMMatrix()};
      pattern.set(p,item);
      p.setTransform=function(m){item.m=m;return transform.call(this,m)};
    }
    return p;
  };
  for (const fn of ['fillRect','fill']){
    const paint=proto[fn];
    proto[fn]=function(...args){
      const tile=pattern.get(this.fillStyle);
      if (tile){
        const m=this.getTransform().multiply(tile.m), img=tile.img;
        remember(this.canvas,img,img.width,img.height,Math.hypot(m.a,m.b),Math.hypot(m.c,m.d),'每次重複');
      }
      if(!layout) return paint.apply(this,args);
    }
  }
  window.measure=()=>{
    const z=world.zoneScene, rows=new Map(), zoom=z.cameras.main.zoom;
    const add=(key,path,kind,w,h,x,y)=>{
      const id=[key,path,kind].join('|'), prior=rows.get(id);
      if (!prior || Math.max(x,y)>Math.max(prior.x,prior.y)) rows.set(id,{key,path,kind,w,h,x,y});
    };
    for (const o of z.children.list) {
      if (!o.frame?.source.image || o.type==='Text') continue;
      const key=o.texture.key;
      if (key==='__MISSING') throw Error('缺圖 '+z.map.id);
      if (/^(air$|cast-|foot-shade|threshold-shade|night-|halo-|__|shade-|glow-|shadow-|lamp-|glint-|local-light|.*-(blank|dusk)$)/.test(key))continue;
      const img=o.frame.source.image, path=file(img);
      const w=o.isCropped?o._crop.width:o.frame.cutWidth,h=o.isCropped?o._crop.height:o.frame.cutHeight;
      const x=Math.abs(o.scaleX)*zoom,y=Math.abs(o.scaleY)*zoom;
      if(path) add(key,path,o.isCropped?'圖層裁切':'立牌',w,h,x,y);
      else {
        add(key,'','畫布',w,h,x,y);
        for(const s of origin.get(img)?.values()??[]) add(key,s.f,s.kind,s.w,s.h,x*s.x,y*s.y);
      }
    }
    return [...rows.values()];
  }
}
(async()=>{
  const b=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--disable-gpu']});
  try {
    const p=await b.newPage({viewport:{width:+process.env.WIDTH||390,height:+process.env.HEIGHT||844},deviceScaleFactor:2,reducedMotion:'reduce'});
    p.setDefaultTimeout(150000);
    p.on('pageerror',e=>{console.error(e);process.exitCode=1});
    p.on('console',m=>{if(m.type()==='error')console.error(m.text())});
    await p.addInitScript(observe,!!process.env.LAYOUT);
    await p.goto('http://127.0.0.1:'+(process.env.LAYOUT?4990:process.env.PORT||4987));
    await p.waitForFunction(()=>!!window.enter);
    console.log(await p.title(),p.url());
    for(const [id,rooms] of await p.evaluate(()=>zones)){
      if(take.length && !take.includes(id))continue;
      if(process.env.FOCUS) {
        if(!scenes[id]) continue;
        if(process.env.LAYOUT) throw Error('實景須解碼');
        await p.evaluate(id=>enter(id,null,true),id);
        await p.waitForFunction(id=>world.zoneScene.ready&&world.zoneScene.map.id===id,id);
        for(const target of scenes[id]) await focus(p,target);
        continue;
      }
      for(const after of [false,true]){
        if (process.env.PHASE && +process.env.PHASE!==+after)continue;
        for(const room of process.env.OUTDOORS?[null]:[null,...rooms]){
          await p.evaluate(args=>enter(...args),[id,room,after]);
          await p.waitForFunction(([id,room])=>{
            const z=world.zoneScene;
            return z.ready && z.map.id===id && z.d.room===room && (!room||z.children.list.some(o=>o.texture?.key.startsWith('courtyard-')));
          },[id,room]);
          const data=await p.evaluate(()=>measure());
          const name=[id,room||'外',+after].join('_');
          fs.writeFileSync(out+'/'+name+'.json',JSON.stringify(data));
          console.log(name,data.length);
          if(!process.env.LAYOUT && process.env.SHOTS) await p.screenshot({path:out+'/'+name+'.jpg',quality:90});
        }
      }
    }
  } finally {await b.close()}
})();
