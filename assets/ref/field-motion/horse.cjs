// 依原畫的栗色前身、紙色後身分件。左右以馬本身為準，側面朝左。
// 採四拍慢步，左前、右後、右前、左後依序提蹄，擺動比負重快。
const tau = 2 * Math.PI
function step(t, beat) {
  const a = tau * (t - (beat + 0.5) / 4)
  const reach = Math.sin(a + 0.22 * Math.sin(a))
  const lift = Math.max(0, (Math.cos(a) - 0.32) / 0.68) ** 1.6
  return { reach, lift }
}

// 前膝向前屈，後腿飛節向後折。蹄尖離地時略向後收。
function leg(t, beat, view, anchors, masks) {
  const side = view === 'side'
  const name = ['左前', '右後', '右前', '左後'][beat]
  const rear = beat % 2 === 1
  const left = beat === 0 || beat === 3
  const { reach, lift } = step(t, beat)
  const [hip, joint, ankle] = anchors
  const [thigh, shank, hoof] = masks
  const close = side ? left : rear === (view === 'back')
  const z = close ? 2 : -2
  const fold = rear ? -1 : 1
  const flex = side ? fold * lift : 0
  const outside = left === (view === 'front') ? -1 : 1
  return [
    { name: name + '蹄', poly: hoof, pivot: ankle, z: z + 0.2, parent: name + '管骨',
      angle: side ? 3 * reach - 11 * lift : outside * 3 * lift, dy: -6 * lift },
    { name: name + '管骨', poly: shank, pivot: joint, z: z + 0.1, parent: name + '腿',
      angle: side ? -22 * flex : outside * -1.1 * lift,
      dy: (side ? -16 : -23) * lift },
    { name: name + '腿', poly: thigh, pivot: hip, z,
      angle: side ? 11 * reach + 11 * flex : outside * (0.7 * reach + 1.1 * lift),
      dy: side ? -8 * lift : -10 * lift - 5 * reach },
  ]
}

function profile(t, nod, sway, follow) {
  return [
    { name: '韁繩', parent: '頭頸', pivot: [166, 702], angle: 3.9 * follow,
      poly: [110, 742, 162, 715, 185, 640, 235, 630, 235, 966, 100, 966] },
    { name: '頭頸', pivot: [270, 423], angle: 2.5 * nod,
      poly: [0, 285, 278, 285, 281, 348, 257, 407, 243, 462, 240, 549, 240, 970, 0, 970] },
    { name: '尾梢', parent: '尾根', pivot: [938, 656], angle: 4.1 * follow, z: -4,
      poly: [886, 650, 1000, 655, 1000, 930, 915, 930, 913, 783, 909, 735] },
    { name: '尾根', pivot: [883, 433], angle: 3.8 * sway, z: -4,
      poly: [827, 350, 1000, 350, 1000, 701, 891, 699, 889, 552, 897, 495, 872, 425] },
    { name: '路標', pivot: [587, 345], angle: 1.65 * sway,
      poly: [420, 0, 760, 0, 760, 321, 634, 324, 612, 352, 549, 344, 533, 306, 420, 306] },
    { name: '郵袋', pivot: [639, 442], angle: 1.9 * follow, dy: 3 * nod, z: 3,
      poly: [541, 459, 706, 424, 749, 443, 762, 535, 756, 596, 691, 624, 585, 624, 537, 595, 534, 506] },
    ...leg(t, 0, 'side', [[447, 645], [447, 790], [452, 899]], [
      [398, 634, 422, 608, 482, 623, 500, 713, 500, 812, 391, 812],
      [389, 790, 500, 790, 500, 940, 387, 940],
      [385, 900, 500, 900, 500, 1000, 385, 1000],
    ]),
    ...leg(t, 2, 'side', [[352, 690], [335, 794], [315, 897]], [
      [300, 700, 337, 723, 393, 670, 393, 817, 278, 817],
      [285, 790, 386, 790, 386, 935, 258, 935],
      [239, 900, 380, 900, 380, 1000, 239, 1000],
    ]),
    ...leg(t, 3, 'side', [[832, 608], [867, 748], [880, 905]], [
      [783, 632, 787, 595, 819, 565, 891, 550, 888, 664, 915, 780, 819, 780],
      [820, 747, 914, 747, 914, 928, 816, 928],
      [818, 903, 921, 903, 921, 1000, 818, 1000],
    ]),
    ...leg(t, 1, 'side', [[719, 636], [764, 746], [735, 890]], [
      [652, 660, 732, 606, 786, 626, 818, 778, 675, 778],
      [680, 744, 818, 744, 818, 929, 672, 929],
      [644, 893, 809, 893, 809, 1000, 644, 1000],
    ]),
  ]
}

// 迎面及背面共用雙側郵袋，讓靠近鏡頭的腿在前。後視時尾巴沿腿外側掃過。
function endOn(t, view, nod, sway, follow) {
  const back = view === 'back'
  const parts = [
    { name: '路標', pivot: [500, 315], angle: 1.8 * sway,
      poly: [100, 0, 920, 0, 920, 311, 598, 320, 422, 320, 100, 303] },
  ]
  for (const right of [false, true]) {
    const flip = poly => poly.map((v, i) => right && i % 2 === 0 ? 1000 - v : v)
    const near = back ? (right ? 1 : 3) : (right ? 0 : 2)
    const far = back ? (right ? 2 : 0) : (right ? 3 : 1)
    parts.push({
      name: right ? '右郵袋' : '左郵袋', pivot: flip([163, 411]), z: 3,
      angle: 1.5 * follow, dy: 3 * nod + (right ? 4 : -4) * sway,
      poly: flip([0, 368, 128, 381, 240, 404, 196, 460, 115, 581, 0, 597]),
    })
    const nearRoots = [[336, 639], [346, 750], [347, 890]].map(flip)
    const farRoots = [[238, 645], [245, 747], [251, 880]].map(flip)
    parts.push(
      ...leg(t, near, view, nearRoots, [
        [221, 628, 304, 654, 424, 635, 438, 766, 293, 766, 288, 726],
        [283, 748, 430, 748, 405, 907, 306, 907, 306, 851, 303, 800],
        [315, 892, 436, 892, 443, 1000, 243, 1000, 277, 947, 299, 924],
      ].map(flip)),
      ...leg(t, far, view, farRoots, [
        [159, 675, 222, 628, 318, 658, 320, 787, 135, 787],
        [130, 737, 332, 737, 332, 903, 127, 903],
        [145, 875, 326, 875, 326, 977, 145, 977],
      ].map(flip)),
    )
  }
  if (back) {
    parts.unshift(
      { name: '尾梢', parent: '尾根', pivot: [580, 641], z: 4.1, angle: 2.3 * Math.sin(tau * (t - 0.25)),
        poly: [431, 624, 620, 620, 681, 675, 701, 704, 682, 742, 653, 774, 627, 806, 610, 852, 487, 848] },
      { name: '尾根', pivot: [500, 418], z: 4, angle: 1.2 * sway,
        poly: [426, 420, 494, 384, 583, 435, 624, 510, 665, 632, 676, 675, 447, 669, 433, 593] },
    )
  } else {
    parts.unshift(
      { name: '韁繩', parent: '馬頭', pivot: [500, 698], z: 4.1, angle: 2.4 * follow,
        poly: [391, 712, 603, 709, 568, 781, 586, 844, 554, 913, 412, 913, 402, 826] },
      { name: '馬頭', pivot: [494, 467], z: 4, angle: 1.5 * sway, dy: 8 * nod,
        poly: [268, 419, 384, 444, 493, 420, 573, 447, 698, 423, 645, 485, 618, 640, 579, 704, 565, 742, 428, 736, 367, 653, 309, 514] },
    )
  }
  return parts
}

module.exports = {
  id: 'lost-courier-horse',
  rig(view, t) {
    const nod = Math.sin(2 * tau * t)
    const sway = Math.sin(tau * t)
    const follow = Math.sin(tau * (t - 0.125))
    return view === 'side' ? profile(t, nod, sway, follow) : endOn(t, view, nod, sway, follow)
  },
}
