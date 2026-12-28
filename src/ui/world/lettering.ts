import type Phaser from 'phaser';
import { fixedCanvas } from '../../../assets/map/kingdom048/edge.ts';
import { redoLater } from '../typeface.ts';

/** Canvas 不會跟著 CSS 的字型載入重畫。地名用芫荽，小標籤跟介面。 */
const fallback = { kai: "'Kai Game', 'BiauKai', 'DFKai-SB', serif", sans: "'Round Game', system-ui, 'PingFang TC', 'Noto Sans TC', 'Microsoft JhengHei', sans-serif" };
export function mapFont(role: keyof typeof fallback) {
  if (typeof document === 'undefined') return fallback[role];
  return getComputedStyle(document.documentElement).getPropertyValue('--' + role).trim() || fallback[role];
}

/** 只處理新建且尚缺字型的標籤。重算字高和基線，先換地圖或戰鬥字幕已消失時跳過。 */
export function lettered<T extends Phaser.GameObjects.Text>(label: T): T {
  if (typeof document === 'undefined' || !document.fonts) return label;
  const { fontStyle, fontSize, fontFamily } = label.style;
  // 整套字型還沒到，先用手機的字型寫；到了再換成該有的那一種
  const role = fontFamily === mapFont('sans') ? 'sans' : 'kai';
  if (redoLater(() => label.active, () => label.setFontFamily(mapFont(role)))) return label;
  const font = `${fontStyle} ${fontSize} ${fontFamily}`.trim();
  if (!document.fonts.check(font, label.text)) {
    void document.fonts.load(font, label.text).then(() => {
      if (label.active) label.style.update(true);
    }, () => { /* 離線繼續使用系統字型 */ });
  }
  return label;
}

// 地磚可能分幀投影和上傳，必須記住落筆當下缺的字。中途捨棄的草稿可直接回收。
const missing = new WeakMap<HTMLCanvasElement, string>();
export function mapInk(g: CanvasRenderingContext2D, size: number, text: string) {
  g.font = `700 ${size}px ${mapFont('kai')}`;
  // data-fonts：整套字型還沒到，寫的是手機的字型。瀏覽器會說「已經有了」，所以自己記
  if (typeof document !== 'undefined' && document.fonts && (document.documentElement.dataset.fonts || !document.fonts.check(g.font, text))) {
    missing.set(g.canvas, (missing.get(g.canvas) ?? '') + text);
  }
}

/** 先用備用字型顯示，等字到齊只重畫這張貼圖。保留原圖框，換區後不碰同名的新圖。 */
export function inkedCanvas(textures: Phaser.Textures.TextureManager, key: string, canvas: HTMLCanvasElement,
  redraw: () => HTMLCanvasElement, original = canvas) {
  fixedCanvas(textures, key, canvas);
  const text = missing.get(original);
  if (!text) return;
  const texture = textures.get(key);
  const alive = () => textures.exists(key) && textures.get(key) === texture;
  const repaint = () => {
    if (!alive()) return;
    const g = canvas.getContext('2d')!;
    g.save();
    g.resetTransform();
    g.globalCompositeOperation = 'copy';
    g.drawImage(redraw(), 0, 0);
    g.restore();
    texture.source[0]!.update();
  };
  if (!redoLater(alive, repaint)) void document.fonts.load(`700 16px ${mapFont('kai')}`, text).then(repaint, () => { /* 離線保留原圖 */ });
}
