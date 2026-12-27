import horse from '../../assets/foes/lost-courier-horse-restored.webp';
import cups from '../../assets/foes/tankard-imp-blank.webp';
import imp from '../../assets/foes/tankard-imp-restored.webp';
import measure from '../../assets/foes/grain-measure-restored.webp';
import gargoyle from '../../assets/foes/gate-gargoyle-restored.webp';
import gargoyleBlank from '../../assets/foes/gate-gargoyle-blank.webp';
import cairnHound from '../../assets/foes/cairn-hound-restored.webp';
import armorBlank from '../../assets/foes/hollow-armor-blank.webp';
import armor from '../../assets/foes/hollow-armor-restored.webp';
import straw from '../../assets/foes/straw-guard-restored.webp';
import treant from '../../assets/foes/old-treant-restored.webp';
import ox from '../../assets/foes/stone-ox-restored.webp';
import wyvern from '../../assets/foes/parchment-wyvern-restored.webp';
import wyvernBlank from '../../assets/foes/parchment-wyvern-blank.webp';
import siren from '../../assets/foes/prow-siren-restored.webp';
import crab from '../../assets/foes/net-crab-restored.webp';
import crabBlank from '../../assets/foes/net-crab-blank.webp';
import fogBell from '../../assets/foes/fog-bell-restored.webp';
import lampMoth from '../../assets/foes/lamp-moth-restored.webp';
import tornBanner from '../../assets/foes/torn-banner-restored.webp';
import riverSerpent from '../../assets/foes/river-serpent-restored.webp';
import thunderbird from '../../assets/foes/half-thunderbird-restored.webp';
import mimicBlank from '../../assets/foes/chest-mimic-blank.webp';
import mimic from '../../assets/foes/chest-mimic-restored.webp';
import treantBlank from '../../assets/foes/old-treant-blank.webp';
import page from '../../assets/foes/loose-page-restored.webp';
import pageBlank from '../../assets/foes/loose-page-blank.webp';
import horseBlank from '../../assets/foes/lost-courier-horse-blank.webp';
import wraithBlank from '../../assets/foes/ink-wraith-blank.webp';
import oxBlank from '../../assets/foes/stone-ox-blank.webp';
import houndBlank from '../../assets/foes/cairn-hound-blank.webp';
import wraith from '../../assets/foes/ink-wraith-restored.webp';
import harpy from '../../assets/foes/quill-harpy-restored.webp';
import tomeBlank from '../../assets/foes/chained-tome-blank.webp';
import tome from '../../assets/foes/chained-tome-restored.webp';
import bookwormBlank from '../../assets/foes/bookworm-blank.webp';
import bookworm from '../../assets/foes/bookworm-restored.webp';
import sentinelBlank from '../../assets/foes/scale-sentinel-blank.webp';
import sentinel from '../../assets/foes/scale-sentinel-restored.webp';
import beamBlank from '../../assets/foes/beam-giant-blank.webp';
import beam from '../../assets/foes/beam-giant-restored.webp';
import harpyBlank from '../../assets/foes/quill-harpy-blank.webp';
import measureBlank from '../../assets/foes/grain-measure-blank.webp';
import fogBellBlank from '../../assets/foes/fog-bell-blank.webp';
import sheepBlank from '../../assets/foes/scraped-sheep-blank.webp';
import sheep from '../../assets/foes/scraped-sheep-restored.webp';
import barnacleBlank from '../../assets/foes/barnacle-knight-blank.webp';
import barnacle from '../../assets/foes/barnacle-knight-restored.webp';
import colossusBlank from '../../assets/foes/bridge-colossus-blank.webp';
import colossus from '../../assets/foes/bridge-colossus-restored.webp';
import griffinBlank from '../../assets/foes/windless-griffin-blank.webp';
import griffin from '../../assets/foes/windless-griffin-restored.webp';
import footprint from '../../assets/foes/last-footprint-restored.webp';
import { gentle } from '../../assets/gentle/mode.ts';
import { gentleUrl } from './battle-art.ts';
import { AVATARS } from './art-list.ts';

/** 在地圖上變成可交談對象的失名者也沿用本來的樣子。 */
export const COMPANIONS: Readonly<Record<string, string>> = {
  'lost-courier-horse-restored': horse, 'tankard-imp-blank': cups, 'tankard-imp-restored': imp,
  'grain-measure-restored': measure, 'gate-gargoyle-restored': gargoyle, 'gate-gargoyle-blank': gargoyleBlank, 'cairn-hound-restored': cairnHound, 'hollow-armor-blank': armorBlank, 'hollow-armor-restored': armor, 'straw-guard-restored': straw,
  'chest-mimic-blank': mimicBlank, 'loose-page-blank': pageBlank, 'loose-page-restored': page, 'chest-mimic-restored': mimic, 'old-treant-blank': treantBlank, 'parchment-wyvern-blank': wyvernBlank,
  'old-treant-restored': treant, 'stone-ox-restored': ox, 'parchment-wyvern-restored': wyvern, 'prow-siren-restored': siren, 'net-crab-restored': crab, 'net-crab-blank': crabBlank, 'fog-bell-restored': fogBell, 'half-thunderbird-restored': thunderbird,
  'river-serpent-restored': riverSerpent,
  
  'quill-harpy-restored': harpy, 'chained-tome-blank': tomeBlank, 'chained-tome-restored': tome,
  'lamp-moth-restored': lampMoth, 'torn-banner-restored': tornBanner,
  'lost-courier-horse-blank': horseBlank, 'ink-wraith-blank': wraithBlank, 'ink-wraith-restored': wraith, 'stone-ox-blank': oxBlank, 'cairn-hound-blank': houndBlank,
  'bookworm-blank': bookwormBlank, 'bookworm-restored': bookworm, 'scale-sentinel-blank': sentinelBlank, 'scale-sentinel-restored': sentinel, 'beam-giant-blank': beamBlank, 'beam-giant-restored': beam, 'quill-harpy-blank': harpyBlank, 'grain-measure-blank': measureBlank, 'fog-bell-blank': fogBellBlank,
  'scraped-sheep-blank': sheepBlank, 'scraped-sheep-restored': sheep, 'barnacle-knight-blank': barnacleBlank, 'barnacle-knight-restored': barnacle, 'bridge-colossus-blank': colossusBlank, 'bridge-colossus-restored': colossus, 'windless-griffin-blank': griffinBlank, 'windless-griffin-restored': griffin, 'last-footprint-restored': footprint,
};
export function avatarOf(code: string): string | undefined {
  if (gentle()) {
    const id = /^(.+)-(?:blank|restored)$/.exec(code)?.[1];
    if (id) return gentleUrl(id);
  }
  return AVATARS[code] ?? COMPANIONS[code];
}
