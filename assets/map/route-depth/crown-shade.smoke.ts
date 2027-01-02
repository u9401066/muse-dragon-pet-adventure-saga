import { expect, test } from 'bun:test';
import { daylight } from '../daylight/sun.ts';
import { crownShade } from './crown-shade.ts';
import { inspect } from '../../ref/resolution083/wild/survey.ts';
import { SceneryPassage } from '../../maps/turns/passage.ts';
import { TILE } from '../../../src/ui/world/land.ts';
import { PER_METER } from '../scale.ts';

test('低角度的光也要接到巨木根心，針葉樹旁保留更多地面', () => {
  for(const hour of [7,12,17]){
    const sky=daylight(hour);
    const fir=crownShade(0,0,70,215,.5,sky);
    expect(fir.width).toBeLessThan(crownShade(0,0,173,215,.5,sky).width);
    for(const anchor of [.28,.5,.8]){
      const s=crownShade(0,0,530,780,anchor,sky);
      expect(s.width).toBeLessThanOrEqual(448);
      expect(Math.hypot(2*s.x/s.width,2*s.y/s.height)).toBeLessThan(.9);
      expect(s.y).toBeGreaterThan(0);
    }
  }
});

test('正午梯田邊的榕樹只投下接近冠幅的淡影，林隙留給草色', () => {
  for(const h of [120,148,181]){
    const w=h*624/542;
    const s=crownShade(0,0,w,h,.5,daylight(12));
    expect(s.width).toBeLessThanOrEqual(w);
    expect(s.alpha).toBeLessThan(.30);
  }
});

test('樹影跟著日頭轉，正午對齊偏心樹冠，入夜收起', () => {
  const cast = (hour:number, origin=.5) => crownShade(70,90,220,300,origin,daylight(hour));
  expect(cast(7).x).toBeLessThan(cast(12).x);
  expect(cast(17).x).toBeGreaterThan(cast(12).x);
  expect(cast(12,.66).x).toBeLessThan(70);
  expect(cast(12).alpha).toBeGreaterThan(0);
  expect(cast(23).alpha).toBe(0);
});

test('車轍岔口兩根樹幹在路肩與互動範圍外，舊存檔能離開，收圖即放行', () => {
  const { world, fixtures, marks } = inspect();
  const field = new SceneryPassage(TILE,world,marks);
  const trees=fixtures.filter(f=>f.trunk!==undefined);
  expect(trees).toHaveLength(2);
  for(const tree of trees) {
    const {x,y}=tree;
    const leave=field.standing({key:'camphor',x,y,w:tree.width!,h:tree.way!.tall!*PER_METER,flip:false},fixtures.filter(f=>f!==tree));
    expect(leave).toBeDefined();
    const start={x:x-27,y}, goal={x:x+27,y};
    expect(field.avoid(start,goal,()=>true)).not.toEqual(goal);
    expect(field.avoid({x,y},goal,()=>true)).toEqual(goal);
    leave!();
    expect(field.avoid(start,goal,()=>true)).toEqual(goal);
  }
});
