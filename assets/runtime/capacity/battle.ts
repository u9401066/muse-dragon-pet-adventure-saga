/** 只保留這場需要的戰鬥大圖。地圖、裝備與共用特效另有生命週期，不在這裡移除。 */
import { crestTextures } from '../../dragon/crest/index.ts';
import type { Crest } from '../../../src/engine/crest.ts';
import type { DragonStage } from '../../../src/save/types.ts';
import { ACTOR_ART, dragonActor, FOES, foeSkin, gentleUrl, lookTextures, SCENES } from '../../../src/ui/battle-art.ts';

type Entry = [key: string, url: string | undefined];
type Store = {
  exists(key: string): boolean;
  addImage(key: string, image: HTMLImageElement): unknown;
  remove(key: string): unknown;
};
function base(who: string): Entry[] {
  return Object.entries(ACTOR_ART[who]!.poses).map(([pose, url]) => ['actor-' + who + '-' + pose, url]);
}

export class BattleImages {
  private readonly owned = new Set<string>();
  private ticket = 0;
  cancel() { this.ticket++; }
  /** 第幾次準備。等別的圖時又有人要開戰，就看得出來 */
  get turn() { return this.ticket; }

  async prepare(data: { stage: DragonStage; crest?: Crest; look?: string; scene: string; foe: { id: string } },
    store: Store, load: (url: string) => Promise<HTMLImageElement>, canRelease: boolean) {
    const ticket = ++this.ticket;
    const { stage, look, scene, foe } = data;
    const special = lookTextures(stage, look);
    const ordinary = base(dragonActor(stage));
    const want: Entry[] = [
      ['scene-' + scene, SCENES[scene]], ...base('sylvie'), ...(special.length ? special : ordinary),
      ...crestTextures(stage, data.crest),
    ];
    const skin = foeSkin(foe.id, scene);
    if (skin.startsWith('gentle-')) want.push(['art-' + skin + '-blank', gentleUrl(skin)]);
    else for (const [pose, url] of Object.entries(FOES[skin] ?? {})) want.push(['art-' + skin + '-' + pose, url]);
    if (canRelease) {
      const keep = new Set(want.map(([key]) => key));
      for (const key of this.owned) if (!keep.has(key)) {
        if (store.exists(key)) store.remove(key);
        this.owned.delete(key);
      }
    }
    const ensure = async ([key, url]: Entry) => {
      if (!url || store.exists(key)) return;
      const img = await load(url).catch(() => null);
      if (ticket !== this.ticket || !img || store.exists(key)) return;
      store.addImage(key, img);
      this.owned.add(key);
    };
    await Promise.all(want.map(ensure));
    if (ticket !== this.ticket) return false;
    // 特殊外觀只有三姿全到才能使用。缺圖時才取整套銀白，保持動作間的外觀一致。
    if (special.some(([key]) => !store.exists(key))) await Promise.all(ordinary.map(ensure));
    return ticket === this.ticket;
  }
}
