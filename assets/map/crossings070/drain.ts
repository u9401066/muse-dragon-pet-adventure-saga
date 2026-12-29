import { apertures, bankCell, drains } from '../span080/drain/sheet.ts';
export { drainFiles } from '../span080/drain/sheet.ts';

type Paint = CanvasRenderingContext2D;
type Art = Readonly<Record<string, HTMLImageElement | undefined>>;
export function drainKeys(index: number): string[] {
  const site = drains[index];
  return site ? ['drain-' + site[0], 'drain-banks'] : [];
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

/**
 * index 是 bridges.json 的 culverts 序號，從 0 起算。呼叫前已鋪好路與溪，
 * 原點在路水交點，X 軸沿路，兩個寬度為全寬，flowAngle 是溪流相對道路的弧度。
 * 只在兩側路肩放涵口和壓頂，車轍、泥草和通行區留在原地。
 */
export function drawDrain(g: Paint, index: number, art: Art, roadWidth: number, waterWidth: number, flowAngle: number): void {
  const site = drains[index];
  if (!site) return;
  const [material, near, far, side, edge] = site;
  const wall = art['drain-' + material], banks = art['drain-banks'];
  if (!wall?.naturalWidth) return;

  // 正面一律朝近側。斜過的溪流，在兩邊路肩交會的橫座標不同。
  const sine = Math.sin(flowAngle), across = Math.max(.6, Math.abs(sine));
  const skew = Math.cos(flowAngle) * (sine < 0 ? -1 : 1) / across;
  const breadth = waterWidth / across;
  const width = Math.max(50, Math.min(110, breadth / apertures[material] * .89 + 6));
  const transform = g.getTransform?.();
  const angle = transform ? Math.atan2(transform.b, transform.a) : 0;
  const height = width * (.15 + .10 * Math.abs(Math.cos(angle)));
  const quay = edge === 'quay', half = roadWidth / 2;
  const lip = half + height * .51;
  const front = lip * skew, back = -half * skew;
  const tuft = (cell: number, x: number, y: number, size: number) => {
    if (!banks?.naturalWidth) return;
    g.save();
    g.translate(x, y);
    g.rotate(-angle);
    shade(g, 0, 0, size * .86, size * .20);
    g.drawImage(banks, cell % 4 * 96, Math.floor(cell / 4) * 72, 96, 72, -size / 2, -size * .54, size, size * .75);
    g.restore();
  };
  const cluster = Math.min(32, roadWidth * .51, width * (edge === 'grass' ? .46 : .36));
  const rock = material === 'basalt' ? bankCell.lava : material === 'slate' ? bankCell.shale
    : material === 'sandstone' ? bankCell.honeycomb : bankCell.pebble;
  g.save();
  if (!quay) {
    const cap = width * .15;
    ripple(g, -half - cap * .26, breadth, skew, -1, sine < 0);
    shade(g, back, -half + cap * .24, width * .96, cap);
    if (edge === 'ruin') {
      // 東橋舊直路的木樑從中間折斷，兩端略沉。
      g.drawImage(wall, 0, 64, 124, 40, back - width / 2, -half - cap * .61, width * .48, cap);
      g.drawImage(wall, 136, 64, 120, 40, back + width * .03, -half - cap * .33, width * .47, cap);
    } else {
      g.drawImage(wall, 0, 64, 256, 40, back - width / 2, -half - cap / 2, width, cap);
    }
    tuft(bankCell[far], back - side * width * .42, -half - cap * .35, cluster);
    tuft(rock, back + side * width * .46, -half - cap * .12, cluster * .56);
  }
  shade(g, front, lip - height * .10, width * .98, height * .48);
  ripple(g, lip, breadth, skew, 1, sine > 0);
  // 底層的石腳對準水線，頂層略向畫面上方收。
  g.save();
  g.transform(1, 0, Math.sin(angle) * .38, 1, front, lip);
  g.drawImage(wall, 0, 0, 256, 64, -width / 2, -height * .89, width, height);
  g.restore();
  tuft(bankCell[near], front + side * width * .43, lip, cluster);
  tuft(quay ? bankCell[far] : rock, front - side * width * .47, lip, cluster * (quay ? .8 : .52));
  g.restore();
}
