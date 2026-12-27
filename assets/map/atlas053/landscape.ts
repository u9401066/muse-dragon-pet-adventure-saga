/** 王國製圖專用，執行時只載入製好的一張圖。座標同 kingdom.json。 */
import { crc32, deflateSync } from 'node:zlib';

function chunk(tag: string, buf: Buffer) {
  const data = Buffer.concat([Buffer.from(tag), buf]);
  const len = Buffer.alloc(4), sum = Buffer.alloc(4);
  len.writeUInt32BE(buf.length);
  sum.writeUInt32BE(crc32(data));
  return Buffer.concat([len, data, sum]);
}

const clamp = (a: number) => Math.max(0, Math.min(1, a));
const mix = (a: number, b: number, f: number) => a + (b - a) * f;
const smooth = (x: number) => x*x*(3-2*x);
function hash(i: number, j: number) {
  let u = Math.imul(i, 255533) ^ Math.imul(j, 459743) ^ 20261227;
  u = Math.imul(u ^ u >>> 15, 0x7feb352d);
  u = Math.imul(u ^ u >>> 14, 0x846ca68b);
  return (u >>> 0) / 2147483648 - 1;
}
function noise(x: number, y: number) {
  const i = Math.floor(x), j = Math.floor(y), u = smooth(x-i), v = smooth(y-j);
  return mix(mix(hash(i,j),hash(i+1,j),u), mix(hash(i,j+1),hash(i+1,j+1),u), v);
}

// 逐階改變稜線方向，讓主脊分出小支稜。陰影往東南落，和圖章同向。
function ridges(x: number, y: number) {
  let h=0, amp=1;
  for (let i=0; i<6; i++) {
    const a = 1-Math.abs(noise(x,y));
    h += a*a*amp;
    const nx = x*1.54 - y*1.36;
    y = x*1.36 + y*1.54 + 7;
    x = nx + 13;
    amp *= .47;
  }
  return h;
}

function relief() {
  const W=1800, H=2520, stride=1+W*3;
  const header=Buffer.alloc(13);
  header.writeUInt32BE(W); header.writeUInt32BE(H,4);
  header[8]=8; header[9]=2;
  const out=Buffer.alloc(stride*H), z=new Float32Array(W*H);
  for (let j=0; j<H; j++) for (let i=0; i<W; i++) {
    const x=i/1.5, y=j/1.5;
    const a=x + 26*noise(x/92, y/105), b=y + 18*noise(y/117, x/64);
    z[j*W+i]=ridges((a-.22*b)/58, (a*.22+b)/76);
  }
  for (let j=0; j<H; j++) for (let i=0; i<W; i++) {
    const x=i/1.5, y=j/1.5, k=j*W+i;
    const n=noise(x/72,y/85)*.27+noise(x/35,y/34)*.13+noise(x/13,y/12)*.08;
    const patch=(cx:number,cy:number,w:number,h:number)=>smooth(clamp(1.31+n-((x-cx)/w)**2-((y-cy)/h)**2));
    const forest=patch(246,776,254,277), mountain=patch(540,330,420,288);
    const coast=patch(351,1219,190,122), highland=patch(978,495,218,212);
    const desert=patch(1009,1173,213,245), dry=patch(785,837,168,200);
    const hills=patch(430,1140,188,170)+patch(479,624,199,130);
    const rough=.24 + .8*mountain + .28*forest + .65*highland + .51*desert + .32*hills;
    const delta=clamp(.5+((z[k+W+1]??0)-(z[k-W-1]??0))*2.5)-.5;
    const light=rough*(delta*89+(z[k]!-1)*24)+n*31+hash(i,j)*4;
    let r=189, g=177, b=109;
    function wash(a:number,red:number,green:number,blue:number) {
      r=mix(r,red,a); g=mix(g,green,a); b=mix(b,blue,a);
    }
    wash(dry,202,173,107);
    wash(coast*.7,122,160,133);
    wash(forest,71,112,72);
    wash(mountain,124,132,111);
    wash(highland,168,157,111);
    wash(desert,188,129,80);
    const o=j*stride+1+i*3;
    out[o]=Math.round(clamp((r+light)/255)*255);
    out[o+1]=Math.round(clamp((g+light)/255)*255);
    out[o+2]=Math.round(clamp((b+.87*light)/255)*255);
  }
  const png=Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]), chunk('IHDR',header),chunk('IDAT',deflateSync(out)),chunk('IEND',Buffer.alloc(0))]);
  return '<image width="1200" height="1680" opacity=".73" href="data:image/png;base64,'+png.toString('base64')+'"/>';
}

// 坡腳的樹帶與田邊防風林，遮住部分田埂，枝葉沿稜線散開。
function scrub(x:number,y:number,n:number,scale:number) {
  let s='';
  for(let i=0; i<n; i++){
    const a=x+hash(i,x)*4*scale, b=y+hash(i,y)*2.5*scale;
    const r=scale*(1.7+.77*hash(i,x+y));
    s+='<ellipse fill="#4c4125" opacity=".47" cx="'+(a+1.5)+'" cy="'+(b+.9)+'" rx="'+1.5*r+'" ry="'+r*.75+'"/>';
    s+='<circle fill="'+(i%2?'#65753c':'#55612f')+'" cx="'+a+'" cy="'+b+'" r="'+r+'"/>';
    s+='<circle fill="#b3b761" opacity=".76" cx="'+(a-r*.36)+'" cy="'+(b-r*.42)+'" r="'+r*.57+'"/>';
  }
  return s;
}

// 隨坡度起伏的茶畦、灌水梯田，以及風切高原的金針花。
function slopes(x:number, y:number, width:number, tilt:number, crop:'tea'|'rice'|'lily') {
  let s='';
  const colors={tea:['#657136','#425a2c','#afaf51'],rice:['#a1bca4','#748b5e','#d6e2ba'],lily:['#b7752d','#8f5126','#f5bf42']}[crop];
  const rows=crop==='tea'?11:8;
  for (let i=0; i<rows; i++) {
    const t=i/rows;
    const w=width*(.62+Math.sin(t*2.2)*.4+.05*hash(i,x));
    const shift=width*(-.41-.07*t+.04*Math.sin(i*.8)+hash(i,x)*.034);
    const bow=width*(.12+.06*t);
    const path='M'+shift+' '+i*3.5+'q'+w*.22+' '+bow+' '+w*.52+' '+bow*.34+'t'+w*.48+' '+bow*.28;
    s+='<path d="'+path+'" stroke="'+colors[1]+'" stroke-width="4.6"/>';
    s+='<path d="'+path+'" stroke="'+colors[0]+'" stroke-width="3.2" transform="translate(0 -1)"/>';
    s+='<path d="'+path+'" stroke="'+colors[2]+'" stroke-width=".94" transform="translate(0 -2)" '+(crop==='rice'?'':'stroke-dasharray="1.7 1.3 .8 1.1"')+'/>';
  }
  s+=scrub(-width*.39,2,6,1.22)+scrub(width*.37,rows*3.5+3,7,.94)+scrub(-width*.43,rows*3.5+2,4,1.08);
  return '<g fill="none" opacity=".61" transform="translate('+x+' '+y+') rotate('+tilt+')">'+s+'</g>';
}

// 河谷的田埂、濕地邊的鹽田、舊河原的埤塘。相鄰地塊共邊，田埂保持比支路細。
function fields(x:number,y:number,angle:number,scale:number,mode:'paddy'|'pond'|'salt') {
  const colors={paddy:['#ceb253','#889a4b','#d9be6b','#aaa446','#76893e','#9dac78'],pond:['#7b9e91','#8cafa0','#b8bb8b','#5e9086','#ccaa56','#c1b47b'],salt:['#d6c6a0','#e8d8b4','#94b2a0','#b0c4ad','#f2deb3','#99b2a7']}[mode];
  let seed=x*y;
  function rand(){ seed= Math.imul(1664525,seed)+1013904223|0; return (seed>>>0)/4294967296; }
  const vert=(i:number,j:number)=>[i*16+j*5+hash(i+x,j)*3,j*9+hash(i,j+y)*1.7] as const;
  let s='', fringe='';
  for (let j=-3;j<=3;j++) for (let i=-3;i<=2;i++){
    if (Math.hypot(i+.5,j*.8)+rand()*.93>3.21) continue;
    const a=vert(i,j), b=vert(i+1,j), c=vert(i+1,j+1), d=vert(i,j+1);
    const p=Math.floor(rand()*colors.length), color=colors[p];
    if (hash(i+4*x,j+7*y)>.48) fringe+=scrub(Math.floor(a[0]),Math.floor(a[1]),4,mode==='salt'?.72:.96);
    const water=mode!=='paddy' && p!==4;
    s+='<path d="M'+[a,b,c,d].join(' ')+'Z" fill="'+color+'" stroke="#604e32" stroke-width=".56"/>';
    s+='<path d="M'+a+'L'+b+'" transform="translate(0 .5)" stroke="#ffedb0" stroke-width=".63"/>';
    if(water) {
      s+='<path d="M'+a+'m4 3h5m-2 2h7" stroke="#f9f4d7" opacity=".8" stroke-width=".53"/>';
    } else {
      for (const u of [.22,.43,.64,.85]) {
        s+='<path d="M'+mix(a[0],d[0],u)+' '+mix(a[1],d[1],u)+'L'+mix(b[0],c[0],u)+' '+mix(b[1],c[1],u)+'" stroke="#f4d95c" opacity=".59" stroke-width=".66"/>';
      }
    }
  }
  return '<g transform="translate('+x+' '+y+') rotate('+angle+') scale('+scale+')" opacity=".7">'+s+fringe+'</g>';
}

export function landscape():string {
  const s:string[]=[];
  s.push(slopes(530,564,85,-12,'rice'),slopes(575,586,54,6,'rice'),slopes(479,598,72,-7,'tea'));
  s.push(slopes(943,571,80,-11,'lily'),slopes(960,602,52,14,'lily'),slopes(728,554,90,-19,'tea'));
  s.push(fields(623,706,-12,.97,'paddy'),fields(525,695,8,.74,'paddy'),fields(630,879,14,.86,'paddy'));
  s.push(fields(740,891,-19,.84,'paddy'),fields(821,896,8,.92,'pond'),fields(901,924,-18,.73,'pond'));
  s.push(fields(529,993,-12,1.15,'paddy'),fields(702,1024,8,1.04,'paddy'),fields(759,977,15,.54,'paddy'));
  s.push(fields(461,1173,-19,.89,'salt'),fields(416,1214,-9,.72,'salt'),fields(259,1166,19,.86,'pond'));
  return relief()+s.join('').replace(/-?\d+\.\d{4,}/g,match=>Number(match).toFixed(2));
}
