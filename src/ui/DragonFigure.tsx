/** 冒險裡那條龍現在的樣子，認名以後疊上紋路。龍巢那一隻不用這個（docs/dragon-lineage.md 第 9 節） */
import { useContext, useEffect, useState } from 'react';
import { markings } from '../../assets/dragon/crest/index.ts';
import { NestDragon } from '../../assets/dragon/NestDragon.tsx';
import { crestAt, type Crest } from '../engine/crest.ts';
import { STAGE_NAME } from '../engine/growth.ts';
import type { DragonStage } from '../save/types.ts';
import { LOOK } from './art-list.ts';
import { ACTOR_ART, dragonActor } from './battle-art.ts';
import { urlNow, urlOf } from './bundle.ts';
import { DeskContext } from './desk.ts';

function Ink({ src }: { src: string }) {
  const [url, setUrl] = useState(() => urlNow(src));
  useEffect(() => {
    let live = true;
    urlOf(src).then(u => { if (live) setUrl(u); }, () => undefined);
    return () => { live = false; };
  }, [src]);
  return url ? <img className="crest" src={url} alt="" aria-hidden="true" onError={() => setUrl(undefined)} /> : null;
}

export function Lines({ stage, crest }: { stage: DragonStage; crest: Crest }) {
  const src = markings(stage, crest)?.idle;
  return src ? <Ink key={src} src={src} /> : null;
}

export const adventureIdle = (stage: DragonStage, look: string) =>
  (stage === 'juvenile' && LOOK[`${look}-idle`]) || ACTOR_ART[dragonActor(stage)]!.poses.idle;

export function DragonFigure({ stage, look, crest, className = '' }: { stage: DragonStage; look: string; crest: Crest; className?: string }) {
  return <span className={`dragon-now ${className}`}><NestDragon stage={stage} look={look} fallback={adventureIdle(stage, look)} alt={STAGE_NAME[stage]} /><Lines stage={stage} crest={crest} /></span>;
}

/** 劇本裡寫了 show: "dragon" 的那一格：牠現在多大、什麼樣子，就畫什麼樣子 */
export function DragonNow() {
  const { figure } = useContext(DeskContext);
  return figure && <DragonFigure {...figure} crest={crestAt(figure.stage)} className="big" />;
}
