/**
 * 翻開書以後才看得到的：抬頭顯示、搖桿、旅伴的話、故事、戰鬥、面板和蓋在地圖上的那一張。
 * 另外一包（inside-door.tsx），翻開書以前等到，主程式不可以直接引用這個檔，也不可以引用它帶的畫面。
 */
import { crestOf } from '../engine/crest.ts';
import { nextStop } from '../engine/quest.ts';
import { taipeiDate } from '../save/actions.ts';
import type { SaveData } from '../save/types.ts';
import { useEffect, useRef } from 'react';
import { content, homeZone, journey, quests, stoneAt, zones } from './content.ts';
import { Dock } from './Dock.tsx';
import { Dodge } from './Dodge.tsx';
import { Fights } from './Fights.tsx';
import { Forge } from './Forge.tsx';
import { Hearts } from './Hearts.tsx';
import { Hud, routeOf } from './Hud.tsx';
import { handy, Nearby } from './Nearby.tsx';
import { Evolve } from './Nest.tsx';
import { Overheard } from './Overheard.tsx';
import { needPacks, zonePacks } from './packs.ts';
import { Panels } from './Panels.tsx';
import { PartEnd } from './PartEnd.tsx';
import { newMark, roadTrigger } from './nature/observations.ts';
import { Recap } from './Recap.tsx';
import { Closed, Survey } from './Sheets.tsx';
import { Shop } from './Shop.tsx';
import { Status, teaching, TIP_LEARN } from './Status.tsx';
import { Stick } from './Stick.tsx';
import { Telling } from './Telling.tsx';
import type { Play } from './usePlay.ts';
import { RIDES, TIP, walks } from './walk-tip.ts';
import { ChoreSheet } from './Folk.tsx';
import { MendSheet } from './Mend.tsx';
import { PlotSheet } from './Plot.tsx';
import { StoneSheet } from './Stones.tsx';
import { dragonBeside } from './met.ts';
import { Lookout } from './Wayside.tsx';
import { Toast } from './Toast.tsx';

/** 其他蓋在地圖上的一張；故事在 Telling，戰鬥在 Fights，面板在 Panels */
function Overlays({ play, save }: { play: Play; save: SaveData }) {
  const { shelf: { act, book }, notice: { cheer, ready }, walk: { world, where, zone, travel }, trip, battle, pages: { turn }, aims, overlay: o, show } = play;
  const close = () => show(null);
  switch (o?.kind) {
    case 'bridge': return <section className="sheet low">
      <h2>橋頭的空石牌</h2>
      <p>守橋人指著石牌。「從前過橋的人，都會念一遍橋名。你看，連最後一個字也淡了。」</p>
      <p className="soft">替這座橋喚回名字，往後就能自由通行。</p>
      <div className="row"><button type="button" data-back className="quiet" onClick={() => { if (play.events.current(o)) close(); }}>先回岸上</button>
        <button type="button" className="go" onClick={() => { if (play.events.current(o)) battle.fight({ bridge:o.bridge, foe:'bridge-colossus', object:null, next:null, script:null }); }}>替橋喚名</button></div>
    </section>;
    case 'wayside': return <Lookout withDragon={dragonBeside(save)} key={o.id} id={o.id} flags={save.progress.flags} onSkip={() => { if (play.events.current(o)) close(); }} onClose={(record = o.id) => {
      if (!play.events.current(o) || !book.current) return;
      const flag = newMark(record, book.current.save.progress.flags);
      if (flag) act({ type: 'flag', flag });
      close();
    }} />;
    case 'mend': return <MendSheet zone={zone} save={save} act={(a) => { const r = act(a); cheer(r.gains); trip.redress(); return !r.refused; }} onClose={close} />;
    case 'plot': return <PlotSheet zone={trip.view(zone)} save={save} act={(a) => { const r = act(a); if (a.type !== 'plant') cheer(r.gains); trip.redress(); return !r.refused; }} onClose={close} />;
    case 'stone': return <StoneSheet stone={stoneAt(zone.id)!} save={save} act={act} onClose={close} />;
    case 'chore': return <ChoreSheet key={o.on} zone={zone} on={o.on} save={save} act={(a) => { const r = act(a); cheer(r.gains); trip.redress(); return !r.refused; }} onClose={close} />;
    case 'shop': return <Shop shop={content.shop(o.id)!} zone={zone.id} save={save} onClose={close}
      act={(a) => { const r = act(a); if (a.type === 'haggle') cheer(r.gains); return r; }} />;
    case 'forge': return <Forge save={save} act={act} onClose={close} />;
    case 'ferry': {
      const { destination, guided } = o.offer;
      const answer = (board: boolean) => { if (play.events.answer(o.offer, board)) close(); };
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

/** 走在書裡的每一層。順序就是疊的順序 */
export default function Inside({ play, save }: { play: Play; save: SaveData }) {
  const { shelf: { book, act }, notice, walk, trip, pages, aims, overlay: o } = play, { toast, wait } = notice, { free } = trip, { heed, scene, panel, missed } = pages;
  const { world, where, zone, guiding } = walk, tipped = walks(save.progress, homeZone.story);
  const active = play.turn === '自由走動';
  const offer = active ? roadTrigger(walk, save) : null;
  const rides = useRef(0), quiet = active && !toast && !handy(walk, offer);
  // 帶路走過幾次，也算會走了
  useEffect(() => { if (guiding && !tipped && ++rides.current >= RIDES) act({ type: 'flag', flag: TIP }); }, [guiding]);
  // 鎮上變了樣的那一句：書頁都闔上、前一句也說完了，才指給孩子看
  const { aside, setAside, point } = notice, home = where === 'zone' ? zone.id : '';
  useEffect(() => {
    if (!aside || !free || toast) return;
    if (aside.zone !== home) return setAside(null);
    const soon = setTimeout(() => { setAside(null); point(aside.text); }, 900);
    return () => clearTimeout(soon);
  }, [aside, free, !toast, home]);
  // 野外沿路走仍能聽見旅伴說話。城鎮帶路、任務、提示與遇敵優先。
  const hush = play.companion !== '等待合適的時機';

  return <>
    {free && <Hud play={play} />}
    {free && <button type="button" className="cog" aria-label="系統：存檔、設定、說明" onClick={() => pages.openPanel('system')} />}
    <Stick hidden={!free} tip={!tipped && !(quiet && teaching(save, scene.alone, heed, panel === 'mates'))}
      onPush={() => { if (free && book.current && !book.current.save.progress.flags.includes(TIP)) act({ type: 'flag', flag: TIP }); }} />
    {world && <Overheard reportSightings={walk.reportSightings} zone={where === 'zone' ? zone.id : where === 'kingdom' ? 'kingdom' : null} open={!hush} indoors={() => world.zoneScene.indoors} save={save} act={act} />}
    {where === 'kingdom' && <Dodge open={free && !wait} crowded={!!toast} met={o?.kind === 'meet' || o?.kind === 'battle'} save={save} act={act} />}
    {active && <Nearby offer={offer} play={play} save={save} />}
    <Toast notice={notice} overlay={o} free={free} />
    <Telling play={play} save={save} />
    <Fights play={play} save={save} />
    {(o?.kind === 'bag' || o?.kind === 'panel') && <Panels play={play} save={save} o={o} />}
    {heed && (free || o?.kind === 'bag' || o?.kind === 'panel') && !(scene.town && trip.later(zone)) &&
      <Dock open={o?.kind === 'bag' ? 'bag' : panel} leave={scene.town && !scene.early} missed={missed} onPress={pages.press}>
        <Status save={save} alone={scene.alone} heed={scene.early ? { ...heed, hungry: false, grow: false } : heed} open={panel === 'mates'} quiet={quiet}
          onTold={() => act({ type: 'flag', flag: TIP_LEARN })}
          onOpen={() => pages.openPanel('mates')} /></Dock>}
    <Overlays play={play} save={save} />
  </>;
}
