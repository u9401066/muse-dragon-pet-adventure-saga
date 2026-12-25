/** 禮甲是希爾薇的底裝。卸下替換用的鎧甲就穿回，沒有第二件可出售的副本。 */
export const REGALIA = 'sylvie-regalia';
export const GATE = 'before-the-blank';
export const FINALE = 'entered-the-blank';
export const TRUE_NAME = '守燈禮甲';
export const GUARD = .10;

export function regaliaState({ flags, lifted }: { flags: readonly string[]; lifted: readonly string[] }) {
  if (lifted.includes(REGALIA)) return 'restored';
  if (flags.includes(FINALE)) return 'closed';
  return flags.includes(GATE) ? 'ready' : 'lost';
}

export function regaliaGuard(armor: string | null, lifted: readonly string[]): number {
  return !armor && lifted.includes(REGALIA) ? GUARD : 0;
}

/** 只借用墨漬鬼影的演出和題庫，另存挑戰進度。 */
export const regaliaTrial = {
  name: '甲上的墨影',
  intro: '希爾薇拂去胸甲上的灰。花紋底下，有一行字在發亮。你能把它念完嗎？',
  inscription: '我為歸來的人守燈',
  restored: '最後一筆亮了起來。希爾薇低頭念道：「' + TRUE_NAME + '。原來我還記得。」',
  hp: 150, power: 16, period: 3,
};
