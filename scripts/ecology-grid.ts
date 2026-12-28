// 地形或季風更新後重跑 bun scripts/ecology-grid.ts。生態取樣，不供高程判讀與通行判斷。
import kingdom from '../src/content/maps/kingdom.json';
import { heights } from '../src/engine/landform/index.ts';
import { climate } from '../src/engine/landform/climate.ts';

const field = heights();
const [w, h] = kingdom.size as [number,number];
function grid(step: number, unit: number, measure: (x: number, y: number) => number) {
  // 一格一個可印字元，避開引號與反斜線。每行可以不解壓直接索引。
  const rows: string[] = [];
  for (let y = 0; y <= h; y += step) {
    let row = '';
    for (let x = 0; x <= w; x += step) {
      const n = Math.round(measure(x,y)/unit);
      if (!(n >= 0 && n <= 91)) throw Error(`環境取樣超界 ${x},${y}: ${n}`);
      row += String.fromCharCode(n+35);
    }
    rows.push(row);
  }
  return {step, unit, rows};
}
const data = {
  height: grid(4, 70, field.elevation),
  rain: grid(16, 35, (x,y) => climate(field,x,y).rain),
};
const file = new URL('../src/engine/landform/ecology-grid.json', import.meta.url);
const json = JSON.stringify(data,null,2)+'\n';
if (process.argv.includes('--check')) {
  if (await Bun.file(file).text() !== json) throw Error('地形或雨量變動，請重跑 bun scripts/ecology-grid.ts');
} else await Bun.write(file,json);
