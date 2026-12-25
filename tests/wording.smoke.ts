import { expect, test } from 'bun:test';
import { readdirSync, readFileSync } from 'node:fs';

/** 給台灣小學生讀的文字：不可以有簡體字、非台灣用語，異體字照教育部標準字（docs/style.md） */
const SIMPLIFIED = new Set('们这说为国书电车东见贝长门问间闻马鸟鱼龙龟风飞饭饮馆头买卖实宝对寻导将尔尽层属岁岛币师带帮应库庙废开异弃张弹强归录彻忆怀态总恋恶悬惊惧惯愤愿户扑执扩扫扬护报担拥择挂挥损换据数断无旧时显晓机杀权条来极构标树样桥检梦欢残毁毕气汉汤沟没泪泽洁测济浓涛润涨渐湿满灭灯灵灾炉点炼烂热爱爷状犹独狱猎猫环现画疗瘫皱盏监盖盘矿码砖础确离种积称稳穷窜竞笔笼类粮红约级纪纯纸线练组细织终绍经结绕绘给络绝统继绩绪续绳维绿缘编缝缩网罗罚职联聪肠肤肿胜脏脑脸腊舰艰艺节芦苏药获萝蓝虑虽蚁蚂补装观规视觉览触誉计订认讨让训议记讲许论设访证评识诉词译试诗诚话诞详语误诵请诸读课谁调谈谋谜谢谣谱负财责贤败货质贩贪贫购贯贴贵贷费贺贼赏赖赚赛赞赠赵赶趋跃踪转轮软轻载较辆辈输辞边达迁过运还进远违连迟适选逊递逻遗邮邻郑酱释钉针钟钢钥钱铁铃铜银链销锁锅错锦键锻镇镜闪闭闲闷闹阅阔队阳阴阵阶际陆陈险随隐难雾静顶项顺须顾顿预领颈频题颜额颤饥饱饰饼饿骂骄验骑骗髅鲜鸡鸣鸭鹅鹰麦齐齿黄脱术');
const WORDS: Record<string, string> = {
  濕: '溼', 污: '汙', 裏: '裡', 爲: '為', 麽: '麼', 羣: '群', 着: '著', 衆: '眾', 綫: '線', 牀: '床', 啓: '啟', 台灣: '臺灣',
  哪兒: '哪裡', 這兒: '這裡', 那兒: '那裡', 玩兒: '玩', 立馬: '馬上', 視頻: '影片', 軟件: '軟體', 網絡: '網路', 屏幕: '螢幕', 鼠標: '滑鼠',
  質量好: '品質好', 土豆: '馬鈴薯', 西紅柿: '番茄', 酸奶: '優格', 奶酪: '起司', 出租車: '計程車', 早上好: '早安', 晚上好: '晚安', 小夥伴: '同伴', 塑料: '塑膠',
};
/** 中國北方口語與中國用語（docs/tw-usage.md）；只查遊戲文字，題庫裡教字詞的題目另外看 */
const NORTHERN: readonly [RegExp, string][] = [
  [/爹|(?<![姑新廚闆伴奶])娘(?!家)/g, '爸爸、媽媽'], [/曉得/g, '知道'], [/(?<!耽)擱(?!淺)/g, '放'], [/(?<![上下裡外後前木帶路枕石老街碼額骨回鎚斧抬低轉搖點滿光拳舌髮探心])頭一[次回個天年]/g, '第一'],
  [/早飯|午飯|晚飯|做飯/g, '早餐、午餐、晚餐、煮飯'], [/趕緊/g, '趕快'], [/倆|仨|大夥|咱|俺|甭|啥|咋/g, '兩個、大家、我們、什麼'], [/胳膊|後腦勺|哆嗦|幹活|使勁|費勁/g, '手臂、後腦、發抖、做事、用力、費力'],
  [/好些(?=日子|年|天|人|個)/g, '好多'], [/瞅|揣|拽|琢磨|尋思|嘟囔|嘟噥|念叨/g, '看、塞、拉、想、小聲說'], [/沒準(?!備)|敢情|可不是嘛|打小|起先|早先|末了|來著|得慌/g, '說不定、原來、從小、一開始'],
  [/老太太|老頭子|老頭兒|丫頭/g, '老奶奶、老爺爺、女孩'], [/曬|姐姐|台/g, '晒、姊姊、臺'], [/信息|默認|激活|反饋|內存|打印/g, '訊息、預設'],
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
const files = [...['story', 'quests', 'roads', 'maps', 'readings', 'goods', 'traces', ''].flatMap((d) => readdirSync(`${root}/src/content/${d}`).filter((f) => f.endsWith('.json')).map((f) => `src/content/${d ? `${d}/` : ''}${f}`)), ...readdirSync(`${root}/data/questions`).filter((f) => f.endsWith('.json')).map((f) => `data/questions/${f}`)];

test('遊戲文字與題庫都是臺灣的繁體中文', () => {
  const bad: string[] = [];
  for (const f of files) {
    // 出處欄會引古籍原字，孩子看不到，不檢查
    const text = JSON.stringify(JSON.parse(readFileSync(`${root}/${f}`, 'utf8')), (k, v: unknown) => (k === 'source' ? undefined : v));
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
