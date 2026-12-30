import { wield } from '../../assets/battle/worn/grip.ts';
import { fitHelm } from '../../assets/battle/worn/headwear.ts';
import { bladeOf, fitBlade, fitShield } from '../../assets/battle/worn/blade.ts';
export { bladeOf } from '../../assets/battle/worn/blade.ts';
import { fitting, inherits } from '../../assets/battle/worn/templates.ts';
import { adjust, equipped, type Mount } from '../../assets/battle/worn/placement.ts';
import { thread } from '../../assets/battle/worn/thread.ts';
import { gentle } from '../../assets/gentle/mode.ts';
import { familiar } from '../../assets/gentle/display.ts';
import { tokens, wheel } from '../../assets/gentle/art.ts';
/** 喚名戰的圖片登記。主角、對手與背景缺圖時沿用墨線小人。 */
import { stageTextures } from '../../assets/dragon/battle.ts';
import { dragonProfile } from '../../assets/dragon/growth.ts';
import decoyDuck_blank from '../../assets/foes/decoy-duck-blank.webp';
import decoyDuck_charge from '../../assets/foes/decoy-duck-charge.webp';
import decoyDuck_restored from '../../assets/foes/decoy-duck-restored.webp';
import weathercock_blank from '../../assets/foes/weathercock-blank.webp';
import weathercock_charge from '../../assets/foes/weathercock-charge.webp';
import weathercock_restored from '../../assets/foes/weathercock-restored.webp';
import curlFern_blank from '../../assets/foes/curl-fern-blank.webp';
import curlFern_charge from '../../assets/foes/curl-fern-charge.webp';
import curlFern_restored from '../../assets/foes/curl-fern-restored.webp';
import boundaryStone_blank from '../../assets/foes/boundary-stone-blank.webp';
import boundaryStone_charge from '../../assets/foes/boundary-stone-charge.webp';
import boundaryStone_restored from '../../assets/foes/boundary-stone-restored.webp';
import sledDeer_blank from '../../assets/foes/sled-deer-blank.webp';
import sledDeer_charge from '../../assets/foes/sled-deer-charge.webp';
import sledDeer_restored from '../../assets/foes/sled-deer-restored.webp';
import snowGauge_blank from '../../assets/foes/snow-gauge-blank.webp';
import snowGauge_charge from '../../assets/foes/snow-gauge-charge.webp';
import snowGauge_restored from '../../assets/foes/snow-gauge-restored.webp';
import lostPunt_blank from '../../assets/foes/lost-punt-blank.webp';
import lostPunt_charge from '../../assets/foes/lost-punt-charge.webp';
import lostPunt_restored from '../../assets/foes/lost-punt-restored.webp';
import bellWether_blank from '../../assets/foes/bell-wether-blank.webp';
import bellWether_charge from '../../assets/foes/bell-wether-charge.webp';
import bellWether_restored from '../../assets/foes/bell-wether-restored.webp';
import strayChart_blank from '../../assets/foes/stray-chart-blank.webp';
import strayChart_charge from '../../assets/foes/stray-chart-charge.webp';
import strayChart_restored from '../../assets/foes/stray-chart-restored.webp';
import lonePlough_blank from '../../assets/foes/lone-plough-blank.webp';
import lonePlough_charge from '../../assets/foes/lone-plough-charge.webp';
import lonePlough_restored from '../../assets/foes/lone-plough-restored.webp';
import capeWatcher_blank from '../../assets/foes/cape-watcher-blank.webp';
import capeWatcher_charge from '../../assets/foes/cape-watcher-charge.webp';
import capeWatcher_restored from '../../assets/foes/cape-watcher-restored.webp';
import blankSignpost_blank from '../../assets/foes/blank-signpost-blank.webp';
import blankSignpost_charge from '../../assets/foes/blank-signpost-charge.webp';
import blankSignpost_restored from '../../assets/foes/blank-signpost-restored.webp';
import stillWell_blank from '../../assets/foes/still-well-blank.webp';
import stillWell_charge from '../../assets/foes/still-well-charge.webp';
import stillWell_restored from '../../assets/foes/still-well-restored.webp';
import loosePaver_blank from '../../assets/foes/loose-paver-blank.webp';
import loosePaver_charge from '../../assets/foes/loose-paver-charge.webp';
import loosePaver_restored from '../../assets/foes/loose-paver-restored.webp';
import beamGiant_blank from '../../assets/foes/beam-giant-blank.webp';
import beamGiant_charge from '../../assets/foes/beam-giant-charge.webp';
import beamGiant_restored from '../../assets/foes/beam-giant-restored.webp';
import lampMoth_blank from '../../assets/foes/lamp-moth-blank.webp';
import lampMoth_charge from '../../assets/foes/lamp-moth-charge.webp';
import lampMoth_restored from '../../assets/foes/lamp-moth-restored.webp';
import scrapedSheep_blank from '../../assets/foes/scraped-sheep-blank.webp';
import scrapedSheep_charge from '../../assets/foes/scraped-sheep-charge.webp';
import scrapedSheep_restored from '../../assets/foes/scraped-sheep-restored.webp';
import riverSerpent_blank from '../../assets/foes/river-serpent-blank.webp';
import riverSerpent_charge from '../../assets/foes/river-serpent-charge.webp';
import riverSerpent_restored from '../../assets/foes/river-serpent-restored.webp';
import waitingBoots_blank from '../../assets/foes/waiting-boots-blank.webp';
import waitingBoots_charge from '../../assets/foes/waiting-boots-charge.webp';
import waitingBoots_restored from '../../assets/foes/waiting-boots-restored.webp';
import lostCourierHorseGrey_blank from '../../assets/foes/lost-courier-horse-grey-blank.webp';
import lostCourierHorseGrey_charge from '../../assets/foes/lost-courier-horse-grey-charge.webp';
import lostCourierHorseGrey_restored from '../../assets/foes/lost-courier-horse-grey-restored.webp';
import scaleSentinel_blank from '../../assets/foes/scale-sentinel-blank.webp';
import scaleSentinel_charge from '../../assets/foes/scale-sentinel-charge.webp';
import scaleSentinel_restored from '../../assets/foes/scale-sentinel-restored.webp';
import starHound_blank from '../../assets/foes/star-hound-blank.webp';
import starHound_charge from '../../assets/foes/star-hound-charge.webp';
import starHound_restored from '../../assets/foes/star-hound-restored.webp';
import quillHarpy_blank from '../../assets/foes/quill-harpy-blank.webp';
import quillHarpy_charge from '../../assets/foes/quill-harpy-charge.webp';
import quillHarpy_restored from '../../assets/foes/quill-harpy-restored.webp';
import tideChoir_blank from '../../assets/foes/tide-choir-blank.webp';
import tideChoir_charge from '../../assets/foes/tide-choir-charge.webp';
import tideChoir_restored from '../../assets/foes/tide-choir-restored.webp';
import lastFootprint_blank from '../../assets/foes/last-footprint-blank.webp';
import lastFootprint_charge from '../../assets/foes/last-footprint-charge.webp';
import lastFootprint_restored from '../../assets/foes/last-footprint-restored.webp';
import passLatch_blank from '../../assets/foes/pass-latch-blank.webp';
import passLatch_charge from '../../assets/foes/pass-latch-charge.webp';
import passLatch_restored from '../../assets/foes/pass-latch-restored.webp';
import absentSlip_blank from '../../assets/foes/absent-slip-blank.webp';
import absentSlip_charge from '../../assets/foes/absent-slip-charge.webp';
import absentSlip_restored from '../../assets/foes/absent-slip-restored.webp';
import doorKeeper_blank from '../../assets/foes/door-keeper-blank.webp';
import doorKeeper_charge from '../../assets/foes/door-keeper-charge.webp';
import doorKeeper_restored from '../../assets/foes/door-keeper-restored.webp';
import noddingGavel_blank from '../../assets/foes/nodding-gavel-blank.webp';
import noddingGavel_charge from '../../assets/foes/nodding-gavel-charge.webp';
import noddingGavel_restored from '../../assets/foes/nodding-gavel-restored.webp';
import leaningWall_blank from '../../assets/foes/leaning-wall-blank.webp';
import leaningWall_charge from '../../assets/foes/leaning-wall-charge.webp';
import leaningWall_restored from '../../assets/foes/leaning-wall-restored.webp';
import halfThunderbird_blank from '../../assets/foes/half-thunderbird-blank.webp';
import halfThunderbird_charge from '../../assets/foes/half-thunderbird-charge.webp';
import halfThunderbird_restored from '../../assets/foes/half-thunderbird-restored.webp';
import bridgeColossus_blank from '../../assets/foes/bridge-colossus-blank.webp';
import bridgeColossus_charge from '../../assets/foes/bridge-colossus-charge.webp';
import bridgeColossus_restored from '../../assets/foes/bridge-colossus-restored.webp';
import windlessGriffin_blank from '../../assets/foes/windless-griffin-blank.webp';
import windlessGriffin_charge from '../../assets/foes/windless-griffin-charge.webp';
import windlessGriffin_restored from '../../assets/foes/windless-griffin-restored.webp';
import tornBanner_blank from '../../assets/foes/torn-banner-blank.webp';
import tornBanner_charge from '../../assets/foes/torn-banner-charge.webp';
import tornBanner_restored from '../../assets/foes/torn-banner-restored.webp';
import barnacleKnight_blank from '../../assets/foes/barnacle-knight-blank.webp';
import barnacleKnight_charge from '../../assets/foes/barnacle-knight-charge.webp';
import barnacleKnight_restored from '../../assets/foes/barnacle-knight-restored.webp';
import juvenileHurt from '../../assets/battle/actors/juvenile-hurt.webp';
import juvenileBreath from '../../assets/battle/actors/juvenile-breath.webp';
import dragonHurt from '../../assets/battle/actors/dragon-hurt.webp';
import dragonBreath from '../../assets/battle/actors/dragon-breath.webp';
import sylvieHurt from '../../assets/battle/actors/sylvie-hurt.webp';
import sylvieGuard from '../../assets/battle/actors/sylvie-guard.webp';
import sylvieAttack from '../../assets/battle/actors/sylvie-attack.webp';
import sylvieWindup from '../../assets/battle/actors/sylvie-windup.webp';
import stoneOx_blank from '../../assets/foes/stone-ox-blank.webp';
import stoneOx_charge from '../../assets/foes/stone-ox-charge.webp';
import stoneOx_restored from '../../assets/foes/stone-ox-restored.webp';
import parchmentWyvern_blank from '../../assets/foes/parchment-wyvern-blank.webp';
import parchmentWyvern_charge from '../../assets/foes/parchment-wyvern-charge.webp';
import parchmentWyvern_restored from '../../assets/foes/parchment-wyvern-restored.webp';
import gateGargoyle_blank from '../../assets/foes/gate-gargoyle-blank.webp';
import gateGargoyle_charge from '../../assets/foes/gate-gargoyle-charge.webp';
import gateGargoyle_restored from '../../assets/foes/gate-gargoyle-restored.webp';
import strawGuard_blank from '../../assets/foes/straw-guard-blank.webp';
import strawGuard_charge from '../../assets/foes/straw-guard-charge.webp';
import strawGuard_restored from '../../assets/foes/straw-guard-restored.webp';
import cairnHound_blank from '../../assets/foes/cairn-hound-blank.webp';
import cairnHound_charge from '../../assets/foes/cairn-hound-charge.webp';
import cairnHound_restored from '../../assets/foes/cairn-hound-restored.webp';
import grainMeasure_blank from '../../assets/foes/grain-measure-blank.webp';
import grainMeasure_charge from '../../assets/foes/grain-measure-charge.webp';
import grainMeasure_restored from '../../assets/foes/grain-measure-restored.webp';
import loosePage_blank from '../../assets/foes/loose-page-blank.webp';
import loosePage_charge from '../../assets/foes/loose-page-charge.webp';
import loosePage_restored from '../../assets/foes/loose-page-restored.webp';
import netCrab_blank from '../../assets/foes/net-crab-blank.webp';
import netCrab_charge from '../../assets/foes/net-crab-charge.webp';
import netCrab_restored from '../../assets/foes/net-crab-restored.webp';
import fogBell_blank from '../../assets/foes/fog-bell-blank.webp';
import fogBell_charge from '../../assets/foes/fog-bell-charge.webp';
import fogBell_restored from '../../assets/foes/fog-bell-restored.webp';
import chestMimic_blank from '../../assets/foes/chest-mimic-blank.webp';
import chestMimic_charge from '../../assets/foes/chest-mimic-charge.webp';
import chestMimic_restored from '../../assets/foes/chest-mimic-restored.webp';
import oldTreant_blank from '../../assets/foes/old-treant-blank.webp';
import oldTreant_charge from '../../assets/foes/old-treant-charge.webp';
import oldTreant_restored from '../../assets/foes/old-treant-restored.webp';
import prowSiren_blank from '../../assets/foes/prow-siren-blank.webp';
import prowSiren_charge from '../../assets/foes/prow-siren-charge.webp';
import prowSiren_restored from '../../assets/foes/prow-siren-restored.webp';
import hollowArmor_blank from '../../assets/foes/hollow-armor-blank.webp';
import hollowArmor_charge from '../../assets/foes/hollow-armor-charge.webp';
import hollowArmor_restored from '../../assets/foes/hollow-armor-restored.webp';
import inkWraith_blank from '../../assets/foes/ink-wraith-blank.webp';
import inkWraith_charge from '../../assets/foes/ink-wraith-charge.webp';
import inkWraith_restored from '../../assets/foes/ink-wraith-restored.webp';
import bookworm_blank from '../../assets/foes/bookworm-blank.webp';
import bookworm_charge from '../../assets/foes/bookworm-charge.webp';
import bookworm_restored from '../../assets/foes/bookworm-restored.webp';
import lostCourierHorse_blank from '../../assets/foes/lost-courier-horse-blank.webp';
import lostCourierHorse_charge from '../../assets/foes/lost-courier-horse-charge.webp';
import lostCourierHorse_restored from '../../assets/foes/lost-courier-horse-restored.webp';
import tankardImp_blank from '../../assets/foes/tankard-imp-blank.webp';
import tankardImp_charge from '../../assets/foes/tankard-imp-charge.webp';
import tankardImp_restored from '../../assets/foes/tankard-imp-restored.webp';
import chainedTome_blank from '../../assets/foes/chained-tome-blank.webp';
import chainedTome_charge from '../../assets/foes/chained-tome-charge.webp';
import chainedTome_restored from '../../assets/foes/chained-tome-restored.webp';
import type { Perks } from '../engine/gear.ts';
import { itemFileSchema, type Gear } from '../content/schema.ts';
import gearFile from '../content/gear.json';
import itemFile from '../content/items.json';
import type { DragonStage, SaveData, Slot } from '../save/types.ts';
import { files as goods } from '../content/goods/index.ts';
import { BACKDROP, ITEM, LOOK, WORN } from './art-list.ts';
import dragonIdle from '../../assets/battle/actors/dragon-idle.webp';
import juvenileIdle from '../../assets/battle/actors/juvenile-idle.webp';
import sylvieIdle from '../../assets/battle/actors/sylvie-idle.webp';

/** 定案身高（公尺）。每公尺的像素數用原圖待機高度換算，各姿勢和裝備共用同一倍率。 */
export const HEIGHT = { sylvie: 1.60, dragon: dragonProfile('hatchling').height, juvenile: dragonProfile('juvenile').height } as const;
export const ACTOR_ART: Record<string, { perMeter: number; foot: readonly [number, number]; poses: { idle: string } & Record<string, string> }> = {
  sylvie: { perMeter: 850 / HEIGHT.sylvie, foot: [480, 992], poses: { idle: sylvieIdle, windup: sylvieWindup, attack: sylvieAttack, guard: sylvieGuard, hurt: sylvieHurt } },
  dragon: { perMeter: 700 / HEIGHT.dragon, foot: [480, 992], poses: { idle: dragonIdle, breath: dragonBreath, hurt: dragonHurt } },
  juvenile: { perMeter: 840 / HEIGHT.juvenile, foot: [480, 992], poses: { idle: juvenileIdle, breath: juvenileBreath, hurt: juvenileHurt } },
};

/** 龍巢和旅行沿用的基底圖，戰鬥讀圖完成後由 dragonArt 選整套姿勢。 */
export const dragonActor = (stage: DragonStage) => dragonProfile(stage).sprite;

/** 三個姿勢共用一個外觀。載入不全時整套退回銀白，避免換動作時忽然變色。 */
export function lookTextures(stage: DragonStage, look?: string): [string, string][] {
  if (stage !== 'juvenile') return stageTextures(stage);
  if (!look || look === 'silver') return [];
  const entries: [string, string][] = [];
  for (const pose of ['idle', 'breath', 'hurt']) {
    const url = LOOK[look + '-' + pose];
    if (!url) return [];
    entries.push(['actor-juvenile-' + look + '-' + pose, url]);
  }
  return entries;
}

export function dragonArt(stage: DragonStage, look: string | undefined, loaded: (key: string) => boolean): string {
  const entries = lookTextures(stage, look);
  if (entries.length && entries.every(([key]) => loaded(key))) {
    return stage === 'juvenile' ? 'actor-juvenile-' + look : 'actor-' + stage;
  }
  return 'actor-' + dragonProfile(stage).sprite;
}

/** 保留既有試穿入口，少年龍以外的畫面請用 dragonArt。 */
export const juvenileArt = dragonArt;

/** 對手姿勢：blank 失名、charge 蓄力、restored 復原 */
export const FOES: Record<string, { blank: string; charge: string; restored: string }> = {
  'decoy-duck': { blank: decoyDuck_blank, charge: decoyDuck_charge, restored: decoyDuck_restored },
  'weathercock': { blank: weathercock_blank, charge: weathercock_charge, restored: weathercock_restored },
  'curl-fern': { blank: curlFern_blank, charge: curlFern_charge, restored: curlFern_restored },
  'boundary-stone': { blank: boundaryStone_blank, charge: boundaryStone_charge, restored: boundaryStone_restored },
  'sled-deer': { blank: sledDeer_blank, charge: sledDeer_charge, restored: sledDeer_restored },
  'snow-gauge': { blank: snowGauge_blank, charge: snowGauge_charge, restored: snowGauge_restored },
  'lost-punt': { blank: lostPunt_blank, charge: lostPunt_charge, restored: lostPunt_restored },
  'bell-wether': { blank: bellWether_blank, charge: bellWether_charge, restored: bellWether_restored },
  'stray-chart': { blank: strayChart_blank, charge: strayChart_charge, restored: strayChart_restored },
  'lone-plough': { blank: lonePlough_blank, charge: lonePlough_charge, restored: lonePlough_restored },
  'cape-watcher': { blank: capeWatcher_blank, charge: capeWatcher_charge, restored: capeWatcher_restored },
  'blank-signpost': { blank: blankSignpost_blank, charge: blankSignpost_charge, restored: blankSignpost_restored },
  'still-well': { blank: stillWell_blank, charge: stillWell_charge, restored: stillWell_restored },
  'loose-paver': { blank: loosePaver_blank, charge: loosePaver_charge, restored: loosePaver_restored },
  'beam-giant': { blank: beamGiant_blank, charge: beamGiant_charge, restored: beamGiant_restored },
  'lamp-moth': { blank: lampMoth_blank, charge: lampMoth_charge, restored: lampMoth_restored },
  'scraped-sheep': { blank: scrapedSheep_blank, charge: scrapedSheep_charge, restored: scrapedSheep_restored },
  'river-serpent': { blank: riverSerpent_blank, charge: riverSerpent_charge, restored: riverSerpent_restored },
  'waiting-boots': { blank: waitingBoots_blank, charge: waitingBoots_charge, restored: waitingBoots_restored },
  'lost-courier-horse-grey': { blank: lostCourierHorseGrey_blank, charge: lostCourierHorseGrey_charge, restored: lostCourierHorseGrey_restored },
  'scale-sentinel': { blank: scaleSentinel_blank, charge: scaleSentinel_charge, restored: scaleSentinel_restored },
  'star-hound': { blank: starHound_blank, charge: starHound_charge, restored: starHound_restored },
  'quill-harpy': { blank: quillHarpy_blank, charge: quillHarpy_charge, restored: quillHarpy_restored },
  'tide-choir': { blank: tideChoir_blank, charge: tideChoir_charge, restored: tideChoir_restored },
  'last-footprint': { blank: lastFootprint_blank, charge: lastFootprint_charge, restored: lastFootprint_restored },
  'pass-latch': { blank: passLatch_blank, charge: passLatch_charge, restored: passLatch_restored },
  'absent-slip': { blank: absentSlip_blank, charge: absentSlip_charge, restored: absentSlip_restored },
  'door-keeper': { blank: doorKeeper_blank, charge: doorKeeper_charge, restored: doorKeeper_restored },
  'nodding-gavel': { blank: noddingGavel_blank, charge: noddingGavel_charge, restored: noddingGavel_restored },
  'leaning-wall': { blank: leaningWall_blank, charge: leaningWall_charge, restored: leaningWall_restored },
  'half-thunderbird': { blank: halfThunderbird_blank, charge: halfThunderbird_charge, restored: halfThunderbird_restored },
  'bridge-colossus': { blank: bridgeColossus_blank, charge: bridgeColossus_charge, restored: bridgeColossus_restored },
  'windless-griffin': { blank: windlessGriffin_blank, charge: windlessGriffin_charge, restored: windlessGriffin_restored },
  'torn-banner': { blank: tornBanner_blank, charge: tornBanner_charge, restored: tornBanner_restored },
  'barnacle-knight': { blank: barnacleKnight_blank, charge: barnacleKnight_charge, restored: barnacleKnight_restored },
  'stone-ox': { blank: stoneOx_blank, charge: stoneOx_charge, restored: stoneOx_restored },
  'parchment-wyvern': { blank: parchmentWyvern_blank, charge: parchmentWyvern_charge, restored: parchmentWyvern_restored },
  'gate-gargoyle': { blank: gateGargoyle_blank, charge: gateGargoyle_charge, restored: gateGargoyle_restored },
  'straw-guard': { blank: strawGuard_blank, charge: strawGuard_charge, restored: strawGuard_restored },
  'cairn-hound': { blank: cairnHound_blank, charge: cairnHound_charge, restored: cairnHound_restored },
  'grain-measure': { blank: grainMeasure_blank, charge: grainMeasure_charge, restored: grainMeasure_restored },
  'loose-page': { blank: loosePage_blank, charge: loosePage_charge, restored: loosePage_restored },
  'net-crab': { blank: netCrab_blank, charge: netCrab_charge, restored: netCrab_restored },
  'fog-bell': { blank: fogBell_blank, charge: fogBell_charge, restored: fogBell_restored },
  'chest-mimic': { blank: chestMimic_blank, charge: chestMimic_charge, restored: chestMimic_restored },
  'old-treant': { blank: oldTreant_blank, charge: oldTreant_charge, restored: oldTreant_restored },
  'prow-siren': { blank: prowSiren_blank, charge: prowSiren_charge, restored: prowSiren_restored },
  'hollow-armor': { blank: hollowArmor_blank, charge: hollowArmor_charge, restored: hollowArmor_restored },
  'ink-wraith': { blank: inkWraith_blank, charge: inkWraith_charge, restored: inkWraith_restored },
  'bookworm': { blank: bookworm_blank, charge: bookworm_charge, restored: bookworm_restored },
  'lost-courier-horse': { blank: lostCourierHorse_blank, charge: lostCourierHorse_charge, restored: lostCourierHorse_restored },
  'tankard-imp': { blank: tankardImp_blank, charge: tankardImp_charge, restored: tankardImp_restored },
  'chained-tome': { blank: chainedTome_blank, charge: chainedTome_charge, restored: chainedTome_restored },
};
/**
 * 三張原圖共用畫布，只用失名姿勢的實高換算公尺，保留蓄力時的蹲伏和復名動作。
 * 取每張 alpha > 15% 的外框，半寬從畫布中心量到較遠一側。單位為原圖像素。
 * magick assets/foes/<代號>-*.webp -alpha extract -threshold 15% -format '%f %wx%h %@\n' info:
 */
type Frame = readonly [foot: number, height: number, tallest: number, radius: number, widest: number];
export const FOE_FRAMES: Readonly<Record<string, Frame>> = {
  'decoy-duck': [980, 805, 805, 455, 481],
  'weathercock': [980, 909, 909, 376, 472],
  'curl-fern': [980, 910, 958, 290, 325],
  'boundary-stone': [979, 909, 909, 447, 481],
  'sled-deer': [980, 574, 603, 455, 455],
  'snow-gauge': [980, 910, 938, 252, 329],
  'lost-punt': [980, 794, 805, 455, 481],
  'bell-wether': [979, 909, 909, 418, 481],
  'stray-chart': [980, 666, 682, 455, 475],
  'lone-plough': [979, 716, 721, 455, 455],
  'cape-watcher': [980, 911, 953, 388, 388],
  'blank-signpost': [979, 909, 909, 341, 380],
  'still-well': [979, 908, 908, 392, 392],
  'loose-paver': [979, 715, 893, 455, 455],
  'beam-giant': [828, 772, 804, 318, 366],
  'lamp-moth': [828, 567, 567, 274, 404],
  'scraped-sheep': [828, 776, 780, 417, 426],
  'river-serpent': [828, 618, 773, 395, 395],
  'waiting-boots': [828, 579, 652, 408, 408],
  'lost-courier-horse-grey': [1012, 917, 953, 471, 483],
  'scale-sentinel': [919, 792, 907, 230, 279],
  'star-hound': [727, 604, 705, 254, 256],
  'quill-harpy': [1015, 805, 985, 223, 330],
  'tide-choir': [695, 619, 659, 339, 349],
  'last-footprint': [727, 700, 711, 235, 338],
  'pass-latch': [748, 716, 716, 234, 363],
  'absent-slip': [748, 673, 696, 214, 331],
  'door-keeper': [700, 653, 656, 248, 248],
  'nodding-gavel': [700, 539, 656, 339, 401],
  'leaning-wall': [620, 447, 475, 283, 343],
  'stone-ox': [849, 849, 849, 448, 512],
  'parchment-wyvern': [875, 874, 874, 479, 512],
  'gate-gargoyle': [1024, 1024, 1024, 317, 441],
  'straw-guard': [799, 799, 799, 325, 512],
  'cairn-hound': [831, 755, 803, 393, 493],
  'grain-measure': [912, 908, 910, 475, 488],
  'loose-page': [840, 840, 840, 317, 512],
  'fog-bell': [889, 877, 877, 316, 500],
  'chest-mimic': [992, 779, 973, 415, 499],
  'old-treant': [1017, 887, 1007, 314, 392],
  'prow-siren': [964, 899, 953, 368, 368],
  'hollow-armor': [1018, 1007, 1007, 189, 381],
  'ink-wraith': [938, 926, 926, 362, 401],
  'half-thunderbird': [1018, 1010, 1010, 504, 504],
  'bridge-colossus': [824, 785, 793, 404, 405],
  'windless-griffin': [792, 450, 776, 464, 464],
  'torn-banner': [902, 820, 879, 309, 566],
  'barnacle-knight': [886, 855, 861, 267, 279],
  'net-crab': [713, 669, 669, 492, 496],
  'bookworm': [1018, 873, 873, 298, 361],
  'chained-tome': [1018, 793, 958, 397, 486],
  'lost-courier-horse': [1018, 938, 1000, 492, 492],
  'tankard-imp': [1018, 736, 998, 200, 221],
  // 安心版只有一個姿勢。以 368px 原圖的實際著地點對齊地面，透明留白不算身高。
  'gentle-gate-gargoyle': [352, 342, 342, 119, 119],
  'gentle-old-treant': [355, 332, 332, 152, 152],
  'gentle-ink-wraith': [355, 342, 342, 154, 154],
  'gentle-net-crab': [357, 329, 329, 130, 130],
  'gentle-bookworm': [356, 296, 296, 173, 173],
  'gentle-lamp-moth': [353, 340, 340, 114, 114],
  'gentle-river-serpent': [343, 321, 321, 109, 109],
  'gentle-barnacle-knight': [344, 333, 333, 169, 169],
  'gentle-wheel': [353, 340, 340, 168, 168],
};

/** 七井雪地出場的老馬換毛色。只切換圖片和量尺，招式、圖鑑與進度仍認原來的信使馬。 */
export const foeSkin = (id: string, scene: string): string => {
  const skin = id === 'lost-courier-horse' && scene === 'seven-wells' ? 'lost-courier-horse-grey' : id;
  return gentle() ? 'gentle-' + skin : skin;
};

export function gentleUrl(skin: string): string {
  const key = skin.replace(/^gentle-/, '');
  return tokens.get(key) ?? (familiar.has(key) ? FOES[key]?.restored : undefined) ?? wheel;
}

/** 新圖和墨線備援以整張畫布計。正式圖的影子、落腳和受擊效果都以可見部分為準。 */
export function foeMeasure(id: string, meters: number, width: number, height: number) {
  // 沿用復名圖時保留三姿共用的比例，未登記的對手用紡車的尺規。
  let frame = FOE_FRAMES[id];
  if (!frame && id.startsWith('gentle-')) {
    const key = id.slice('gentle-'.length);
    frame = familiar.has(key) && FOES[key]?.restored ? FOE_FRAMES[key] : FOE_FRAMES['gentle-wheel'];
  }
  const [foot, body, tallest, radius, widest] = frame ?? [height, height, height, width / 2, width / 2];
  const unit = meters / body;
  return { origin: foot / height, unit, height: tallest * unit, radius: radius * unit, widest: widest * unit };
}

/** 保留右側受擊退讓空間和上方預告，寬大的對手用全場一起拉遠的方式入鏡。 */
export function battleScale(w: number, h: number, small: boolean, foe: ReturnType<typeof foeMeasure>, lift: number) {
  const room = h * .93 - Math.min(h * .5, 118);
  const hover = lift ? 9 : 0;
  return Math.min(h * (small ? .29 : .27), w * (small ? .265 : .22),
    w * .225 / foe.widest, Math.max(1, room - hover) / (foe.height * 1.018 + lift));
}

export const SCENES: Record<string, string> = { ...BACKDROP, millstone: BACKDROP['millstone-dawn']! };

// 直式螢幕只看得見橫幅的一部分。以地標在原畫上的位置取景，四周保留 12px 震動空間。
const focus: Readonly<Record<string, number>> = {
  'seven-wells': .67, 'evening-bell': .31, 'parchment-mill': .34, 'cloud-pasture': .33,
  'old-ferry': .67, 'star-tower': .65, 'tide-tower': .33, 'late-pear': .37, 'tower-square': .61,
};
export function battleBackdrop(scene: string, w: number, h: number, width: number, height: number) {
  const scale = Math.max((w + 24) / width, (h + 24) / height);
  const span = width * scale, spare = Math.max(0, (span - w - 24) / 2);
  const shift = (.5 - (focus[scene] ?? .5)) * span;
  return { scale, x: w / 2 + Math.max(-spare, Math.min(spare, shift)), y: h + 12 };
}

export type BattleEquipment = Partial<SaveData['equipment']>;
// 行囊和試穿使用同一份圖表。貼身件由人物本體合成，其他裝備依掛點繪製。
const roadHelm = 'rain-brim-helm', roadCoat = 'wayfarer-quilted-coat';
const bodyParts = new Set([roadHelm, roadCoat, ...Object.keys(thread)]);
// 頭盔的行囊圖有內襯和下巴扣，穿戴改用留出臉部的側面圖。
const fittedArt = (id: string) => WORN['detail-' + id];
export const wardrobe = [gearFile, itemFile, ...goods].flatMap(file => itemFileSchema.parse(file).items)
  .filter((g): g is Gear => g.kind === 'gear' && !!ITEM[g.id])
  .map(g => ({ ...g, url: fittedArt(g.id) ?? ITEM[g.id]! }));
export type Worn = typeof wardrobe[number];

export const bodyPiece = (item: Worn) => bodyParts.has(item.id);
export const suitPoses = ['idle', 'windup', 'attack', 'guard', 'hurt'] as const;

/** 盔甲是完整姿勢。缺了任一動作，整套沿用禮甲，以免出劍時突然換衣。 */
export function suitOf(items: readonly Worn[]): string {
  const helm = items.some(i => i.id === roadHelm), coat = items.some(i => i.slot === 'armor');
  if (!helm && !coat) return 'sylvie';
  const id = helm && coat ? 'road-3' : helm ? 'road-3-helm' : 'road-3-coat';
  return suitPoses.every(p => WORN[id + '-' + p]) ? id : 'sylvie';
}

export function wornItems(gear: BattleEquipment): Worn[] {
  return wardrobe.filter((item) => gear[item.slot] === item.id);
}

/** 舊入口只傳能力總值。只顯示能唯一對應的裝備，不猜測一顆星來自船鐘或飾品。 */
export function outfitFromPerks(perks: Perks): BattleEquipment {
  const outfit: BattleEquipment = {};
  for (const item of wardrobe) {
    if (bodyPiece(item)) continue;
    const { kind, amount } = item.perk;
    const matches = wardrobe.filter((g) => !bodyPiece(g) && g.perk.kind === kind && g.perk.amount === amount);
    if (matches.length === 1 && perks[kind] === amount) outfit[item.slot] = item.id;
    if (kind === 'stars' && perks.stars === 2) outfit[item.slot] = item.id;
  }
  return outfit;
}

// 每張姿勢共用 1200 × 1024 畫布。座標量到劍鍔、劍尖、胸針、盾心或頸扣。
// 額心和帽沿在每個姿勢分別量測，不能跟著胸針或龍頸平移。
function brim(x: number, y: number, width: number, angle: number): Mount {
  return { x, y, angle, width, originX: .5, originY: .5 };
}
function knight(x: number, y: number, tx: number, ty: number, cx: number, cy: number, sx: number, sy: number, raised = false) {
  return {
    weapon: { x, y, width: Math.hypot(tx-x, ty-y) + 8, angle: Math.atan2(ty-y, tx-x), originX: 0, originY: .5 },
    charm: { x: cx, y: cy, width: 57, angle: 0, originX: .5, originY: .5 },
    shield: { x: sx, y: sy, width: 202, angle: raised ? .16 : -.24, originX: .5, originY: .5 },
  };
}
/** 各姿勢的金扣中心、領口斜度、角根及其傾角，單位為 1200 × 1024 原畫像素。 */
function neck(x: number, y: number, angle: number, browX: number, browY: number, tilt: number) {
  return {
    crest: { x: browX, y: browY, width: 98, angle: tilt, originX: .5, originY: .55 },
    cape: { x, y, width: 393, angle: angle - .10, originX: .885, originY: .4 },
    scarf: { x: x - 36, y: y - 24, width: 292, angle, originX: .64, originY: .32 },
    bell: { x, y: y + 18, width: 115, angle: 0, originX: .5, originY: .12 },
  };
}
const mounts: Record<string, Partial<Record<Slot | 'scarf', Mount>>> = {
  'road-3-coat-idle': { ...knight(584,537,933,674,510,357,436,468), helm: brim(482,208,136,.16) },
  'road-3-coat-windup': { ...knight(469,149,87,322,568,401,455,288), helm: brim(577,284,124,.29) },
  'road-3-coat-attack': { ...knight(766,634,1022,866,615,445,624,532), helm: brim(652,320,141,.28) },
  'road-3-coat-guard': { ...knight(439,409,749,289,518,412,744,405,true), helm: brim(518,279,132,.20) },
  'road-3-coat-hurt': { ...knight(611,646,886,838,563,456,489,565), helm: brim(548,318,137,.04) },
  'road-3-idle': knight(581,552,916,699,502,371,434,466),
  'road-3-windup': knight(450,151,79,325,560,405,431,292),
  'road-3-attack': knight(748,648,994,871,588,469,609,541),
  'road-3-guard': knight(433,425,742,300,516,427,744,413,true),
  'road-3-hurt': knight(603,655,874,844,552,468,491,575),
  'road-3-helm-idle': knight(580,538,932,728,513,365,419,462),
  'road-3-helm-windup': knight(433,146,63,362,577,419,431,279),
  'road-3-helm-attack': knight(764,663,992,892,591,452,615,558),
  'road-3-helm-guard': knight(410,452,743,315,526,438,735,428,true),
  'road-3-helm-hurt': knight(630,664,874,856,535,473,476,570),
  'sylvie-idle': { ...knight(579,512,1004,666,498,348,420,469), helm: brim(474,214,141,.16) },
  'sylvie-windup': { ...knight(438,157,79,362,580,445,431,280), helm: brim(555,310,129,.29) },
  'sylvie-attack': { ...knight(741,641,994,862,562,464,577,518), helm: brim(608,328,141,.28) },
  'sylvie-guard': { ...knight(378,410,766,262,490,414,744,378,true), helm: brim(490,268,138,.24) },
  'sylvie-hurt': { ...knight(634,637,918,822,535,450,450,562), helm: brim(505,308,148,-.035) },
  'dragon-idle': neck(546,637,0.04,644,341,0.24),
  'dragon-breath': neck(605,698,0.2,805,436,-0.13),
  'dragon-hurt': neck(566,680,-0.06,809,530,0.92),
  'juvenile-idle': neck(775,516,-0.06,760,222,0.29),
  'juvenile-breath': neck(756,647,0.39,879,352,-0.18),
  'juvenile-hurt': neck(664,641,0.2,816,478,0.87),
  'young-idle': neck(958,504,0.05,917,223,0.28),
  'young-breath': neck(870,617,0.35,1024,275,-0.16),
  'young-hurt': neck(849,507,0.28,1119,413,1.03),
  'adult-idle': neck(961,533,0.09,913,226,0.26),
  'adult-breath': neck(862,656,0.38,1036,302,-0.21),
  'adult-hurt': neck(845,633,0.25,1110,483,0.99),
  'ancient-idle': neck(922,581,0.11,905,255,0.25),
  'ancient-breath': neck(885,634,0.38,1033,313,-0.19),
  'ancient-hurt': neck(843,582,0.37,1060,463,1.17),
};
/** 原畫的手指與握柄留在前景。沿著劍鍔朝握柄留一小段，僅顯示替換的劍身和護手。
 * 戰鬥畫布與行囊 CSS 共用同一組邊界，座標為商品圖寬高的比例。 */
export function bladeClip(item: Worn): readonly (readonly [number, number])[] | undefined {
  const points = bladeOf(item.id);
  if (!points) return undefined;
  const [gx, gy, tx, ty] = points;
  const slope = (tx - gx) / (gy - ty);
  const left = (gy - slope * gx + 16 * Math.hypot(1, slope)) / 512;
  return [[0, 0], [1, 0], [1, 1], [(1 - left) / slope, 1], [0, left]];
}

export function baseMount(key: string, item: Worn): Mount | undefined {
  if (bodyPiece(item)) return undefined;
  const slot = (inherits(item.id) ?? item.id) === 'guard-scarf' ? 'scarf' : item.slot;
  const mount = mounts[key]?.[slot];
  if (mount && slot === 'crest') {
    // 羽毛、垂墜額帶留在眼睛後上方，低頭受擊時跟著額頭的角度轉。
    const id = inherits(item.id) ?? item.id;
    // 風向額飾的細繩在圖框上緣，若套用墜飾的中心，繩子會懸在龍角上方。
    if (id === 'wind-feather-crest') return { ...mount, originX: .67, originY: .39, width: 82 };
    const hangs = ['nodding-crest','spoonbill-crest','no-glow-crest','worn-quill-crest'].includes(id);
    return hangs ? { ...mount, originY: .73, width: 86 } : mount;
  }
  if (mount && slot === 'helm') return fitHelm(item.id, mount);
  if (mount && slot === 'weapon') {
    const {blade,wrist} = wield(item.id,key,mount);
    const fitted = fitBlade(item.id, blade);
    return wrist.turn ? {...fitted,wrist} : fitted;
  }
  if (mount && slot === 'shield') return fitShield(item.id, mount);
  return mount;
}

/** 校正以完整原畫為準，戰鬥和行囊共用；著色龍最後才縮成一半。 */
export function mountOf(texture: string, item: Worn): Mount | undefined {
  const key = texture.replace(/^actor-/, '').replace(/^(juvenile|young|adult|ancient)-[a-z]+-/, '$1-');
  const origin = baseMount(key, item);
  if (!origin) return;
  const m = adjust(origin, fitting(equipped, item.id, key));
  return texture.includes('-glaze-') ? { ...m, x: m.x / 2, y: m.y / 2, width: m.width / 2 } : m;
}
