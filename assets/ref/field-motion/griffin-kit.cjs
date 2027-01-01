// 分件製作工具，只在離線烘圖時使用。每張圖的剪裁和樞紐都在該物種檔中。
function piece(name, pivot, poly, angle, z=1, motion={}) {
  return { name, pivot, poly, angle, z, ...motion };
}

// 把輪廓和轉軸一起反射。僅用於對稱的解剖位置，正背圖各自保留原有筆觸。
function mirror(values, axis=500) {
  return values.map((v, i) => i % 2 ? v : 2 * axis - v);
}

function creature(id, draw, anchorX) {
  return {
    id, anchorX, includes:['griffin-kit.cjs'],
    rig(view, t) {
      const phase = Math.PI * 2 * t;
      return draw(view, {
        swing: Math.sin(phase), lag: Math.sin(phase - .8), trail: Math.sin(phase - 1.5),
        pulse: Math.sin(2 * phase), beat: (1 - Math.cos(phase)) / 2,
      });
    },
  };
}

module.exports = { piece, mirror, creature };
