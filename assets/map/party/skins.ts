/** 只替換現有隊伍的材質。站位、遮擋與獨行由場景負責。 */
import type Phaser from 'phaser';
import { dragonProfile } from '../../dragon/growth.ts';
import { fixedCanvas } from '../kingdom048/edge.ts';
import { drawnKey } from './frames/play.ts';
import { PERSON_FOOT } from '../scale.ts';
import { foot, travellers, views, type Company } from './appearance.ts';

type Image = Phaser.GameObjects.Image;

export class Skins {
  private readonly prefix: string;
  private shown: Company | undefined;
  guide = '';
  pet = '';
  shape: ReturnType<typeof dragonProfile> | undefined;

  constructor(private scene: Phaser.Scene, private forget: (key: string) => void) {
    this.prefix = 'party-' + scene.scene.key + '-';
    scene.events.once('shutdown', () => this.drop());
  }

  private drop() {
    const textures = this.scene.textures;
    for (const actor of [this.guide, this.pet]) {
      if (!actor) continue;
      for (const view of views) {
        const key = actor + view;
        this.forget(key);
        for (const id of [drawnKey(key), key + '~walk', key]) if (textures.exists(id)) textures.remove(id);
      }
    }
    this.guide = this.pet = '';
    this.shape = this.shown = undefined;
  }

  sync(guide: Image, dragon: Image, original: string) {
    const next = travellers.current;
    if (this.shown === next) return;
    const side = dragon.texture.key.includes('-side') ? '-side' : dragon.texture.key.includes('-back') ? '-back' : '';
    guide.setTexture('sylvie').setOrigin(.5, PERSON_FOOT);
    dragon.setTexture(original + side).setOrigin(.5, PERSON_FOOT);
    this.drop();
    if (!next) return;
    this.shape = dragonProfile(next.stage);
    this.guide = this.prefix + 'sylvie';
    this.pet = this.prefix + this.shape.sprite;
    for (const v of views) {
      fixedCanvas(this.scene.textures, this.guide + v, next.knight[v]);
      fixedCanvas(this.scene.textures, this.pet + v, next.pet[v]);
    }
    guide.setOrigin(.5, foot);
    dragon.setTexture(this.pet + side).setOrigin(.5, foot);
    this.shown = next;
  }
}
