/** 封面：打開一本、開新的一本、回到封面 */
import { canWarm, mayFetch } from '../../assets/runtime/media.ts';
import { sun } from '../../assets/map/daylight/sun.ts';
import { tended } from '../save/actions.ts';
import { defaultSave, type SaveData } from '../save/types.ts';
import { lookOf } from './aims.ts';
import { sound } from './audio.ts';
import { homeZone, mistOf, zones } from './content.ts';
import { gateOf, START, type Overlay } from './flow.ts';
import { needPacks, savePacks, zonePacks } from './packs.ts';
import { placeOf, realm } from './realm.ts';
import { fontsBehind, fontsReady, wholeFonts } from './typeface.ts';
import type { Notice } from './useNotice.ts';
import type { Shelf } from './useShelf.ts';
import type { Story } from './useStory.ts';
import type { Travel } from './useTravel.ts';
import type { Walk } from './useWalk.ts';
import { helloFrom, recapDue } from './welcome.ts';

type Desk = { shelf: Shelf; notice: Notice; walk: Walk; trip: Travel; resume: Story['resume']; show: (o: Overlay | null) => void };

export function coverOf({ shelf, notice, walk, trip, resume, show }: Desk) {
  const { act } = shelf, { at } = walk;
  const open = (slot: number, book: SaveData, fresh: boolean) => {
    const data = tended(book);
    shelf.open(slot, data);
    walk.reset();
    sun.open(data.settings.reducedMotion);
    walk.walked.current = data.progress.walked.map((p) => [...p]);
    const pos = data.player.mapPos, road = placeOf(pos), stay = zones.find((z) => z.id === pos?.zone);
    if (pos?.zone === 'kingdom') at.current = pos.at;
    else if (road) at.current = road; // 舊版停在長路上的存檔
    else if (stay) at.current = gateOf(stay);
    else at.current = START;
    if (fresh) act({ type: 'time', mode: data.settings.time }); else notice.cheer(act({ type: 'tick' }).gains);
    if (sound.chosen !== null && sound.chosen !== data.settings.sound) act({ type: 'sound', on: sound.chosen });
    if (pos && stay) trip.goZone(stay, pos.at);
    else if (fresh) { trip.goZone(homeZone); show(resume(homeZone.story)); }
    else trip.goKingdom();
    const now = new Date();
    if (!fresh && recapDue(data, now)) { const hello = helloFrom(data, now); show({ kind: 'recap', ...(hello && { hello }) }); }
  };
  const openBook = (slot: number, data: SaveData, fresh = false) => trip.cross(`第 ${slot} 本`, async (live) => {
    void wholeFonts();
    await needPacks([...(fresh ? zonePacks(homeZone.id) : []), ...savePacks(data)]);
    const z = fresh ? homeZone : zones.find((e) => e.id === data.player.mapPos?.zone);
    if (!live()) return;
    if (z) await walk.world!.prepare(trip.spritesOf(z), z, lookOf(z, data.progress), live);
    else {
      // 和進場一樣先退霧、找可走的岸，備的地磚才對得上。舊長路存檔可能離實際落腳點很遠。
      const pos = data.player.mapPos, at = pos?.zone === 'kingdom' ? pos.at : placeOf(pos) ?? START;
      await trip.fetchLand(live, realm().retreat(mistOf(data.progress)).settle(...at), data);
    }
    // 先等字型，免得孩子看著地圖上的字換樣子；別的都到了還沒有來，就先用手機的字型進去，到了再重畫（world/lettering.ts）
    await fontsReady();
  }, () => open(slot, data, fresh));
  return {
    openBook,
    /** 封面好了：先抓整套字型，再抓隊伍和地圖圖示，翻開哪一本都用得到。斷線或切到背景就等回來再抓，省流量就等按下去再抓 */
    settle: async (): Promise<void> => {
      await fontsBehind();
      walk.world?.rehearse();
      if (mayFetch()) await walk.world?.party();
    },
    /** 所有人都從第一卷讀起；題目的深淺另外照各科程度 */
    begin: (slot: number) => openBook(slot, defaultSave(), true),
    /** 孩子還在看開場，先把長明城的劇本和前幾場要用的題庫抓回來。一次一包，網路慢或切到背景就停；沒抓到也不說，按下去時會再抓 */
    ahead: async (): Promise<void> => {
      for (const id of [...zonePacks(homeZone.id), ...savePacks(defaultSave())]) {
        if (!canWarm()) return;
        try { await needPacks([id]); } catch { return; }
      }
    },
    backToTitle: () => { trip.halt(); shelf.close(); show(null); walk.setWhere('title'); },
  };
}
export type Cover = ReturnType<typeof coverOf>;
