/** 長路只等安全行走所需的底圖和指引。裝飾失效可留白，下一趟再補。 */
type Pictures = Record<string, HTMLImageElement>;
type Entry = readonly [key: string, url: string];
type Load = (src: string) => Promise<HTMLImageElement>;

export class RoadImages {
  private held?: { region: number; art: Pictures };
  private sequence = 0;
  private last = { region: -1, loadMs: 0, rgbaBytes: 0, optionalMissing: [] as string[] };

  snapshot() { return { ...this.last, optionalMissing: [...this.last.optionalMissing] }; }

  async enter(
    region: number, entries: readonly Entry[], required: ReadonlySet<string>, load: Load,
    blank = () => new Image(1, 1), optionalWaitMs = 5000,
  ): Promise<Pictures> {
    if (this.held?.region === region) return this.held.art;
    const mine = ++this.sequence;
    const start = performance.now(), art: Pictures = {};
    const optional = entries.filter(([key]) => !required.has(key));
    let timer: ReturnType<typeof setTimeout> | undefined;
    const deadline = new Promise<null>(resolve => { timer = setTimeout(() => resolve(null), optionalWaitMs); });
    try {
      // 先排底圖、站點與隊伍。慢速裝飾就算稍後才到也不在畫面中途換圖。
      await Promise.all([
        ...entries.filter(([key]) => required.has(key)).map(async ([key, url]) => { art[key] = await load(url); }),
        ...optional.map(async ([key, url]) => {
          const image = await Promise.race([load(url).catch(() => null), deadline]);
          art[key] = image ?? blank();
        }),
      ]);
    } finally { clearTimeout(timer); }
    if (mine === this.sequence) {
      const optionalMissing = optional.flatMap(([k]) => art[k]!.naturalWidth ? [] : [k]);
      const rgbaBytes = [...new Set(Object.values(art))].reduce((sum, img) => sum + img.naturalWidth * img.naturalHeight * 4, 0);
      this.last = { region, loadMs: Math.round(performance.now() - start), rgbaBytes, optionalMissing };
      if (!optionalMissing.length) this.held = { region, art };
      else delete this.held;
    }
    return art;
  }

  leave(art: Pictures) {
    if (this.held?.art === art) delete this.held;
  }
}
export const roadImages = new RoadImages();
