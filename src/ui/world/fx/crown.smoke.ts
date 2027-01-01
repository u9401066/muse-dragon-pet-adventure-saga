import { afterEach, expect, test } from 'bun:test';
import type Phaser from 'phaser';
import { NearField } from './landscape.ts';
import { bindCrown, CROWN, crownDepth, crownNodes, projectCrown } from './crown.ts';
import { rich, setRich } from './level.ts';

const initial = rich();
afterEach(() => { setRich(initial); });

test('長明城東樟樹晚於孩子載入時，同排仍畫在身後，往北走一步才進入遮擋範圍', () => {
  const y = 798.18 * 48;
  expect(crownDepth(y)).toBeLessThan(y);
  expect(crownDepth(y)).toBeGreaterThan(y - 1);
});

const tree = (p = .96) => ({
  x:80, y:811, depth:805, displayWidth:84, displayHeight:104, originY:p, frame:{ trimmed:false },
  texture:{ key:'town-camphor~bare-tree-1-7' }, customRenderNodes:{},
}) as unknown as Phaser.GameObjects.Image;
const view = (centerX: number, zoom = 2) => ({
  zoom, rotation:0, worldView:{ width:390, centerX, x:centerX-195, right:centerX+195, y:389, bottom:1233, centerY:811 },
}) as unknown as Phaser.Cameras.Scene2D.Camera;
const corners = () => new Float32Array([0,0,0,200,150,200,150,0]);

test('石磨鎮樟樹在鏡頭左右移動與折返時樹根保持原地，左右翻面及顯示倍率不影響結果', () => {
  setRich('full');
  for (const p of [.85,.96,.97,1]) for (const zoom of [1,1.5,2]) {
    const img = tree(p);
    for (const flipX of [false,true]) {
      img.flipX = flipX;
      for (const x of [0,80,195,275,400,195]) {
        const q = corners();
        projectCrown(q,img,view(x,zoom));
        expect(Math.abs(q[0]! / zoom)).toBeLessThanOrEqual(3.5);
        expect(Math.sign(q[0]!)).toEqual(Math.sign(80-x));
        expect((1-p)*q[0]! + p*q[2]!).toBeCloseTo(0,5);
        expect((1-p)*q[6]! + p*q[4]!).toBeCloseTo(150,4);
        expect([q[1],q[3],q[5],q[7]]).toEqual([0,200,200,0]);
      }
    }
    expect([img.x,img.y,img.depth,img.originY]).toEqual([80,811,805,p]);
  }
});

test('林間的高樹在南北折返時比幼樹有更深的視差，根部兩軸位置不變', () => {
  setRich('full');
  for (const sign of [1,-1]) {
    const camera = view(80-195*sign,1);
    Object.assign(camera.worldView,{height:844,centerY:811-422*sign});
    let x=0, y=0;
    for(const displayHeight of [104,200,560]){
      const img=Object.assign(tree(.96),{displayHeight});
      const q=corners();
      projectCrown(q,img,camera);
      expect(q[0]!*sign).toBeGreaterThan(x);
      expect(q[1]!*sign).toBeGreaterThan(y);
      x=q[0]!*sign; y=q[1]!*sign;
      expect(x).toBeLessThanOrEqual(8);
      expect(y).toBeLessThanOrEqual(4);
      expect(q[0]!*.04 + q[2]!*.96).toBeCloseTo(0,4);
      expect(q[1]!*.04 + q[3]!*.96).toBeCloseTo(192,4);
      expect(q[1]).toBe(q[7]);
      expect(q[3]).toBe(q[5]);
    }
  }
});

test('省電、直翻、裁切、錯位的根點維持原投影', () => {
  const q = corners();
  setRich('plain');
  projectCrown(q,tree(),view(195));
  expect(q).toEqual(corners());
  setRich('full');
  for (const params of [{flipY:true},{isCropped:true},{originY:.5},{displayHeight:44}]) {
    projectCrown(q,Object.assign(tree(),params),view(195));
    expect(q).toEqual(corners());
  }
});

test('僅為樹木掛上唯一的變換節點，保留其他物件或原本自訂的節點', () => {
  setRich('full');
  const log: string[] = [];
  const img = tree();
  img.setRenderNodeRole = (role,name) => {
    Object.assign(img.customRenderNodes,{[role]:name});
    log.push(String(name));
    return img;
  };
  for (const key of ['town-marble','town-fern','town-mill']) {
    img.texture.key = key;
    bindCrown(img, 'town');
  }
  expect(log).toHaveLength(0);
  img.texture.key = 'town-camphor~bare-tree-1-7';
  bindCrown(img, 'town');
  bindCrown(img, 'town');
  expect(log).toEqual([CROWN]);
});

test('延用 Phaser 的初始四角，只對主鏡頭套用一次，不累積漂移', () => {
  setRich('full');
  class FakeBase {
    quad = corners();
    run() { this.quad.set(corners()); }
  }
  const phaser = { Renderer:{ WebGL:{ RenderNodes:{ TransformerImage:FakeBase } } } } as unknown as typeof Phaser;
  const Node = crownNodes(phaser)[CROWN]!;
  const node = new Node({} as Phaser.Renderer.WebGL.RenderNodes.RenderNodeManager);
  const camera = view(195);
  const img = Object.assign(tree(),{scene:{cameras:{main:camera}}});
  const draw = (cam: Phaser.Cameras.Scene2D.Camera) => node.run({camera:cam} as Phaser.Renderer.WebGL.DrawingContext,
    img, {} as Phaser.Renderer.WebGL.RenderNodes.RenderNode);
  draw(camera);
  const first = node.quad.slice();
  expect(first[0]).toBeLessThan(-3);
  draw(camera);
  expect(node.quad).toEqual(first);
  draw(view(195));
  expect(node.quad).toEqual(corners());
});

test('原野與城鎮共用近景清單，只替樹冠掛節點，減少動態與省電不掛', () => {
  const camera = view(195);
  function sweep(site: 'town' | 'field' | undefined) {
    const log: string[] = [];
    const field = new NearField(camera.worldView,site);
    field.update(take => {
      for (const [key, isTree] of [['town-rain-tree~snow-tree-3-2',true],['land-banyan',true],
        ['town-home',false],['rock',false],['dragon',false],['foot',false]] as const) {
        const img = tree();
        img.texture.key = key;
        img.active = true;
        img.visible = true;
        img.setRenderNodeRole = () => { log.push(key); return img; };
        const original = img.x;
        img.x = 1200;
        take(img, isTree);
        img.x = original;
        take(img, isTree);
      }
    },16);
    return log;
  }
  setRich('full');
  expect(sweep('field')).toEqual(['town-rain-tree~snow-tree-3-2','land-banyan']);
  expect(sweep('town')).toEqual(['town-rain-tree~snow-tree-3-2']);
  expect(sweep(undefined)).toEqual([]);
  setRich('plain');
  expect(sweep('town')).toEqual([]);
  expect(sweep('field')).toEqual([]);
});
