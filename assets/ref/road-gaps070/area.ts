/** 以遊戲的海岸與湖面取樣，含離島。抽樣格大小以王國座標計。 */
import { realm } from '../../../src/ui/realm.ts';
import { SCALE } from '../../../src/engine/realm.ts';
import { PER_METER } from '../../map/scale.ts';
const r = realm().retreat(3);
const [w, h] = r.k.size,
  km = r.k.geo.kmPerUnit;
const ratio = (km * 1000 * PER_METER) / SCALE;
console.log({ 東西公里: w * km, 南北公里: h * km, 全幅平方公里: w * h * km ** 2, 圖像距離壓縮倍數: ratio });
for (const cell of [2, 1, 0.5]) {
  let shore = 0,
    lake = 0,
    river = 0,
    left = w,
    right = 0,
    top = h,
    bottom = 0;
  for (let y = cell / 2; y < h; y += cell)
    for (let x = cell / 2; x < w; x += cell) {
      if (!r.isLand(x, y)) continue;
      shore++;
      if (r.isLake(x, y)) {
        lake++;
        continue;
      }
      if (r.ground(x, y) === '~') {
        river++;
        continue;
      }
      left = Math.min(x, left);
      right = Math.max(x, right);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y);
    }
  const area = (cell * km) ** 2,
    land = (shore - lake - river) * area;
  console.log({
    cell,
    海岸內: shore * area,
    湖: lake * area,
    其餘內陸水面: river * area,
    陸地平方公里: land,
    圖像陸地平方公里: land / ratio ** 2,
    東西跨度: (right - left + cell) * km,
    南北跨度: (bottom - top + cell) * km,
  });
}
