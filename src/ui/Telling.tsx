import { TRACE } from './art-list.ts';
import { useArt } from './Opening.tsx';
import { gentleName, gentleText } from '../../assets/gentle/display.ts';
import { available } from '../../assets/gentle/quiz.ts';
/** 正在讀的東西：一段故事、聽寫、一句對話、重讀。讀到哪裡由 useStory.ts 記 */
import { echoes } from '../../assets/map/memory/echoes.ts';
import type { ZoneObject } from '../content/schema.ts';
import { ASKED, askName } from '../engine/crest.ts';
import { hasAgain, marksOf } from '../engine/paths.ts';
import { objectsOf } from '../engine/map.ts';
import { changedTalk, has } from '../engine/quest.ts';
import { beatNow, retell } from '../engine/retell.ts';
import type { SaveData } from '../save/types.ts';
import { sawFlags, townOf } from './aims.ts';
import { PEOPLE } from './art.ts';
import { AskName } from './Coda.tsx';
import { folkAt, folkName, foeById, heardIn, quests, scriptOf } from './content.ts';
import { Sign } from './Folk.tsx';
import { Dictation } from './Dictation.tsx';
import { gainText, type Overlay } from './flow.ts';
import { Back } from './Leave.tsx';
import { stampOf, stations } from './realm.ts';
import { Retelling } from './Retelling.tsx';
import { Bubble, StoryPanel } from './StoryPanel.tsx';
import type { Play } from './usePlay.ts';
import { Speech, voice } from './voice.ts';

type Page<K extends Overlay['kind']> = { play: Play; save: SaveData; o: Extract<Overlay, { kind: K }> };

function Tale(page: Page<'story'>) {
  const { play: { shelf: { act }, trip, show }, save, o } = page;
  return !o.again && askName(save, o.script) ? <AskName onSkip={() => act({ type: 'flag', flag: ASKED })} onLeave={() => { show(null); trip.redress(); }} /> : <Pages {...page} />;
}
function Pages({ play, save, o }: Page<'story'>) {
  const { shelf: { book, act }, notice: { tell, cheer, setAside }, walk: { world, zone }, trip, story, battle, show } = play, { redress } = trip;
  const { stand, keep, resume } = story, script = scriptOf(o.script), { quest, tale } = script;
  const progress = () => book.current!.save.progress;
  /** 走完一段：先停下來，下一段在別的地方 */
  const stop = (turns: readonly string[]) => {
    const done = (o.beat ?? stand(o.script, o.again).beat) + 1;
    if (o.again) { keep(o.script, null, done, turns, true); return show(resume(o.script, undefined, true)); }
    if (quest) tell(quest.title, done === 1 ? 'accepted' : 'progress');
    keep(o.script, null, done, turns);
    if (quest && quest.thread !== 'main') act({ type: 'track', quest: o.script });
    show(null); redress();
  };
  const end = (ending: string, test: boolean) => {
    const before = townOf(zone, save.progress), { gains, refused } = act({ type: 'ending', chapter: o.script, ending }), after = townOf(zone, progress());
    if (refused) return show(null); // 連點兩下：第一下已經完成了
    const left = after?.traces.filter((t) => t.name && !before?.traces.includes(t)) ?? [];
    if (left.length) setAside({ zone: zone.id, text: after!.stage > before!.stage ? after!.text : `${zone.name}有些地方不一樣了，會閃的就是` });
    if (o.again) tell(`〈${script.title}〉這一次怎麼走的，也寫進手札了`);
    else if (quest || tale) tell(`${script.title}　${gainText(gains)}`, 'completed');
    else cheer(gains);
    if (tale?.station) { act({ type: 'flag', flag: stampOf(tale.station) }); story.setHeard(stations.find((s) => s.id === tale.station)?.name ?? null); }
    if (tale) world!.kingdomScene.relabel(); // 路邊故事不改變城鎮，只換上讀過的記號
    else if (quest) redress();
    else if (zone.home) redress();
    else world!.zoneScene.restore(redress);
    show(test ? { kind: 'dictation', script: o.script } : null);
  };
  /** 離開以後回來找誰接著讀 */
  const finder = () => {
    if (o.again) return '翻開手札，再按一次「再走一次」';
    const object = script.beats[beatNow(script.beats.length, stand(o.script))]?.object, near = tale ? undefined : objectsOf(trip.view(zone)).find((e) => e.id === object);
    return near ? `回來${near.kind === 'npc' ? '找' : '看'}「${folkName(near.name)}」` : '再走回這裡';
  };
  return <Speech.Provider value={{ on: save.settings.voice, subtitle: save.settings.subtitle, sea: save.settings.sea }}>
    <StoryPanel key={`${o.script}/${o.at}`} story={script} at={o.at} until={o.until} again={o.again} finder={finder()} onLeave={() => { show(null); redress(); }}
      holds={(flag) => (o.again ? hasAgain(progress(), o.script, marksOf(script.nodes), flag) : has(progress(), flag))}
      told={() => { const s = progress().story[o.script]; return retell(script, o.again ? s?.again && { ...s.again, ending: null } : s); }}
      onAt={(id, turns) => keep(o.script, id, undefined, turns, o.again)}
      onAnswer={(id, choice) => cheer(act({ type: 'answer', id, choice, ...(o.again && { drill: true }) }).gains)}
      onBattle={(foe, next, turns, tune) => {
        if (!o.again) return battle.fight({ foe, ...(tune && { tune }), object: null, next, script: o.script, turns });
        // 再走一次不必重打，也不會再拿一次獎勵
        keep(o.script, next, undefined, turns, true); tell(`${gentleName(foe, foeById(foe).name)}還記得自己的名字，不用再打一次`); show(resume(o.script, next, true));
      }}
      onFlag={(flag) => act({ type: 'flag', flag, ...(o.again && { chapter: o.script }) })} onGrade={story.regrade} onStop={stop}
      hear={save.settings.voice && heardIn(script).some((h) => available(h) && voice.canSay(h.key))}
      onShut={() => { if (progress().story[o.script]?.ending) keep(o.script, null); show(null); redress(); }} onEnding={end} /></Speech.Provider>;
}

function Talk({ play, save, o }: Page<'talk'>) {
  const { shelf: { act }, walk: { world, zone }, aims, show } = play, { progress } = save;
  /** 故事解開之後，鎮民會說不同的話 */
  const words = (e: ZoneObject) => (e.changed && e.talk) || changedTalk(quests, zone.id, e.id, progress) || (aims?.restored && e.later) || e.talk || [];
  // 先走完原有任務與對話，讀完新增的最後一句才留下足跡。
  const echo = echoes(zone, progress).find((e) => !e.read && e.object === o.o.id);
  const lines = [...(o.hello ? [o.hello] : []), ...(o.o.tended ?? []), ...(o.o.tended && !o.o.changed ? [] : words(o.o)), ...(o.o.left ?? []).flatMap((t) => t.talk ?? []), ...(echo ? [echo.text] : [])];
  const sign = folkAt(zone.id)?.signs.find((s) => s.on === o.o.id);
  // 說到一半離開，不算聽過；再按一次就從頭說
  return <><Bubble key={o.line} below={sign && o.line === 0 && save.settings.sea !== 'off' ? <Sign sign={sign} /> : <CloseUp of={o.o} />} who={folkName(o.o.name)} face={o.o.kind === 'npc' ? PEOPLE[o.o.name] ?? '' : undefined} text={gentleText(lines[o.line]!)}
    onNext={() => {
      if (o.line + 1 < lines.length) return show({ ...o, line: o.line + 1 });
      if (echo) act({ type: 'flag', flag: echo.flag });
      for (const flag of sawFlags(o.o, progress)) act({ type: 'flag', flag });
      world!.zoneScene.dim(o.o.id);
      show(o.o.shop ? { kind: 'shop', id: o.o.shop } : o.o.forge ? { kind: 'forge' } : null);
    }} /><Back to={() => { voice.stop(); show(null); }} /></>;
}

export function Telling({ play, save }: { play: Play; save: SaveData }) {
  const { shelf: { act }, notice: { cheer }, pages: { turn }, overlay: o, show } = play;
  switch (o?.kind) {
    case 'story': return <Tale play={play} save={save} o={o} />;
    case 'talk': return <Talk play={play} save={save} o={o} />;
    case 'dictation': return <Dictation script={scriptOf(o.script)} grade={save.player.grade} seen={save.progress.seen}
      onAnswer={(id, text) => cheer(act({ type: 'dictate', id, text }).gains)} onDone={() => { voice.stop(); if (o.back) turn(o.back); else show(null); }} />;
    case 'again': return <Retelling story={scriptOf(o.script)} told={retell(scriptOf(o.script), save.progress.story[o.script])}
      done="走回小路" onClose={() => show(null)} />;
    default: return null;
  }
}

/** 數量是線索的東西，只有玩家看它時才用同一張透明圖放大。換階段不沿用上一張。 */
export function CloseUp({ of: { sprite, name } }: { of: ZoneObject }) {
  const tall = CLOSE[sprite], src = tall && TRACE[sprite.slice(6).split('|')[0]!];
  return src ? <Plate key={src} src={src} name={name} tall={tall} /> : null;
}
/** 哪幾樣會放大、放到多高（像素）。連備用的圖一起認：市集的馬鈴薯也借用番薯枝那張圖，它不放大。番薯枝是橫的一排，放矮一點 */
export const CLOSE: Record<string, number> = { 'trace-wheat-ankle|detail-floor-sprout': 300, 'trace-potato-cup|detail-window-pot': 300, 'trace-potato-vine|detail-window-pot': 300, 'trace-potato-cuttings|detail-window-pot': 140 };

function Plate({ src, name, tall }: { src: string; name: string; tall: number }) {
  const url = useArt(src);
  return url ? <img src={url} alt={name} style={{
    display: 'block', height: `min(34vh, ${tall}px)`, maxWidth: '96%', objectFit: 'contain', boxSizing: 'border-box',
    // 墊一張紙，數的時候才不會和後面的房間混在一起
    padding: 10, background: '#f7ecd0f0', border: '2px solid #a5815088', borderRadius: 10,
    margin: '0 auto 8px', pointerEvents: 'none', boxShadow: '0 3px 8px #24130980',
  }} /> : null;
}
