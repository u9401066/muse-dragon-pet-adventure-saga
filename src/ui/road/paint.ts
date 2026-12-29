import { apprenticeRoad } from '../../../assets/map/party/apprentice.ts';
import { drawRoadFrame } from '../../../assets/map/party/frames/play.ts';
/** 長路的一格畫面：地貌、驛站、路口、霧與隊伍。純繪圖，不改進度 */
import type { RoadLight } from '../../../assets/map/daylight/road.ts';
import { travellers, foot } from '../../../assets/map/party/appearance.ts';
import { dragonProfile } from '../../../assets/dragon/growth.ts';
import { PERSON_FOOT, SHEET_SCALE } from '../../../assets/map/scale.ts';
import { mist } from '../../../assets/maps/expedition/mist.ts';
import { branches, roadY, WIDTH } from '../../../assets/maps/expedition/route.ts';
import { lens, objectScale, stops } from '../../../assets/maps/expedition/scale.ts';
import { drawTerrain } from '../../../assets/maps/expedition/terrain.ts';
import { kingdom } from '../content.ts';
import { CYCLE, type Footsteps } from '../world/gait-clock.ts';
import { attire } from '../world/link.ts';
import { landmark, landmarkOf, type Art } from './art.ts';
import { atEnd, SHOULDER, stationAt, type Facing, type Trek } from './walk.ts';

type Paint = CanvasRenderingContext2D;
export interface Look { face: Facing; flip: boolean; hero: Footsteps; guide: Footsteps; dragon: Footsteps; walking: boolean; pet: 'dragon' | 'juvenile'; /** 希爾薇的行裝 */ suit: string; still: boolean }
/** 路口的牌子：故事題名與讀過了沒 */
export interface Sign { title: string; done: boolean }
const { abs, max, min, round, sin, sign } = Math, clamp = (n: number, a: number, b: number) => min(b, max(n, a));

function shade(g: Paint, x: number, y: number, r: number): void {
  g.save(); g.translate(x, y); g.scale(r, r * 0.26);
  const v = g.createRadialGradient(0, 0, 0, 0, 0, 1);
  v.addColorStop(0, '#281903a3'); v.addColorStop(0.54, '#2d20107a'); v.addColorStop(1, '#28190300');
  g.fillStyle = v; g.fillRect(-1, -1, 2, 2); g.restore();
}

export function paintRoad(g: Paint, t: Trek, art: Art, view: { labelFont: string; width: number; height: number; dpr: number }, look: Look, signs: readonly (Sign | undefined)[], light: RoadLight, sight = 0): void {
  const { region: r, x, off } = t, zoom = lens(view.width, view.height), w = view.width / zoom, h = view.height / zoom, y = roadY(r, x) + off, places = kingdom.regions[r]!.stops;
  // 塔樓和書庫前稍稍抬高視線
  const tall = max(clamp((x - WIDTH + 430) / 320, 0, 1), r === 1 ? clamp((430 - abs(x - (WIDTH * 2) / 3)) / 320, 0, 1) : 0);
  // 短螢幕上為左下旅伴欄和斜坡留空間。
  const floor = max(view.height * .45, view.height - 345);
  const left = x - w * .5, top = y - min(floor / zoom, h * (.59 + .097 * tall));
  const stamp = (id: string, u: number, v: number, own = false): number => {
    const a = art[id];
    if (!a?.naturalWidth) return 0;
    const s = own ? 128 / a.height : objectScale(id, a.height), dw = s * a.width, dh = s * a.height, foot = own || id === 'mill' ? 0.94 : 0.978;
    shade(g, u, v, dw * 0.65); g.drawImage(a, u - dw / 2, v - dh * foot, dw, dh);
    light.light(g, id, u, v, dw, dh);
    return dh * foot;
  };
  const labels: [string, number, number][] = [];
  const label = (name: string, u: number, v: number) => {
    labels.push([name,u,v]);
  };
  const drawLabel = ([name,u,v]: [string, number, number]) => {
    g.save(); g.font = view.labelFont; g.textAlign = 'center';
    const n = g.measureText(name).width * 0.5 + 17;
    // 牌子留在畫面裡，不被邊緣切掉
    g.translate(clamp(round(u), left + (n + 10) / zoom, left + w - (n + 10) / zoom), round(v)); g.scale(1 / zoom, 1 / zoom);
    g.fillStyle = '#462515f2'; g.strokeStyle = '#e8c782'; g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(-n - 7, 0); g.lineTo(-n, -15); g.lineTo(n, -15); g.lineTo(n + 7, 0); g.lineTo(n, 15); g.lineTo(-n, 15); g.closePath();
    g.fill(); g.stroke(); g.fillStyle = '#ffedc8'; g.fillText(name, 0, 5); g.restore();
  };
  const station = (i: number, u: number, v: number): number => {
    const [id, l, right, back] = stops[r]![i]!, a = art[id]!, half = (a.width * objectScale(id, a.height)) / 2;
    g.save(); g.translate(u, v);
    const stones = g.createPattern(art['ground-cobble']!, 'repeat')!;
    stones.setTransform(new DOMMatrix().scale(0.29)); g.fillStyle = stones; g.globalAlpha = 0.24;
    for (let n = 0; n < 5; n++) { g.beginPath(); g.ellipse(0, 21, half + 36 - 9 * n, 55 - 6 * n, 0, 0, Math.PI * 2); g.fill(); }
    g.restore();
    stamp(back, u - half - 14, v - 16);
    if (r === 4 && i === 0) for (const k of [-1, 0, 1]) stamp('prop-lamp-lit', u + half + 16 + 22 * k, v - 5 + 5 * k);
    const tallest = stamp(id, u, v);
    stamp(l, u - half - 3, v + 7); stamp(right, u + half + 6, v + 12);
    return tallest;
  };

  g.setTransform(view.dpr * zoom, 0, 0, view.dpr * zoom, 0, 0); g.save(); g.translate(-left, -top);
  g.imageSmoothingQuality = 'high';
  drawTerrain(g, r, left, top, w, h, art, look.still);
  places.forEach((p, i) => {
    const u = (WIDTH * i) / 3;
    if (u < left - 345 || u > left + w + 345) return;
    const v = roadY(r, u) - 76, above = v - station(i, u, v) - 20 / zoom;
    if (above >= top + 155 / zoom) label(p.name, u, above); else if (stationAt(x) === null) label(p.name, u, v + 132);
  });
  branches(r).forEach((p, i) => {
    if (p.x < left - 170 || p.x > left + w + 170) return;
    const mouth = roadY(r, p.x), side = sign(p.y - mouth), key = landmarkOf(r, i), s = signs[i], name = s && (s.done ? '✓ ' : '') + s.title;
    stamp('prop-signpost', p.x - 51, mouth + side * 45);
    const tallest = stamp(key, p.x, p.y - 52, key === landmark(r, i));
    if (!name) return;
    if (atEnd(t, i)) label(name, p.x, max(top + 155 / zoom, p.y - tallest - 73));
    else if (abs(off) <= SHOULDER + 14) label((side === 1 ? '↓ ' : '↑ ') + name, p.x, mouth + side * 104);
  });
  mist(g, r, left, top, w, h, t.max, t.depths, sight);
  const edge = g.createLinearGradient(0, y - 505, 0, y + 380);
  for (const at of [0, 0.125, 0.8, 1]) edge.addColorStop(at, at === 0 || at === 1 ? '#f1ebd598' : '#f1ebd500');
  g.fillStyle = edge; g.fillRect(left, top, w, h);

  light.wash(g, left, top, w, h, x, y);
  labels.forEach(drawLabel);
  const team = travellers.current, shape = team && dragonProfile(team.stage);
  const extra = max(0,(shape?.mapScale ?? 1) - 1);
  const near = look.pet === 'juvenile' ? 40 + 19 * extra : 28, level = look.face === '-side', suit = art[look.suit + look.face] ? look.suit : 'sylvie';
  /** 依序是孩子、小龍、希爾薇：橫著走時一個接一個，走小路時小龍和希爾薇在兩旁 */
  const walker = (who: string, back: number, aside: number) => {
    const hero = !back, pet = who === look.pet, gap = look.flip ? back : -back;
    const u = x + (hero ? 0 : level ? gap : aside), v = y + (hero ? 0 : level ? roadY(r, x + gap) - roadY(r, x) : look.face === '-back' ? 24 : -20);
    const advance = look.walking && !look.still;
    const role = hero ? 'hero' : pet ? 'dragon' : 'guide', distance = look[role].distance;
    const step = advance ? sin(distance * 2 * Math.PI / CYCLE[role] + back / 28) : 0;
    const geared = !hero && team, base = geared ? foot : PERSON_FOOT;
    const img = geared ? (pet ? geared.pet : geared.knight)[look.face] : art[who + look.face]!;
    const scale = SHEET_SCALE * (pet ? shape?.mapScale ?? 1 : 1);
    const glide = pet && advance && shape ? shape.flight * (9 + step * 4) : 0;
    shade(g, u, v, !pet ? 13 : look.pet === 'juvenile' ? 17 : 9);
    g.save(); g.translate(u, v - glide); g.scale(look.flip && level ? -1 : 1, 1);
    if (advance && hero && apprenticeRoad(g, img, look.face, distance, scale)) { g.restore(); return; }
    if (advance && geared && (!pet || shape?.stride) &&
        drawRoadFrame(g, img, distance, CYCLE[role], scale)) {
      g.restore(); return;
    }
    g.translate(0, -abs(step)*(pet ? 4 : 2)); g.rotate(step * (pet ? 0.045 : 0.032));
    g.drawImage(img, (-img.width * scale) / 2, -img.height * scale * base, img.width * scale, img.height * scale); g.restore();
  };
  const rest = () => { if (!attire.away) walker(suit, near + 35 + 20 * extra, 25); if (!attire.resting) walker(look.pet, near, -24); };
  if (look.face === '-back') { walker('player', 0, 0); rest(); } else { rest(); walker('player', 0, 0); }
  g.restore();
}
