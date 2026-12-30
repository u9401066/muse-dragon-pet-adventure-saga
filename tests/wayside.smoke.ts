import { readRoad } from '../src/ui/road/read.ts';
import { cleftPosts, cleftWalls } from '../src/ui/cleft-posts.ts';
import { junctionPosts } from '../src/ui/junction-posts.ts';
import { schoolPosts } from '../src/ui/school-posts.ts';
import { borderPosts, borderWildlife } from '../src/ui/border-posts.ts';
/** 大道旁的觀察牌：讀得到、不擋路、不和小站與故事搶位置（docs/world-map.md） */
import { expect, test } from 'bun:test';
import '../src/ui/packs-all.ts';
import { existsSync } from 'node:fs';
import { artPacks } from '../scripts/art-packs.ts';
import { nearestMark as nearestInteraction } from '../src/engine/road-interactions.ts';
import { cleftEnds } from '../src/engine/landform/school.ts';
import { rockFace } from '../src/engine/landform/relief.ts';
import { paceOf } from '../src/engine/realm.ts';
import { WAYSIDE } from '../src/ui/art-list.ts';
import { kingdom } from '../src/ui/content.ts';
import { realm, roadTraces, waysides } from '../src/ui/realm.ts';

const r = realm(), far = (a: readonly number[], b: readonly number[]) => Math.hypot(a[0]! - b[0]!, a[1]! - b[1]!);

test('十處各有圖，每區兩處，分別給兩種程度，並跟著那一區的圖包下載', () => {
  expect(new Set(waysides.map((w) => w.id)).size).toBe(10);
  const packs = artPacks();
  for (const q of kingdom.regions) {
    const here = waysides.filter((w) => w.region === q.id);
    expect(here.map((w) => w.grade).sort(), q.name).toEqual([3, 5]);
    expect(packs[`wayside-${q.id}`]).toHaveLength(2);
  }
  for (const w of waysides) expect(existsSync(WAYSIDE[w.id]!), w.id).toBe(true);
});
test('讀的位置在大道上，圖在路外的乾地，走到路上就搆得到', () => {
  for (const w of waysides) {
    expect(r.ground(...w.at), w.name).toBe('='); expect(paceOf(r.ground(...w.at))).toBeGreaterThan(0);
    const tall = (w.tall ?? 1.9) * 32 / 48, half = tall * 0.6;
    for (const dx of [-half, 0, half]) for (const dy of [0, -tall / 2, -tall]) {
      const x = w.art[0] + dx, y = w.art[1] + dy;
      expect(r.verge(x, y, 3), `${w.name} 壓到路`).toBeGreaterThan(0.05); expect(r.dryLand(x, y, 0.3), `${w.name} 泡在水裡`).toBe(true);
    }
    expect(far(w.at, w.art)).toBeLessThan(3.5);
  }
});
test('離城鎮、小站、路口故事與任務痕跡夠遠，畫面上只會出現一個按鈕，也不蓋住地名', () => {
  for (const w of waysides) {
    for (const s of r.stops) expect(far(w.at, s.at), `${w.name}與${s.name}`).toBeGreaterThan(9);
    for (const s of r.stations) expect(far(w.at, s.at), `${w.name}與${s.name}`).toBeGreaterThan(9);
    for (const s of r.spots) { expect(far(w.at, s.at), `${w.name}與${s.region}/${s.fork}`).toBeGreaterThan(5); expect(far(w.at, s.mouth)).toBeGreaterThan(4); }
    for (const t of roadTraces) expect(far(w.at, t.at), `${w.name}與${t.name}`).toBeGreaterThan(5);
  }
});
test('牌子上不寫臺灣的真實地名，留給手札小註', () => {
  for (const w of waysides) { expect(w.look + w.name).not.toMatch(/臺灣|玉山|高雄|茂林|嘉義|雲林|臺南|宜蘭|龜山|新竹|淡水/); expect(w.note).toMatch(/臺灣|玉山|宜蘭|南亞夜鷹/); }
});

import { visits } from '../assets/maps/ways070/visits.ts';
import { nearestMark } from '../assets/maps/ways070/near.ts';
import { bankSurvey } from '../src/ui/bank-survey.ts';
import { observations } from '../src/ui/nature/marks.ts';
import { lookedAt, pageAt, originalPages, past, pastPages, roadPages, vergePages } from '../src/ui/realm.ts';

test('68 處見聞共用地圖和手札的圖。蜂車與招潮蟹沿用原紀錄，沒有第二個按鈕', () => {
  const packs = artPacks();
  expect(visits).toHaveLength(68);
  expect(roadPages.length).toBe(pageAt.size);
  expect(originalPages.length).toBe(waysides.length + 66);
  expect(bankSurvey).toHaveLength(3);
  expect(pageAt.size).toBe(originalPages.length + observations.length + bankSurvey.length + borderPosts.length + borderWildlife.length + schoolPosts.length + cleftPosts.length + junctionPosts.length + vergePages.length);
  expect(borderPosts).toHaveLength(4);
  for (const post of borderWildlife) {
    expect(pageAt.get(post.id)).toBe(post);
    expect(packs.wildlife).toContain(post.url);
    expect(packs.land).not.toContain(post.url);
    expect(packs['visits-' + post.region]).not.toContain(post.url);
  }
  for (const post of [...borderPosts,...schoolPosts,...cleftPosts,...junctionPosts]) {
    expect(pageAt.get(post.id)).toBe(post);
    expect(packs['visits-' + post.region]).toContain(post.url);
  }
  for (const mark of bankSurvey) expect(pageAt.get(mark.id)).toBe(mark);
  for (const v of visits) {
    const w = readRoad(pageAt.get(v.id)!,true);
    expect(w.url).toBe(v.url);
    expect(w.action).toBe(v.action);
    expect(w.look.length).toBeGreaterThan(0);
    expect(packs['visits-' + v.region]).toContain(v.url);
  }
  for (const w of waysides) expect(pageAt.get(w.id)!.note).toBe(w.note);
});

test('見聞的正文不說臺灣；有小註的才說真名，而且查得到出處', () => {
  const noted = visits.filter(v => v.note);
  expect(noted.length).toBeGreaterThanOrEqual(18);
  for (const v of visits) {
    expect(v.action + v.look, v.id).not.toMatch(/臺灣|彰化|臺東|臺南|埔里|澎湖|大甲溪|濁水溪/);
    expect(v.look.length, v.id).toBeLessThanOrEqual(85);
    expect(!!v.note, v.id).toBe(!!v.source);
    expect(!!v.note, v.id).toBe(!!v.topic);
  }
});

test('在大道上與物件旁都能讀，支線腳下讓出按鈕，不擴大舊痕跡的互動距離', () => {
  const marks = visits.map(v => ({ ...v, view: { at: v.art } }));
  for (const v of visits) {
    expect(nearestMark(marks,...v.at)?.id).toBe(v.id);
    expect(nearestMark(marks,...v.art)?.id).toBe(v.id);
  }
  for (const s of r.spots) expect(nearestMark(marks,...s.at,s.at)).toBeUndefined();
  expect(nearestMark([{ at: [1,1] }], 1, 2.6)).toBeUndefined();
});

test('從路上撤下的十處：看過的人手札還翻得到，地圖上不再出現', () => {
  expect(past.map((w) => lookedAt(w.id)).sort()).toEqual(['which-way', 'side-by-side', 'last-dandelion', 'hat-tree', 'sparrow-pool', 'cold-ashes', 'sun-and-rain', 'cloth-stakes', 'three-leaf', 'empty-nest'].map((id) => `saw:way-${id}`).sort());
  for (const w of pastPages) { expect(pageAt.has(w.id), w.id).toBe(false); expect(existsSync(w.url), w.id).toBe(true); }
  expect(artPacks()['wayside-past']).toHaveLength(past.length);
});

import { waysideGround } from '../assets/maps/wayside/ground.ts';

test('路旁見聞依實體底緣落地，木牌用牌腳，已裁邊的新圖保留原比例', () => {
  // 768 × 640 舊圖，透明度至少一半且占實體寬度 15% 的最後一列。
  const bottom = new Map<string,number>([['turtle-lookout',536],['estuary-sketch',546],
    ['snow-marker',559],['amber-spring',577],['rain-gauge',563]] as const);
  let anchored = 0;
  for (const w of roadPages) {
    const m = waysideGround(w.id, w.tall);
    expect(m.tall, w.id).toBe(w.tall);
    const row = bottom.get(w.id);
    if (row) {
      anchored++;
      expect(m.foot * 640,w.id).toBeCloseTo(row, 4);
      expect(m.inset,w.id).toBeLessThanOrEqual(2);
      expect(m.shade,w.id).toBeWithin(.60,.70);
    } else {
      expect(m.foot,w.id).toBe(w.tall === null ? .97 : .94);
      expect(m.flatten,w.id).toBe(false);
    }
  }
  expect(anchored).toBe(bottom.size);
});

test('草裡的木樁從舊河原大道讀得到，圖不壓路口故事，也不碰任務痕跡',()=>{
  const bird = pageAt.get('border-heron')!;
  const marks = [...roadPages.map(w=>({...w,view:{at:w.art}})),...roadTraces];
  expect(r.ground(...bird.at)).toBe('=');
  expect(r.dryLand(...bird.art,.6)).toBeTrue();
  expect(r.verge(...bird.art)).toBeGreaterThan(1);
  for(const p of [bird.at,bird.art]) {
    expect(nearestMark(marks,...p)?.id).toBe(bird.id);
    for(const s of r.spots) {
      expect(far(p,s.at)).toBeGreaterThan(5);
      expect(far(p,s.mouth)).toBeGreaterThan(4);
    }
    for(const trace of roadTraces) expect(far(p,trace.at)).toBeGreaterThan(5);
  }
});

import { SCALE } from '../src/engine/realm.ts';
import { paddy, sluiceAt } from '../src/ui/world/field-corner.ts';

test('百塘水門對準支渠，岔路圖、稻田與溝岸都留在路肩外',()=>{
  expect(pageAt.get('pond-board')!.art).toEqual([...sluiceAt]);
  for(const p of junctionPosts){
    expect(r.verge(...p.at)).toBeLessThan(0);
    expect(r.verge(...p.art)).toBeGreaterThan(1);
  }
  for(let x=-66;x<150;x+=7)for(let y=-20;y<=paddy.ry+78;y+=7){
    const u=sluiceAt[0]+x/SCALE,v=sluiceAt[1]+y/SCALE;
    expect(r.verge(u,v)).toBeGreaterThan(0);
    expect(r.dryLand(u,v)).toBeTrue();
  }
});

test('瘦羊縫兩口對準岩臺，四處見聞可沿地表靠近，手札的岩壁圖另包取用',()=>{
  const packs=artPacks();
  const walls=packs['visits-cleft-walls']!;
  const marks=roadPages.map(p=>({id:p.id,at:p.at,view:{at:p.art},reach:p.reach}));
  expect(walls).toHaveLength(2);
  expect(cleftPosts.filter(p=>cleftWalls[p.id]).map(p=>p.art)).toEqual(cleftEnds.map(p=>[...p]));
  for(const post of cleftPosts){
    const close=cleftWalls[post.id];
    if(close){
      expect(walls).toContain(close);
      expect(packs['visits-cleft']).not.toContain(close);
    }
    // 從提示點到圖的落腳處都走得到，且沿途不會有互動斷點。
    const [a,b]=post.at,[u,v]=post.art;
    expect(far(post.at,post.art)).toBeLessThan((post.reach??1.5)+1.5);
    for(let n=0;n<=24;n++){
      const x=a+(u-a)*n/24,y=b+(v-b)*n/24;
      expect(nearestInteraction(marks,x,y)?.id).toBe(post.id);
      expect(rockFace(x,y)).toBeLessThan(.5);
      expect(paceOf(r.ground(x,y))).toBeGreaterThan(0);
    }
  }
});

import { BOARD, BOARD_ASPECT } from '../assets/maps/wayside/board.ts';
import { PER_METER } from '../assets/map/scale.ts';
import { travelMarks } from '../src/ui/realm.ts';

test('三燈港陸路遠離海水的潮池與鹽田只展示圖解，連牌框都不占車道', () => {
  const marks = travelMarks(r, [], () => '');
  for (const id of ['roadside-38', 'roadside-61']) {
    const page = pageAt.get(id)!, view = marks.find(m => m.id === id)?.view;
    expect(view?.tall, id).toBeNull();
    expect(page.look).toContain('木牌');
    expect(view?.url).toBe(page.url);
    expect(nearestMark(marks,...page.at)?.id).toBe(id);
    const [x,y] = view!.at, h = BOARD * PER_METER / SCALE, foot = waysideGround(id,null).foot;
    for (let i=0; i<=12; i++) for (let j=0; j<=12; j++) {
      const u = x + (i/12-.5)*h*BOARD_ASPECT, v = y + (j/12-foot)*h;
      expect(r.dryGround(u,v,.1),id).toBeTrue();
      expect(r.verge(u,v,3),id).toBeGreaterThan(.18);
    }
  }
});
