/** 雪、葉子共用：鏡頭走了多少。量的是畫面正中央，走近城門鏡頭慢慢拉遠時，東西才不會跟著跳 */
export interface Box { x: number; y: number; width: number; height: number }
export class Pan {
  private x = NaN; private y = 0;
  /** 和上次問的時候差多少。第一次問是 0 */
  move(v: Box): readonly [number, number] {
    const x = v.x + v.width / 2, y = v.y + v.height / 2, by = Number.isNaN(this.x) ? [0, 0] as const : [x - this.x, y - this.y] as const;
    this.x = x; this.y = y;
    return by;
  }
}
/** 位置記成占畫面的幾成，從 0 到 1。出了一邊就從另一邊回來 */
export const loop = (a: number): number => a - Math.floor(a);
