import type { Sheet } from '../../../src/ui/world/props.ts';
import thJoan from './th-joan.webp';
import duckTubs from './duck-tubs.webp';
import duckPail from './duck-pail.webp';
import duckPailsAfter from './duck-pails-after.webp';
import thTook from './th-took.webp';
import mdThorne from './md-thorne.webp';
import r13Stairs from './r13-stairs.webp';
import markSign from './mark-sign.webp';
import strawStones from './straw-stones.webp';
import strawStonesAfter from './straw-stones-after.webp';
import strawPile from './straw-pile.webp';
import strawPileAfter from './straw-pile-after.webp';
import banditHats from './bandit-hats.webp';
import banditSign from './bandit-sign.webp';
import quietSign from './quiet-sign.webp';
import quietPost from './quiet-post.webp';
import nowhereTable from './nowhere-table.webp';
import deskWindow from './desk-window.webp';
import florySampler from './flory-sampler.webp';
import bendHole from './bend-hole.webp';
import wsNotice from './ws-notice.webp';
import duckTreant from './duck-treant.webp';
import duckTreantAwake from './duck-treant-awake.webp';
import bootArmor from './boot-armor.webp';
import bootArmorAfter from './boot-armor-after.webp';
import roofMound from './roof-mound.webp';
import roofMoundAfter from './roof-mound-after.webp';
import keeperBook from './keeper-book.webp';
import glowGrass from './glow-grass.webp';
import glowGrassAfter from './glow-grass-after.webp';
import snailBooks from './snail-books.webp';
import lmCover from './lm-cover.webp';
import writesSheets from './writes-sheets.webp';

export const errandSheets: Record<string, Sheet> = {
  'detail-th-joan': { url: thJoan },
  'detail-duck-tubs': { url: duckTubs },
  'detail-duck-pail': { url: duckPail },
  'detail-duck-pails-after': { url: duckPailsAfter },
  'detail-th-took': { url: thTook },
  'detail-md-thorne': { url: mdThorne },
  'detail-r13-stairs': { url: r13Stairs },
  'detail-mark-sign': { url: markSign },
  'detail-straw-stones': { url: strawStones },
  'detail-straw-stones-after': { url: strawStonesAfter },
  'detail-straw-pile': { url: strawPile },
  'detail-straw-pile-after': { url: strawPileAfter },
  'detail-bandit-hats': { url: banditHats },
  'detail-bandit-sign': { url: banditSign },
  'detail-quiet-sign': { url: quietSign },
  'detail-quiet-post': { url: quietPost },
  'detail-nowhere-table': { url: nowhereTable },
  'detail-desk-window': { url: deskWindow },
  'detail-flory-sampler': { url: florySampler },
  'detail-bend-hole': { url: bendHole },
  'detail-ws-notice': { url: wsNotice },
  'detail-duck-treant': { url: duckTreant },
  'detail-duck-treant-awake': { url: duckTreantAwake },
  'detail-boot-armor': { url: bootArmor },
  'detail-boot-armor-after': { url: bootArmorAfter },
  'detail-roof-mound': { url: roofMound },
  'detail-roof-mound-after': { url: roofMoundAfter },
  'detail-keeper-book': { url: keeperBook },
  'detail-glow-grass': { url: glowGrass },
  'detail-glow-grass-after': { url: glowGrassAfter },
  'detail-snail-books': { url: snailBooks },
  'detail-lm-cover': { url: lmCover },
  'detail-writes-sheets': { url: writesSheets },
  'detail-lm-cover-after': { url: lmCover, words: { text: '不', x: 26, y: 14, size: 16 } },
};
