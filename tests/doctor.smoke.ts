/** 健康檢查（scripts/doctor.ts）與檢查面板（src/ui/peek.ts）：找得到錯、說得清楚，也不洩漏孩子的名字 */
import { expect, test } from 'bun:test';
import { faultOf, registered, wiring } from '../scripts/assets.ts';
import { ALWAYS, caught, chosen, everything, failures, print, sourceOf, stale } from '../scripts/doctor.ts';
import { hide, plain, reportOf, wordsOf } from '../src/ui/peek.ts';

test('檢查的輸出翻成白話：哪裡壞、檔名、怎麼修；超時不算遊戲壞', () => {
  const found = failures(['tests/font.smoke.ts:', '(pass) 好的 [1ms]', 'error: expect(received).toEqual(expected)', '- []', '+ [', '+   "ch-g3 缺「龘」",', '+ ]', '- Expected  - 1', '+ Received  + 3', '(fail) 每個字都在字型裡 [2ms]', '(fail) 太久 [60000ms]', '  ^ this test timed out after 60000ms.'].join('\n'));
  expect(found).toHaveLength(2);
  expect(found[0]).toMatchObject({ must: true, at: ['"ch-g3 缺「龘」"'] });
  expect(found[0]!.what).toContain('每個字都在字型裡');
  expect(found[1]).toMatchObject({ must: false, at: ['太久'] });
  expect(print(found)).toContain('怎麼修：');
  expect(print([])).toBe('');
  // 美術夾的測試要寫出整個路徑，照著打得開
  expect(failures('assets/map/rooms069/rooms.smoke.ts:\n(fail) 家具 [1ms]')[0]).toMatchObject({ must: true, at: ['assets/map/rooms069/rooms.smoke.ts'], fix: '執行 bun run t ./assets/map/rooms069/rooms.smoke.ts 看細節' });
});
test('出版只跑改到的測試：讀得出上次出版的提交；查不到就說出來，查成品的照樣跑', async () => {
  expect(sourceOf('網站版：0.7.1（來自 8352b3aa）')).toBe('8352b3aa');
  expect(sourceOf('網站版：退回 0.6.18（來自 83ee12cd）')).toBe('83ee12cd');
  expect(await chosen('')).toMatchObject({ files: ALWAYS, found: [{ must: false }] });
  expect(await chosen('0000000')).toMatchObject({ files: ALWAYS, found: [{ must: true }] });
  expect(everything().length).toBeGreaterThan(180);
  expect(everything()).toEqual(expect.arrayContaining(ALWAYS)); // 檔案改名了，這裡要跟著改
  expect(caught('文字合約', () => { throw new Error('排不進小說：q3-x\n    at novel'); })).toMatchObject([{ must: true, at: ['排不進小說：q3-x'] }]);
});
test('程式用到的檔案都在，自動清單和資料夾一致', () => {
  const { used, broken } = wiring();
  expect(broken).toEqual([]);
  expect(used.size).toBeGreaterThan(5000);
  expect(registered().size).toBeGreaterThan(5000);
  expect(stale()).toEqual([]);
});
test('壞掉的檔案看得出來', () => {
  const webp = (size: number) => { const b = Buffer.alloc(40); b.write('RIFF', 0); b.writeUInt32LE(size, 4); b.write('WEBP', 8); return b; };
  expect(faultOf('a.webp', webp(32))).toBeUndefined();
  expect(faultOf('a.webp', webp(900))).toBe('只傳了一半');
  expect(faultOf('a.webp', new Uint8Array())).toBe('是空的檔案');
  expect(faultOf('a.mp3', Buffer.from('<html>'))).toBe('不是真的 MP3');
});
test('回報裡沒有孩子取的名字、網域和存檔內容', () => {
  expect(hide('小小明和小明在 millstone', ['小明', '小小明', ''])).toBe('＿和＿在 millstone');
  expect(plain('讀不到 https://someone.github.io/game/img/a-1b.webp?token=abc')).toBe('讀不到 img/a-1b.webp');
  expect(wordsOf(['存檔讀不出來', { name: '小明' }, new Error('壞了')])).toBe('存檔讀不出來 Error: 壞了');
  expect(reportOf([['地圖', 'millstone'], ['缺圖', '甲\n乙']], new Date(0))).toContain('缺圖：\n  甲\n  乙\n哪裡怪：');
});
test('平常的網址不下載檢查面板', async () => {
  const main = await Bun.file('src/ui/main.tsx').text();
  expect(main).toContain("has('debug')");
  expect(main).not.toMatch(/^import (?!type).*[Pp]eek/m);
});
