const { cutter, mirror, wave } = require('./horse-kit.cjs')
const bounds = { side: [57, 175, 910, 805], front: [139, 10, 241, 335], back: [640, 11, 238, 333] }

function rig(view, t) {
  const cut = cutter(bounds[view])
  const drift = wave(t), lag = wave(t - 0.125), nod = wave(2 * t)
  // 木鴨沒有腳。波浪使木身搖擺，繫在腹底的墜石慢半拍跟上。
  if (view === 'side') return [
    cut('墜石', [456, 875], [348, 887, 444, 871, 487, 871, 544, 913, 543, 980, 350, 980], { parent: '繫環', angle: 5 * lag, z: 4 }),
    cut('繩梢', [516, 855], [496, 854, 536, 835, 760, 888, 761, 968, 573, 950], { parent: '繫環', angle: 7 * wave(t - 0.25), z: 3 }),
    cut('繫環', [456, 806], [417, 829, 450, 789, 491, 790, 556, 849, 477, 893, 413, 879], { angle: 10 * lag, z: 2 }),
    cut('木頸', [331, 460], [57, 175, 487, 175, 471, 411, 394, 496, 236, 459, 57, 412], { parent: '木身', angle: 2.2 * nod, z: 2 }),
    cut('翼片', [382, 559], [285, 582, 337, 516, 531, 406, 811, 446, 810, 499, 642, 647, 477, 668, 315, 631], { parent: '木身', angle: 1.4 * lag, z: 2 }),
    cut('木身', [468, 796], [57, 175, 967, 175, 967, 830, 501, 830, 485, 784, 450, 779, 417, 830, 57, 830], { angle: 1.4 * drift }),
  ]
  const back = view === 'back'
  const f = back ? mirror(509.5) : p => p
  const pieces = [
    cut('墜石', f([260, 308]), f([225, 309, 257, 301, 281, 308, 296, 331, 272, 354, 216, 351]), { parent: '繫環', angle: 5 * lag, z: 4 }),
    cut('繩梢', f([272, 296]), f([267, 296, 280, 285, 323, 313, 322, 346, 288, 346, 286, 318]), { parent: '繫環', angle: 9 * wave(t - 0.25), z: 3 }),
    cut('繫環', f([260, 268]), f([234, 285, 255, 261, 266, 261, 275, 273, 290, 303, 225, 323]), { angle: 10 * lag, z: 2 }),
    cut('木頸', f([258, 119]), f([200, 7, 320, 7, 313, 101, 287, 131, 228, 131, 203, 96]), { parent: '木身', angle: 2 * drift, dy: 4 * nod, z: 2 }),
  ]
  for (const right of [false, true]) {
    const flip = right ? mirror(259) : p => p
    pieces.push(cut(right ? '右翼片' : '左翼片', f(flip([212, 136])),
      f(flip([127, 121, 232, 98, 222, 149, 189, 196, 135, 203])),
      { parent: '木身', angle: (right ? 1 : -1) * 2 * lag, z: 2 }))
  }
  pieces.push(cut('木身', f([260, 266]), f([134, 8, 384, 8, 384, 287, 276, 287, 266, 257, 250, 257, 237, 287, 134, 287]), { angle: 2.4 * drift }))
  return pieces
}
module.exports = { id: 'decoy-duck', includes: ['horse-kit.cjs'], rig }
