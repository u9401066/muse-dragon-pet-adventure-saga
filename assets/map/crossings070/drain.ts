import { drains, mouths } from '../span080/drain/sheet.ts';
import type { Reach } from '../span080/sheet.ts';
export { drainFiles } from '../span080/drain/sheet.ts';

type Paint = CanvasRenderingContext2D;
type Art = Readonly<Record<string, HTMLImageElement | undefined>>;
export function drainKeys(b: Reach): string[] {
  const stone = b.drain === undefined ? undefined : drains[b.drain + 1];
  return stone ? ['drain-' + stone, ...(b.build === 'culvert' ? ['drain-banks'] : [])] : [];
}

function shade(g: Paint, x: number, y: number, width: number, depth: number) {
  g.fillStyle = '#24190e42';
  g.beginPath();
  g.ellipse(x, y, width / 2, depth / 2, 0, 0, Math.PI * 2);
  g.fill();
}

/** 沿溪軸畫涵口底下的陰影和短水紋。深處不蓋死，保留原溪水的顏色。 */
function ripple(g: Paint, y: number, breadth: number, skew: number, side: number, out: boolean) {
  g.save();
  g.transform(1, 0, skew * side, side, y * skew, y);
  const shadow = g.createLinearGradient(0, -2, 0, 9);
  shadow.addColorStop(0, '#0b151ce0');
  shadow.addColorStop(1, '#12353700');
  g.fillStyle = shadow;
  g.fillRect(-.49 * breadth, -2, .98 * breadth, 11);
  g.strokeStyle = out ? '#ebf9dcbd' : '#d8f4d764';
  g.lineWidth = out ? .92 : .65;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(-.31 * breadth, 3);
  g.quadraticCurveTo(-.19 * breadth, out ? 6 : 2, -.08 * breadth, 4);
  g.moveTo(.11 * breadth, 6);
  g.quadraticCurveTo(.24 * breadth, out ? 8 : 5, .35 * breadth, 6);
  if (out) {
    g.moveTo(.22 * breadth, 2);
    g.lineTo(.31 * breadth, 3);
  }
  g.stroke();
  g.restore();
}

/** 原點在路心，X 軸沿路。兩側石板都取俯視面，不挖道路、不加水光或水口。 */
export function drawDrain(g: Paint, b: Reach, art: Art, roadWidth: number): void {
  if (b.drain === undefined) return;
  const stone = drains[b.drain + 1];
  const wall = art['drain-' + stone];
  if (!stone || !wall?.naturalWidth) return;
  const half = roadWidth / 2;
  g.save();
  if (b.build === 'slab') {
    const span = Math.min(56, roadWidth * .72), depth = span * 40 / 256;
    for (const side of [-1, 1]) {
      g.save();
      g.translate(0, side * half);
      if (side < 0) g.rotate(Math.PI);
      shade(g, 0, depth * .31, span, depth);
      g.drawImage(wall, 0, 64, 256, 40, -span / 2, -depth * .4, span, depth);
      g.restore();
    }
  } else if (b.build === 'culvert' && (stone === 'granite' || stone === 'sandstone')) {
    const { aperture, near, far, side } = mouths[stone];
    const banks = art['drain-banks'];
    const sine = Math.sin(b.flow - b.angle), skew = Math.cos(b.flow - b.angle) / sine;
    const breadth = b.width / Math.abs(sine);
    const width = Math.max(50, Math.min(110, breadth / aperture * .89 + 6));
    const height = width * (.15 + .10 * Math.abs(Math.cos(b.angle)));
    const cap = width * .15, lip = half + height * .51;
    const front = lip * skew, back = -half * skew;
    const tuft = (cell: number, x: number, y: number, size: number) => {
      if (!banks?.naturalWidth) return;
      g.save();
      g.translate(x, y);
      g.rotate(-b.angle);
      shade(g, 0, 0, size * .86, size * .20);
      g.drawImage(banks, cell % 4 * 96, Math.floor(cell / 4) * 72, 96, 72, -size / 2, -size * .54, size, size * .75);
      g.restore();
    };
    const cluster = Math.min(32, roadWidth * .51, width * .36);
    ripple(g, -half - cap * .26, breadth, skew, -1, sine < 0);
    shade(g, back, -half + cap * .24, width * .96, cap);
    g.drawImage(wall, 0, 64, 256, 40, back - width / 2, -half - cap / 2, width, cap);
    tuft(far, back - side * width * .42, -half - cap * .35, cluster);
    tuft(1, back + side * width * .46, -half - cap * .12, cluster * .56);
    shade(g, front, lip - height * .10, width * .98, height * .48);
    ripple(g, lip, breadth, skew, 1, sine > 0);
    g.save();
    g.transform(1, 0, Math.sin(b.angle) * .38, 1, front, lip);
    g.drawImage(wall, 0, 0, 256, 64, -width / 2, -height * .89, width, height);
    g.restore();
    tuft(near, front + side * width * .43, lip, cluster);
    tuft(1, front - side * width * .47, lip, cluster * .52);
  }
  g.restore();
}
