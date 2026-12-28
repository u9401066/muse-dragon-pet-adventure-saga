/**
 * Phaser 的替身：引擎一載入就要瀏覽器，測試只用場景自己的規則，不開畫布。
 * 換掉的套件還不回去，所以大家都用這一份：哪一支先跑，拿到的都一樣。要別的功能，測試自己裝到場景身上，不要另外換一份。
 */
import { mock } from 'bun:test';

mock.module('phaser', () => ({ default: { Scene: class {}, Display: { Color: { ValueToColor: () => ({}) } } } }));
