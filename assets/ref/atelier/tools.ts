import { radius, turnWrist } from '../../battle/worn/grip.ts';
import { bodyOutline } from '../../battle/worn/blade.ts';
import { drawGear, walkingDetail } from '../../map/party/layers.ts';
import { helmClip } from '../../battle/worn/headwear.ts';
import { fitting } from '../../battle/worn/templates.ts';
/** 美術端與遊戲共用掛點。只在離線試衣間載入原畫與控制面板。 */
import { adjust, equipped, stepMount, walkingKey, zero, type Layer, type PinFile, type Shift } from '../../battle/worn/placement.ts';
import { actions, bodies, captions, checkPins, faces, limits, names, slotNames } from './parts.ts';
import { canvas, labels, original } from './render.ts';
import { bounds, columns, count, size } from '../../map/party/frames/play.ts';

const get=<T extends HTMLElement=HTMLButtonElement>(id:string)=>document.getElementById(id) as T;
const select=(id:string)=>get<HTMLSelectElement>(id);
const press=(el:Element,yes:boolean)=>el.setAttribute('aria-pressed',String(yes));
const note=(s='')=>get('message').textContent=s;
const parts=window.studio.parts;
type View={id:string;actor:string;mode:number;at:number};
type Field=keyof Shift;
const fNames={x:'水平',y:'垂直',scale:'大小 ％',turn:'角度 °'};
const fields=Object.keys(fNames) as Field[];
const key=(v:View)=>v.mode?walkingKey(v.actor,faces[v.mode-1]!):v.actor+'-'+actions(parts[v.id]!.slot)[v.at];
const length=(v:View)=>v.mode?count+1:actions(parts[v.id]!.slot).length;
const title=(v:View)=>v.mode?v.at?'步伐 '+v.at:'站姿':captions[actions(parts[v.id]!.slot)[v.at]!]!;
const pairOf=(v:View)=>(v.mode===1||v.mode===3) && original('pair-'+v.id);
const base=(v:View)=>v.mode?stepMount(v.actor,faces[v.mode-1]!,v.at-1,parts[v.id]!.slot,v.id,!!pairOf(v)):parts[v.id]!.points[key(v)];
const art=(v:View)=>pairOf(v)||(v.mode&&!walkingDetail(parts[v.id]!.slot,faces[v.mode-1]!)&&original('walk-'+v.id))||original('battle-'+v.id);
const clamp=(field:Field,n:number,v:View)=>{
  const [lo,hi]=limits(key(v))[field];
  return Math.max(lo,Math.min(hi,Math.round(n)));
};
const save=(blob:Blob,name:string)=>{
  const a=document.createElement('a');
  a.download=name;a.href=URL.createObjectURL(blob);a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),30000);
};

function paint(v:View,offset:Shift,only=false,bare=false){
  const {actor,at,mode,id}=v,item=parts[id]!,face=['','front','side','back'][mode]!;
  const c=mode?canvas(size,size):canvas(1200,1024), g=c.getContext('2d')!;
  if(!only){
    if(!mode){
      g.save();
      const wrist = bare ? undefined : base(v)?.wrist;
      const outline=!bare&&item.slot==='weapon'&&bodyOutline(key(v),false,wrist);
      if(outline){
        g.beginPath();
        for(const [x,y] of outline)g.lineTo(x,y);
        g.closePath();g.clip();
      }
      const actorArt = original(actor+actions(item.slot)[at]);
      g.drawImage(actorArt,0,0);
      g.restore();
      if(wrist){
        const hand=canvas(radius*2,radius*2);
        turnWrist(hand.getContext('2d')!,actorArt,bodyOutline(key(v))!,wrist);
        g.drawImage(hand,wrist.x-radius,wrist.y-radius);
      }
    }
    else if(!at){
      const still=original(actor+face+'-still');
      g.drawImage(still,128-still.width/2,226-Math.round(.94*still.height));
    }else{
      const {left,top,w,h}=bounds(actor),frame=at-1;
      g.drawImage(original(actor+face),frame%columns*size+left,Math.floor(frame/columns)*size+top,w,h,left,top,w,h);
    }
  }
  if(bare)return c;
  const mount=adjust(base(v)!,offset), img=art(v);
  if(mode){
    drawGear(g,img,mount,item.slot,faces[mode-1]!,!!pairOf(v));
    return c;
  }
  const {width:w,originX,originY,angle}=mount;
  const h=w*img.height/img.width;
  g.translate(mount.x,mount.y);g.rotate(angle);g.translate(-w*originX,-h*originY);
  const clip = item.slot==='helm' ? helmClip('actor-'+key(v),mount) : item.clip;
  if(clip){
    g.beginPath();
    for(const [x,y] of clip)g.lineTo(x*w,y*h);
    g.closePath();g.clip();
  }
  g.drawImage(img,0,0,w,h);
  return c;
}

/** 控制點在原畫座標系內。旋轉時讓武器沿劍身轉，握點留在掌心。 */
function handles(v:View,delta:Shift){
  const p=adjust(base(v)!,delta);
  const blade=parts[v.id]!.blade;
  const dx=blade ? blade[2]!/512-p.originX : .55;
  const dy=blade ? blade[3]!/512-p.originY : 0;
  const heading=p.angle+Math.atan2(dy,dx), radius=p.width*Math.hypot(dx,dy);
  return {p,heading,radius};
}
export function setupTools(stopArmor:()=>void){
  const view=get<HTMLCanvasElement>('view'), body=select('body'),category=select('category');
  const guide=get<HTMLInputElement>('markers');
  let v:View={id:Object.keys(parts).find(id=>parts[id]!.slot==='weapon')!,actor:'road-3-coat',mode:0,at:0};
  let draft=structuredClone(equipped), prior=false, timer=0, zoom=1, px=0,py=0, unit=1;
  let dots:{x:number;y:number}[]=[];
  const stack:{v:View;data:PinFile}[]=[];
  const remember=()=>{stack.push({v:{...v},data:structuredClone(draft)});if(stack.length>40)stack.shift();};
  const delta=(q=v,source=draft)=>fitting(source,q.id,key(q))??zero;
  const change=(patch:Partial<Shift>)=>{
    (draft[v.id]??={})[key(v)]={...delta(),...patch};
    prior=false;note();refresh();
  };
  const stop=()=>{clearInterval(timer);timer=0;get('run').textContent='▶ 播放';};
  const home=()=>{zoom=1;px=py=0;};
  function draw(){
    const w=view.clientWidth,h=view.clientHeight;
    if(!w||!h)return;
    const ratio=Math.min(devicePixelRatio||1,2);
    view.width=Math.round(w*ratio);view.height=Math.round(h*ratio);
    const g=view.getContext('2d')!;g.scale(ratio,ratio);
    const off=delta(v,prior?equipped:draft),c=paint(v,off);
    unit=Math.min(w/c.width,(h-65)/c.height)*zoom;
    const x=(w-unit*c.width)/2+px,y=(h-unit*c.height)/2+py+10;
    g.drawImage(c,x,y,c.width*unit,c.height*unit);c.width=0;
    const {p,heading,radius}=handles(v,off);
    get('coords').textContent='X '+Math.round(p.x)+'　Y '+Math.round(p.y);
    get('ratio').textContent=Math.round(zoom*100)+'%';
    dots=[];
    if(!guide.checked||prior||timer)return;
    const center={x:x+p.x*unit,y:y+p.y*unit},r=Math.max(40,radius*unit);
    const edge={x:center.x+r*Math.cos(heading),y:center.y+r*Math.sin(heading)};
    dots=[center,edge];
    g.lineWidth=2;g.strokeStyle='#fff1b2';g.beginPath();g.moveTo(center.x,center.y);g.lineTo(edge.x,edge.y);g.stroke();
    dots.forEach((d,i)=>{
      g.fillStyle=i?'#9c5225':'#143f3b';g.beginPath();g.arc(d.x,d.y,7,0,Math.PI*2);g.fill();g.stroke();
    });
  }
  const controls=fields.map(k=>{
    const label=document.createElement('label');label.textContent=fNames[k];get('tuning').append(label);
    const nodes=['range','number'].map(type=>{
      const field=document.createElement('input');field.type=type;
      field.setAttribute('aria-label',fNames[k]+(type==='range'?'滑桿':'數值'));
      label.append(field);
      field.onpointerdown=()=>{stop();if(type==='range')remember();};
      if(type==='range'){
        field.onkeydown=e=>{if(!e.repeat){stop();remember();}};
        field.oninput=()=>change({[k]:field.valueAsNumber});
      }else field.onchange=()=>{
        if(Number.isFinite(field.valueAsNumber)){stop();remember();change({[k]:clamp(k,field.valueAsNumber,v)});}
        else refresh();
      };
      return field;
    });
    return ()=>{const [lo,hi]=limits(key(v))[k];for(const f of nodes){f.min=String(lo);f.max=String(hi);f.value=String(delta()[k]);}};
  });
  function strip(){
    const seq=get('poses');seq.replaceChildren();
    for(let at=0;at<length(v);at++){
      const q={...v,at},b=document.createElement('button'),mini=canvas(140,120),c=paint(q,delta(q));
      mini.getContext('2d')!.drawImage(c,v.mode?10:0,0,v.mode?120:140,120);c.width=0;
      b.append(mini,v.mode&&at?String(at):title(q));b.title=title(q);
      b.onclick=()=>{stop();v.at=at;prior=false;note();refresh(false);};
      seq.append(b);
    }
  }
  function refresh(rebuild=true){
    get('chosen').textContent=parts[v.id]!.name+(prior?' · 原版':'');
    get('stance').textContent=names[v.actor]+'　／　'+title(v);
    get('undoPin').disabled=!stack.length;
    const hat=parts[v.id]!.slot==='helm';
    get('hatProof').textContent=hat?'匯出戴帽前後對照':'匯出穿戴前後對照';
    get('mountLabel').textContent=hat?'額頭與帽沿':parts[v.id]!.slot==='weapon'?'握點與劍身':'掛點與外緣';
    get('rules').textContent=hat&&v.mode?'綠點對準額頭，紅點調整帽沿。這個方向的站姿與八格步伐各有頭部位置，微調會套用到這九格。':v.mode?'同一面共用校正值，站姿和八格步態保留原來的起伏。大龍行走沿用少年龍。':'只調整目前的裝備、角色與姿勢。行囊會沿用待機的掛點。';
    press(get('before'),prior);
    for(const update of controls)update();
    if(rebuild)strip();
    [...get('poses').children].forEach((b,i)=>press(b,i===v.at));
    draw();
  }
  function choose(next:View){
    stop();home();note();prior=false;v=next;
    const slot=parts[v.id]!.slot;
    const actors=bodies(slot,!!v.mode);
    if(!actors.includes(v.actor))v.actor=actors[0]!;
    if(!base(v))v.mode=1;
    body.replaceChildren(...actors.map(a=>new Option(names[a]!,a)));
    body.value=v.actor;category.value=slot;
    const visible=Object.keys(parts).filter(id=>parts[id]!.slot===slot);
    get('amount').textContent=String(visible.length);
    const pieces=get('pieces');
    if(pieces.dataset.slot!==slot){
      pieces.dataset.slot=slot;pieces.replaceChildren();
      for(const id of visible){
        const b=document.createElement('button'),icon=new Image();
        icon.src=original('battle-'+id).src;icon.alt='';
        b.append(icon,parts[id]!.name);b.onclick=()=>choose({...v,id});pieces.append(b);
      }
    }
    [...pieces.children].forEach((b,i)=>press(b,visible[i]===v.id));
    [...get('mViews').children].forEach((b,i)=>{
      press(b,i===v.mode);
      (b as HTMLButtonElement).disabled=i>0&&!stepMount(v.actor,faces[i-1]!,-1,slot,v.id);
    });
    get<HTMLImageElement>('pinArt').src=art(v).src;
    refresh();
  }
  for(const [k,name] of Object.entries(slotNames))category.add(new Option(name,k));
  labels.forEach((label,mode)=>{
    const b=document.createElement('button');b.textContent=label;
    b.onclick=()=>choose({...v,mode,at:0});
    get('mViews').append(b);
  });
  category.onchange=()=>choose({...v,id:Object.keys(parts).find(k=>parts[k]!.slot===category.value)!,at:0});
  body.onchange=()=>choose({...v,actor:body.value});
  get('switcher').onclick=()=>{
    const on=get('tools').hidden;
    stop();stopArmor();
    get('armor').hidden=on;document.querySelector('header nav')!.toggleAttribute('hidden',on);
    get('tools').hidden=!on;
    get('switcher').textContent=on?'回鎧甲櫃':'武器與配件';
    if(on)choose(v);
  };
  new ResizeObserver(draw).observe(view);
  guide.onchange=draw;
  get('run').onclick=()=>{
    if(timer){stop();draw();return;}
    prior=false;
    timer=window.setInterval(()=>{v.at=(v.at+1)%length(v);if(v.mode&&!v.at)v.at=1;refresh(false);},v.mode?125:450);
    get('run').textContent='Ⅱ 暫停';refresh(false);
  };
  get('before').onclick=()=>{stop();prior=!prior;refresh(false);};
  get('undoPin').onclick=()=>{const entry=stack.pop();if(entry){draft=entry.data;choose(entry.v);}};
  get('clearPin').onclick=()=>{
    stop();remember();
    const old=equipped[v.id]?.[key(v)];
    if(old)(draft[v.id]??={})[key(v)]=old;
    else delete draft[v.id]?.[key(v)];
    prior=false;note();refresh();
  };
  function magnify(by:number){
    const next=Math.min(5,Math.max(1,zoom+by));
    // 以握點為中心放大，劍鍔在畫布邊緣時仍可繼續調整。
    const m=adjust(base(v)!,delta(v,prior?equipped:draft));
    px-=unit*(m.x-(v.mode?128:600))*(next/zoom-1);
    py-=unit*(m.y-(v.mode?128:512))*(next/zoom-1);
    zoom=next;if(next===1)home();draw();
  }
  get('larger').onclick=()=>magnify(.5);
  get('smaller').onclick=()=>magnify(-.5);
  view.ondblclick=()=>{home();draw();};
  view.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return;
    const target=dots.findIndex(d=>Math.hypot(e.offsetX-d.x,e.offsetY-d.y)<18);
    const start=delta(), x=px,y=py, center=dots[0],outer=dots[1];
    if(target>=0)remember();
    view.setPointerCapture(e.pointerId);
    view.onpointermove=ev=>{
      if(ev.pointerId!==e.pointerId)return;
      const dx=ev.clientX-e.clientX,dy=ev.clientY-e.clientY;
      if(target===0)change({x:clamp('x',start.x+dx/unit,v),y:clamp('y',start.y+dy/unit,v)});
      else if(target===1&&center&&outer){
        const a=outer.x-center.x,b=outer.y-center.y;
        const rad=Math.atan2(a*dy-b*dx,a*(a+dx)+b*(b+dy));
        change({scale:clamp('scale',start.scale*Math.hypot(a+dx,b+dy)/Math.hypot(a,b),v),turn:clamp('turn',start.turn+rad*180/Math.PI,v)});
      }else{px=x+dx;py=y+dy;draw();}
    };
  };
  view.onlostpointercapture=()=>{view.onpointermove=null;};
  get('writePins').onclick=()=>{
    const data={[v.id]:draft[v.id]??{}};
    checkPins(data,parts);
    save(new Blob([JSON.stringify(data,null,2)+'\n'],{type:'application/json'}),v.id+'-pins.json');
    note('已匯出此件裝備所有姿勢與朝向的掛點。');
  };
  const file=get<HTMLInputElement>('pinFile');
  get('readPins').onclick=()=>file.click();
  file.onchange=async()=>{
    const f=file.files?.[0];file.value='';if(!f)return;
    try{
      if(f.size>100000)throw Error('校正檔過大');
      const data:unknown=JSON.parse(await f.text());
      checkPins(data,parts);
      const id=Object.keys(data)[0];if(!id)throw Error('校正檔沒有裝備');
      const k=Object.keys(data[id]!)[0];
      const slot=parts[id]!.slot,walk=k?.startsWith('walk-')??false;
      const actor=bodies(slot,walk).find(a=>walk?faces.some(face=>walkingKey(a,face)===k):actions(slot).some(action=>a+'-'+action===k))??bodies(slot,walk)[0]!;
      remember();draft={...draft,...data};
      choose({id,actor,mode:walk?1+faces.findIndex(face=>walkingKey(actor,face)===k):0,
        at:walk?0:Math.max(0,actions(slot).findIndex(action=>actor+'-'+action===k))});
      note('已載入 '+Object.keys(data).length+' 件裝備的掛點。');
    }catch(e){note(e instanceof SyntaxError?'請選擇試衣間匯出的 JSON 檔。':e instanceof Error?e.message:String(e));}
  };
  // 以原畫掛點為中心。微調後的裝備即使偏離身體，取景範圍也不跟著跑。
  get('hatProof').onclick=()=>{
    stop();
    const slot=parts[v.id]!.slot;
    const size=slot==='weapon'?230:166, row=2*size+34;
    const c=canvas(9*size,row*4), g=c.getContext('2d')!;
    g.fillStyle='#efe3cb'; g.fillRect(0,0,c.width,c.height);
    g.font='16px system-ui'; g.fillStyle='#2e4238'; g.textAlign='center';
    for(let mode=0;mode<=3;mode++){
      const actor=mode&&!bodies(slot,true).includes(v.actor)?'juvenile':v.actor;
      const span=slot==='weapon'?(mode?180:1050):slot==='cape'?(mode?182:820):slot==='shield'?(mode?126:560):(mode?88:342);
      for(let at=0;at<length({...v,mode});at++){
        const q={...v,mode,at,actor}, x=at*size,y=row*mode, m=base(q);
        if(!m){
          g.fillText(labels[mode]+'看不到'+slotNames[slot],size*.5,y+size);
          break;
        }
        for(const bare of [true,false]){
          const pic=paint(q,delta(q),false,bare);
          const left=slot==='cape'&&(!mode||mode===2)?.7:.5;
          g.drawImage(pic,m.x-span*left,m.y-span*.46,span,span,x,y+(bare?0:size),size,size);
          pic.width=0;
        }
        g.fillText((actor!==v.actor?'少年龍 ':'')+labels[mode]+' · '+title(q),x+size/2,y+row-10);
      }
    }
    const filename=v.id+'-'+v.actor+'-'+slot+'.png';
    c.toBlob(b=>{if(b)save(b,filename);});
  };
  get('proof').onclick=()=>{
    stop();
    const n=length(v),w=v.mode?224:360,h=v.mode?256:336;
    const c=canvas(n*w,h),g=c.getContext('2d')!;
    g.fillStyle='#efe3cb';g.fillRect(0,0,c.width,h);
    for(let at=0;at<n;at++){
      const q={...v,at},pic=paint(q,delta(q));
      g.drawImage(pic,at*w,0,w,w*pic.height/pic.width);pic.width=0;
      g.textAlign='center';g.fillStyle='#2e4238';g.font='16px system-ui';
      g.fillText(parts[q.id]!.name+' · '+title(q),w*(at+.5),h-10);
    }
    const filename=v.id+'-'+v.actor+'-'+v.mode+'.png';
    c.toBlob(b=>{if(b)save(b,filename);});
  };
  get('auditPins').onclick=()=>{
    stop();prior=false;draw();
    const slot=parts[v.id]!.slot,bad:string[]=[];
    let total=0;
    for(let mode=0;mode<=3;mode++)for(const actor of bodies(slot,!!mode)){
      for(let at=0;at<length({...v,mode});at++){
        const q={...v,mode,actor,at};
        if(!base(q))continue;
        const c=paint(q,delta(q),true),g=c.getContext('2d')!;
        const data=g.getImageData(0,0,c.width,c.height).data;
        const box=bounds(actor);
        let visible=false,edge=false;
        for(let i=3;i<data.length;i+=4)if(data[i]!>96){
          const x=(i>>2)%c.width,y=Math.floor((i>>2)/c.width);
          visible=true;
          if(x===0||y===0||x===c.width-1||y===c.height-1||
             (mode&&at&&(x<box.left||x>=box.left+box.w||y<box.top||y>=box.top+box.h))){edge=true;break;}
        }
        if(!visible||edge)bad.push(names[actor]!+labels[mode]!+title(q));
        c.width=0;total++;
      }
    }
    note('已檢查 '+total+' 格。'+(bad.length?bad.length+' 格可能被裁切或缺圖，請查看 '+bad.slice(0,3).join('、'):'都有顯示，請再目視確認握點和遮擋。'));
  };
}
