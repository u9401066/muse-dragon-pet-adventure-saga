import { boughs, front, stems, tops, urls } from '../../../assets/maps/banyan/sheet.ts';
import { positions, stock } from './banyan-stock.ts';

const W=624,H=542;
type Site = {x:number;y:number;w:number;h:number;flip:boolean};
type Piece = {file:string;x:number;y:number;w:number;h:number};
export type Banyan = ReturnType<typeof banyanAt>;

// 勘過的路口共用一個樹號。野外以同一個座標取樣，載入次序、鏡頭與季節不參與。
export function banyanAt(g:Site) {
  const key=Math.round(g.y)*100000+Math.round(g.x);
  let n=Math.imul(key^(key>>>16),0x7feb352d);
  n=Math.imul(n^(n>>>15),0x846ca68b);
  const index=positions.get(key) ?? ((n^(n>>>16))>>>0)%stock.length;
  const [s,t,l,r,f]=stock[index]!;
  const parts:Piece[]=[stems[s]!,boughs[l]!,boughs[r]!,tops[t]!,front[f]!];
  const [span,cx,bottom]=stems[s]!.root;
  // 不擴大勘地範圍。x 是畫布中心，翻轉後的根心仍然是通行模組使用的 g.x。
  const k=Math.min(g.w/(W+2*Math.abs(cx-W/2)),g.h/H,.5);
  const w=W*k,h=H*k,x=g.x-(cx-W/2)*(g.flip?-1:1)*k;
  const scale=k<=.25 ? .5 : k<=.375 ? .75 : 1;
  const width=Math.round(W*scale),height=Math.round(H*scale);
  return {id:'land-banyan-'+index+'-'+width,index,parts,x,w,h,width,height,
    foot:bottom/H,root:[span/W,cx/W,bottom/H] as const};
}

type Source = {part:Piece; users:number; state:'waiting'|'loading'|'ready'|'failed'; image?:HTMLImageElement};
type Job = {sources:Source[]; ready:()=>void};

/** 按鏡頭附近實際樹位借圖，五件到齊才合成。分件不掛 Phaser，只上傳合成結果。
 * 載入中的分件跨磚共用。卸磚時取消合成，最後一磚離開就放掉原件。 */
export class Banyans {
  private readonly sources=new Map<string,Source>();
  private readonly jobs=new Set<Job>();
  private readonly active=new Map<string,{users:number}>();
  private pending=0;
  private activeBytes=0;
  private failed=0;

  constructor(private readonly load:(url:string)=>Promise<HTMLImageElement>,
    private readonly limit=20*1024*1024) {}

  /** 換季時同一棵樹會先借新磚再還舊磚，兩磚共用的畫布只算一次。
   * 離場後的折返緩衝另走 Country 共用的 MapTextures。 */
  reserve(tree:Banyan) {
    const bytes=tree.width*tree.height*4;
    let item=this.active.get(tree.id);
    if(!item){
      if(this.activeBytes+bytes>this.limit)return;
      this.active.set(tree.id,item={users:0});
      this.activeBytes+=bytes;
    }
    item.users++;
    let held=true;
    return ()=>{
      if(!held)return;
      held=false;
      if(this.active.get(tree.id)===item && --item.users===0){
        this.active.delete(tree.id);
        this.activeBytes-=bytes;
      }
    };
  }

  wait(tree:Banyan, ready:(draw:()=>HTMLCanvasElement|null)=>void) {
    const sources=tree.parts.map(part=>{
      let src=this.sources.get(part.file);
      if(!src)this.sources.set(part.file,src={part,users:0,state:'waiting'});
      src.users++;
      return src;
    });
    const job={sources,ready:()=>ready(()=>this.draw(tree,sources))};
    this.jobs.add(job);
    this.pump();
    let held=true;
    return ()=>{
      if(!held)return;
      held=false;
      this.jobs.delete(job);
      for(const s of sources)if(!--s.users && s.state!=='loading')this.sources.delete(s.part.file);
    };
  }

  private pump() {
    if(this.pending>=3)return;
    for(const s of this.sources.values()){
      if(s.state!=='waiting')continue;
      s.state='loading';
      this.pending++;
      void this.load(urls[s.part.file]!).then(image=>{
        if(image.naturalWidth!==s.part.w || image.naturalHeight!==s.part.h)throw Error('榕樹分件尺寸有誤');
        s.image=image;
        s.state='ready';
      }).catch(()=>{s.state='failed';this.failed++;}).finally(()=>{
        this.pending--;
        if(!s.users)this.sources.delete(s.part.file);
        this.pump();
      });
      if(this.pending>=3)break;
    }
  }

  private draw(tree:Banyan,sources:Source[]) {
    const canvas=document.createElement('canvas');
    canvas.width=tree.width;
    canvas.height=tree.height;
    const ctx=canvas.getContext('2d');
    if(!ctx)return null;
    ctx.scale(tree.width/W,tree.height/H);
    ctx.imageSmoothingQuality='high';
    for(const [i,{part:p,image}] of sources.entries()){
      // 第三件是反向的右側枝。外層整株翻面仍交給立牌。
      if(i===2){ctx.save();ctx.translate(W,0);ctx.scale(-1,1);}
      ctx.drawImage(image!,p.x,p.y,p.w,p.h);
      if(i===2)ctx.restore();
    }
    return canvas;
  }

  /** 同一幀只換一棵。失敗的樹維持原來的完整立牌，離區再回來才重試。 */
  step() {
    for(const job of this.jobs){
      if(job.sources.some(s=>s.state==='failed')){this.jobs.delete(job);continue;}
      if(!job.sources.every(s=>s.state==='ready'))continue;
      this.jobs.delete(job);
      job.ready();
      break;
    }
  }

  snapshot() {
    let rawRGBA=0;
    for(const s of this.sources.values())if(s.image)rawRGBA+=s.part.w*s.part.h*4;
    return {rawRGBA,activeRGBA:this.activeBytes,trees:this.active.size,parts:this.sources.size,waiting:this.jobs.size,
      pending:this.pending,failed:this.failed};
  }

  clear() {
    this.jobs.clear();
    this.sources.clear();
    this.active.clear();
    this.activeBytes=0;
  }
}
