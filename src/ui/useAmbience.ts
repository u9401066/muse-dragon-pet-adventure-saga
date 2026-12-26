/** 跟著場面換的東西：配樂、希爾薇與幼龍在地圖上的樣子、裝備對走路的加成 */
import { useEffect } from 'react';
import { signature, travellers } from '../../assets/map/party/appearance.ts';
import { absent } from '../engine/company.ts';
import type { SaveData } from '../save/types.ts';
import { suitOf, wornItems } from './battle-art.ts';
import { sound } from './audio.ts';
import { scriptOf } from './content.ts';
import type { Overlay } from './flow.ts';
import { forgottenIn, memory } from './knight.ts';
import { perksIn } from './useBattle.ts';
import type { Story } from './useStory.ts';
import type { Walk } from './useWalk.ts';
import { attire, boots } from './world/link.ts';

type Scene = { walk: Walk; save: SaveData | null; overlay: Overlay | null; stand: Story['stand'] };

export function useAmbience({ walk: { world, where }, save, overlay: o, stand }: Scene) {
  const reading = o?.kind === 'story' && scriptOf(o.script).nodes[stand(o.script, o.again).at ?? o.at]?.type === 'passage';
  const quiet = reading || o?.kind === 'dictation' || (o?.kind === 'panel' && o.tab === 'nest') || o?.kind === 'shop';
  const tune = o?.kind === 'battle' || o?.kind === 'road' ? 'battle' : quiet ? 'quiet' : where === 'zone' ? 'town' : 'road';
  useEffect(() => sound.music(tune), [tune]);

  const dress = save && where !== 'title' ? { stage: save.dragon.stage, look: save.dragon.look, gear: save.equipment } : null;
  useEffect(() => { void travellers.change(dress); }, [dress && signature(dress)]);
  useEffect(() => () => { void travellers.change(null); }, []);
  /** 希爾薇在路上穿的行裝，跟戰鬥裡同一套 */
  const suit = save ? suitOf(wornItems(save.equipment)) : 'sylvie';
  useEffect(() => { void world?.dress(suit); }, [world, suit]);

  const perks = save && perksIn(save), away = !!save && absent('sylvie', save.progress);
  attire.away = away; memory.away = away; memory.gone = !!save && forgottenIn(save.progress); attire.resting = !!save && absent('dragon', save.progress);
  boots.pace = perks?.pace ?? 0; boots.sight = perks?.sight ?? 0;
}
