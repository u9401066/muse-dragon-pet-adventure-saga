/** 依實物分材質，與稀有度、數值無關。只覆蓋散件，不對整張人物立繪打光。 */
const groups = {
  iron: ['mill-blade', 'ridge-sword', 'mill-watch-blade', 'granary-watch-blade', 'debt-sword', 'breakwater-blade',
    'weir-shield', 'rain-brim-helm', 'snow-rim-helm', 'snowpass-helm', 'clinging-ring',
    'ember-poker-blade', 'look-back-helm', 'pot-lid-shield', 'melon-vine-blade', 'bread-tin-helm',
    'red-vane-helm', 'lamp-hat-charm', 'green-pencil-sword',
    'ice-tapping-blade', 'left-aboard-blade', 'clanging-helm', 'knife-test-ring', 'quiet-watch-blade',
    'ship-nail-sword', 'only-forward-sword', 'las-pot-helm',
    'faded-side-sword', 'always-counting-helm', 'left-bent-blade', 'oath-day-sword', 'next-watch-ring'],
  bronze: ['millstone-ring', 'mill-watch-ring', 'granary-wheat-signet', 'grain-share-ring', 'mill-watch-brooch',
    'sheep-bell', 'ship-bell', 'first-flight-bell', 'snow-road-bell', 'old-compass', 'lookout-glass', 'ridge-wayfinder',
    'tuning-bell', 'flock-lens', 'page-holder-ring', 'thunderfeather-bell', 'suspicious-lens',
    'granary-watch-lamp', 'second-wagon-bell', 'too-shiny-ring', 'too-real-ring', 'coincidence-ring',
    'reading-lamp-crest',
    'three-step-lamp', 'fifteen-dot-ring', 'goat-ten-bell', 'cliff-rail-bell', 'wandering-bell',
    'old-pan-shield', 'hush-patrol-lamp', 'chestnut-hand-bell', 'five-notch-ring', 'chick-leader-bell',
    'twelve-step-ring', 'locke-star-bell',
    'one-word-bell', 'late-knight-badge', 'magpie-letter-crest', 'seven-notch-ring', 'shake-if-wrong-bell',
    'dog-captain-bell', 'name-calling-ring'],
  wood: ['door-shield', 'lobster-shield', 'granary-watch-shield',
    'mill-watch-shield', 'hatch-shield', 'cleanest-shield', 'crooked-bark-armor', 'three-scratch-shield',
    'hollow-bamboo-sword',
    'six-point-star', 'wooden-lamb-horns', 'blocks-all-shield', 'crook-staff', 'barrel-hoop-helm',
    'book-carry-board', 'lamp-hook-shield', 'nodding-crest', 'recount-beads', 'ship-bell-shield',
    'robby-star-tag', 'stake-ten-crest', 'flood-board-shield', 'knocking-shield', 'chair-arm-shield',
    'all-arrived-pin'],
  hide: ['sack-grip-gloves', 'net-menders-mitts', 'snowpass-mittens', 'oar-leather-vest', 'stamping-boots',
    'snowpass-boots', 'quay-rope-boots', 'loft-key-belt', 'wayfarer-belt', 'carter-belt',
    'ask-way-cap', 'fifth-hole-belt', 'wayfarer-boots', 'cliff-fleece-armor', 'sandglass-belt',
    'cannot-stop-boots', 'too-heavy-armor', 'half-beat-boots', 'turned-pocket-belt', 'keep-the-holes-gloves',
    'left-leaning-belt', 'wide-margin-book', 'salty-clay-bell',
    'pit-bark-vest', 'horned-pit-cap', 'granny-soft-shoes', 'flat-nail-boots', 'lamp-shutter-gloves',
    'tunnel-leather-helm', 'two-buckle-belt', 'drying-frame-shield', 'stream-tall-boots', 'masters-old-belt',
    'two-tone-offcut-ring', 'timber-shoulder-vest', 'cart-walker-boots', 'carry-back-vest', 'hot-stone-belt',
    'rag-top-boots', 'cinch-belt', 'scholar-soft-shoes', 'road-mender-gloves', 'map-scholar-cap',
    'measuring-rope-gloves', 'three-holes-belt', 'stair-mender-belt', 'queueing-boots', 'waiting-by-door-boots',
    'queue-helm'],
  weave: ['wayfarer-quilted-coat', 'first-flight-crest', 'guard-scarf', 'wool-cape', 'sail-cape',
    'oat-sack-cape', 'wayfarer-gloves', 'laundry-day-vest', 'wind-feather-crest', 'first-flight-cape',
    'hush-crest', 'west-wind-crest', 'bookbinder-gloves', 'berry-stain-gloves', 'oilcloth-cape',
    'snowpass-coat', 'mud-scraper-gloves', 'fog-rope-cape', 'tomorrow-bud-crest', 'spare-hand-gloves',
    'no-hiding-cape', 'night-market-cap', 'hatters-felt-boots', 'never-rained-cape', 'no-glow-crest',
    'short-red-smock', 'ring-collar-cape', 'clapping-gloves', 'lanolin-felt-helm', 'fog-net-cape',
    'red-palm-gloves', 'soup-tent-cape', 'let-down-gown', 'seven-star-crest', 'snowman-half-felt',
    'three-finger-mitts', 'big-dipper-cape', 'scallion-gloves',
    'behind-door-hat', 'hot-loaf-gloves', 'eighteen-year-coat', 'lamp-oilcloth-cape', 'goose-collar-cape',
    'every-spring-gloves', 'quilt-back-armor', 'six-trips-vest', 'collar-word-cape'],
  fibre: ['road-map', 'wheat-knot', 'blue-quill', 'threshing-hat',
    'thunderfeather-cape', 'snowpass-belt', 'reef-straw-boots', 'tight-knot-ring', 'thunderfeather-crest',
    'stand-in-bean', 'spoonbill-crest',
    'folded-wing-cape', 'ferry-rope-belt', 'bell-rope-ring', 'six-sheet-armor', 'worn-quill-crest',
    'one-house-belt',
    'straw-wrapped-boots', 'hundred-knot-belt'],
  pearl: ['conch-bell', 'tide-hourglass',
    'little-dot-ring',
    'lamp-glass-crest', 'night-watch-lens', 'reading-dome',
    'candle-end-crest'],
};
type Material = keyof typeof groups;
const byId = new Map<string, Material>();
for (const m of Object.keys(groups) as Material[]) for (const id of groups[m]) byId.set(id, m);
export const materialOf = (id: string) => byId.get(id);
export const reflects = (id: string) => materialOf(id) === 'iron' || materialOf(id) === 'bronze';

/** 在原物件的透明範圍內疊筆觸。戰鬥和試穿共用 256 的繪圖座標，尺寸由呼叫端決定。 */
export function finish(g: CanvasRenderingContext2D, id: string, lit = false) {
  const mat = materialOf(id);
  if (!mat) return;
  g.save();
  g.scale(g.canvas.width / 256, g.canvas.height / 256);
  g.globalCompositeOperation = 'source-atop';
  const wash = (paint: string | CanvasGradient) => {
    g.fillStyle = paint;
    g.fillRect(0, 0, 256, 256);
  };
  if (mat === 'iron' || mat === 'bronze' || mat === 'pearl') {
    // 刀面迎光會露出細亮線；銅鑄件反光偏暖，螺鈿漫射較寬。
    const color = mat === 'iron' ? '#deefff' : mat === 'bronze' ? '#ffdb83' : '#c2fcf6';
    const band = g.createLinearGradient(0, 183, 256, 64);
    const mid = lit ? .63 : .42;
    band.addColorStop(0, mat === 'iron' ? '#11304b46' : '#5d27103d');
    band.addColorStop(mid - .18, color + '03');
    band.addColorStop(mid - .03, color + '44');
    band.addColorStop(mid, color + (lit ? 'ce' : mat === 'pearl' ? '49' : '82'));
    band.addColorStop(mid + .03, color + '36');
    band.addColorStop(mid + .14, '#100d202e');
    band.addColorStop(.88, color + '1c');
    band.addColorStop(1, '#1c192700');
    wash(band);
  } else if (mat === 'wood') {
    // 縱向木理在節疤旁分開，保留盾面原有的彩繪與鐵箍。
    wash('#9a49141c');
    for (let i = 0; i < 82; i++) {
      const x = 3.2 * i + Math.sin(i * 13);
      const bend = 19 * Math.exp(-(((x - 92) / 30) ** 2)) * Math.sign(x - 92);
      g.beginPath(); g.moveTo(x, 0);
      g.bezierCurveTo(x - 5, 69, x + bend, 104, x + bend, 126);
      g.bezierCurveTo(x + bend, 145, x - 3, 186, x + 1, 256);
      g.lineWidth = i % 3 === 0 ? 1.6 : .8;
      g.strokeStyle = i % 2 ? '#2a110a45' : '#ffcf8536';
      g.stroke();
    }
  } else if (mat === 'weave' || mat === 'fibre') {
    g.translate(128, 128); g.rotate(mat === 'weave' ? -.22 : .46);
    for (let i = -184; i < 184; i += 5) {
      g.fillStyle = '#fceacf33'; g.fillRect(i, -184, 1.4, 368);
      g.fillStyle = '#24170631';
      if (mat === 'weave') g.fillRect(-184, i, 368, 1.6);
      else g.fillRect(i + 1.4, -184, .9, 368);
    }
  } else {
    // 熟皮的磨痕較鈍，固定皮紋，換裝和切換姿勢不跳點。
    const wax = g.createRadialGradient(84, 67, 1, 84, 67, 180);
    wax.addColorStop(0, '#ffd18d42'); wax.addColorStop(1, '#49190b44');
    wash(wax);
    let seed = 533;
    for (let i = 0; i < 850; i++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      g.fillStyle = i % 2 ? '#ffc58b37' : '#351b1040';
      g.fillRect(seed >>> 24, (seed >>> 12) & 255, 2.5, 1.4);
    }
  }
  g.restore();
}
