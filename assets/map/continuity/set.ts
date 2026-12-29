import { pearDoorOpen, towerLit } from '../quarters090/sheet.ts';
import type Phaser from 'phaser';
import type { ZoneObject } from '../../../src/content/schema.ts';
import type { Lights } from '../../../src/ui/world/air.ts';
import { detailOf } from '../details.ts';

/** 同一個人只換台詞時，保留正在走的腳步。要重畫的狀態包含物件上的字、掛件和任務專用圖。 */
export function appearance(o: ZoneObject, done: readonly string[], fresh: readonly string[]) {
  return JSON.stringify([o.kind, o.name, o.sprite, o.at, o.size, o.path, o.height, o.foe, o.buried,
    o.changed, o.wall, o.id==='lamp-stairs' && towerLit(done), o.id==='opal-house' && pearDoorOpen(done), o.left?.map(t => [t.id, t.sprite, t.art, t.at]), detailOf(o, done),
    o.id === 'king-dog' && done.includes('q5-king-retires'), o.id === 'pw-simon' && done.includes('q5-purple-words'), fresh.includes(o.id)]);
}

type Part = Phaser.GameObjects.GameObject;
export const emptyLights = (): Lights => ({ windows: [], fires: [], chimneys: [] });

/** 只記住一次同步放置所新增的圖層。遠景、地面、探索霧和隊伍不屬於任何任務物件。 */
export function collect(scene: Phaser.Scene, draw: () => void) {
  const parts: Part[] = [];
  const add = (part: Part) => parts.push(part);
  scene.events.on('addedtoscene', add);
  try { draw(); } finally { scene.events.off('addedtoscene', add); }
  return () => {
    for (const part of parts) if (part.scene) {
      scene.tweens.killTweensOf(part);
      part.destroy();
    }
  };
}

type Entry = { look: string; lights: Lights; remove: () => void };
export class StreetSet {
  private entries = new Map<string, Entry>();

  /** 先收舊圖，再放新圖，避免同一代號在同一幀留下兩個人或兩個問號。 */
  sync(scene: Phaser.Scene, objects: readonly ZoneObject[], done: readonly string[], fresh: readonly string[],
    lights: Lights, draw: (o: ZoneObject, lights: Lights) => void, forget: (id: string) => void) {
    const keys = new Map(objects.map(o => [o.id, appearance(o, done, fresh)]));
    for (const [id, old] of this.entries) if (keys.get(id) !== old.look) {
      old.remove();
      forget(id);
      this.entries.delete(id);
    }
    for (const o of objects) {
      let entry = this.entries.get(o.id);
      if (!entry) {
        const own = emptyLights();
        entry = { look: keys.get(o.id)!, lights: own, remove: collect(scene, () => draw(o, own)) };
        this.entries.set(o.id, entry);
      }
      lights.windows.push(...entry.lights.windows);
      lights.chimneys.push(...entry.lights.chimneys);
      lights.fires.push(...entry.lights.fires);
    }
  }
}
