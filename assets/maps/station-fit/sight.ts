import type Phaser from 'phaser';

type Image = Phaser.GameObjects.Image;
type Edge = Pick<Image, 'x' | 'y' | 'depth' | 'displayWidth' | 'displayHeight' | 'originY'>;

/** 石階、草坡與門前的土路在牆外，走上去仍然站在門前。 */
export function sill(key: string, height: number) {
  if (key === 'relief-castle') return height * .115;
  if (key.startsWith('relief-')) return Math.min(32, height * .08);
  if (key.startsWith('st-')) return Math.min(20, height * .065);
  return 0;
}

export function overlaps(o: Edge, a: Pick<Image, 'x' | 'y' | 'depth'>, reach: number) {
  return o.depth > a.depth && Math.abs(o.x - a.x) < o.displayWidth / 2 + reach &&
    o.y - o.displayHeight * o.originY < a.y && o.y + o.displayHeight * (1 - o.originY) > a.y - 60;
}

/**
 * 保留原本的深度排序。僅在有前景時，將同一格人物再疊印一次。
 * 透明孔洞與人物輪廓外沒有墨，城牆、地面、樹與光源皆維持原來的不透明度。
 * 同時適用 Canvas 與 WebGL，不需讀回像素或複製建築貼圖。
 */
export class Sight {
  private actors: { body: Image; echo: Image; reach: number; covered: boolean }[];
  constructor(private scene: Phaser.Scene, party: { hero: Image; guide: Image; dragon: Image }) {
    this.actors = [party.hero, party.guide, party.dragon].map((body, i) => ({
      body, echo: scene.add.image(0, 0, body.texture).setVisible(false), reach: i === 2 ? 35 : 16, covered: false,
    }));
  }

  /** 野外走來走去的失名者也一樣，不會從大樹後面突然鑽出來。回傳的函式在收掉牠時叫 */
  watch(body: Image, reach: number): () => void {
    const actor = { body, echo: this.scene.add.image(0, 0, body.texture).setVisible(false), reach, covered: false };
    this.actors.push(actor);
    return () => { this.actors = this.actors.filter(a => a !== actor); actor.echo.destroy(); };
  }

  /** 要看得見的人，第一個是孩子 */
  get bodies(): Image[] { return this.actors.map((a) => a.body); }

  check(o: Image) {
    if (!o.visible || !o.alpha) return;
    for (const a of this.actors) if (!a.covered && overlaps(o, a.body, a.reach)) a.covered = true;
  }

  paint() {
    for (const a of this.actors) {
      const { body, echo, covered } = a;
      a.covered = false;
      echo.setVisible(covered && body.visible && body.alpha > 0);
      if (!echo.visible) continue;
      echo.setTexture(body.texture.key, body.frame.name).setOrigin(body.originX, body.originY)
        .setPosition(body.x, body.y).setFlip(body.flipX, body.flipY)
        .setScale(body.scaleX, body.scaleY).setRotation(body.rotation)
        .setAlpha(.82 * body.alpha);
      // 保留隊伍彼此的前後關係，仍在飛絮、探索霧與日夜調色下。
      const z = 88000 + body.depth / 100;
      if (echo.depth !== z) echo.setDepth(z);
    }
  }
}
