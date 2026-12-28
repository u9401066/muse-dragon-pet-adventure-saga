/** 住下來的那一隻在哪裡：用附近的地名說一句話，和全圖上的小圖怎麼排才不擠 */
import { bearing } from '../map.ts';
import type { Kingdom } from '../../content/schema.ts';
import type { Pt } from './land.ts';

/** 棲地（habitat.ts）說成孩子看得懂的地方。前面會接「東邊的」，這裡就不再用「邊」 */
const PLACE: Readonly<Record<string, string>> = {
  1: '雪地裡', 2: '高山的石頭堆旁', 3: '高原草地上', 4: '霧濛濛的山林裡', 5: '松樹林裡', 6: '乾乾的山谷裡', 7: '樹林裡', '7b': '山坡上',
  8: '農田裡', '8b': '舊田地裡', '8c': '海風吹來的草坡上', 9: '河岸上', '9b': '湖面上', '9c': '沒有水的舊河道裡', 10: '溼地裡', 11: '海灘上', 12: '高高的海崖上',
  13: '環形谷裡', 14: '村子旁', 15: '海面上', 16: '白霧旁',
};
export const HERE = (haunt: string): string => PLACE[haunt] ?? '原野上';
/** 離那座城鎮幾單位以上，光說方向找不到，要連多遠一起說。32 單位＝8 公里 */
const FAR = 32;

/** 「石磨鎮西邊的山坡上」。towns 只給孩子已經知道的地方；一個都沒有就只說樣子 */
export function whereabouts(geo: Kingdom['geo'], at: Pt, haunt: string, towns: readonly { name: string; at: Pt }[]): string {
  const far = (t: { at: Pt }) => Math.hypot(t.at[0] - at[0], t.at[1] - at[1]), near = [...towns].sort((a, b) => far(a) - far(b))[0];
  if (!near) return HERE(haunt);
  const { dir, km } = bearing(geo, near.at, at);
  return far(near) < FAR ? `${near.name}${dir}邊的${HERE(haunt)}` : `${near.name}${dir}邊，大約 ${km} 公里外的${HERE(haunt)}`;
}

/** 小圖離住處多遠（像素）：先放正上方，擠到了再往旁邊、往外找。都擠就放最不擠的那一個 */
const SPOTS: readonly Pt[] = [28, 44, 62].flatMap((r) => [-90, -45, -135, 0, 180, 45, 135, 90].map((a): Pt => [Math.round(Math.cos((a * Math.PI) / 180) * r), Math.round(Math.sin((a * Math.PI) / 180) * r)]));
/**
 * 全圖上每一張小圖往哪裡挪。at 是王國座標，scale 是一單位幾像素，回傳像素；
 * taken 是城鎮和小站已經佔著的圓。同樣的名單永遠排得一樣，不會每次打開都換位置
 */
export function spread(homes: readonly Pt[], taken: readonly { at: Pt; r: number }[], scale: number, r = 17): Pt[] {
  const full = [...taken.map(({ at, r }) => ({ x: at[0] * scale, y: at[1] * scale, r })), ...homes.map(([x, y]) => ({ x: x * scale, y: y * scale, r: 5 }))];
  return homes.map(([hx, hy]) => {
    const over = ([dx, dy]: Pt) => full.reduce((sum, f) => sum + Math.max(0, f.r + r + 1 - Math.hypot(hx * scale + dx - f.x, hy * scale + dy - f.y)), 0);
    let best = SPOTS[0]!, least = Infinity;
    for (const s of SPOTS) { const o = over(s); if (o < least) { best = s; least = o; } if (!o) break; }
    full.push({ x: hx * scale + best[0], y: hy * scale + best[1], r });
    return best;
  });
}
