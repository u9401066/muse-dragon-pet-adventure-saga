/** 水上生靈與舟楫。座標、素材與流向沿用長路河岸，移動只改畫面。 */
type Paint = CanvasRenderingContext2D;
type Art = Record<string, HTMLImageElement>;
type Sample = (x: number, y: number, seed: number) => number;
const { sin, cos, floor, min, max, PI } = Math;

function wake(g: Paint, radius: number, t: number, strength: number, low: boolean) {
  const n = low ? 1 : 3;
  g.lineWidth = 1.2;
  for (let i = 0; i < n; i++) {
    const f = (t * .67 + i / n) % 1;
    const width = radius * (.64 + f * .65);
    g.globalAlpha = strength * (1 - f) * .76;
    g.strokeStyle = '#d0f8ed';
    g.beginPath();
    g.ellipse(0, 0, width, 2 + width * .18, 0, .19 + .15 * f, 3 - f * .34);
    g.moveTo(width * cos(PI + .46), (2 + width * .18) * sin(PI + .46));
    g.ellipse(0, 0, width, 2 + width * .18, 0, PI + .46, PI * 2 - .52);
    g.stroke();
  }
  g.globalAlpha = 1;
}

/** 從水面往下掠過的影子仍留在水裡。鯨潛下時用水線裁去尾鰭。 */
function surface(g: Paint, img: HTMLImageElement, x: number, y: number, width: number, flip: boolean,
                 tail: boolean, otter: boolean, t: number, low: boolean) {
  const height = width * img.naturalHeight / img.naturalWidth;
  // 船身原畫 384 × 384，最下方的木板在 270。把船底和動物腹部略浸入水中。
  const foot = tail ? .977 : otter ? .92 : 265 / 384;
  const lift = tail ? max(0, sin(.64 * t)) : 1;
  if (tail && !lift && low) return;
  const slide = otter ? 15 * sin(.69 * t) : 0;
  g.save();
  g.translate(x, y + (tail ? 0 : 1.6 * sin(t * 1.7)));
  g.scale(flip ? -1 : 1, 1);
  g.translate(slide, 0);
  g.fillStyle = '#0a3446';
  g.globalAlpha = .12 + .32 * lift;
  g.beginPath(); g.ellipse(0, -1, width * (.28 + .2 * lift), 3 + width * .033, 0, 0, PI * 2); g.fill();
  g.globalAlpha = 1;
  if (lift) {
    g.save();
    if (tail) {
      g.beginPath(); g.rect(-width, -height - 16, 2 * width, height + 16); g.clip();
      g.translate(0, height * (1 - lift));
    }
    g.rotate((tail ? .09 : .036) * sin(t * 1.42));
    g.drawImage(img, -width / 2, -height * foot, width, height);
    g.restore();
  }
  wake(g, width * (tail ? .32 : .55), t, .15 + .85 * lift, low);
  g.restore();
}

export function afloat(g: Paint, r: number, left: number, top: number, w: number, h: number, art: Art,
                        sample: Sample, bank: (r: number, x: number) => number, time: number, low: boolean) {
  if (r !== 3 && r !== 4) return;
  const direction = r === 4 ? 1 : -1;
  const step = 246;
  // 世界格網與靜態地物相同。先算水深再繪製，避免穿過岸邊突出的沙洲。
  for (let j = floor((top - 24) / step); j <= floor((top + h + 180) / step); j++) {
    for (let i = floor((left - 112) / step); i <= floor((left + w + 112) / step); i++) {
      const pick = (tag: number) => sample(i, j, r * 271 + step * 77 + tag);
      if (pick(3) < .48) continue;
      const x = (i + pick(1)) * step, y = (j + pick(2)) * step;
      const key = r === 4 && pick(4) > .73 ? 'whale' : pick(4) > .42 ? 'boat-side' : 'otter';
      const img = art[key];
      if (!img?.naturalWidth || !img.naturalHeight) continue;
      const width = key === 'boat-side' ? 138 : key === 'whale' ? 172 : 35;
      const half = key === 'otter' ? 36 : width / 2;
      const depth = (u: number) => (y - bank(r, u)) * direction;
      const clearance = direction === 1 ? (key === 'whale' ? 146 : key === 'boat-side' ? 86 : 41) : 42;
      if (min(depth(x), depth(x - half), depth(x + half)) < clearance) continue;
      surface(g, img, x, y, width, pick(5) > .5, key === 'whale', key === 'otter', time + pick(6) * 20, low);
    }
  }
}

/** 冷溪裡的魚逆著水紋定點擺尾，只在遠離橋墩的下游出現。 */
export function parr(g: Paint, x: number, y: number, t: number, low: boolean) {
  g.save();
  g.translate(x + 4 * sin(t), y - 8 * cos(t * .77));
  g.rotate(.29 * cos(t));
  g.fillStyle = '#082e3f98';
  g.beginPath(); g.ellipse(0, -2, 2.75, 8, 0, 0, PI * 2); g.fill();
  const flick = sin(t * 8) * 2;
  g.beginPath(); g.moveTo(0, 3); g.lineTo(flick + 3, 9); g.lineTo(flick - 3, 9); g.fill();
  if (!low) {
    g.strokeStyle = '#94b693b8'; g.lineWidth = 1;
    g.beginPath(); g.moveTo(1, -8); g.lineTo(1, 2); g.stroke();
    g.fillStyle = '#203936df';
    for (let i = -6; i < 4; i += 3) g.fillRect(-2, i, 2, 1);
  }
  g.restore();
}
