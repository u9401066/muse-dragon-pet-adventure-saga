import type { Layer, Mount } from '../../battle/worn/placement.ts';

/** 地圖與試衣間使用同一張原畫。正背面保留直垂的披風，側面用隨風揚起的圖。 */
export function walkingDetail(slot: Layer, face: string) {
  return slot === 'weapon' || slot === 'bell' || slot === 'helm' || (slot === 'cape' && face === '-side');
}

/** 只在配裝和首次製作該方向的步態圖時合成。遊戲播放時直接使用快取圖。 */
export function drawGear(g: CanvasRenderingContext2D, img: HTMLImageElement, m: Mount,
  slot: Layer, face: string, paired = false) {
  const side = face === '-side';
  g.save();
  if ((slot === 'shield' && face !== '') || (slot === 'cape' && face === ''))
    g.globalCompositeOperation = 'destination-over';
  if (slot==='weapon' && m.wrist?.turn && face !== '-back') {
    // 原圖的手套於貼圖合成時旋轉。背面被披風蓋住，不能把披風當作手掌。
    const {x,y,turn}=m.wrist, {e,f}=g.getTransform();
    g.save();
    g.translate(x,y);
    g.beginPath(); g.arc(0,0,5,0,Math.PI*2); g.clip();
    g.rotate(turn);
    g.drawImage(g.canvas,e+x-7,f+y-7,14,14,-7,-7,14,14);
    g.restore();
  }
  g.translate(m.x,m.y);
  g.rotate(m.angle);
  if (side && slot === 'shield') g.scale(.68,1);
  if (side && slot === 'charm') g.scale(.64,1);
  if (slot === 'weapon') {
    // 手掌蓋住握柄，保留手指與袖口。掛點在拳心，劍鍔和劍尖仍在掌外。
    g.beginPath();
    g.rect(-m.width,-m.width,m.width*2,m.width*2);
    g.moveTo(4,0);
    g.arc(0,0,4,0,Math.PI*2);
    g.clip('evenodd');
  }
  const w = paired ? img.width / 2 : img.width;
  g.drawImage(img, paired && face === '-back' ? w : 0, 0, w, img.height,
    -m.width*m.originX,-m.width*m.originY,m.width,m.width);
  if (slot === 'cape' && face === '') {
    // 布料繞到胸前，露出領口。前腳、翅膀和稍後繪製的鈴仍在前方。
    const t = m.width;
    g.globalCompositeOperation = 'source-over';
    g.beginPath();
    g.moveTo(-t*.32,-t*.05); g.lineTo(t*.32,-t*.05);
    g.lineTo(t*.26,t*.13); g.lineTo(0,t*.065); g.lineTo(-t*.26,t*.13);
    g.closePath(); g.clip();
    g.drawImage(img,-t*m.originX,-t*m.originY,t,t);
  }
  g.restore();
}
