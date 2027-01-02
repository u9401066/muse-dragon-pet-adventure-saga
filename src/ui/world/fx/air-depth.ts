/** 只偏移靠近鏡頭的薄霧。用視野中心定位，折返不累積誤差，原地縮放也不會飄。
 * 重用同一對數值，省電接手時停在上一個相位，不把霧突然換回原點。 */
export class AirDepth {
  readonly shift = [0, 0];
  place(x: number, y: number, width: number, height: number, active: boolean) {
    if (!active) return;
    this.shift[0] = (x + width / 2) * .055;
    this.shift[1] = (y + height / 2) * .023;
  }
}
