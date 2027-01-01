/** 離線製作。只讓遊戲下載做好的圖格，分件和關節不進入首包。 */
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const {createCanvas,loadImage}=require('@napi-rs/canvas');
const sharp=require('sharp');
const root=path.resolve(__dirname,'../../..');
const target=path.join(root,'assets/map/field-motion');
const frames=8, views=['side','front','back'];
const multiple=(n,by=2)=>Math.ceil(n/by)*by;
function crop(canvas,limit=18){
  const {width:w,height:h}=canvas,rgba=canvas.getContext('2d').getImageData(0,0,w,h).data;
  let x0=w,x1=0,y0=h,y1=0;
  for(let i=0;i<w*h;i++)if(rgba[i*4+3]>=limit){
    const y=Math.floor(i/w),x=i%w;
    if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;
  }
  assert(x1>x0 && y1>y0,'透明頁沒有可用的角色');
  return [x0,y0,x1-x0+1,y1-y0+1];
}
function slice(img,x,y,w,h){
  const c=createCanvas(w,h);
  c.getContext('2d').drawImage(img,x,y,w,h,0,0,w,h);
  return c;
}
async function source(id,view){
  const side=view==='side';
  const img=await loadImage(side?path.resolve(root,'assets/foes/'+id+'-blank.webp'):path.join(__dirname,'views',id+'.webp'));
  const width=side?img.width:Math.floor(img.width/2);
  const c=slice(img,view==='back'?img.width-width:0,0,width,img.height);
  const rect=crop(c);
  const ratio=Math.min(1,520/rect[3],1000/rect[2]);
  const out=createCanvas(Math.round(rect[2]*ratio),Math.round(rect[3]*ratio));
  out.getContext('2d').drawImage(c,...rect,0,0,out.width,out.height);
  return out;
}
// 每個像素只屬於一個關節。沿內部切口借相鄰部位的邊緣填入關節底層，不把背景變成實心。
function split(art,parts){
  const {width:w,height:h}=art;
  const ctx=art.getContext('2d'),raw=ctx.getImageData(0,0,w,h).data;
  const mask=createCanvas(w,h).getContext('2d'),n=w*h, owner=new Uint8Array(n);
  for(let k=parts.length-1;k>=0;k--){
    const poly=parts[k].poly;
    assert(poly.length>=6 && poly.length%2===0 && poly.every(Number.isFinite),parts[k].name);
    mask.clearRect(0,0,w,h);mask.beginPath();
    for(let i=0;i<poly.length;i+=2)mask.lineTo(poly[i]*w/1000,poly[i+1]*h/1000);
    mask.closePath();mask.fill();
    const pixels=mask.getImageData(0,0,w,h).data;
    for(let i=0;i<n;i++)if(pixels[4*i+3]>=128)owner[i]=k+1;
  }
  const opaque=i=>raw[4*i+3]>=18;
  const depth=[0,...parts.map(p=>p.z??1)];
  const layers=new Map();
  for(let k=0;k<=parts.length;k++){
    const part=k?parts[k-1]:{name:'body',z:0};
    assert(!layers.has(part.name),'關節重名 '+part.name);
    const plane=ctx.createImageData(w,h),b=plane.data,outer=[];
    let count=0;
    for(let i=0;i<n;i++)if(owner[i]===k && raw[4*i+3]){
      b.set(raw.subarray(i*4,i*4+4),4*i);
      if(!opaque(i))continue;
      count++;
      if((owner[i-1]!==k&&opaque(i-1))||(owner[i+1]!==k&&opaque(i+1))||
        (owner[i-w]!==k&&opaque(i-w))||(owner[i+w]!==k&&opaque(i+w)))outer.push(i);
    }
    assert(count>0,part.name+' 沒有切到圖');
    // 限制延伸在交界線，細小零件的外廓也隨之縮小。
    const pad=Math.round(Math.min((part.pad??.03)*h,.12*Math.sqrt(count)));
    let queue=outer;
    for(let r=0;r<pad&&queue.length;r++){
      const next=[];
      for(const i of queue)for(const j of [i-1,i+1,i-w,i+w]){
        if(Math.abs(i%w-j%w)>1||!opaque(j)||b[4*j+3])continue;
        if(depth[owner[j]]<depth[k] || (depth[owner[j]]===depth[k] && owner[j]<k))continue;
        b.set(b.subarray(i*4,i*4+4),4*j);next.push(j);
      }
      queue=next;
    }
    const piece=createCanvas(w,h);piece.getContext('2d').putImageData(plane,0,0);
    layers.set(part.name,{image:piece,count});
  }
  return layers;
}
function render(art,layers,parts){
  const {width:w,height:h}=art;
  const pad=Math.ceil(Math.max(w,h)*.32);
  const canvas=createCanvas(w+2*pad,h+2*pad),ctx=canvas.getContext('2d');
  const byName=new Map(parts.map(item=>[item.name,item]));
  const joint=(part,n)=>{
    assert(part && n<=parts.length,'缺關節或循環');
    if(part.parent)joint(byName.get(part.parent),n+1);
    const {pivot=[500,500],dx=0,dy=0,angle=0}=part;
    assert([dx,dy,angle,...pivot].every(Number.isFinite),part.name);
    const x=pivot[0]*w/1000,y=pivot[1]*h/1000;
    ctx.translate(x+dx*w/1000,y+dy*h/1000);
    // 側看的輪圈在畫面上是斜橢圓。在圓面轉動後投影回原輪圈，軸心和地面不變。
    if(part.wheel){
      const [aspect,shear]=part.wheel;
      ctx.transform(aspect,0,shear,1,0,0);
      ctx.rotate(angle*Math.PI/180);
      ctx.transform(1/aspect,0,-shear/aspect,1,0,0);
    }else ctx.rotate(angle*Math.PI/180);
    ctx.translate(-x,-y);
  };
  ctx.translate(pad,pad);
  for(const p of [{name:'body',z:0},...parts].sort((a,b)=>(a.z??1)-(b.z??1))){
    if(p.hidden)continue;
    ctx.save();
    if(p.name!=='body')joint(p,0);
    if(p.wheel){
      // 被輪叉遮住的輪緣，以對側木輪補齊後才疊回原畫。
      const [x,y]=p.pivot;
      ctx.save();
      ctx.translate(2*x*w/1000,2*y*h/1000);
      ctx.rotate(Math.PI);
      ctx.drawImage(layers.get(p.name).image,0,0);
      ctx.restore();
    }
    ctx.drawImage(layers.get(p.name).image,0,0);
    ctx.restore();
  }
  const [x,y,cw,ch]=crop(canvas);
  assert(x>0&&y>0&&x+cw<canvas.width&&y+ch<canvas.height,'關節轉出畫布');
  return {canvas,x,y,cw,ch,cx:pad+w/2,base:h};
}
async function bake(recipe,proof){
  const {id,rig}=recipe;
  const feet=require('../../../src/content/foes.json').foes.find(f=>f.id===id).height*32;
  const poses=[], joints=[];
  for(const view of views){
    const art=await source(id,view),parts=rig(view,0);
    const layers=split(art,parts);
    joints.push(parts.map(p=>p.name));
    for(let i=0;i<frames;i++){
      const pose=rig(view,i/frames);
      assert.deepEqual(pose.map(p=>p.name),joints.at(-1));
      const p=render(art,layers,pose);
      p.base/=recipe.heightScale?.[view]??1;
      p.cx+=((recipe.anchorX?.[view]??500)-500)*art.width/1000;
      poses.push(p);
    }
  }
  const aspect=Math.max(...poses.map(p=>Math.max(p.cx-p.x,p.x+p.cw-p.cx)*2/p.base));
  const tall=Math.min(recipe.maxTall??Infinity,Math.round(Math.max(108,feet*2.65)),Math.floor(246/aspect));
  const w=multiple(tall*aspect+8),h=multiple(Math.max(...poses.map(p=>p.ch/p.base*tall))+10);
  assert(w*frames<=2048 && h*views.length<=2048);
  const atlas=createCanvas(w*frames,h*3);
  const g=atlas.getContext('2d');g.imageSmoothingQuality='high';
  for(const [i,p] of poses.entries()){
    const k=tall/p.base;
    const x=w*(i%frames+.5)+(p.x-p.cx)*k,y=h*(Math.floor(i/frames)+1)-5-p.ch*k;
    g.drawImage(p.canvas,p.x,p.y,p.cw,p.ch,x,y,p.cw*k,p.ch*k);
  }
  const data=atlas.toBuffer('image/png');
  let encoded;
  for(const quality of [90,86,82,78]){
    encoded=await sharp(data).webp({quality,alphaQuality:92,effort:4}).toBuffer();
    if(encoded.length<215000)break;
  }
  const meta={id,w,h,tall,bytes:encoded.length,joints};
  if(proof){
    await sharp(encoded).flatten({background:'#625a49'}).jpeg({quality:96}).toFile(proof+'.jpg');
  }else{
    fs.writeFileSync(path.join(target,'walk-'+id+'.webp'),encoded);
  }
  return meta;
}
async function main(){
  const [name,option,file]=process.argv.slice(2);
  assert(name && (!option||option==='--proof'&&file));
  const result=await bake(require('./'+name+'.cjs'),file);
  console.log(JSON.stringify(result));
}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1});
module.exports={bake,source,crop,slice,views};
