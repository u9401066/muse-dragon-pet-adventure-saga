import {data,draw,load} from './render.ts';
import {layers} from './tree.ts';
declare const NEAREST:[number,number][];
const byId=(key:string)=>document.getElementById(key)!;
const select=byId('route') as HTMLSelectElement;
const modeKeys=['current','old','all'];
const names:Record<string,string>={'silver-ridge':'銀脊山脈',whisperwood:'低語林',windcut:'風切高原','old-riverbed':'舊河原','three-lamps':'三燈灣',
 'lane-0':'西南支道','lane-1':'東南支道',shore:'濱海大道','mist-road':'霧路',grain:'運糧路',wax:'燭路',tea:'茶路',pond:'池畔路'};
const label=(i:number)=>'第 '+String(i+1).padStart(4,'0')+' 株';
async function start(){
 const art=await load(data.pictures);
 const old=await load(Object.fromEntries(data.prior.map((url,i)=>[String(i),url])));
 function tree(i:number,prior=false,ratio=.72){
    if(!prior)return draw(art,data.stock[i]!,ratio);
    const c=document.createElement('canvas');c.width=450;c.height=391;
    const pic=old.get(String(i)) as HTMLImageElement;
    const k=Math.min(c.width/pic.width,c.height/pic.height);
    c.getContext('2d')!.drawImage(pic,(450-pic.width*k)/2,391-pic.height*k,pic.width*k,pic.height*k);
    return c;
 }
 const stamp=tree(4,false,1);stamp.id='specimen';document.querySelector('header div')!.append(stamp);
 data.rows.sort((a,b)=>b.n-a.n);
 data.rows.forEach(({name,n},i)=>select.add(new Option((names[name.replace('大道 ','')]??name)+'　'+n+' 株',String(i))));
 let mode=0,page=0;
 const dialog=document.querySelector('dialog')!,size=12;
 const card=(id:number,prior:boolean,text:string)=>{
   const f=document.createElement('figure'),caption=document.createElement('figcaption');
   caption.textContent=text;f.append(tree(id,prior,1),caption);return f;
 };
 function compare(id:number,index:number){
   const [near,iou]=NEAREST[id]!;
   const prior=data.rows[select.selectedIndex]!.prior[index]!;
   byId('title').textContent=mode===1?'同一個樹位':'最接近的剪影';
   byId('pair').replaceChildren(card(id,false,label(id)),mode===1?card(prior,true,'原圖 '+(prior+1)):card(near,false,label(near)));
   byId('detail').textContent=(mode===1?'同一處換上新樹。':'正面與鏡像比對，剪影交並比 '+(iou*100).toFixed(1)+'%。')+
     '左圖由'+layers(data.stock[id]!).map(([p])=>p.name).join('、')+'組成。';
   dialog.showModal();
 }
 function show(){
   const row=data.rows[select.selectedIndex]!,all=mode===2,prior=mode===1;
   select.hidden=all;
   modeKeys.forEach((id,i)=>byId(id).setAttribute('aria-pressed',String(i===mode)));
   const ids=all?data.stock.map((_,i)=>i):row.selected;
   const total=Math.ceil(ids.length/size);
   (byId('prev') as HTMLButtonElement).disabled=!page;
   (byId('next') as HTMLButtonElement).disabled=page===total-1;
   byId('page').textContent=(page+1)+' / '+total;
   const repeated=prior?row.old:row.duplicates;
   byId('summary').innerHTML=all?'34 個部件　／　4,224 種骨架　／　選出 <strong>1,000</strong> 株':
      '沿路 <strong>'+row.n+'</strong> 株，'+(prior?'原圖':'樹形')+'共 <strong>'+(row.n-repeated)+'</strong> 種，重複 <strong>'+repeated+'</strong> 次。';
   const cards=ids.slice(page*size,(page+1)*size).map((id,j)=>{
     const index=page*size+j;
     const pic=prior?row.prior[index]!:id;
     const b=document.createElement('button'),name=document.createElement('span');
     name.className='id';
     name.textContent=(all?'':(index+1)+'　／　')+(prior?'原圖 '+(pic+1):'#'+String(id+1).padStart(4,'0'));
     b.append(tree(pic,prior),name);b.onclick=()=>compare(id,index);
     return b;
   });
   byId('grid').replaceChildren(...cards);
 }
 modeKeys.forEach((id,i)=>byId(id).onclick=()=>{if((mode===2)!==(i===2))page=0;mode=i;show()});
 select.onchange=()=>{page=0;show()};
 function move(by:number){page+=by;show();document.querySelector('main')!.scrollIntoView()}
 byId('prev').onclick=()=>move(-1);byId('next').onclick=()=>move(1);
 byId('close').onclick=()=>dialog.close();
 show();
}
start().catch(e=>{byId('summary').textContent='載入失敗，請重新開啟檔案。';console.error(e)});
