import { ledgeIndex } from '../../../src/engine/landform/channel.ts';
import { channels, creekHalf, outletChannel } from '../../../src/engine/landform/streams.ts';
import { reachAt, streams } from '../../../src/engine/landform/river.ts';
import { HALF, SCALE, sample, type Realm } from '../../../src/engine/realm.ts';
import { spans } from './segments.ts';

type Block = ReturnType<typeof spans>[number];
type View = { x: number; y: number; right: number; bottom: number };
type Crest = {
  x: number; y: number; dx: number; dy: number; radius: number;
  run: number; rate: number; phase: number; foam: number;
};
export type PaintCurrent = (crest: Crest, x: number, y: number, light: number) => void;

const { hypot, min, sin, PI } = Math;

/** 浪花只在兩個河心點間順流移動，彎道不切過岸邊。白蝕邊界和橋面額外留白。 */
function sweep(world: Realm, block: Block, creek: boolean) {
  const { first, end, line } = block;
  const path = (creek ? channels : world.rivers).lines[line]!;
  const half = (creek ? creekHalf[line]! : HALF.river) * SCALE;
  const waves: Crest[] = [];
  for (let i=first; i<end; i++) {
    const [a,b] = path[i-1]!, [u,v] = path[i]!;
    const len = hypot(u-a,v-b);
    if (!len || (!creek && Math.abs(i-.5-(ledgeIndex[line]??-9))<1.5)) continue;
    const x = (a+u)/2, y = (b+v)/2;
    // 退讓距離涵蓋浪頭的橫移、浪寬和沿流向走的全程。
    const pad = len/2 + half/SCALE;
    if (world.fade(x-pad,y-pad)>0 || world.fade(x+pad,y-pad)>0 ||
        world.fade(x-pad,y+pad)>0 || world.fade(x+pad,y+pad)>0 ||
        world.verge(x,y,pad) < pad || world.bridges.some(q=>hypot(q.at[0]-x,q.at[1]-y)<pad+1.5) ||
        !world.isLand(x,y) || world.isLake(x,y)) continue;
    const dx = (u-a)/len, dy = (v-b)/len;
    const section = !creek ? reachAt(line,i-1) : line===outletChannel ? reachAt(4,i-1) : undefined;
    // 大河依斷面流速、縱坡調整。小溪以可見河寬估計，速度只作畫面提示。
    const speed = section?.speed ?? (half/20);
    const foam = section ? min(1,section.slope*72) : .5;
    const run = min(44, len*SCALE*.9);
    // 有碎石和沙洲時只在主槽起浪，浪尖不穿過兩岸或瀑布石階。
    const core=section && !creek ? min(half*.74, 13+section.width*.34) : half;
    for (let k=0;k<(creek ? 1 : 2);k++) {
      const seed = sample(i,line,k+9);
      const offset = core*(creek ? .42*(seed-.5) : (k ? 1 : -1)*(.07+.48*seed));
      const radius = core*(.12+.2*sample(i,line,k+14));
      waves.push({x:x*SCALE-dy*offset, y:y*SCALE+dx*offset, dx,dy,radius,run,
        rate:min(1.6,(8+speed*11+foam*6)/run),phase:sample(i,line,k+18),foam});
    }
  }
  return waves;
}

/** 沿用地磚的河段索引。只留近期看過的 12 組，不為每道細浪建立 Phaser 物件。 */
export class Current {
  private nearby = new Map<Block,Crest[]>();
  clear() { this.nearby.clear(); }
  draw(world: Realm, view: View, t: number, paint: PaintCurrent) {
    let budget = 56;
    for (const lines of [world.rivers,channels]) {
      const creek = lines===channels;
      for (const block of spans(lines,creek ? 21 : 22)) {
        if ((!creek && block.line>=streams.length) || block.right<view.x-60 || block.left>view.right+60 ||
            block.bottom<view.y-60 || block.top>view.bottom+60) continue;
        let marks = this.nearby.get(block);
        if (!marks) {
          marks = sweep(world,block,creek);
          if (this.nearby.size>=12) this.nearby.delete(this.nearby.keys().next().value!);
          this.nearby.set(block,marks);
        }
        for (const m of marks) {
          const p = (m.phase+t*m.rate)%1, d = (p-.5)*m.run;
          const x = m.x+m.dx*d, y = m.y+m.dy*d;
          if (x<view.x-22 || x>view.right+22 || y<view.y-22 || y>view.bottom+22) continue;
          const light = sin(PI*p);
          if (light<.08) continue;
          paint(m,x,y,light);
          if (--budget===0) return;
        }
      }
    }
  }
}
