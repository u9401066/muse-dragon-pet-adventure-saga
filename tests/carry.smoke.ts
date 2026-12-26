import { describe, expect, test } from 'bun:test';
import midgame from '../dev-saves/midgame.json';
import { packSave, unpackSave } from '../src/save/carry.ts';
import { parseSave } from '../src/save/schema.ts';

const save = parseSave(midgame);
describe('搬存檔', () => {
  test('帶走再搬來，一點都不差', async () => { expect(await unpackSave(await packSave(save))).toEqual(save); });
  test('通訊軟體加的換行、前後多出來的話不影響', async () => {
    const code = await packSave(save);
    expect(await unpackSave(`我的進度：\n${code.replace(/(.{60})/g, '$1\n')}\n謝謝`)).toEqual(save);
  });
  test('少了一截、貼錯東西，都說得出原因', async () => {
    const code = await packSave(save);
    await expect(unpackSave(code.slice(0, -20))).rejects.toThrow('少了一截');
    await expect(unpackSave('今天天氣很好')).rejects.toThrow('不是存檔');
    await expect(unpackSave('')).rejects.toThrow('不是存檔');
  });
  test('玩很久的存檔也貼得下', async () => {
    const story = Object.fromEntries(Array.from({ length: 500 }, (_, i) => [`q3-story-${i}`, save.progress.story[Object.keys(save.progress.story)[0]!]!]));
    const big = { ...save, progress: { ...save.progress, story } };
    expect((await packSave(big)).length).toBeLessThan(60_000);
  });
});
