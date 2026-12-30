import { expect, test } from 'bun:test';
import { beat, groundOrigin } from '../../map/party/march.ts';
import { crowds, spaced } from './planting.ts';

test('換裝後在坡面與水平路保持腳底對齊，振翅一輪回到原來的角度', () => {
  for (const foot of [.94,226/256]) for (const rise of [0,4,19]) for (const size of [64,98,192]) {
    expect(foot*size - groundOrigin(foot,size,rise)*size).toBeCloseTo(-rise);
  }
  expect(beat(0,8)).toBeCloseTo(beat(8,8));
  expect(beat(4,8)-beat(0,8)).toBeGreaterThan(.8);
});

test('跨區塊不重疊，回頭與反向載入保留相同的樹，花避讓動物', () => {
  const tree = { x:497, y:312, key:'camphor', w:172,h:199,flip:false };
  const flower = { ...tree,x:510,y:84,key:'lily',w:27,h:30 };
  const animal = { ...flower, x:519,key:'leopard-cat',w:46,h:36 };
  const plants = [tree, {...tree,x:537}, flower, animal, {...flower,x:697}];
  const original = spaced(plants,0,0,512).concat(spaced(plants,512,0,512));
  expect(original.length).toBe(3);
  expect(original).toContain(animal);
  expect(original).not.toContain(flower);
  expect(new Set(original)).toEqual(new Set(spaced(plants.toReversed(),0,0,1024)));
  for (const a of original) for (const b of original) if (a !== b) expect(crowds(a,b)).toBe(false);
});

test('密生處保留樹冠交疊，林隙仍留空。反向載入不改變兩側樹位',()=>{
  const eligible=new Set<boolean>();
  for(let i=12;i<36;i++)for(let j=12;j<36;j++){
    const x=i*512,y=j*512+220;
    const left={x:x-39,y,key:'banyan',w:155,h:175,flip:false};
    const right={...left,x:x+39,y:y+23,key:'camphor'};
    const pair=[left,right];
    const result=spaced(pair,x-512,y-220,512).concat(spaced(pair,x,y-220,512));
    eligible.add(result.length===2);
    expect(new Set(result)).toEqual(new Set(spaced(pair.toReversed(),x-512,y-220,1024)));
    expect(crowds(left,{...right,x:x-35})).toBe(true);
  }
  expect(eligible.size).toBe(2);
});
