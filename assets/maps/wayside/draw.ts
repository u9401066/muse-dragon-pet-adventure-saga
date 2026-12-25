import { PER_METER } from '../../map/scale.ts';

// 高度含前後景深。零代表畫在觀察牌上，避免把真實的小動物畫成人高。
const metres: Readonly<Record<string, number>> = {
  'amber-spring': 2.85, 'snow-marker': 3.12, 'rain-gauge': 1.32,
  'honey-wagon': 2.28, 'estuary-sketch': 2.62, 'turtle-lookout': 2.55,
};
export function drawWayside(g: CanvasRenderingContext2D, id: string, pic: HTMLImageElement | undefined, x: number, y: number) {
  if (!pic?.naturalWidth || !pic.naturalHeight) return;
  const h = (metres[id] ?? 0) * PER_METER, w = h * pic.naturalWidth / pic.naturalHeight;
  g.save();
  g.translate(x, y);
  g.save();
  g.scale(w ? w * .54 : 32, w ? h * .13 : 6);
  const shade = g.createRadialGradient(0, 0, 0, 0, 0, 1);
  shade.addColorStop(0, '#26170496'); shade.addColorStop(1, '#26170400');
  g.fillStyle = shade; g.fillRect(-1, -1, 2, 2);
  g.restore();
  if (h) {
    g.drawImage(pic, -w / 2, -h * .94, w, h);
  } else {
    for (const u of [-22, 17]) {
      g.fillStyle = '#3f291d'; g.fillRect(u, -49, 6, 49);
      g.fillStyle = '#966234'; g.fillRect(u + 1, -48, 3, 46);
    }
    g.fillStyle = '#442516'; g.fillRect(-31, -57, 62, 48);
    g.fillStyle = '#a57240'; g.fillRect(-30, -56, 60, 45);
    g.fillStyle = '#ecd4a1'; g.fillRect(-27, -54, 54, 41);
    g.drawImage(pic, -25, -54, 50, 41);
    g.fillStyle = '#452c19'; g.fillRect(-33, -60, 66, 5);
    g.fillStyle = '#ca9b5a'; g.fillRect(-32, -60, 64, 2);
  }
  g.restore();
}
