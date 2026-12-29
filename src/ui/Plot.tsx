/** 種一塊地：撒種、看它長、收成、送人（docs/plots.md）。不催、不枯，沒來也沒關係 */
import { useState } from 'react';
import { gentleText } from '../../assets/gentle/display.ts';
import type { Crop, Zone } from '../content/schema.ts';
import { answeredOf, cropItem, growthOf, RIPE, YIELD } from '../engine/plots.ts';
import { countOf, type GameAction } from '../save/actions.ts';
import type { SaveData } from '../save/types.ts';
import { TRACE } from './art-list.ts';
import { sound } from './audio.ts';
import { cropById, cropIn, crops, plotAt } from './content.ts';
import { Plate } from './Plate.tsx';
import { Back } from './Leave.tsx';
import { voice } from './voice.ts';

/** 這一階的圖：有這種作物自己的就用，還沒有就用共用的 */
const pictureOf = (crop: Crop | undefined, stage: number): string => (crop && stage && TRACE[`plot-${crop.id}-${stage}`]) || TRACE[`plot-${stage}`]!;
/** 還要多久，只給個大概 */
const pace = (n: number) => (n <= 20 ? '長得很快' : n <= 45 ? '要等一陣子' : '要等比較久');

/** 收成時學到的一件真事，和一句海語 */
const Learned = ({ crop }: { crop: Crop }) => <aside className="remark"><small>手札小註</small><b>{crop.name}</b>
  {TRACE[`plot-${crop.id}-3`] && <div className="looking short" role="img" aria-label={crop.name + '成熟的樣子'}><Plate src={TRACE[`plot-${crop.id}-3`]!} /></div>}
  <p>{crop.fact}</p>
  <p><button type="button" className="seaword" onClick={() => voice.say({ key: '', en: crop.line, speaker: '' })}><span><b lang="en">{crop.en}</b>　{crop.name}</span><q lang="en">{crop.line}</q></button></p></aside>;

export function PlotSheet({ zone, save, act, onClose }: { zone: Zone; save: SaveData; act: (a: GameAction) => boolean; onClose: () => void }) {
  const place = plotAt(zone.id)!, { progress } = save, mine = progress.plots[zone.id], crop = cropIn(mine), answered = answeredOf(progress);
  const stage = mine && crop ? growthOf(crop, mine.from, answered) : 0, [picked, setPicked] = useState<Crop | null>(null), [said, setSaid] = useState<{ name: string; said: string } | null>(null);
  const spare = place.crops.map(cropById).filter((c) => countOf(save, cropItem(c.id)) > 0), people = place.give.filter((g) => zone.objects.some((o) => o.name === g.name));
  const left = mine && crop && stage < 3 ? crop.steps[stage as 0 | 1 | 2] - (answered - mine.from) : 0;
  return <section className="sheet low plot"><Back to={onClose} />
    <h2>{place.name}</h2>
    <div className="scroll">
      {picked ? <><p className="sample">你收了 {YIELD} 份{picked.name}，放進行囊。小龍湊過來聞了又聞。</p><Learned crop={picked} /></>
        : said ? <p className="sample"><b>{said.name}</b>接過去，說：「{said.said}」</p>
        : <><div className="looking bed"><Plate src={pictureOf(crop, stage)} /></div>
          <p className="sample">{crop ? crop.looks[stage] : place.soil}</p>
          {crop && stage < RIPE && <p className="soft">再答 {left} 題，它就會有變化。不用趕，它會等你。</p>}
          {!crop && <><p className="soft">要種什麼？種下以後就放心去冒險，它自己會長。</p>
            <div className="seeds">{place.crops.map(cropById).map((c) => <button key={c.id} type="button" className="quiet" onClick={() => { sound.play('dig'); act({ type: 'plant', zone: zone.id, crop: c.id }); }}>
              種{c.name}<small>{pace(c.steps[2])}{progress.grown[c.id] ? `・收成過 ${progress.grown[c.id]} 次` : ''}</small></button>)}</div></>}
        </>}
    </div>
    {!picked && !said && spare.length > 0 && people.map((g) => <button key={g.name} type="button" className="quiet" onClick={() => { if (act({ type: 'give', zone: zone.id, item: cropItem(spare[0]!.id) })) setSaid(g); }}>
      送一份{spare[0]!.name}給{gentleText(g.name)}</button>)}
    {crop && stage === RIPE && !picked && !said ? <button type="button" className="go" onClick={() => { const c = crop; if (act({ type: 'harvest', zone: zone.id })) { sound.play('chest'); setPicked(c); } }}>收成</button>
      : <button type="button" data-back data-linger={!!(picked || said) || undefined} className="go" onClick={() => { if (picked || said) { setPicked(null); setSaid(null); } else onClose(); }}>{picked || said ? '好' : '回去走走'}</button>}
  </section>;
}

/** 手札「見聞」：種過的東西 */
export function CropShelf({ grown }: { grown: SaveData['progress']['grown'] }) {
  const had = crops.filter((c) => grown[c.id]);
  if (!had.length) return null;
  return <><h3>自己種出來的</h3><p className="soft">收成過 {had.length} 種，一共有 {crops.length} 種可以種。</p>{had.map((c) => <Learned key={c.id} crop={c} />)}</>;
}
