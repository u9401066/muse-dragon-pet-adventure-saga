import type Phaser from 'phaser';
import type { Zone } from '../../../src/content/schema.ts';
import { TILE } from '../../../src/engine/map.ts';
import { type Echo, icons } from './echoes.ts';
import art from './traces.webp';

const key = 'memory-traces';
export function mountTraces(scene: Phaser.Scene, zone: Zone & {traces?: Echo[]}) {
  const traces = zone.traces;
  if (!traces?.length) return;
  const draw = () => {
    for (const e of traces) {
      const o = zone.objects.find(a=>a.id===e.object);
      if (!o) continue;
      // 靠著原物件的底座，保留尋路格與人物腳下的遮擋順序。
      const x = (o.at[0]+(o.size?.[0] ?? 1)-.08)*TILE, y = (o.at[1]+(o.size?.[1] ?? 1))*TILE;
      scene.add.ellipse(x,y-2,29,8,0x261606,.44).setDepth(y);
      scene.add.image(x,y,key,icons.indexOf(e.icon)).setOrigin(.5,.92).setDisplaySize(34,34).setDepth(y+.1);
    }
  };
  if (scene.textures.exists(key)) return draw();
  const sheet = new Image();
  scene.events.once('shutdown',()=>{sheet.onload=null;});
  sheet.onload = () => {
    if (!scene.textures.exists(key)) scene.textures.addSpriteSheet(key,sheet,{frameWidth:180,frameHeight:180});
    draw();
  };
  sheet.src = art;
}
