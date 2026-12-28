import { gentleText } from '../../assets/gentle/display.ts';
/** 遊戲主畫面：現在顯示哪個畫面。書封 → 大地圖 → 各地區；接線在 usePlay.ts，進度由 src/save 結算與保存 */
import { QuestBanner } from '../../assets/ui/kit.tsx';
import { crestOf } from '../engine/crest.ts';
import { petName } from '../engine/names.ts';
import { nextStop } from '../engine/quest.ts';
import { taipeiDate } from '../save/actions.ts';
import type { Backend } from '../save/book.ts';
import type { SaveData } from '../save/types.ts';
import { useEffect, useRef } from 'react';
import { Arrive } from './Arrive.tsx';
import { useSteadyTaps } from './steady-tap.ts';
import { sound } from './audio.ts';
import { useBack } from './back.ts';
import { content, homeZone, journey, quests, stoneAt, zones } from './content.ts';
import { DeskContext, type Desk } from './desk.ts';
import { Dock } from './Dock.tsx';
import { Fights } from './Fights.tsx';
import { useSheetFocus } from './focus.ts';
import { Forge } from './Forge.tsx';
import { Hearts } from './Hearts.tsx';
import { Hud, routeOf } from './Hud.tsx';
import { handy, Nearby } from './Nearby.tsx';
import { Evolve } from './Nest.tsx';
import { Overheard } from './Overheard.tsx';
import { parting } from './edition.ts';
import { needPacks, zonePacks } from './packs.ts';
import { Panels } from './Panels.tsx';
import { PartEnd } from './PartEnd.tsx';
import { Practice } from './Practice.tsx';
import { lookedAt } from './realm.ts';
import { Recap } from './Recap.tsx';
import { EditionContext, Renewed } from './Renewed.tsx';
import { Broken } from './Safe.tsx';
import { Closed, Conflict, Newer, Stuck, Survey, Waiting } from './Sheets.tsx';
import { Shop } from './Shop.tsx';
import { Status, teaching, TIP_LEARN } from './Status.tsx';
import { Stick } from './Stick.tsx';
import { Telling } from './Telling.tsx';
import { latest, Title } from './Title.tsx';
import { type Play, usePlay } from './usePlay.ts';
import { BUILD, VERSION } from './version.ts';
import { RIDES, TIP, walks } from './walk-tip.ts';
import { covering } from './world/link.ts';
import { finishedOf, Novel } from './book/Novel.tsx';
import { Truth } from './truth/doors.tsx';
import { readAll } from '../engine/novel.ts';
import { ChoreSheet } from './Folk.tsx';
import { MendSheet } from './Mend.tsx';
import { PlotSheet } from './Plot.tsx';
import { StoneSheet } from './Stones.tsx';
import { Lookout } from './Wayside.tsx';

/** 整個畫面的點擊聲；閱讀時換成翻頁聲 */
const click = (e: React.MouseEvent) => {
  const b = (e.target as Element).closest('button, label, .novel .tap');
  // 讀取靜音存檔時，等候讀檔的這次點擊也應保持安靜。
  if (b?.hasAttribute('data-muted')) return;
  sound.unlock();
  if (b) sound.play(b.matches('.bubble, .book .go, .letter .go, .tap') ? 'page' : 'tap');
};

const deskOf = ({ shelf: { save, act, book } }: Play): Desk => ({
  size: save?.settings.text ?? 'medium', resize: (size) => act({ type: 'text', size }),
  pace: save?.settings.pace ?? 'line', repace: (pace) => act({ type: 'pace', pace }),
  name: save?.player.name ?? '', sign: (name, first) => act({ type: 'sign', name, ...(first && { first }) }),
  dragon: petName(save?.dragon), figure: save?.dragon, callDragon: (name) => act({ type: 'callDragon', name }),
  markOf: (key) => book.current!.save.progress.marks[key], mark: (key, mark) => act({ type: 'bookmark', key, mark }),
});

/** 其他蓋在地圖上的一張；故事在 Telling，戰鬥在 Fights，面板在 Panels */
function Overlays({ play, save }: { play: Play; save: SaveData }) {
  const { shelf: { act }, notice: { cheer, ready }, walk: { world, where, zone, travel }, trip, battle, pages: { turn }, aims, overlay: o, show } = play;
  const close = () => show(null);
  switch (o?.kind) {
    case 'bridge': return <section className="sheet low">
      <h2>橋頭的空石牌</h2>
      <p>守橋人指著石牌。「從前過橋的人，都會念一遍橋名。你看，連最後一個字也淡了。」</p>
      <p className="soft">替這座橋喚回名字，往後就能自由通行。</p>
      <div className="row"><button type="button" data-back className="quiet" onClick={close}>先回岸上</button>
        <button type="button" className="go" onClick={() => battle.fight({ bridge:o.bridge, foe:'bridge-colossus', object:null, next:null, script:null })}>替橋喚名</button></div>
    </section>;
    case 'wayside': return <Lookout key={o.id} id={o.id} flags={save.progress.flags} onSkip={close} onClose={() => { act({ type: 'flag', flag: lookedAt(o.id) }); close(); }} />;
    case 'mend': return <MendSheet zone={zone} save={save} act={(a) => { const r = act(a); cheer(r.gains); trip.redress(); return !r.refused; }} onClose={close} />;
    case 'plot': return <PlotSheet zone={trip.view(zone)} save={save} act={(a) => { const r = act(a); if (a.type !== 'plant') cheer(r.gains); trip.redress(); return !r.refused; }} onClose={close} />;
    case 'stone': return <StoneSheet stone={stoneAt(zone.id)!} save={save} act={act} onClose={close} />;
    case 'chore': return <ChoreSheet key={o.on} zone={zone} on={o.on} save={save} act={(a) => { const r = act(a); cheer(r.gains); trip.redress(); return !r.refused; }} onClose={close} />;
    case 'shop': return <Shop shop={content.shop(o.id)!} zone={zone.id} save={save} onClose={close}
      act={(a) => { const r = act(a); if (a.type === 'haggle') cheer(r.gains); return r; }} />;
    case 'forge': return <Forge save={save} act={act} onClose={close} />;
    case 'ferry': {
      const { destination, guided, choose } = o.offer;
      const answer = (board: boolean) => { choose(board); close(); };
      return <section className="sheet low" role="dialog" aria-labelledby="ferry-heading">
        <h2 id="ferry-heading">三燈灣航線</h2>
        <p>要搭船往{destination}嗎？{guided ? '船會沿著航線前進，推動搖桿就能自己掌舵。' : '上船後，推動搖桿就能掌舵。'}</p>
        <div className="row">
          <button type="button" data-back className="quiet" onClick={() => answer(false)}>留在岸上</button>
          <button type="button" className="go" onClick={() => answer(true)}>搭船</button>
        </div>
      </section>;
    }
    case 'survey': return <Survey play={play} o={o} />;
    case 'hearts': return <Hearts save={save} today={taipeiDate(new Date())} at={o.at} won={o.won} onAt={(at) => show({ kind: 'hearts', at, won: false })}
      onEnter={battle.descend} onClose={() => turn('nest')} />;
    case 'evolve': return <Evolve from={o.from} to={o.to} look={o.look} heart={o.heart} crest={crestOf(save)}
      onDone={() => { if (where === 'zone') trip.goZone(zone, world!.zoneScene.where); else trip.goKingdom(); turn('nest'); }} />;
    case 'part': {
      const { progress, player: { grade } } = save, { part } = o, done = { ...progress, flags: [...progress.flags, part.flag] };
      return <PartEnd part={part} save={save} sequel={zones.some((z) => !z.home && z.grade === part.grade + 1)}
        next={nextStop(journey(grade), quests, done, grade)?.name}
        onClose={(first) => {
          act({ type: 'flag', flag: part.flag }); close();
          if (first) ready(() => needPacks(zonePacks(homeZone.id)), () => show({ kind: 'again', script: homeZone.story }));
        }} />;
    }
    case 'closed': return <Closed zone={o.zone} onClose={close} />;
    case 'recap': return <Recap save={save} hello={o.hello} here={where === 'zone' ? zone.id : null} place={where === 'zone' ? zone.name : '路上'} onClose={close}
      next={where === 'zone' ? aims?.aim?.objective ?? aims?.onward ?? '' : routeOf(travel, aims) ?? '四處走走，看看還有誰想找你幫忙'} />;
    default: return null;
  }
}

/** backend：由外層提供存檔位置（Muse space）；沒有就自動選帳號或瀏覽器 */
export function App({ backend, onPlay }: { backend?: Backend | undefined; /** 檢查面板用（main.tsx），平常沒有 */ onPlay?: ((play: Play) => void) | undefined }) {
  const play = usePlay(backend), { shelf, notice, walk, trip, cover, pages, aims, overlay: o, show } = play;
  const { book, save, act } = shelf, { toast, wait } = notice, { free } = trip, { heed, scene, panel, missed } = pages;
  const { world, where, zone, near, guiding } = walk;
  useEffect(() => onPlay?.(play));
  useSheetFocus(o);
  // 真的離開以前先記下位置、存好
  useBack(!!o || !!wait, () => { notice.tell(parting(play.edition.risky)); trip.mark(); void book.current?.flush(); });
  const steady = useSteadyTaps(), desk = deskOf(play), tipped = !!save && walks(save.progress, homeZone.story);
  const rides = useRef(0), quiet = free && !toast && !wait && !handy(walk);
  useEffect(() => { if (where === 'title') rides.current = 0; }, [where]);
  // 帶路走過幾次，也算會走了
  useEffect(() => { if (guiding && save && !tipped && ++rides.current >= RIDES) act({ type: 'flag', flag: TIP }); }, [guiding]);
  // 野外沿路走仍能聽見旅伴說話。城鎮帶路、任務、提示與遇敵優先。
  const hush = !free || !!book.current?.stuck || wait || toast || scene.alone || scene.early || !tipped ||
    (where === 'kingdom' ? !!(walk.chasing || walk.friend || walk.place || walk.beside) : guiding || near?.kind === 'foe' || (near && near.id === aims?.guide));

  return (<DeskContext.Provider value={desk}><EditionContext.Provider value={play.edition}>
    <main className="phone" data-text={desk.size} {...steady} onClick={click}>
      <div ref={walk.stage} className="stage" />
      {where === 'title' && <Title slots={shelf.slots} where={shelf.backend?.where ?? 'none'} ready={!!world} failed={walk.failed} error={shelf.error}
        onOpen={(i) => { const s = shelf.slots![i]; if (s && 'save' in s) cover.openBook(i, s.save); }} onNew={cover.begin} onDrawn={() => void cover.settle()} onAhead={() => void cover.ahead()}
        onLettered={play.lettered} onPractice={() => play.lettered(() => show({ kind: 'practice' }))} onNovel={() => play.novel()} onTruth={(who) => play.truth(who)} onRetry={shelf.list} onRemove={shelf.remove} onTake={shelf.take} fresh={play.edition.fresh} />}
      {free && play.edition.fresh && !toast && !book.current?.stuck && <Renewed onLater={play.edition.later} />}

      {free && <Hud play={play} />}
      {free && <button type="button" className="cog" aria-label="系統：存檔、設定、說明" onClick={() => pages.openPanel('system')} />}
      <Stick hidden={!free} tip={!!save && !tipped && !(quiet && teaching(save, scene.alone, heed, panel === 'mates'))}
        onPush={() => { if (free && book.current && !book.current.save.progress.flags.includes(TIP)) act({ type: 'flag', flag: TIP }); }} />
      <Arrive show={where === 'zone' && o?.kind !== 'battle'} />
      {save && world && <Overheard zone={where === 'zone' ? zone.id : where === 'kingdom' ? 'kingdom' : null} open={!hush} indoors={() => world.zoneScene.indoors} save={save} act={act} />}
      {free && save && <Nearby play={play} save={save} />}
      {toast && o?.kind !== 'battle' && o?.kind !== 'meet' && (toast.quest
        ? <div key={toast.id} ref={covering} className="sealed"><QuestBanner state={toast.quest} title={gentleText(toast.text)} /></div>
        : <p key={toast.id} ref={covering} className={free ? 'toast under' : 'toast'} role="status">{gentleText(toast.text)}</p>)}

      {save && <Telling play={play} save={save} />}
      {save && <Fights play={play} save={save} />}
      {save && (o?.kind === 'bag' || o?.kind === 'panel') && <Panels play={play} save={save} o={o} />}
      {save && heed && (free || o?.kind === 'bag' || o?.kind === 'panel') && !(scene.town && trip.later(zone)) &&
        <Dock open={o?.kind === 'bag' ? 'bag' : panel} leave={scene.town && !scene.early} missed={missed} onPress={pages.press}>
          <Status save={save} alone={scene.alone} heed={scene.early ? { ...heed, hungry: false, grow: false } : heed} open={panel === 'mates'} quiet={quiet}
            onTold={() => act({ type: 'flag', flag: TIP_LEARN })}
            onOpen={() => pages.openPanel('mates')} /></Dock>}
      {save && <Overlays play={play} save={save} />}
      {o?.kind === 'practice' && <Practice save={null} onAnswer={() => { /* 從封面進來的不留紀錄 */ }} onClose={() => show(null)} />}
      {o?.kind === 'novel' && <Novel save={save ? (readAll(save.progress) ? save : null) : finishedOf(shelf.slots)} onClose={() => show(o.back ? { kind: 'panel', tab: o.back } : null)} />}
      {o?.kind === 'truth' && <Truth who={o.who} save={save ?? latest(shelf.slots)?.save ?? null} onClose={() => show(o.back ? { kind: 'panel', tab: o.back } : null)} />}
      {wait && <Waiting wait={wait} onLater={notice.later} />}
      {where !== 'title' && book.current?.state === 'conflict' &&
        <Conflict book={book.current} here={where === 'zone' ? zone.name : '路上'} onOther={cover.backToTitle} />}
      {where !== 'title' && book.current?.state === 'newer' && <Newer onGoOn={() => void book.current!.goOn()} />}
      {where !== 'title' && book.current?.stuck && <Stuck book={book.current} show={free} />}
      {/* 蓋住整個畫面，排在最後面，返回才不會按到底下看不見的關閉鈕 */}
      {walk.lost && <Broken />}
      <small className="stamp" aria-hidden="true">{VERSION}・{BUILD}</small>
    </main></EditionContext.Provider></DeskContext.Provider>
  );
}
