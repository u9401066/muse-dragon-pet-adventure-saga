import { expect, test } from 'bun:test';
import { LIMIT, load, move, startingPack, valid, weight, type Move, type Pack } from './model.ts';
import { SLOTS } from '../../../src/save/types.ts';

function transfer(p: Pack, id: string, from: Move['from'], to: Move['to'], count = 1) {
  const result = move(p, { id, from, to, count });
  if (!result.ok) throw Error(result.reason);
  expect(valid(result.pack)).toBe(true);
  return result.pack;
}

test('十二個部位可逐一卸下再穿回，物品總數與負重不變', () => {
  let p = startingPack();
  expect(Object.keys(weight)).toHaveLength(36);
  expect(load(p)).toBe(180);
  expect(SLOTS).toHaveLength(12);
  for (const slot of SLOTS) {
    const id = p.worn[slot]!;
    p = transfer(p, id, 'worn', 'vault');
    expect(p.worn[slot]).toBeNull();
    p = transfer(p, id, 'vault', 'worn');
  }
  expect(p).toEqual(startingPack());
});

test('恰好滿載可以存取，超重時換裝與卸下都不會遺失物品', () => {
  const full = transfer(startingPack(), 'soup-jar', 'vault', 'bag', 15);
  expect(load(full)).toBe(LIMIT);
  const snapshot = structuredClone(full);
  for (const request of [
    { id:'soup-jar', from:'vault', to:'bag' },
    { id:'door-shield', from:'bag', to:'worn' },
    { id:'try-helm', from:'worn', to:'bag' },
  ] as const) {
    expect(move(full, {...request,count:1}).ok).toBe(false);
    expect(full).toEqual(snapshot);
  }
  const lighter = transfer(full, 'ridge-sword','bag','worn');
  expect(load(lighter)).toBe(297);
  expect(lighter.bag['mill-blade']).toBe(1);
  expect(transfer(full,'soup-jar','bag','vault',15)).toEqual(startingPack());
});

test('從倉庫換裝會把原裝備退回倉庫，詛咒鎖定後不能換下', () => {
  const p = transfer(startingPack(),'clinging-ring','vault','worn');
  expect(p.vault['try-ring']).toBe(1);
  expect(load(p)).toBe(180);
  expect(move(p,{id:'try-ring',from:'vault',to:'worn',count:1}).ok).toBe(false);
  expect(move(p,{id:'clinging-ring',from:'worn',to:'vault',count:1}).ok).toBe(false);
});

test('拒絕無效數量、錯誤位置與不能穿戴的物品', () => {
  const p = startingPack();
  for (const count of [0,-1,1.5,NaN,7]) {
    expect(move(p,{id:'ridge-pear',from:'bag',to:'vault',count}).ok).toBe(false);
  }
  expect(move(p,{id:'ridge-pear',from:'bag',to:'worn',count:1}).ok).toBe(false);
  expect(move(p,{id:'door-shield',from:'worn',to:'bag',count:1}).ok).toBe(false);
  expect(move(p,{id:'mill-blade',from:'vault',to:'worn',count:1}).ok).toBe(false);
});

test('存檔若有錯置、超重、物品重複或缺漏，就不採用', () => {
  const p = startingPack();
  expect(valid(p)).toBe(true);
  expect(valid({...p,worn:{...p.worn,boots:p.worn.helm,helm:p.worn.boots}})).toBe(false);
  expect(valid({...p,bag:{...p.bag,'soup-jar':20},vault:{...p.vault,'soup-jar':0}})).toBe(false);
  expect(valid({...p,bag:{...p.bag,'door-shield':2}})).toBe(false);
  expect(valid({...p,vault:{}})).toBe(false);
});
