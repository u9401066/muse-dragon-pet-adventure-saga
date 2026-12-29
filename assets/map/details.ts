import { borrowFire, indoorProps } from './interior/sheet.ts';
import { props as districtProps, streetDetail } from './quarters090/sheet.ts';
import carvedPier from './crossings070/pier.webp';
import { props055 } from './props055/sheets.ts';
import { landmarks } from './harbor070/sheets.ts';
import fleeceTurn from './town048/fleece-turn.webp';
import fleeceRest from './town048/fleece-rest.webp';
import galleyHouse from './ratio048/galley-house.webp';
import pastureDog from './npc-king-dog-side.webp';
import stack from './prop-haystack.webp';
/** 物件以任務代號區分，同一個借用圖可能對應許多種道具。 */
import type { ZoneObject } from '../../src/content/schema.ts';
import type { Sheet } from '../../src/ui/world/props.ts';
import q37Line from './prop-q37-line.webp';
import bigSoupBowl from './prop-big-soup-bowl.webp';
import q310Tilly from './prop-q310-tilly.webp';
import q310Sylvie from './prop-q310-sylvie.webp';
import { errandSheets } from './errands/sheets.ts';
import { scenerySheets } from './millstone/scenery.ts';
import noticeboard from './prop-noticeboard.webp';
import artBakery from './bld-bakery.webp';
import artLibrary from './bld-library.webp';
import artLostFound from './bld-lost-found.webp';
import artOldBeacon from './bld-old-beacon.webp';
import artScribeHouse from './bld-scribe-house.webp';
import artStable from './bld-stable.webp';
import artBatsCrack from './in-bats-crack.webp';
import artBdayBoats from './in-bday-boats.webp';
import artBoatTag from './in-boat-tag.webp';
import artBookPile from './in-book-pile.webp';
import artBookPress from './in-book-press.webp';
import artBootsBroom from './in-boots-broom.webp';
import artBreadBoard from './in-bread-board.webp';
import artContractBox from './in-contract-box.webp';
import artDishPrize from './in-dish-prize.webp';
import artDoorBench from './in-door-bench.webp';
import stoneDoor from './in-door.webp';
import millDoor from './prop-mill-door.webp';
import artDouBeans from './in-dou-beans.webp';
import artDouCandles from './in-dou-candles.webp';
import artDouMat from './in-dou-mat.webp';
import artDouOil from './in-dou-oil.webp';
import artDryingRack from './in-drying-rack.webp';
import artEbHourglass from './in-eb-hourglass.webp';
import artEbReceipts from './in-eb-receipts.webp';
import artFairNotes from './in-fair-notes.webp';
import artFireStraw from './in-fire-straw.webp';
import artFirstLoaf from './in-first-loaf.webp';
import artFirstWordLetter from './in-first-word-letter.webp';
import artFloorMarks from './in-floor-marks.webp';
import artFloorSprout from './in-floor-sprout.webp';
import artGuestBoard from './in-guest-board.webp';
import artGuestBook from './in-guest-book.webp';
import artHallBench from './in-hall-bench.webp';
import artHallCounter from './in-hall-counter.webp';
import artHallShelf from './in-hall-shelf.webp';
import artHenCage from './in-hen-cage.webp';
import artHomeShelf from './in-home-shelf.webp';
import artJarNotes from './in-jar-notes.webp';
import artLadleBoard from './in-ladle-board.webp';
import artLoftPebbles from './in-loft-pebbles.webp';
import artLoftWinch from './in-loft-winch.webp';
import artLookBook from './in-look-book.webp';
import artLowerCanvas from './in-lower-canvas.webp';
import artM3blankLedger from './in-m3blank-ledger.webp';
import artMillWheelStone from './in-mill-wheel-stone.webp';
import artNailBox from './in-nail-box.webp';
import artNameList from './in-name-list.webp';
import artNoteStack from './in-note-stack.webp';
import artNoticeNew from './in-notice-new.webp';
import artNotice from './in-notice.webp';
import artPaperStacks from './in-paper-stacks.webp';
import artPotBeans from './in-pot-beans.webp';
import artRopeEnds from './in-rope-ends.webp';
import artRoseSlate from './in-rose-slate.webp';
import artSackWallLeft from './in-sack-wall-left.webp';
import artSackWallRight from './in-sack-wall-right.webp';
import artSewingBasket from './in-sewing-basket.webp';
import artShedBench from './in-shed-bench.webp';
import artShedRibs from './in-shed-ribs.webp';
import artShelfA from './in-shelf-a.webp';
import artShelfB from './in-shelf-b.webp';
import artShelfC from './in-shelf-c.webp';
import artSillToolbox from './in-sill-toolbox.webp';
import artSlotRack from './in-slot-rack.webp';
import artSpareBoots from './in-spare-boots.webp';
import artStablePlanks from './in-stable-planks.webp';
import artThreadRack from './in-thread-rack.webp';
import artTomeOpen from './in-tome-open.webp';
import artTomeShut from './in-tome-shut.webp';
import artUhFireBook from './in-uh-fire-book.webp';
import artUhLetters from './in-uh-letters.webp';
import artUhRuleWall from './in-uh-rule-wall.webp';
import artVisitorBook from './in-visitor-book.webp';
import artVoteJar from './in-vote-jar.webp';
import artWashBasin from './in-wash-basin.webp';
import artWasteBasket from './in-waste-basket.webp';
import artWindowPot from './in-window-pot.webp';
import artBasket from './prop-basket.webp';
import artBellFrame from './prop-bell-frame.webp';
import millWeights from './prop-mill-weights.webp';
import millPans from './prop-mill-pans.webp';
import artBigScale from './prop-big-scale.webp';
import artBoatCradle from './prop-boat-cradle.webp';
import artBowsCrate from './prop-bows-crate.webp';
import artBreathingGrass from './prop-breathing-grass.webp';
import artCairnNorth from './prop-cairn-north.webp';
import artCairnRoad from './prop-cairn-road.webp';
import artCairn from './prop-cairn.webp';
import artCharcoalMarks from './prop-charcoal-marks.webp';
import artDonkeyRail from './prop-donkey-rail.webp';
import artDoorBook from './prop-door-book.webp';
import artDornCart from './prop-dorn-cart.webp';
import artDouBucket from './prop-dou-bucket.webp';
import artDriftwood from './prop-driftwood.webp';
import artFlourQuarry from './prop-flour-quarry.webp';
import artForecastBoard from './prop-forecast-board.webp';
import artGarden from './prop-garden.webp';
import artGoods from './prop-goods.webp';
import artGooseCacheOpen from './prop-goose-cache-open.webp';
import artGooseCache from './prop-goose-cache.webp';
import artGuard from './prop-guard.webp';
import artHangingLamp from './prop-hanging-lamp.webp';
import artHarborSign from './prop-harbor-sign.webp';
import artIceBasin from './prop-ice-basin.webp';
import artLampStand from './prop-lamp-stand.webp';
import artLampThree from './prop-lamp-three.webp';
import artLastCairn from './prop-last-cairn.webp';
import artLastboatStall from './prop-lastboat-stall.webp';
import artLetterBag from './prop-letter-bag.webp';
import artLintelOath from './prop-lintel-oath.webp';
import artM3shipSheep from './prop-m3ship-sheep.webp';
import artMailBag from './prop-mail-bag.webp';
import artMilestone from './prop-milestone.webp';
import artMoriCart from './prop-mori-cart.webp';
import artNamelessRoad from './prop-nameless-road.webp';
import artNewReport from './prop-new-report.webp';
import artNightBook from './prop-night-book.webp';
import artOldMillstoneCross from './prop-old-millstone-cross.webp';
import artOldMillstone from './prop-old-millstone.webp';
import artOldWheel from './prop-old-wheel.webp';
import artPassRack from './prop-pass-rack.webp';
import artPeggyCart from './prop-peggy-cart.webp';
import artRiverCloth from './prop-river-cloth.webp';
import artRuts from './prop-ruts.webp';
import artSaltStone from './prop-salt-stone.webp';
import artScrapedLetters from './prop-scraped-letters.webp';
import artSheepGray from './prop-sheep-gray.webp';
import artSheepOld from './prop-sheep-old.webp';
import artShellCairn from './prop-shell-cairn.webp';
import artShiftBoard from './prop-shift-board.webp';
import artSillBench from './prop-sill-bench.webp';
import artSlipCairn from './prop-slip-cairn.webp';
import artSmithCart from './prop-smith-cart.webp';
import artSoupBoat from './prop-soup-boat.webp';
import artSoupStall from './prop-soup-stall.webp';
import artSoupTable from './prop-soup-table.webp';
import artSproutPot from './prop-sprout-pot.webp';
import artTinyOxHat from './prop-tiny-ox-hat.webp';
import artTinyOx from './prop-tiny-ox.webp';
import artTollSignFixed from './prop-toll-sign-fixed.webp';
import artTollSign from './prop-toll-sign.webp';
import artVent from './prop-vent.webp';
import artWallGate from './prop-wall-gate.webp';
import artWallLow from './prop-wall-low.webp';
import artWashTub from './prop-wash-tub.webp';
import artWaterStone from './prop-water-stone.webp';
import artWheatUrn from './prop-wheat-urn.webp';
import artWindSlot from './prop-wind-slot.webp';
import roadAnvil from './prop-road-anvil.webp';
import artYardRack from './prop-yard-rack.webp';
import post from './prop-signpost.webp';
import m3goneCloaks from './semester/m3gone-cloaks.webp';
import m3singSheep from './semester/m3sing-sheep.webp';
import postHung from './semester/post.webp';
import relayHouse from './semester/relay-house.webp';
import relaySlots from './semester/relay-slots.webp';
import relayRopes from './semester/relay-ropes.webp';
import relayRoster from './semester/relay-roster.webp';
import m3lettersShelf from './semester/m3letters-shelf.webp';
import gwBox from './semester/gw-box.webp';
import tsDesks from './semester/ts-desks.webp';
import tsDesksJoined from './semester/ts-desks-joined.webp';
import tsEight from './semester/ts-eight.webp';
import noticeDoor from './semester/notice-door.webp';
import noticeDrawers from './semester/notice-drawers.webp';
import noticeDesk from './semester/notice-desk.webp';
import notDrafts from './semester/not-drafts.webp';
import notDrawer from './semester/not-drawer.webp';
import notLadder from './semester/not-ladder.webp';
import notLadderAfter from './semester/not-ladder-after.webp';
import airRack from './semester/air-rack.webp';
import watchTower from './bld-watch-tower.webp';
import watchTowerFree from './bld-watch-tower-free.webp';
import watchTowerSoft from './bld-watch-tower-soft.webp';
import wreck from './bld-wreck.webp';
import bridgeInn from './bld-bridge-inn.webp';
import bridgeInnTurned from './bld-bridge-inn-turned.webp';
import stopBoat from './prop-stop-boat.webp';
import tideBoard from './prop-tide-board.webp';
import kneelingPier from './prop-kneeling-pier.webp';

const innLights = {
  windows: [[-40, 38], [40, 38], [-33, 110], [33, 110], [0, 147]],
  chimney: [39, 188],
} as const;

export const details: Readonly<Record<string, Sheet>> = {
  // 星塔支線堆的雪坡在融雪後也要看得見，與背景山岩分開登記。
  'detail-snow-hill': scenerySheets['town-snow-rock']!,
  'detail-pier-words': { url: carvedPier, scale: .24 },
  ...landmarks,
  'detail-scraped-sheep-run': { url: fleeceTurn },
  'detail-scraped-sheep-stay': { url: fleeceRest },
  'detail-galley-house': { url: galleyHouse, foot: .95, windows: [[-32, 42], [32,42]], chimney: [-45,102] },
  ...scenerySheets, ...districtProps,
  ...errandSheets,
  ...props055,
  // 多地仍共用早期線稿代號，依場景中的用途借用相應物件，保留原始調查點。
  'detail-sheepdog': { url: pastureDog, foot: .94 },
  'detail-sheep-a': { url: artSheepOld, scale:.226 },
  'detail-sheep-b': { url: artSheepGray, scale:.242 },
  'detail-sheep-c': { url: artSheepOld, scale:.205 },
  'detail-barn-sheep': { url: artSheepGray },
  'detail-empty-bunks': { url: artDouMat },
  'detail-roll-beds': { url: artDouMat },
  'detail-soldier-blanket': { url: artDouMat },
  ...indoorProps,
  'detail-straw': { url: stack, scale:.16 },
  'detail-two-papers': { url: artNoteStack },
  'detail-withdraw-order': { url: artFirstWordLetter },
  'detail-room-note': { url: artFirstWordLetter },
  'detail-map-corner': { url: artScrapedLetters },
  'detail-old-star-chart': { url: artScrapedLetters },
  'detail-old-ledger': { url: artGuestBook },
  'detail-chronicle': { url: artM3blankLedger },
  'detail-ledger': { url: artLookBook, scale:.205 },
  // 回頭礁的沉船可以進船艙，停石號則是沙灘上倒扣的小船。
  'detail-watch-tower': { url: watchTower },
  'detail-watch-tower-free': { url: watchTowerFree },
  'detail-watch-tower-soft': { url: watchTowerSoft },
  'detail-wreck': { url: wreck },
  'detail-stop-boat': { url: stopBoat },
  'detail-tide-board': { url: tideBoard },
  'detail-bridge-inn': { url: bridgeInn, ...innLights },
  'detail-bridge-inn-turned': {
    url: bridgeInnTurned,
    ...innLights,
    words: { text: '對不起。上次是我拔的。', x: 304, y: 465, size: 7 },
  },
  'detail-kneeling-pier': { url: kneelingPier },
  'detail-road-anvil': { url: roadAnvil },
  // 岔路旅店和封印書庫的支線道具。鎖鏈書、酒杯小妖和老樹人沿用失名者圖，書架與燭臺沿用室內圖。
  'detail-post': { url: post },
  'detail-m3gone-cloaks': { url: m3goneCloaks },
  'detail-m3sing-sheep': { url: m3singSheep },
  'detail-post-hung': { url: postHung },
  'detail-relay-house': { url: relayHouse, foot: 0.935, scale: 0.22 },
  'detail-relay-slots': { url: relaySlots },
  'detail-relay-ropes': { url: relayRopes },
  'detail-relay-roster': { url: relayRoster },
  'detail-m3letters-shelf': { url: m3lettersShelf },
  'detail-gw-box': { url: gwBox },
  'detail-ts-desks': { url: tsDesks },
  'detail-ts-desks-joined': { url: tsDesksJoined },
  'detail-ts-eight': { url: tsEight },
  'detail-notice-door': { url: noticeDoor },
  'detail-notice-drawers': { url: noticeDrawers },
  'detail-notice-desk': { url: noticeDesk },
  'detail-not-drafts': { url: notDrafts },
  'detail-not-drawer': { url: notDrawer },
  'detail-not-ladder': { url: notLadder },
  'detail-not-ladder-after': { url: notLadderAfter },
  'detail-air-rack': { url: airRack },
  'detail-bakery': { url: artBakery },
  'detail-basket': { url: artBasket },
  'detail-bats-crack': { url: artBatsCrack },
  'detail-bday-boats': { url: artBdayBoats },
  'detail-bell-frame': { url: artBellFrame },
  // 書庫的印契仍會借用完整大秤，磨坊門邊只留秤具，查看時由劇情近景接手。
  'detail-big-scale': { url: artBigScale },
  'detail-mill-scale': { url: millWeights, scale: .19, foot: .94 },
  'detail-mill-scale-hung': { url: millPans, scale: .19, foot: .94 },
  'detail-boat-cradle': { url: artBoatCradle },
  'detail-boat-tag': { url: artBoatTag },
  'detail-book-pile': { url: artBookPile },
  'detail-boots-broom': { url: artBootsBroom },
  'detail-bows-crate': { url: artBowsCrate },
  'detail-bread-board': { url: artBreadBoard },
  'detail-breathing-grass': { url: artBreathingGrass },
  'detail-cabbage-patch': { url: artGarden },
  'detail-cairn': { url: artCairn },
  'detail-cairn-north': { url: artCairnNorth },
  'detail-cairn-road': { url: artCairnRoad },
  'detail-cart': { url: artDornCart },
  'detail-charcoal-marks': { url: artCharcoalMarks },
  'detail-contract-box': { url: artContractBox },
  'detail-dish-prize': { url: artDishPrize },
  'detail-donkey-rail': { url: artDonkeyRail },
  'detail-door-bench': { url: artDoorBench },
  'detail-door-book': { url: artDoorBook },
  'detail-dou-beans': { url: artDouBeans },
  'detail-dou-bucket': { url: artDouBucket },
  'detail-dou-candles': { url: artDouCandles },
  'detail-dou-mat': { url: artDouMat },
  'detail-dou-oil': { url: artDouOil },
  'detail-driftwood': { url: artDriftwood },
  'detail-eb-hourglass': { url: artEbHourglass, scale: .15 },
  'detail-eb-receipts': { url: artEbReceipts },
  'detail-fair-notes': { url: artFairNotes },
  'detail-fire-straw': { url: artFireStraw },
  'detail-first-loaf': { url: artFirstLoaf },
  'detail-first-word-letter': { url: artFirstWordLetter },
  'detail-floor-marks': { url: artFloorMarks },
  'detail-floor-sprout': { url: artFloorSprout },
  'detail-flour-quarry': { url: artFlourQuarry },
  'detail-forecast-board': { url: artForecastBoard },
  'detail-goods': { url: artGoods },
  'detail-goose-cache': { url: artGooseCache },
  'detail-goose-cache-open': { url: artGooseCacheOpen },
  'detail-guard': { url: artGuard },
  'detail-guest-board': { url: artGuestBoard },
  'detail-guest-book': { url: artGuestBook },
  'detail-hall-bench': { url: artHallBench },
  'detail-hall-counter': { url: artHallCounter },
  'detail-hall-shelf': { url: artHallShelf },
  'detail-hanging-lamp': { url: artHangingLamp },
  'detail-harbor-sign': { url: artHarborSign },
  'detail-hen-cage': { url: artHenCage },
  'detail-home-shelf': { url: artHomeShelf },
  'detail-quiet-shelf-after': { url: artHomeShelf },
  'detail-ice-basin': { url: artIceBasin },
  'detail-jar-notes': { url: artJarNotes },
  'detail-ladle-board': { url: artLadleBoard },
  'detail-lamp-stand': { url: artLampStand },
  'detail-lamp-three': { url: artLampThree },
  'detail-last-cairn': { url: artLastCairn },
  'detail-lastboat-stall': { url: artLastboatStall },
  'detail-letter-bag': { url: artLetterBag },
  'detail-library': { url: artLibrary },
  'detail-lintel-oath': { url: artLintelOath },
  'detail-loft-pebbles': { url: artLoftPebbles },
  'detail-loft-winch': { url: artLoftWinch },
  'detail-look-book': { url: artLookBook },
  'detail-lost-found': { url: artLostFound },
  'detail-lower-canvas': { url: artLowerCanvas },
  'detail-m3blank-ledger': { url: artM3blankLedger },
  'detail-m3ship-sheep': { url: artM3shipSheep },
  'detail-mail-bag': { url: artMailBag },
  'detail-milestone': { url: artMilestone },
  // 磨坊側門已有建築，門前只留蘿絲釘的指路牌，避免擋到後一格的秤具。
  'detail-mill-door': { url: post, scale: .15 },
  // 水車小屋的門邊有一塊木片，正好是這張磨坊的門；樓梯底下的門很矮，只有 1.4 公尺
  'detail-wheel-hut': { url: millDoor, scale: .23 },
  'detail-stair-dark': { url: stoneDoor, scale: .137 },
  'detail-mill-wheel-stone': { url: artMillWheelStone },
  'detail-mori-cart': { url: artMoriCart },
  'detail-nail-box': { url: artNailBox },
  'detail-name-list': { url: artNameList },
  'detail-name-slips': { url: artDryingRack },
  'detail-nameless-road': { url: artNamelessRoad },
  'detail-new-report': { url: artNewReport },
  'detail-night-book': { url: artNightBook },
  'detail-nora-desk': { url: artPaperStacks },
  'detail-note-stack': { url: artNoteStack },
  'detail-notice': { url: artNotice },
  'detail-notice-new': { url: artNoticeNew },
  'detail-old-beacon': { url: artOldBeacon },
  'detail-old-millstone': { url: artOldMillstone },
  'detail-old-millstone-cross': { url: artOldMillstoneCross },
  'detail-old-wheel': { url: artOldWheel },
  'detail-pass-rack': { url: artPassRack },
  'detail-peggy-cart': { url: artPeggyCart },
  'detail-pot-beans': { url: artPotBeans },
  'detail-press': { url: artBookPress },
  'detail-river-cloth': { url: artRiverCloth },
  'detail-rope-ends': { url: artRopeEnds },
  'detail-rose-slate': { url: artRoseSlate },
  'detail-ruts': { url: artRuts },
  'detail-sack-wall-left': { url: artSackWallLeft },
  'detail-sack-wall-right': { url: artSackWallRight },
  'detail-salt-stone': { url: artSaltStone },
  'detail-scraped-letters': { url: artScrapedLetters },
  'detail-scribe-house': { url: artScribeHouse },
  'detail-sewing-basket': { url: artSewingBasket },
  'detail-shed-bench': { url: artShedBench },
  'detail-shed-ribs': { url: artShedRibs },
  'detail-sheep-gray': { url: artSheepGray },
  'detail-sheep-old': { url: artSheepOld },
  'detail-shelf-a': { url: artShelfA },
  'detail-shelf-b': { url: artShelfB },
  'detail-shelf-c': { url: artShelfC },
  'detail-shell-cairn': { url: artShellCairn },
  'detail-shift-board': { url: artShiftBoard },
  'detail-sill-bench': { url: artSillBench },
  'detail-sill-toolbox': { url: artSillToolbox },
  'detail-slip-cairn': { url: artSlipCairn },
  'detail-slot-rack': { url: artSlotRack },
  'detail-smith-cart': { url: artSmithCart },
  'detail-soup-boat': { url: artSoupBoat },
  'detail-soup-stall': { url: artSoupStall },
  'detail-soup-table': { url: artSoupTable },
  'detail-spare-boots': { url: artSpareBoots },
  'detail-sprout-pot': { url: artSproutPot },
  'detail-stable': { url: artStable, scale: 0.207 },
  'detail-stable-planks': { url: artStablePlanks },
  'detail-thread-shelf': { url: artThreadRack },
  'detail-tiny-ox': { url: artTinyOx },
  'detail-tiny-ox-hat': { url: artTinyOxHat },
  'detail-toll-sign': { url: artTollSign },
  'detail-toll-sign-fixed': { url: artTollSignFixed },
  'detail-tome-open': { url: artTomeOpen },
  'detail-tome-shut': { url: artTomeShut },
  'detail-uh-fire-book': { url: artUhFireBook },
  'detail-uh-letters': { url: artUhLetters },
  'detail-uh-rule-wall': { url: artUhRuleWall },
  'detail-vent': { url: artVent },
  'detail-visitor-book': { url: artVisitorBook },
  'detail-vote-jar': { url: artVoteJar },
  'detail-wall-gate': { url: artWallGate },
  'detail-wall-low': { url: artWallLow },
  'detail-wash-basin': { url: artWashBasin },
  'detail-wash-tub': { url: artWashTub },
  'detail-waste-basket': { url: artWasteBasket },
  'detail-water-stone': { url: artWaterStone },
  'detail-wheat-urn': { url: artWheatUrn },
  'detail-wind-slot': { url: artWindSlot },
  'detail-window-pot': { url: artWindowPot },
  'detail-yard-rack': { url: artYardRack },
  'detail-pass-cloth': { url: artRiverCloth },
  'detail-q37-line': { url: q37Line, foot: 0.98 },
  'detail-big-soup-bowl': { url: bigSoupBowl, foot: 0.97 },
  'detail-q310-tilly': { url: q310Tilly, foot: 0.94 },
  'detail-q310-sylvie': { url: q310Sylvie, foot: 0.94 },
  'detail-song-sheet': { url: noticeboard },
};

// 同一物件取物前後或任務前後的造型都放在同一區，切換時不發新請求。
const after: Record<string, readonly [string, string]> = {
  'quiet-shelf': [borrowFire, 'after'],
  'qb-cage': ['q4-quiet-bird', 'singing'],
  'qb-vent': ['q4-quiet-bird', 'clear'],
  post: ['m3-sign-gone', 'hung'],
  'boot-armor': ['q3-left-boot-guest', 'after'],
  'big-scale': ['q3-mill-scale', 'hung'],
  'straw-stones': ['q3-straw-toll', 'after'],
  'roof-mound': ['q3-roof-whistle', 'after'],
  'glow-grass': ['q3-afraid-of-dark', 'after'],
  'lm-cover': ['q5-letter-moves-in', 'after'],
  'straw-pile': ['q3-straw-toll', 'after'],
  'toll-sign': ['q5-already-paid', 'fixed'],
  'tiny-ox': ['q3-ox-day-off', 'hat'],
  'old-millstone': ['q3-not-flour', 'cross'],
};
export const normalKey = (key: string): string => key
  .replace(/^detail-(quiet-shelf|qb-cage|qb-vent|mill-scale|toll-sign|tiny-ox|old-millstone|goose-cache|post|straw-stones|straw-pile|boot-armor|roof-mound|glow-grass|lm-cover)-(singing|clear|fixed|hat|cross|open|hung|after|missing)$/, 'detail-$1')
  .replace(/^detail-(watch-tower|bridge-inn)-(free|soft|turned)$/, 'detail-$1');

export function detailOf(o: ZoneObject, done: readonly string[] = []): string | undefined {
  const district=streetDetail(o,done);
  if(district)return district;
  if (o.kind === 'clue' && o.id === 'stone-measure' && o.sprite === 'bin') return 'measure-box';
  if (o.kind === 'foe') return;
  if (o.kind === 'npc' && o.id !== 'duck-treant' && o.id !== 'duck-treant-awake') return;
  const key = o.id === 'big-scale' ? 'detail-mill-scale' : 'detail-' + o.id;
  // 同一座爐子借到火才恢復原圖與火光。換過的任務圖（如解開的風鈴）優先。
  if ((key === 'detail-quiet-hearth' || key === 'detail-quiet-bed') && done.includes(borrowFire)) return o.sprite;
  if (indoorProps[key] && o.sprite.includes('|')) return;
  if (!details[key]) {
    if (o.kind === 'clue') {
      if (o.sprite === 'anvil') return 'detail-road-anvil';
      if (o.sprite === 'cairn') return 'detail-cairn-road';
      if (o.sprite === 'ledger' || o.sprite === 'straw') return 'detail-' + o.sprite;
    }
    return;
  }
  if (o.kind === 'building' && normalKey(o.sprite) === key && details[o.sprite]) return o.sprite;
  const pair = after[o.id];
  return pair && done.includes(pair[0]) ? key + '-' + pair[1] : key;
}
export const openedKey = (id: string) => id === 'goose-cache' ? 'detail-goose-cache-open' : 'chest-open';
