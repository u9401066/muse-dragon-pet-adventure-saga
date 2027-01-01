const { cutter, mirror, wave } = require('./horse-kit.cjs')
const bounds = { side: [136, 71, 750, 909], front: [92, 360, 333, 408], back: [590, 360, 345, 408] }

function rig(view, t) {
  const cut = cutter(bounds[view])
  const gust = wave(t), shake = wave(2 * t), lag = wave(t - 0.125)
  // 金屬風向雞繞立柱軸承擺動，鉚接的尾片與翼片只略微振動。
  if (view === 'side') return [
    cut('肉垂', [217, 240], [141, 276, 194, 221, 234, 241, 251, 319, 191, 356, 141, 341], { parent: '雞首', angle: 3.5 * lag, z: 4 }),
    cut('雞首', [262, 306], [136, 71, 418, 71, 411, 210, 328, 236, 365, 292, 209, 320, 136, 261], { parent: '銅身', angle: 1.9 * shake, z: 3 }),
    cut('尾片', [538, 465], [443, 413, 490, 410, 545, 180, 886, 175, 886, 666, 599, 677, 565, 564], { parent: '銅身', angle: 2.4 * lag, z: -2 }),
    cut('翼片', [321, 467], [270, 461, 281, 404, 404, 422, 551, 487, 608, 617, 493, 648, 400, 590, 404, 636, 281, 564], { parent: '銅身', angle: 2.3 * gust, z: 2 }),
    cut('銅身', [413, 746], [136, 71, 886, 71, 886, 722, 444, 742, 348, 740, 136, 693], { angle: 1.9 * gust }),
    cut('風箭', [413, 891], [149, 847, 380, 865, 441, 863, 670, 845, 662, 942, 449, 918, 378, 911, 160, 943], { angle: 2.5 * lag }),
  ]
  const back = view === 'back'
  const shift = list => list.map((v, i) => i % 2 || !back ? v : v + 507)
  const parts = [
    cut('雞首', shift([260, 446]), shift([198, 357, 320, 358, 311, 428, 286, 451, 260, 463, 234, 448, 194, 424]), { parent: '銅身', angle: 2.3 * shake, z: 3 }),
    cut('風箭', shift([259, 729]), shift([124, 699, 237, 713, 283, 713, 382, 698, 382, 761, 278, 736, 235, 737, 125, 758]), { angle: 2.4 * lag }),
  ]
  for (const right of [false, true]) {
    const flip = right ? mirror(259) : list => list
    const side = right ? '右' : '左'
    parts.push(cut(side + '尾片', shift(flip([195, 552])),
      shift(flip([75, 400, 225, 415, 211, 487, 174, 562, 200, 615, 75, 646])),
      { parent: '銅身', angle: (right ? -2 : 2) * lag, z: -2 }))
    if (!back) parts.push(cut(side + '肉垂', flip([250, 441]), flip([221, 476, 243, 437, 254, 438, 257, 491, 228, 493]),
      { parent: '雞首', angle: 4 * lag, z: 4 }))
  }
  parts.push(cut('銅身', shift([259, 661]), shift([77, 361, 434, 361, 434, 664, 281, 655, 238, 655, 76, 665]), { angle: 2.1 * gust }))
  return parts
}
module.exports = { id: 'weathercock', includes: ['horse-kit.cjs'], anchorX: { side: 370 }, rig }
