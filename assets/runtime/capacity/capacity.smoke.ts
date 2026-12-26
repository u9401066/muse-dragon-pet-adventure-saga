import { expect, test } from 'bun:test';
import { dragonArt, lookTextures } from '../../../src/ui/battle-art.ts';
import { BattleImages } from './battle.ts';

const intro = { stage: 'hatchling', scene: 'silent-granary', foe: { id: 'net-crab' } } as const;
function setup() {
  const keys = new Set(['map', 'actor-sylvie-idle']);
  const store = {
    exists: (key: string) => keys.has(key),
    addImage: (key: string) => keys.add(key),
    remove: (key: string) => keys.delete(key),
  };
  const load = async () => ({} as HTMLImageElement);
  return { keys, store, load, images: new BattleImages() };
}

test('幼龍不載入少年龍，換場只回收自己的舊圖', async () => {
  const { keys, store, load, images } = setup();
  expect(await images.prepare(intro, store, load, true)).toBe(true);
  expect(keys.has('actor-dragon-breath')).toBe(true);
  expect(keys.has('actor-juvenile-idle')).toBe(false);
  await images.prepare({ ...intro, stage: 'adult' }, store, load, false);
  expect(keys.has('actor-dragon-breath')).toBe(true);
  await images.prepare({ ...intro, stage: 'adult' }, store, load, true);
  expect(keys.has('actor-dragon-breath')).toBe(false);
  expect(keys.has('actor-adult-breath')).toBe(true);
  expect(keys.has('actor-juvenile-idle')).toBe(false);
  expect(keys.has('map')).toBe(true);
  expect(keys.has('actor-sylvie-idle')).toBe(true);
});

test('特別外觀缺一姿就補銀白三姿，下場能重試', async () => {
  const { keys, store, load, images } = setup();
  const data = { ...intro, stage: 'juvenile', look: 'flame' } as const;
  const special = lookTextures(data.stage, data.look);
  expect(special).toHaveLength(3);
  await images.prepare(data, store, async url => {
    if (url === special[1]![1]) throw Error('斷線');
    return load();
  }, true);
  expect(dragonArt(data.stage, data.look, store.exists)).toBe('actor-juvenile');
  for (const pose of ['idle', 'hurt', 'breath']) expect(keys.has('actor-juvenile-' + pose)).toBe(true);
  await images.prepare(data, store, load, true);
  expect(dragonArt(data.stage, data.look, store.exists)).toBe('actor-juvenile-flame');
  expect(keys.has('actor-juvenile-idle')).toBe(false);
});

test('離開或切換戰鬥後，遲到的下載不能開戰或寫入貼圖', async () => {
  const { keys, store, load, images } = setup();
  const job = images.prepare(intro, store, load, true);
  images.cancel();
  expect(await job).toBe(false);
  expect(keys.size).toBe(2);
  const previous = images.prepare(intro, store, load, true);
  await images.prepare({ ...intro, stage: 'egg' }, store, load, true);
  expect(await previous).toBe(false);
  expect(keys.has('actor-egg-idle')).toBe(true);
  expect(keys.has('actor-dragon-idle')).toBe(false);
});

test('行囊直接顯示各階段的待機圖，吐息和受傷圖才收進動作包', async () => {
  const { addArtGroups } = await import('./groups.ts');
  const { resolve } = await import('node:path');
  const bundled = new Set<string>();
  addArtGroups((_, file) => { bundled.add(file); });
  for (const stage of ['juvenile', 'young', 'adult', 'ancient'] as const) {
    const textures = lookTextures(stage, 'flame');
    expect(textures).toHaveLength(3);
    for (const [key, file] of textures) expect(bundled.has(resolve(file))).toBe(!key.endsWith('-idle'));
  }
});

test('信使馬進出七井只留當地三張圖，不沿用另一匹馬的材質', async () => {
  const { keys, store, images } = setup();
  const id = 'lost-courier-horse';
  for (const scene of ['crossroads-inn', 'seven-wells', 'crossroads-inn']) {
    const loaded: string[] = [];
    const skin = scene === 'seven-wells' ? id + '-grey' : id;
    await images.prepare({ ...intro, scene, foe: { id } }, store, async url => {
      if (url.includes('/foes/')) loaded.push(url.split('/').at(-1)!);
      return {} as HTMLImageElement;
    }, true);
    const names = ['blank', 'charge', 'restored'].map(p => skin + '-' + p);
    expect(loaded.sort()).toEqual(names.map(n => n + '.webp'));
    expect([...keys].filter(k => k.startsWith('art-')).sort()).toEqual(names.map(n => 'art-' + n));
  }
});

test('認名後只載當前大小的三姿，跨書或回到認名前不留下紋路', async () => {
  const { keys, store, load, images } = setup();
  const lines = () => [...keys].filter(key => key.startsWith('crest-')).sort();
  await images.prepare(intro, store, load, true);
  expect(lines()).toEqual([]);
  for (const stage of ['hatchling', 'juvenile', 'young', 'adult', 'ancient'] as const) {
    const crest = stage === 'ancient' ? 'full' : 'part';
    await images.prepare({ ...intro, stage, crest, look: 'flame' }, store, load, true);
    expect(lines()).toEqual(['breath', 'hurt', 'idle'].map(pose => `crest-${stage}-${pose}`));
    await images.prepare({ ...intro, stage, crest: 'none' }, store, load, true);
    expect(lines()).toEqual([]);
  }
  await images.prepare({ ...intro, stage: 'egg', crest: 'part' }, store, load, true);
  expect(lines()).toEqual([]);
  await images.prepare({ ...intro, stage: 'ancient', crest: 'part' }, store, load, true);
  expect(lines()).toEqual([]);
});

test('十五個姿勢的認名紋路共用一包，沒有同名檔案', async () => {
  const { addArtGroups } = await import('./groups.ts');
  const files: string[] = [];
  addArtGroups((name, file) => { if (name === 'dragon-crest') files.push(file); });
  expect(files).toHaveLength(15);
  expect(new Set(files.map(f => f.split('/').at(-1))).size).toBe(15);
});
