import { afterEach, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { dimensions } from '../../../scripts/webp.ts';
import { giveBack, lend } from '../../../tests/kit/borrow.ts';
import { isBlocked, TILE } from '../../../src/engine/map.ts';
import { kindOf } from '../../../src/engine/streets.ts';
import { zoneById } from '../../../src/ui/content.ts';
import { bakeAhead, raise } from '../../../src/ui/world/backdrop.ts';
import { Props, SHEETS } from '../../../src/ui/world/props.ts';
import { townKey } from '../millstone/scenery.ts';
import { cleared, streetKeys, streetOf } from './index.ts';
import { StreetBases, streetPicture } from './facades.ts';
import { scaledTree, streetRoot } from '../millstone/contact.ts';
import { outcrop } from '../horizon/terrain.ts';
import { city } from './city/sheet.ts';
import { ridge } from './ridge/sheet.ts';
import { figureScale, PER_METER, SHEET_SCALE } from '../scale.ts';
import { facadeSize } from '../ratio048/facades.ts';

afterEach(giveBack);

function paper() {
  const canvas = { width: 0, height: 0, strokes: [] as string[], getContext: () => brush };
  const pen = {
    canvas, globalCompositeOperation: 'source-over',
    createLinearGradient: () => ({ addColorStop() {} }),
    fillRect() { canvas.strokes.push(this.globalCompositeOperation); },
    getImageData: () => ({ data: new Uint8ClampedArray(canvas.width * canvas.height * 4) }),
  };
  const brush = new Proxy(pen, { get: (o, k) => Reflect.get(o, k) ?? (() => {}) });
  return canvas;
}

test('城北遠屋、臨街轉角和空屋復訪共用貼圖，保留腳點與翻面，田圃和路人不染色', () => {
  lend('document', { createElement: paper });
  const cases = new Set<string>();
  for (const id of ['millstone', 'three-lamps-harbor', 'everlight', 'seven-wells', 'greyford']) {
    const zone = { ...zoneById(id) }, { houses } = streetOf(id);
    if (id === 'greyford') zone.ground = 'snow';
    const images = new Map<string, HTMLCanvasElement>();
    const textures = {
      exists: (key: string) => images.has(key),
      get: (key: string) => ({ getSourceImage: () => images.get(key)! }),
      create(key: string, img: HTMLCanvasElement) { images.set(key, img); return { add() {} }; },
    } as unknown as Phaser.Textures.TextureManager;
    for (const name of streetKeys(id)) {
      const key = townKey(name, zone.ground === 'snow');
      const [width, height] = dimensions(readFileSync(SHEETS[key]!.url))!;
      const original = { width, height } as HTMLCanvasElement;
      const img = streetPicture(key, original) as HTMLCanvasElement;
      if (/field-|folk-|wall-/.test(key)) expect(img).toBe(original);
      if (/^street-(city|ridge)\/side-/.test(key)) {
        expect((img as unknown as ReturnType<typeof paper>).strokes).toEqual(['source-atop', 'source-atop']);
        expect([img.width, img.height]).toEqual([width, height]);
        cases.add('轉角');
      }
      images.set(key, img);
    }
    const props = new Props(textures);
    Array.from(bakeAhead({ textures }, zone, props));
    const before = images.size;
    const visit = () => {
      let count = 0;
      raise({ textures }, zone, props, (key, x, y, scale, foot, flat) => {
        const { art, at: [c,r], flip } = houses[count++]!;
        const { size: [w,d], tall } = kindOf(art);
        expect([x,y,flat]).toEqual([(c+w/2)*TILE,(r+d)*TILE,!tall]);
        expect(foot > 0 && foot <= 1 && scale > 0).toBeTrue();
        expect(key.endsWith('~haze')).toBe(y <= 0 && tall > 2);
        if (key.endsWith('~haze')) {
          const img = images.get(key)!, near = images.get(key.slice(0,-5))!;
          expect(img).not.toBe(near);
          expect([img.width,img.height]).toEqual([near.width,near.height]);
          expect((img as unknown as ReturnType<typeof paper>).strokes).toEqual(['source-atop']);
          cases.add(zone.ground === 'snow' ? '雪屋' : '遠屋');
        }
        return {
          setFlipX(on: boolean) { expect(on).toBe(!!flip); return this; },
          setDepth(z: number) { expect(z).toBe(tall ? y>8 ? y-8 : -3+y/1000 : -3.5); },
        } as unknown as Phaser.GameObjects.Image;
      });
      expect(count).toBe(houses.length);
      expect(images.size).toBe(before);
    };
    visit();
    visit();
  }
  expect(cases.size).toBe(3);
});

test('臨街門洞、簷影和石磨鎮民宅沿用同一把人物量尺', () => {
  lend('document', {createElement: paper});
  // 正面稿執行 magick 圖檔 -alpha extract -threshold 12% -format "%@" info:，只量實體高度。
  const child = 173 * figureScale('player'), guide = 205 * figureScale('sylvie');
  expect(child / PER_METER).toBeCloseTo(1.35, 2);
  expect(guide / PER_METER).toBeCloseTo(1.6, 2);
  let doors = 0, eaves = 0;
  for (const [group, houses] of [['city',city], ['ridge',ridge]] as const) for (const house of houses) {
    if (!('door' in house)) continue;
    const [width, height] = dimensions(readFileSync(house.url))!;
    const [lintel, sill] = house.door;
    expect(sill).toBeLessThanOrEqual(height);
    expect((sill-lintel)*house.scale).toBe(Math.round(1.9*PER_METER));
    expect((sill-lintel)*house.scale - guide).toBeGreaterThan(9);
    doors++;
    if (!house.id.startsWith('front-')) continue;
    const sheet = streetPicture('street-'+group+'/'+house.id, { width,height } as HTMLCanvasElement);
    expect((sheet as unknown as ReturnType<typeof paper>).strokes).toEqual(Array(3).fill('source-atop'));
    eaves++;
  }
  expect([doors,eaves]).toEqual([20,8]);
  const rose = SHEETS['town-rose']!;
  const [width,height] = dimensions(readFileSync(rose.url))!;
  const front = facadeSize('town-rose',rose,{width,height});
  expect(front.opening! + front.lift).toBe(Math.round(1.9*PER_METER));
});

test('磨坊南岸的樟樹保留根心，下幹在旅伴後面，換圖與走開後不殘留', () => {
  const town = cleared(zoneById('millstone')), plant = outcrop(town,1,16)!;
  expect(plant.id).toBe('camphor');
  const [width,height] = dimensions(readFileSync(SHEETS['town-camphor']!.url))!;
  const tree = scaledTree(town,plant,{width,height},'street'), scale = tree.width/width;
  const [, ,center,bottom] = streetRoot(plant.id);
  const root = (t: typeof tree) => [t.x + (center-.5)*t.width*(t.flip?-1:1), t.y + (bottom-.96)*height*t.width/width];
  expect(root(tree)[0]).toBeCloseTo(root(plant)[0]!, 6);
  expect(root(tree)[1]).toBeCloseTo(root(plant)[1]!, 6);
  // 扣掉透明邊的樟樹原圖高 569，磨坊高 665。水車的轉軸沿用原畫比例。
  const mill = 665 * (SHEETS['town-mill']!.scale ?? SHEET_SCALE);
  expect(569*scale/PER_METER).toBeCloseTo(3.97, 2);
  expect(mill/PER_METER).toBeCloseTo(5.20, 2);
  const parts = new Set<Piece>();
  class Piece {
    depth = 0; alpha = 0; cut = 0; frame = ''; x = 0; y = 0; flip = false;
    setPosition(x:number,y:number){this.x=x; this.y=y; return this;}
    setFlipX(flip:boolean){this.flip=flip;return this;}
    setCrop(_:number,y:number,w:number,h:number){this.cut=y;expect([w,y+h]).toEqual([width,height]);return this;}
    setAlpha(a:number){this.alpha=a;return this;}
    setTexture(name:string){this.frame=name;return this;}
    setDepth(d:number){this.depth=d;return this;}
    setScale(){return this;} setTint(){return this;} setOrigin(){return this;}
    destroy(){parts.delete(this);}
  }
  const img = { ...tree, width,height, originX:.5, originY:.96, scaleX:scale, scaleY:scale,
    depth:plant.y-6, displayHeight:height*scale, flipX:tree.flip, visible:true, alpha:.18,
    texture:{key:'town-camphor'},frame:'town-camphor',
    scene:{ add:{ image(){const p=new Piece(); parts.add(p); return p;} } },
  };
  const bases = new StreetBases();
  const draw = () => { bases.show(img as unknown as Phaser.GameObjects.Image,true); bases.finish(); };
  draw();
  expect(parts.size).toBeGreaterThan(0);
  const hidden = [...parts];
  let clear = 1-img.alpha;
  for (const p of parts) {
    expect([p.x,p.y,p.flip]).toEqual([tree.x,tree.y,tree.flip]);
    expect(p.cut).toBeGreaterThan(.65*height);
    expect(p.cut).toBeLessThan(.88*height);
    expect(p.depth).toBeLessThan(img.y-(img.originY*height-p.cut)*scale);
    clear *= 1-p.alpha;
  }
  expect(1-clear).toBeGreaterThan(.85);
  img.texture.key=img.frame='town-camphor-tree-1'; draw();
  expect([...parts]).toEqual(hidden);
  expect([...parts].every(p=>p.frame===img.texture.key)).toBeTrue();
  img.alpha=1; draw();
  expect(parts.size).toBe(0);

  // 同一批立牌換到街屋，屋簷仍在前、門牆留在旅伴身後。已有拱楣分層的南門不再重疊。
  const wall = { ...img, displayHeight:height*.25, scaleY:.25, alpha:.38, isCropped:false,
    texture:{key:'town-rose~entry'}, frame:'town-rose~entry' };
  const street = () => { bases.show(wall as unknown as Phaser.GameObjects.Image,false); bases.finish(); };
  street();
  expect(parts.size).toBeGreaterThan(0);
  for (const p of parts) expect(p.depth).toBeLessThan(wall.y-1.9*PER_METER);
  wall.isCropped=true; street();
  expect(parts.size).toBe(0);
  const market = zoneById('everlight-market'), gate = market.objects.find(o=>o.id==='great-gate')!;
  const [c,r] = gate.at;
  for (let j=0; j<gate.size![1]; j++) {
    expect([2,3,4,5].map(i=>isBlocked(market,c+i,r+j))).toEqual([true,false,false,true]);
  }
});
