import { expect, test } from 'bun:test';
import { MapTextures } from './residency.ts';

test('穿過小站、折返及進城，保留共用中的圖，閒置超量才回收，進城清掉全部自建貼圖', () => {
  const textures = new MapTextures(), removed: string[] = [];
  const visit = (name: string) => {
    textures.add(name, () => removed.push(name), 4 * 1024 * 1024);
    return textures.use(name)!;
  };
  textures.add('樟樹', () => removed.push('樟樹'));
  const leave = visit('燈塔'), same = textures.use('燈塔')!;
  leave();
  visit('鹽田')();
  const revisit = textures.use('鹽田')!;
  same();
  expect(removed).toEqual([]);
  revisit();
  expect(removed).toEqual(['燈塔']);
  const late = visit('棧道');
  textures.clear();
  late();
  textures.clear();
  expect(removed).toEqual(['燈塔','樟樹','鹽田','棧道']);
});

test('單張地標超過折返預算仍可顯示，走遠才卸下', () => {
  const textures = new MapTextures();
  let unloaded = false;
  textures.add('城門', () => { unloaded = true; }, 8 * 1024 * 1024);
  const leave = textures.use('城門')!;
  expect(unloaded).toBe(false);
  leave();
  expect(unloaded).toBe(true);
});

test('相鄰林地共用樹冠，重複卸下一側不能把另一側還在用的圖交回',()=>{
  const removed:string[]=[];
  const textures=new MapTextures(1024);
  textures.add('樟樹',()=>removed.push('樟樹'),2048);
  const a=textures.use('樟樹')!, b=textures.use('樟樹')!;
  a(); a();
  expect(textures.snapshot()).toMatchObject({idleRGBA:0,evictableRGBA:2048});
  expect(removed).toEqual([]);
  b();
  expect(removed).toEqual(['樟樹']);
  expect(textures.snapshot().evictableRGBA).toBe(0);
});
