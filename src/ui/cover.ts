/** 封面：打開一本、開新的一本、回到封面 */
import { canWarm, mayFetch } from '../../assets/runtime/media.ts';
import { prepareMist } from '../../assets/map/atlas/Mist.ts';
import { sun } from '../../assets/map/daylight/sun.ts';
import { safePosition } from '../engine/map.ts';
import { departure } from '../engine/quest.ts';
import { SCALE } from '../engine/realm.ts';
import { tended } from '../save/actions.ts';
import { defaultSave, type SaveData } from '../save/types.ts';
import { lookOf } from './aims.ts';
import { sound } from './audio.ts';
import { homeZone, kingdom, zones } from './content.ts';
import { gateOf, START, type Overlay } from './flow.ts';
import { openInside } from './inside-door.tsx';
import { needPacks, savePacks, zonePacks } from './packs.ts';
import { placeOf, realm, standing } from './realm.ts';
import { fontsBehind, fontsReady, smallFonts, wholeFonts } from './typeface.ts';
import type { Notice } from './useNotice.ts';
import type { Shelf } from './useShelf.ts';
import type { Story } from './useStory.ts';
import type { Travel } from './useTravel.ts';
import type { Walk } from './useWalk.ts';
import { helloFrom, recapDue } from './welcome.ts';
import { landArt } from './world/land-images.ts';

type Desk = { shelf: Shelf; notice: Notice; walk: Walk; trip: Travel; resume: Story['resume']; show: (o: Overlay | null) => void };

/** 第幾次停在封面。翻開書就換一號，封面閒著時的備料看到換了就停手，不跟翻書搶網路，也不動地圖正在用的圖 */
let visit = 0;

/** 第一筆自動存檔可能比回報座標早。下載前就定好落腳點，免得先載野外、進去又缺城內圖。
 * 正常城內座標照留，舊版已在外地走主線的書不會被送回來。 */
export function openingSave(data: SaveData): SaveData {
  if (data.player.mapPos?.zone === homeZone.id || !departure(homeZone, data.progress, zones).locked) return data;
  const mapPos = { zone: homeZone.id, at: safePosition(homeZone) };
  return { ...data, player: { ...data.player, mapPos } };
}

export function coverOf({ shelf, notice, walk, trip, resume, show }: Desk) {
  const { act } = shelf, { at } = walk;
  const open = (slot: number, book: SaveData, fresh: boolean, foot?: ReturnType<typeof standing>) => {
    const data = tended(book);
    shelf.open(slot, data);
    walk.reset();
    walk.walked.current = data.progress.walked.map((p) => [...p]);
    const pos = data.player.mapPos, road = placeOf(pos), stay = zones.find((z) => z.id === pos?.zone);
    if (foot?.net) at.current = foot.at; // 路重鋪過，已經搬到新的路上
    else if (pos?.zone === 'kingdom') at.current = pos.at;
    else if (road) at.current = road; // 舊版停在長路上的存檔
    else if (stay) at.current = gateOf(stay);
    else at.current = START;
    // 搬過的馬上記下來，下次翻開就不會再搬
    if (foot?.net) act({ type: 'move', zone: 'kingdom', at: foot.at, net: foot.net });
    if (fresh) act({ type: 'time', mode: data.settings.time }); else notice.cheer(act({ type: 'tick' }).gains);
    sun.open(data.settings.reducedMotion,shelf.book?.current?.save.daily.date ?? data.daily.date);
    if (sound.chosen !== null && sound.chosen !== data.settings.sound) act({ type: 'sound', on: sound.chosen });
    if (fresh) { trip.goZone(homeZone); show(resume(homeZone.story)); }
    else if (pos && stay) trip.goZone(stay, pos.at);
    else trip.goKingdom();
    const now = new Date();
    if (!fresh && recapDue(data, now)) { const hello = helloFrom(data, now); show({ kind: 'recap', ...(hello && { hello }) }); }
  };
  const openBook = (slot: number, book: SaveData, fresh = false) => {
    const data = openingSave(book);
    let foot: ReturnType<typeof standing> | undefined;
    return trip.cross(`第 ${slot} 本`, async (live) => {
      visit++;
      void wholeFonts();
      await Promise.all([openInside(), needPacks([...(fresh ? zonePacks(homeZone.id) : []), ...savePacks(data)])]);
      const z = fresh ? homeZone : zones.find((e) => e.id === data.player.mapPos?.zone);
      if (!live()) return;
      // 剛才翻開別本又不去了，季節可能還是那一本的
      sun.term = undefined;
      if (z) await walk.world!.prepare(trip.spritesOf(z), z, lookOf(z, data.progress), live);
      else {
        // 和進場一樣先退霧、開路、找可走的岸，備的地磚才對得上。舊長路存檔可能離實際落腳點很遠。
        const pos = data.player.mapPos, at = pos?.zone === 'kingdom' ? pos.at : placeOf(pos) ?? START;
        foot = standing(data, at);
        await trip.fetchLand(live, foot.at, data);
      }
      // 先等字型，免得孩子看著地圖上的字換樣子；別的都到了還沒有來，就先用手機的字型進去，到了再重畫（world/lettering.ts）
      await fontsReady();
    }, () => open(slot, data, fresh, foot));
  };
  return {
    openBook,
    /**
     * 封面好了，照一定用得到的順序：封面的字換好以後備著色器和混音臺，只有天氣那一小包要下載；同時抓整套字型，再來是翻開書以後的畫面、隊伍和地圖圖示，翻開哪一本都用得到。
     * 斷線或切到背景就等回來再抓，省流量就等按下去再抓。
     * last：最近那一本，「繼續」指的就是它。網路夠快才先抓它要的題庫和劇本；翻開別本時那些就白抓了
     */
    settle: async (last?: SaveData): Promise<void> => {
      const mine = ++visit, idle = () => mine === visit;
      const whole = fontsBehind();
      await smallFonts;
      walk.world?.rehearse(mayFetch());
      // 最近那一本關了聲音，按下去也不會響，就不必備
      if (sound.chosen ?? last?.settings.sound ?? true) setTimeout(() => sound.prepare(), 700);
      await whole;
      if (!idle()) return;
      // 抓不到都不說，按下去時會再抓
      try {
        if (mayFetch()) await openInside();
        if (mayFetch()) await walk.world?.party();
        if (!last) return;
        last = openingSave(last);
        for (const id of savePacks(last)) { if (!idle() || !canWarm()) return; await needPacks([id]); }
        const pos = last.player.mapPos;
        if (pos?.zone === 'kingdom' && idle() && canWarm()) { landArt.enter(realm(), pos.at); await prepareMist(kingdom.size, SCALE); }
      } catch (e) { console.warn('封面閒著時沒有先備好', e); }
    },
    /** 所有人都從第一卷讀起；題目的深淺另外照各科程度 */
    begin: (slot: number) => openBook(slot, defaultSave(), true),
    /**
     * 孩子還在看開場，先把第一頁要用的抓回來：翻開書以後的畫面、長明城的劇本、題庫，再來是整套字型和長明城的圖。
     * 略過開場的孩子只讓出一兩秒，所以排在前面的是後面都要等它的那幾樣。題庫一次一包，網路慢或切到背景就停；沒抓到也不說，按下去時會再抓
     */
    ahead: async (): Promise<void> => {
      const mine = visit, go = () => mine === visit && canWarm(), pages = canWarm() ? openInside().catch(() => undefined) : undefined;
      for (const id of [...zonePacks(homeZone.id), ...savePacks(defaultSave())]) {
        if (!canWarm()) return;
        try { await needPacks([id]); } catch { return; }
      }
      await pages;
      if (go()) await wholeFonts();
      if (go()) await walk.world?.fetchTown(trip.spritesOf(homeZone), homeZone.ground, go);
    },
    backToTitle: () => { trip.halt(); shelf.close(); show(null); walk.setWhere('title'); },
  };
}
export type Cover = ReturnType<typeof coverOf>;
