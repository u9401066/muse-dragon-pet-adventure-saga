import {drawGrowth} from '../../../../maps/grounding/growth.ts';
import {treeSeed} from '../../../../maps/grounding/nursery.ts';
import {footprints} from '../../../../maps/grounding/variants.ts';
import {stems} from '../pilot/parts.ts';
import {paint,W,H} from '../pilot/tree.ts';
type Wild=[number,string,string|number];
type Town=[number,string,string,number,number];
type Tree=[number,string,number,string|number,number,number];
type Input={wild:Wild[];town:Town[];landmarks:Town[];src:Record<string,string>;recipes:[number,number,number,number,number][]};
async function compare({wild,town,landmarks,src,recipes}:Input){
  if(new Uint8Array(new Uint32Array([1]).buffer)[0]!==1)throw Error('需使用小端序的檢查環境');
  const images=new Map<string,HTMLCanvasElement>();
  await Promise.all(Object.entries(src).map(async ([name,url])=>{
    const i=new Image();i.src=url;await i.decode();
    // 每件原畫按原尺寸解碼一次，逐株同樣使用遊戲的 Canvas2D 繪圖。
    const canvas=document.createElement('canvas');canvas.width=i.width;canvas.height=i.height;
    canvas.getContext('2d',{willReadFrequently:true})!.drawImage(i,0,0);
    images.set(name,canvas);
  }));
  const trees:Tree[]=[];
  for(const [id,kind,key] of wild){
    const seed=treeSeed(id%100000,Math.floor(id/100000));
    const root=typeof key==='number'?stems[recipes[key]![0]]!.root:footprints[key]!;
    if(!root)throw Error('查無樹根 '+key);
    trees.push([id,kind,seed,key,root[1]/(typeof key==='number'?W:1),root[2]/(typeof key==='number'?H:1)]);
  }
  for(const [seed,kind,key,x,foot] of town)trees.push([-1,kind,seed,key,x,foot]);
  for(const [seed,kind,key,x,foot] of landmarks)trees.push([-2,kind,seed,key,x,foot]);
  trees.sort((a,b)=>String(a[3]).localeCompare(String(b[3])));
  const make=(w:number,h:number)=>{
    const c=document.createElement('canvas');c.width=w;c.height=h;
    return c.getContext('2d',{willReadFrequently:true})!;
  };
  const banyan=make(W,H), sample=make(256,96);
  let last=-1;
  function pixels(t:Tree){
    const [id,kind,seed,key,x,foot]=t;
    if(typeof key==='number'&&last!==key){
      banyan.clearRect(0,0,W,H);
      paint(banyan,images,recipes[key]!);
      last=key;
    }
    const img=typeof key==='number'?banyan.canvas:images.get(key)!;
    if(!img)throw Error('查無圖檔 '+key);
    const w=Math.round(96*img.width/img.height);
    if(w>256)throw Error('寬度過大 '+key);
    sample.clearRect(0,0,w,96);
    if(!drawGrowth(sample,img,w,96,kind,seed,x,foot))throw Error('繪製失敗 '+id);
    return new Uint32Array(sample.getImageData(0,0,w,96).data.buffer);
  }
  // 正向、反向各記一個短索引。索引相同的組合還須逐像素確認，才列作重複。
  function codes(p:Uint32Array){
    const w=p.length/96;
    let fg=w,mg=w,fa=w,ma=w,fb=w,mb=w,n=0;
    for(let y=0;y<p.length;y+=w){
      for(let x=0;x<w;x++){
        const u=p[y+x]!,v=p[y+w-1-x]!,a=u>>>24,b=v>>>24;
        fg=Math.imul(fg^u,16777619);mg=Math.imul(mg^v,16777619);
        fa=Math.imul(fa^a,16777619);ma=Math.imul(ma^b,16777619);
        fb=Math.imul(fb^(a>>>7),16777619);mb=Math.imul(mb^(b>>>7),16777619);
        n+=a>>>7;
      }
    }
    if(!n)throw Error('整張圖沒有筆畫');
    const code=(a:number,b:number)=>a<b?a+'/'+b:b+'/'+a;
    return [code(fg,mg),code(fa,ma),code(fb,mb)];
  }
  function equal(a:Uint32Array,b:Uint32Array,mask:number,mirror:boolean){
    if(a.length!==b.length)return false;
    const w=a.length/96;
    for(let y=0;y<a.length;y+=w)
      for(let x=0;x<w;x++)if((a[y+x]!&mask)!==(b[y+(mirror?w-1-x:x)]!&mask))return false;
    return true;
  }
  const masks=[0xffffffff,0xff000000,0x80000000], groups=masks.map(()=>new Map<string,number|number[]>());
  const tally:Record<string,number>={},seeds=new Set<number>();
  const start=performance.now();
  for(const [i,t] of trees.entries()){
    const [,kind,seed]=t;
    tally[kind]=(tally[kind]??0)+1;
    seeds.add(seed);
    const p=pixels(t);
    codes(p).forEach((k,m)=>{
      const g=groups[m]!,v=g.get(k);
      if(v===undefined)g.set(k,i);
      else if(typeof v==='number')g.set(k,[v,i]);
      else v.push(i);
    });
    if(i%2000===0)console.log('樹位',i,Math.round((performance.now()-start)/1000)+' 秒');
  }
  const report=groups.map((g,m)=>{
    const matches:Tree[][]=[];
    let candidates=0;
    for(const value of g.values())if(typeof value!=='number'){
      candidates++;
      const rest=value.slice();
      while(rest.length>1){
        const first=trees[rest.pop()!]!,p=pixels(first),set=[first];
        for(let i=rest.length-1;i>=0;i--){
          const t=trees[rest[i]!]!,q=pixels(t);
          if(equal(p,q,masks[m]!,false)||equal(p,q,masks[m]!,true)){
            set.push(t);rest.splice(i,1);
          }
        }
        if(set.length>1)matches.push(set);
      }
    }
    return {mode:['全彩','透明度','剪影'][m],candidates,max:Math.max(1,...matches.map(a=>a.length)),groups:matches.length,matches:matches.slice(0,16)};
  });
  return {wild:wild.length,town:town.length,landmarks:landmarks.length,total:trees.length,seeds:seeds.size,tally,seconds:Math.round((performance.now()-start)/1000),report};
}
Object.assign(window,{compare});
