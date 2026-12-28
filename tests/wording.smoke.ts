import { expect, test } from 'bun:test';
import { readdirSync, readFileSync } from 'node:fs';
import { calendar } from '../src/ui/world/hinterland.ts';
import { fieldWords } from '../src/ui/nature/field-notes.ts';
import { visits } from '../assets/maps/ways070/visits.ts';

/** 給台灣小學生讀的文字：不可以有簡體字、非台灣用語，異體字照教育部標準字（docs/style.md） */
const SIMPLIFIED = new Set('们这说为国书电车东见贝长门问间闻马鸟鱼龙龟风飞饭饮馆头买卖实宝对寻导将尔尽层属岁岛币师带帮应库庙废开异弃张弹强归录彻忆怀态总恋恶悬惊惧惯愤愿户扑执扩扫扬护报担拥择挂挥损换据数断无旧时显晓机杀权条来极构标树样桥检梦欢残毁毕气汉汤沟没泪泽洁测济浓涛润涨渐湿满灭灯灵灾炉点炼烂热爱爷状犹独狱猎猫环现画疗瘫皱盏监盖盘矿码砖础确离种积称稳穷窜竞笔笼类粮红约级纪纯纸线练组细织终绍经结绕绘给络绝统继绩绪续绳维绿缘编缝缩网罗罚职联聪肠肤肿胜脏脑脸腊舰艰艺节芦苏药获萝蓝虑虽蚁蚂补装观规视觉览触誉计订认讨让训议记讲许论设访证评识诉词译试诗诚话诞详语误诵请诸读课谁调谈谋谜谢谣谱负财责贤败货质贩贪贫购贯贴贵贷费贺贼赏赖赚赛赞赠赵赶趋跃踪转轮软轻载较辆辈输辞边达迁过运还进远违连迟适选逊递逻遗邮邻郑酱释钉针钟钢钥钱铁铃铜银链销锁锅错锦键锻镇镜闪闭闲闷闹阅阔队阳阴阵阶际陆陈险随隐难雾静顶项顺须顾顿预领颈频题颜额颤饥饱饰饼饿骂骄验骑骗髅鲜鸡鸣鸭鹅鹰麦齐齿黄脱术');
const WORDS: Record<string, string> = {
  濕: '溼', 污: '汙', 裏: '裡', 爲: '為', 麽: '麼', 羣: '群', 着: '著', 衆: '眾', 綫: '線', 牀: '床', 啓: '啟', 台灣: '臺灣',
  哪兒: '哪裡', 這兒: '這裡', 那兒: '那裡', 玩兒: '玩', 立馬: '馬上', 視頻: '影片', 軟件: '軟體', 網絡: '網路', 屏幕: '螢幕', 鼠標: '滑鼠',
  質量好: '品質好', 土豆: '馬鈴薯', 西紅柿: '番茄', 酸奶: '優格', 奶酪: '起司', 出租車: '計程車', 早上好: '早安', 晚上好: '晚安', 小夥伴: '同伴', 塑料: '塑膠',
};
/** 中國北方口語與中國用語（docs/tw-usage.md）；臺語捉迷藏的「覕相揣」不算；臺語的「啥物、啥人」照 docs/taigi-words.md，不算；只查遊戲文字，題庫裡教字詞的題目另外看 */
const NORTHERN: readonly [RegExp, string][] = [
  [/爹|(?<![姑新廚闆伴奶])娘(?!家)/g, '爸爸、媽媽'], [/曉得/g, '知道'], [/(?<!耽)擱(?!淺)/g, '放'], [/(?<![上下裡外後前木帶路枕石老街碼額骨回鎚斧抬低轉搖點滿光拳舌髮探心])頭一[次回個天年]/g, '第一'],
  [/早飯|午飯|晚飯|做飯/g, '早餐、午餐、晚餐、煮飯'], [/趕緊/g, '趕快'], [/倆|仨|大夥|咱|俺|甭|啥(?!物|人)|咋/g, '兩個、大家、我們、什麼'], [/胳膊|後腦勺|哆嗦|幹活|使勁|費勁/g, '手臂、後腦、發抖、做事、用力、費力'],
  [/好些(?=日子|年|天|人|個)/g, '好多'], [/瞅|(?<![相「])揣|拽|琢磨|尋思|嘟囔|嘟噥|念叨/g, '看、塞、拉、想、小聲說'], [/沒準(?!備)|敢情|可不是嘛|打小|起先|早先|末了|來著|得慌/g, '說不定、原來、從小、一開始'],
  [/老太太|老頭子|老頭兒|丫頭/g, '老阿嬤、老爺爺、女孩'], [/奶奶/g, '阿嬤'], [/曬|姐姐|台/g, '晒、姊姊、臺'], [/信息|默認|激活|反饋|內存|打印/g, '訊息、預設'],
  [/掌櫃|夥計|當值|作保(?!證)|外頭|甘藍|短信(?!鴿)/g, '老闆、店員、值班、擔保、外面、高麗菜、短短的信'], [/拼命|住得慣|撐船的人哪/g, '拚命、住得習慣、撐船的人啊'],
  // 「兇」是兇巴巴、很兇，「凶」留給吉凶；「兇手」這類詞本作不用
  [/(?<!吉)凶(?!吉|年)/g, '兇'],
];
/** 容器和物品不用「只」，動物、手腳、鞋襪單邊用「隻」。前面要有數詞，後面一兩個字內是東西，「只有、只要」不會中 */
const THING = '(?:小|大|舊|新|空|破|木|鐵|銅|陶|石|玻璃|圓|白|黑|紅|藍|滿)?(?:碗|桶|箱|杯|鈴|風鈴|盒|帽盒|袋|信袋|籃|瓶|壺|罐|缸|鍋|盆|盤|碟|鐘|錶|手錶|櫃|簍|籠|包|湯匙|勺|戒指|哨|燈|蛋|輪|船|靴|鞋|襪|手套)';
const ZHI = new RegExp(`(?:[一二三四五六七八九十百兩幾半這那哪每另某整]|第[一二三四五六七八九十]+|\\d)只(?=${THING})`, 'g');
/** 對孩子說話用「不要……」。詩歌、口訣、暗號的「別」為了字數留著，逐句列在這裡 */
const VERSE_BIE = ['先別急，先別走', '牠說別吵我在想', '你別動', '別趕霧', '別問是油少', '別替燈', '別解，別問，別後悔', '漲了別鬆', '先別開門'];
const BIE = /(?<![特分告差道區個各級離送類辨識派性永惜])別(?=[動吵哭怕急走跑說再給忘讓碰踩擋笑看聽去理管站太鬧打推拉拿開關趕鬆停回問寫放丟替解後])|先別/g;
const root = `${import.meta.dir}/..`;
const files = [...['story', 'quests', 'roads', 'maps', 'readings', 'goods', 'traces', 'folk', 'ponder', ''].flatMap((d) => readdirSync(`${root}/src/content/${d}`).filter((f) => f.endsWith('.json')).map((f) => `src/content/${d ? `${d}/` : ''}${f}`)), ...readdirSync(`${root}/data/questions`).filter((f) => f.endsWith('.json')).map((f) => `data/questions/${f}`)];

test('遊戲文字與題庫都是臺灣的繁體中文', () => {
  const bad: string[] = [];
  // 路旁見聞的文字寫在程式檔裡，一樣要查
  const pages = files.map((f): [string, unknown] => [f, JSON.parse(readFileSync(`${root}/${f}`, 'utf8'))]);
  for (const [f, page] of [...pages, ['src/content/路旁見聞', visits] as const,
    ['src/content/四季農作', calendar] as const, ['src/content/田野觀察',fieldWords()] as const]) {
    // 出處欄會引古籍原字，孩子看不到，不檢查
    const text = JSON.stringify(page, (k, v: unknown) => (k === 'source' ? undefined : v));
    const near = (i: number) => text.slice(Math.max(0, i - 8), i + 10).replaceAll('\n', ' ');
    for (const [i, c] of [...text].entries()) if (SIMPLIFIED.has(c)) bad.push(`${f} 簡體「${c}」${[...text].slice(Math.max(0, i - 8), i + 8).join('')}`);
    for (const [w, use] of Object.entries(WORDS)) for (let i = text.indexOf(w); i >= 0; i = text.indexOf(w, i + 1)) bad.push(`${f} 「${w}」請改「${use}」：${near(i)}`);
    if (f.startsWith('src/content')) for (const [re, use] of NORTHERN) for (const m of text.matchAll(re)) bad.push(`${f} 「${m[0]}」請改「${use}」：${near(m.index)}`);
    if (f.startsWith('src/content')) {
      for (const m of text.matchAll(ZHI)) bad.push(`${f} 「${m[0]}」請改「個」（動物、手腳、單邊鞋襪用「隻」，船用「艘」）：${near(m.index)}`);
      for (const m of text.matchAll(BIE)) if (!VERSE_BIE.some((v) => text.slice(Math.max(0, m.index - 12), m.index + 12).includes(v))) bad.push(`${f} 「${m[0]}」請改「不要」：${near(m.index)}`);
    }
  }
  expect(bad).toEqual([]);
});

/**
 * 三年級的故事在 426–427 年，離那年冬天十四年；五年級在 428–429 年，離十六年（docs/canon-v5.md 第 2 節）。
 * 兩個年級都讀得到的地方（地圖、怪物、物品、共用痕跡）寫「那年冬天」「好多年前」「十幾年」，不寫死年數。
 */
const TOO_LATE = /(?<![二三四五六七八九])十六(?:年|個(?:冬|春|夏|秋)天)|四百二十[八九]|(?<!\d)42[89](?!\d)|sixteen (?:\w+ )?(?:years|winters|springs)|(?:four hundred and )twenty-(?:eight|nine)/gi;
/** 代號、出處網址與規劃編號不是孩子讀到的字 */
const NOT_READ = new Set(['id', 'questId', 'chapterId', 'taleId', 'next', 'at', 'flag', 'needs', 'from', 'after', 'plan', 'source', 'sources', 'url', 'rows', 'path', 'size']);
/** 允許的例外：和那年冬天無關的十六年。格式是「檔名：那一句裡的字」 */
const LATE_OK: readonly string[] = [
  'src/content/roads/w3-names-under-bridge.json：【第十六年', // 顧橋人的簿子，寫的是接手以後第幾年
];
const FIVE_ZONES = ['east-bridge', 'sealed-library', 'silent-granary', 'thunder-cliff', 'turnback-reef'];
const forThird = (f: string): boolean => {
  const [dir, name] = f.replace('src/content/', '').split('/') as [string, string?];
  if (f.startsWith('data/') || dir === 'novel.json') return false; // 電子小說的目錄收了五卷的篇名
  if (dir === 'traces' || dir === 'folk') return !FIVE_ZONES.some((z) => name === `${z}.json`);
  return !/^(?:ch-g[5-7]|[mqwser][5-7]-)/.test(name ?? '');
};

test('三年級讀得到的內容，都照十四年寫', () => {
  const bad: string[] = [];
  const listed = [...files, ...['narration/g3', 'clues/g3', 'heard/g3'].map((f) => `src/content/${f}.json`)].filter(forThird);
  expect(listed.length).toBeGreaterThan(150);
  for (const f of listed) {
    const text = JSON.stringify(JSON.parse(readFileSync(`${root}/${f}`, 'utf8')), (k, v: unknown) => (NOT_READ.has(k) || typeof v === 'number' || /^[mqwse]\d-|^ch-g/.test(String(v)) ? undefined : v));
    for (const m of text.matchAll(TOO_LATE)) {
      const near = text.slice(Math.max(0, m.index - 12), m.index + 16);
      if (!LATE_OK.some((x) => x.startsWith(`${f}：`) && near.includes(x.slice(f.length + 1)))) bad.push(`${f} 「${m[0]}」：${near}`);
    }
  }
  expect(bad).toEqual([]);
});

test('遊戲裡的錢一律叫「銅幣」：畫面的程式裡不出現「金幣」。故事裡箱子的金幣、題目裡的換算不受影響', () => {
  const bad = readdirSync(`${root}/src/ui`, { recursive: true }).map(String).filter((f) => /\.tsx?$/.test(f) && readFileSync(`${root}/src/ui/${f}`, 'utf8').includes('金幣'));
  expect(bad).toEqual([]);
});
