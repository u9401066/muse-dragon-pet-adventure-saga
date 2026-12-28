/**
 * 野外的失名者自己走過來：全部可以調的數字（規則定稿見 0.8.0「怎麼過來、怎麼打、輸了怎麼辦」）。
 * 距離是王國座標，1 單位＝48 像素＝0.25 公里。時間是秒；寫「走路秒」的，孩子站著不動就不算。
 */
/** 設定頁的四檔。偶爾、適中、常常、關閉 */
export type Rate = 'rare' | 'normal' | 'often' | 'off';
type Often = Record<Exclude<Rate, 'off'>, number>;

export const TUNE = {
  /** 孩子在原野每秒走幾單位（STROLL÷SCALE），拿來把路長換成走路秒 */
  kid: 1.375,
  /** 一格最多算幾秒：畫面卡住時牠不會跳過來 */
  frame: 0.05,
  /** 每秒幾單位，都再乘腳下的快慢。come 乘的是兩邊腳下比較慢的那一個，所以任何地面都躲得掉 */
  speed: { come: 1.05, home: 0.7, stroll: 0.3 },
  /** 閒晃時離家的左右、上下 */
  sway: [0.9, 0.5] as const,

  /** 直線多近才會注意到孩子；算起來最多晚幾秒到也肯來 */
  sense: 9, late: 0.6,
  /** 抬頭看幾秒才動身。要等孩子看得到牠 glance 秒才走過來；等了 patience 秒還沒看到，牠就自己回去 */
  notice: 1, glance: 0.6, patience: 4,
  /**
   * 整本書第一次：旅伴正在說怎麼躲。孩子看得到牠 glance 秒才動身，patience 也跟著多等這麼久；
   * 那句話出來滿 read 秒才算說過（src/ui/Dodge.tsx）。看得到牠 touch 秒才碰得到，走近了先停在 hold 外，所以開打時一定說過了
   */
  lesson: { glance: 2.5, read: 4, touch: 4.3 },
  /** 碰到的距離；還沒看夠就停在 hold 外 */
  touch: 0.8, hold: 1.6,
  /** 抬頭以後，至少看得到牠幾秒才准碰到（等的那 glance 秒也算）。船走得快，牠進畫面沒多久就碰上，所以多給一點 */
  fair: { land: 1.5, sea: 1.8 },
  /** 往孩子前面多遠的地方走：最多先算幾秒 */
  lead: 1.2,
  /** 最多追幾秒、離家多遠、拉開多遠就放棄（追了 settle 秒以後才算拉開） */
  chase: { secs: 6, leash: 8, lose: 5, settle: 2 },
  /** 孩子自己走過去：朝著牠幾秒、方向差多少以內。等題目載好最多幾秒 */
  sought: { secs: 0.3, facing: Math.PI / 4, wait: 4 },
  /** 放棄、先離開、輸了以後，同一隻多少走路秒不能打；想打牠要先離開多遠再走回來 */
  again: { secs: 150, away: 4 },
  /** 還沒打過第一場、小龍在休養：孩子走多近牠會讓開、最多讓到離家多遠 */
  shy: { near: 1.5, leash: 3 },
  /** 帶路再幾秒就到了，就不開始追 */
  ahead: 20,

  /** 多少走路秒沒有下一隻。新的和還沒數完的取長的 */
  quiet: {
    /** 打完、躲掉、先離開 */ after: { rare: 70, normal: 30, often: 10 } as Often,
    /** 剛打完，連自己走過去的也不開打 */ grace: 3,
    /** 讀檔、出城、下驛馬、回到這個分頁 */ arrive: 20,
    /** 今天上一場是輸的，重開遊戲 */ sore: 60,
    /** 輸了 */ lost: { rare: 110, normal: 60, often: 60 } as Often,
    /** 連輸三場，沒選「先別讓牠們過來」也給 */ worn: 180,
    /** 剛讀完故事 */ story: { rare: 45, normal: 30, often: 20 } as Often,
  },

  /** 住處：沿路每隔 rest＋Rayleigh(spread) 走路秒放一個 */
  nest: {
    rest: 8, spread: 7, tries: 10,
    /** 沿路每隔幾單位看一次能不能放 */ sample: 0.5,
    /** 路左右走、路上下走，住得離路多遠 */ wide: [3, 4.2] as const, close: [2.2, 3] as const,
    /** 任何兩個住處至少隔多遠 */ gap: 14,
    /** 住處離避讓的邊再多留一點 */ margin: 1,
    /** 每格最多查幾次地面，慢慢把整張圖排完，不在一格裡做完 */ budget: 60,
  },
  /** 離開道路的野地：幾單位一格、多少格有住處、往格子裡縮多少（兩倍要不小於 gap） */
  wild: { cell: 24, chance: 0.5, inset: 7, tries: 6 },
  /** 避讓的半徑，呼叫端沒給就用這些 */
  shun: { town: 10, station: 7, story: 4, bridge: 6, sight: 3, wagon: 5, animal: 5 },

  /** 不是牠出來的時段，份量剩幾成（抽到了也是睡著的） */
  asleep: 0.35,
  /** 今天要多遇到的氣息加重幾倍 */
  lean: 2,
  /** 住在一起的一對：機會、兩隻的家隔多遠、跟在後面多遠 */
  pair: { chance: 0.2, apart: [2, 4] as const, trail: 1.6 },
  /** 空了以後多少走路秒補一隻；孩子自己走過去打贏的補得快 */
  refill: { usual: 150, sought: 60 },

  /** 至少多遠就叫醒；畫面大的，用對角線一半再加 beyond。離開 wake＋fade 才收掉 */
  wake: { least: 12, beyond: 2, fade: 6 },
  /** 冒出來的地方要在畫面外多遠（圖有大小，腳在畫面外、頭可能已經露出來） */
  unseen: 1.5,
  /** 同時最多幾隻；手機變慢時 */
  most: 3, few: 1,

  /** 住下來：同一種多遠以內不再排、別種多遠以內不擠進來、走多近可以練習、搬家時離路多遠 */
  settled: { alone: 20, room: 6, practice: 2, road: 2.2 },

  /** 野外和練習：今天答對幾題以內給幾成，銅幣只有第一段有 */
  xp: [{ upTo: 40, share: 1, coins: 1 }, { upTo: 80, share: 0.5, coins: 0 }, { upTo: Infinity, share: 0.25, coins: 0 }],
  /** 今天野外贏的、加上練習第二次起，第幾場給多少氣息 */
  air: [{ upTo: 3, give: 10 }, { upTo: 10, give: 5 }, { upTo: 20, give: 2 }, { upTo: Infinity, give: 1 }],

  /** 輸了：離去過的城鎮幾單位以內回城。30 單位＝7.5 公里 */
  haven: 30,
  /** 血、力的上限：平常、故事和鎮上喚回 trained 種以後、選「小一點的」、一開始就選「小一點的」 */
  might: { trained: 3, usual: { hp: 54, power: 11 }, grown: { hp: 80, power: 15 }, small: { hp: 54, power: 11 }, least: { hp: 40, power: 9 } },
};
