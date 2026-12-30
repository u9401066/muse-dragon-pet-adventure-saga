import { rooms } from '../rooms069/rooms.ts';
import deck from './deck.webp';
import type Phaser from 'phaser';
import type { Zone } from '../../../src/content/schema.ts';
import { TILE } from '../../../src/engine/map.ts';
import { loadImage } from '../../../src/ui/world/figures.ts';
import wood from './wood.webp';
import port from './port.webp';
import snow from './snow.webp';
import vault from './vault.webp';

const courts = { wood, port, snow, vault, deck };
type Plan = Pick<Zone, 'water' | 'ground' | 'rows'>;

export function courtyard(zone: Plan & Pick<Zone, 'id'>, room: string): keyof typeof courts {
  if (rooms[zone.id + '/' + room]?.heel !== undefined) return 'deck';
  if (room.includes('cellar')) return 'vault';
  if (zone.water === 'sea') return 'port';
  return zone.ground === 'snow' ? 'snow' : 'wood';
}

/** 門外的路對準門檻，兩邊都要能蓋到鏡頭邊界。大小隨可見空間變化，
 * 不跟著人物滑動。大螢幕多露出庭院，小螢幕只露出屋瓦與階梯。 */
export function roomEdges(zone: Plan, width: number, height: number, top: number, bottom: number, pixels = Infinity) {
  const w = zone.rows[0]!.length * TILE, h = zone.rows.length * TILE;
  const x = zone.rows.at(-1)!.indexOf('D');
  const door = x === -1 ? w / 2 : (x + .5) * TILE;
  const gap = Math.max(0, height - top - h - bottom) / 2;
  const span = Math.max(w, width) + 4;
  // 原圖是正方形，上下景各佔一半。以門檻為準，等比放大後只顯示鏡頭內的部分。
  // 偶數格寬的房間，門與屋頂中軸會相差半格，兩邊都要多留這段距離。
  const roof = Math.max(span, 2 * (top + gap + 2));
  const path = Math.max(span + 2 * Math.abs(w / 2 - door), 2 * (bottom + gap + 2));
  // 寬房間沿兩側接回原畫邊緣。鏡面最多取四分之一，避免在邊緣多出一座樓梯。
  // 直拿時上、下留白變高，先顧到鏡頭的上下界。
  const fit = (span: number, margin: number) => Math.min(span, Math.max(pixels / 2, span / 1.5, 2 * (margin + gap + 2)));
  const band = Math.max(0, (width - w) / 2);
  const sideArt = Math.max(h, 10 * (band + 1), Math.min(2 * h, pixels / 2));
  return { w, h, door, roof, path, band, sideArt, upper: roof / 2, lower: path / 2,
    roofArt: fit(roof, top), pathArt: fit(path, bottom) };
}

/** 只在進屋後載入一張圖。上下各取半幅，共用一張紋理，不擴張地板畫布。
 * 轉場若已結束，遲到的圖不能進入下一間房。載入失敗仍可原樣遊玩。 */
export function mountRoom(scene: Phaser.Scene, zone: Zone, room: string, dpr: number, top: number, bottom: number): void {
  const kind = courtyard(zone, room), key = 'courtyard-' + kind;
  let live = true;
  scene.events.once('shutdown', () => { live = false; });
  const attach = () => {
    const source = scene.textures.get(key).getSourceImage();
    const half = source.height / 2;
    const strip = (south: boolean) => scene.add.image(0, 0, key)
      .setCrop(0, south ? half : 0, source.width, half)
      .setDepth(-12).setAlpha(south ? .82 : .88);
    // 庭院盡頭藏在簷角與樹蔭下，簷影從交接線兩側漸變。Canvas 和 WebGL 共用一張窄色帶。
    const wing = (south: boolean, side: number) => {
      const shade = 'verge-eaves';
      if (!scene.textures.exists(shade)) {
        const texture = scene.textures.createCanvas(shade, 256, 1)!;
        const g = texture.context, dusk = g.createLinearGradient(0, 0, 256, 0);
        dusk.addColorStop(0, '#100f0b00');
        dusk.addColorStop(.14, '#100f0b18');
        dusk.addColorStop(.42, '#100f0bb8');
        dusk.addColorStop(.7, '#100f0be0');
        dusk.addColorStop(1, '#100f0bf0');
        g.fillStyle = dusk;
        g.fillRect(0, 0, 256, 1);
        texture.refresh();
      }
      return { edge: strip(south).setFlipX(true), shadow: scene.add.image(0, 0, shade).setDepth(-11).setFlipX(side < 0) };
    };
    const portion = (south: boolean) => {
      const main = strip(south), wings = new Map<number, ReturnType<typeof wing>>();
      return (x: number, y: number, full: number, span: number) => {
        main.setPosition(x, y).setDisplaySize(span, span);
        for (const side of [-1, 1]) {
          if (full - span <= 2) {
            wings.get(side)?.edge.setVisible(false);
            wings.get(side)?.shadow.setVisible(false);
            continue;
          }
          if (!wings.has(side)) wings.set(side, wing(south, side));
          const { edge, shadow } = wings.get(side)!;
          edge.setVisible(true).setPosition(x + side * span, y).setDisplaySize(span, span);
          shadow.setVisible(true).setPosition(x + side * .54 * span, y + (south ? .25 : -.25) * span)
            .setDisplaySize(.44 * span, span / 2);
        }
      };
    };
    const roof = portion(false), path = portion(true);
    // 最小的屋子寬 432。平板或橫拿時讓左右邊角也有庭蔭。
    const side = () => scene.add.image(0, 0, key).setOrigin(0).setDepth(-13).setAlpha(.46);
    const west = side(), east = side();
    const fit = () => {
      const b = roomEdges(zone, scene.scale.width / dpr, scene.scale.height / dpr, top, bottom, source.width);
      roof(b.w / 2, 1, b.roof, b.roofArt);
      // 窄屋兩側向上多取一小段簷角，避免只靠下半幅庭院拉高至整間屋子。
      const wide = b.sideArt, h = b.h / wide * source.height;
      west.setVisible(!!b.band).setPosition(-wide * .1 + 1, b.h - wide).setDisplaySize(wide, wide)
        .setCrop(0, source.height - h, source.width * .1, h);
      east.setVisible(!!b.band).setPosition(b.w - wide * .9 - 1, b.h - wide).setDisplaySize(wide, wide)
        .setCrop(source.width * .9, source.height - h, source.width * .1, h);
      path(b.door, b.h - 1, b.path, b.pathArt);
    };
    fit();
    scene.scale.on('resize', fit);
    scene.events.once('shutdown', () => scene.scale.off('resize', fit));
  };
  if (scene.textures.exists(key)) return attach();
  void loadImage(courts[kind]).then(img => {
    if (!live) return;
    // 手機只保留最近一種門景，避免各張解碼後的圖一併留在顯示記憶體。
    for (const name of Object.keys(courts)) {
      const old = 'courtyard-' + name;
      if (old !== key && scene.textures.exists(old)) scene.textures.remove(old);
    }
    if (!scene.textures.exists(key)) scene.textures.addImage(key, img);
    attach();
  }, () => { /* 舊版暗底仍在 */ });
}
