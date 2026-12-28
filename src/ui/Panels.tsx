import { lazy, Suspense, useMemo } from 'react';
import { again } from '../../assets/runtime/steady.ts';
/** 打開的面板：行囊，或四組分頁中的一頁。翻頁的規則在 pages.ts */
import { TABLE, tableAt } from '../engine/closing.ts';
import type { GameAction } from '../save/actions.ts';
import type { SaveData } from '../save/types.ts';
import { doorTo } from './aims.ts';
import { Bag } from './Bag.tsx';
import { foes, zoneById } from './content.ts';
import { stopOf, type Overlay } from './flow.ts';
import type { Seek } from './FoeHome.tsx';
import { Companions, Guide } from './Guide.tsx';
import { Drill, Journal } from './Journal.tsx';
import { Lineage } from './Lineage.tsx';
import { Nest, swallowed } from './Nest.tsx';
import { PANELS, tabsOf } from './panels.ts';
import { Record } from './Record.tsx';
import { Report } from './Report.tsx';
import { Leaf, Ribbon } from './Ribbon.tsx';
import { Settings } from './Settings.tsx';
import { SkillTree } from './SkillTree.tsx';
import { TownMap } from './TownMap.tsx';
import type { Play } from './usePlay.ts';
import { Speech } from './voice.ts';

type Panel = Extract<Overlay, { kind: 'panel' }>;
type Sheet = { play: Play; save: SaveData; o: Panel; head: React.ReactNode };

function Home({ play, save, o, head }: Sheet) {
  const { shelf: { act }, notice: { cheer }, battle, show } = play;
  return <Nest head={head} first={o.say} save={save} friends={foes.filter((f) => save.progress.restored.includes(f.id))}
    act={(a) => { const r = act(a); cheer(r.gains); return r; }}
    onPractice={(f) => battle.fight({ foe: f.id, object: null, next: null, script: null })}
    onDoors={() => show({ kind: 'hearts', at: null, won: false })}
    onEvolve={(hearts) => {
      const from = save.dragon.stage, { gains, save: now } = act({ type: 'evolve', hearts });
      if (gains.stage) show({ kind: 'evolve', from, to: gains.stage, look: now.dragon.look, heart: hearts[0]! });
    }} />;
}

/** 帶路去找住下來的失名者。人在城裡，就等走上大道再出發 */
const seeker = ({ walk: { where }, trip: { seek }, notice: { tell }, show }: Play): Seek => ({ id, name, at }) => {
  seek({ id, name, at }); show(null);
  tell(where === 'kingdom' ? `帶你去找${name}` : `按「離開」走上大道，就帶你去找${name}`);
};

function Notes({ play, save, tab, head }: Sheet & { tab: 'tasks' | 'finds' }) {
  const { shelf: { act }, notice: { tell, cheer }, walk: { where, zone }, trip: { errand, bound, seek }, story, show } = play;
  return <Speech.Provider value={{ on: save.settings.voice, subtitle: save.settings.subtitle, sea: save.settings.sea }}>
    <Journal head={head} tab={tab} save={save} here={where === 'zone' ? zone.id : ''} onAgain={story.rerun}
      onTable={() => show({ kind: 'story', script: TABLE.quest, at: tableAt(save.progress) })} onGo={(id) => { seek(null); errand.current = id; show(null); }}
      onSeek={seeker(play)}
      onLead={(t, quest) => {
        seek(null);
        act({ type: 'track', quest });
        // 在同一座城的另一區：和上方說的一樣，帶到那扇門
        const door = where === 'zone' ? doorTo(zone, zoneById(t.zone), save.progress) : -1;
        if (where === 'kingdom') bound.current = stopOf(zoneById(t.zone)).at;
        else if (t.zone === zone.id) errand.current = t.object ?? null;
        else if (door >= 0) errand.current = `exit-${door}`;
        else tell(`按「離開」走上大道，往${t.place}走`);
        show(null);
      }}
      onAnswer={(id, choice) => cheer(act({ type: 'answer', id, choice }).gains)} onDictate={(script) => show({ kind: 'dictation', script, back: 'tasks' })} /></Speech.Provider>;
}

// 第一次翻到地圖或自然圖鑑才下載測量資料。斷線仍可切頁或關閉，重新開頁會再試。
function AtlasPage({play,save,head,o:{tab}}:Sheet){
  const { walk, trip, aims, show }=play;
  const { where, zone }=walk;
  const {RealmMap,FieldGuide}=useMemo(()=>{
    const failed=()=>({default:()=> <Leaf head={head}><p>暫時拿不到這一頁。等連線恢復，再打開一次。</p></Leaf>});
    return {
      RealmMap:lazy<typeof import('./RealmMap.tsx').RealmMap>(()=>again(()=>import('./RealmMap.tsx')).then(m=>({default:m.RealmMap}),failed)),
      FieldGuide:lazy<typeof import('./nature/FieldGuide.tsx').FieldGuide>(()=>again(()=>import('./nature/FieldGuide.tsx')).then(m=>({default:m.FieldGuide}),failed)),
    };
  },[]);
  return <Suspense fallback={<Leaf head={head}><p>正在翻到這一頁…</p></Leaf>}>
    {tab==='nature'?<FieldGuide head={head} flags={save.progress.flags} companion={play.pages.scene.alone ? undefined : save}/>:
      <RealmMap head={head} save={save} at={walk.at.current} zone={where==='zone'?zone:null} target={aims?.heading} onRide={trip.ride}
        onWalk={where==='kingdom'?(z)=>{trip.seek(null);trip.bound.current=stopOf(z).at;show(null);}:undefined} onSeek={seeker(play)}/>}
  </Suspense>;
}

function Page(sheet: Sheet) {
  const { play, save, o: { tab }, head } = sheet;
  const { shelf, walk, trip, cover, pages, show } = play, { act, book } = shelf, { world, zone } = walk;
  switch (tab) {
    case 'party': return <Leaf head={head}><Companions save={save} alone={pages.scene.alone} /></Leaf>;
    case 'nest': return <Home {...sheet} />;
    case 'skills': return <SkillTree head={head} save={save} alone={pages.scene.alone} act={act} />;
    case 'lineage': return <Leaf head={head}><Lineage save={save} onLook={(look) => act({ type: 'look', look })}
      onReshape={(look, hearts) => { act({ type: 'reshape', look, hearts }); pages.turn('nest', swallowed(hearts[0]!, save.dragon.stage)); }} /></Leaf>;
    case 'tasks': case 'finds': return <Notes {...sheet} tab={tab} />;
    case 'nature': case 'map': return <AtlasPage {...sheet}/>;
    case 'drill': return <Speech.Provider value={{ on: save.settings.voice, subtitle: save.settings.subtitle, sea: save.settings.sea }}><Drill head={head} save={save}
      onAnswer={(id, given, strike) => act(typeof given === 'string' ? { type: 'hand', id, text: given } : { type: 'answer', id, choice: given, drill: true, ...(strike && { strike }) })} /></Speech.Provider>;
    case 'town': return world && <TownMap head={head} zone={trip.view(zone)} points={trip.explored.current} pins={trip.pins} here={world.zoneScene.where}
      onGo={(id) => { trip.seek(null); trip.errand.current = id; show(null); }} />;
    case 'record': return <Leaf head={head}><Record save={save} keep={{
      where: shelf.backend!.where, slot: book.current!.slot, state: book.current!.state, flawed: book.current!.flaws.length > 0, savedAt: book.current!.savedAt,
      onSave: () => { trip.mark(); return book.current!.saveNow(); }, onLeave: cover.backToTitle,
    }} /></Leaf>;
    case 'settings': return <Settings head={head} save={save} act={act} onNovel={() => play.novel('settings')} onTruth={(who) => play.truth(who, 'settings')} />;
    case 'report': return <Report head={head} save={save} onTruth={() => play.truth('parent', 'report')} />;
    case 'help': return <Leaf head={head}><Guide /></Leaf>;
  }
}

export function Panels({ play, save, o }: { play: Play; save: SaveData; o: Panel | Extract<Overlay, { kind: 'bag' }> }) {
  const { shelf: { act }, notice: { cheer }, trip, battle, pages, show } = play, { panel, scene, learn, care, missed } = pages, close = () => show(null);
  const tried = (a: GameAction) => { const r = act(a); cheer(r.gains); return r; };
  const head = o.kind === 'panel' && panel && <Ribbon name={PANELS[panel].name} tabs={tabsOf(panel, scene)} tab={o.tab}
    marks={{ skills: learn, nest: care, drill: missed }} onTab={pages.turn} onClose={close} />;
  return <div className="panel">
    {o.kind === 'bag'
      ? <Bag save={save} act={tried} onClose={close} onLift={(item) => battle.fight({ foe: 'ink-wraith', object: null, next: null, script: null, curse: item })}
          homeNearby={trip.homeNearby} onHome={trip.returnHome} />
      : <Page key={o.tab} play={play} save={save} o={o} head={head} />}
  </div>;
}
