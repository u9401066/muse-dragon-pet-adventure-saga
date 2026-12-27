/** 在六個獨立小場景檢查尋路、手動碰撞與透明區。正式城區擺設後仍須重跑全圖測試。 */
import { strict as assert } from 'node:assert';
import { routeTo, step, TILE } from '../../../src/engine/map.ts';
import type { Zone } from '../../../src/content/schema.ts';
import { dimensions } from '../../../scripts/webp.ts';
import { landmark } from '../../map/streets/landmark/sheet.ts';

const manifest=await Bun.file('assets/MANIFEST.md').text();
let total=0, pixels=0, walks=0;
const ids=new Set<string>();
for (const item of landmark) {
  const {id,tiles:[w,h],lane,windows}=item;
  const file='assets/map/streets/landmark/'+id+'.webp';
  const bytes=await Bun.file(file).bytes(), [width,height]=dimensions(Buffer.from(bytes))!;
  const sha=new Bun.CryptoHasher('sha256').update(bytes).digest('hex');
  assert(manifest.split('\n').some(line=>line.includes(file.slice(7))&&line.includes(sha)&&line.includes(String(bytes.length))),id);
  assert(!ids.has(id)); ids.add(id);
  total+=bytes.length; pixels+=width*height;
  assert.equal(w*TILE,width*item.scale);
  const {stdout:alpha,exitCode}=Bun.spawnSync(['magick','-limit','thread','1',file,'-alpha','extract','-depth','8','gray:-']);
  assert.equal(exitCode,0);assert.equal(alpha.length,width*height,id);
  assert(alpha.includes(0)&&alpha.includes(255)&&alpha.subarray(-width*3).some(v=>v>180),id);
  const at=(x:number,y:number)=>alpha[y*width+x]??0;
  for(const [x,y] of windows) assert(at(width/2+x*2,height-2*y)>180,id+' 的窗光落在外面');
  if('door' in item) assert.equal((item.door[1]-item.door[0])*item.scale,61);
  if(id==='quay-wall')for(const x of [0,width-1]){
    for(let y=14;y<height-4;y++)assert(at(x,y)>128,'岸壁邊緣破口 '+x+','+y);
  }
  const lanes=new Set<number>(lane);
  const row=Array.from({length:w},(_,i)=>lanes.has(i)?'=':'H').join('');
  const rows=['='.repeat(w),...Array(h).fill(row),'='.repeat(w)];
  const zone={rows,objects:[]} as unknown as Zone;
  if(!lane.length) assert.equal(routeTo(zone,TILE/2,TILE/2,[[0,h+1]]).length,0);
  for(const col of lane) {
    const x="aim" in item ? item.aim[col===3?0:1] : (col+.5)*TILE;
    for(const d of [-1,1]){
      const start=d===1?0:h+1, end=d===1?h+1:0;
      const path=routeTo(zone,x,(start+.5)*TILE,[[col,end]]);
      assert.equal(path.length,h+2,id);
      for(let y=(start+.5)*TILE;y!==(end+.5)*TILE;y+=d)
        assert.equal(step(zone,x,y,0,d).y,y+d,id);
      walks++;
    }
    // 城門最下方至少讓一名騎士從兩條通道各自穿過，含腳下半寬。
    if(id==='great-gate')for(let y=height-110;y<height;y++)
      for(let dx=-22;dx<=22;dx++)assert(at(x*2+dx,y)<64,'石牆擋住門洞');
  }
}
assert.equal(ids.size,6);
console.log('地標',ids.size,'張，雙向走通',walks,'條，檔案',total,'位元組，展開 RGBA',pixels*4,'位元組');
