import type { View } from './mesh.ts';
import type { Surface } from './surface.ts';

/** 正交相機沿路平移時，地面每一點的位移都相同。保留少許鏡外範圍，
 * 移出邊界或改變俯角才重畫 3D 地形，樹與隊伍仍逐幀依腳點投影。 */
export function pan(old: View, next: View) {
  if (old.sine !== next.sine || old.cosine !== next.cosine) return;
  const k = next.zoom / old.zoom;
  const dx = (old.x - next.x) * next.zoom;
  const dy = ((old.y - next.y) * next.sine - (old.z - next.z) * next.cosine) * next.zoom;
  const mx = (old.w * k - next.w) / 2;
  const my = (old.h * k - next.h) / 2;
  if (Math.abs(dx) + 1 > mx || Math.abs(dy) + 1 > my || k > 1.12) return;
  return { k, left: dx - mx, top: dy - my };
}

export class Backdrop {
  private snapshot?: View;
  private geometry = { draws: 0, triangles: 0 };
  redraws = 0;
  constructor(private canvas: HTMLCanvasElement, private ground: Surface, private ratio: number) {}
  move(view: View) {
    const shift = this.snapshot && pan(this.snapshot, view);
    const c = this.canvas;
    if (shift) {
      c.style.transform = 'matrix(' + [shift.k, 0, 0, shift.k, shift.left, shift.top].join(',') + ')';
      return this.geometry;
    }
    const padding = Math.max(48, Math.min(96, Math.round(view.w * .16)));
    const w = view.w + padding * 2, h = view.h + padding * 2;
    if (!this.snapshot) {
      const d = Math.min(this.ratio, Math.sqrt(930000 / (w * h)));
      c.width = Math.round(w * d); c.height = Math.round(h * d);
      Object.assign(c.style, { width: w + 'px', height: h + 'px', transformOrigin: '0 0', willChange: 'transform' });
    }
    this.snapshot = { ...view, w, h };
    c.style.transform = 'translate(' + -padding + 'px,' + -padding + 'px)';
    this.redraws++;
    this.geometry = this.ground.draw(this.snapshot);
    return this.geometry;
  }
}
