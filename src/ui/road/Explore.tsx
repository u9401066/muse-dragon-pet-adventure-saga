import { useState } from 'react';

/** 點哪邊都能看到結果。換一種做法不扣東西，也不更改故事。 */
export const choices: Readonly<Record<string, readonly [string,string,string,string]>> = {
  'verge-silver-ridge-rut-chip':['沿著缺角比','兩道刻痕都伸到斷口。要是找到另一半，就能接接看了。','翻看背面','背面沾著一點白粉，和車輪裡卡的粉一樣細。'],
  'verge-silver-ridge-resting-paws':['數左邊的趾印','左邊的石面缺了一角。那裡原本印著什麼，已經看不出了。','比右邊的印子','右邊多留了一個小圓點，偏偏印在趾頭後面。'],
  'verge-silver-ridge-stone-chord':['敲最左邊','咚。手裡的木槌跟著輕輕跳了一下。','敲最右邊','叮！尾音拖得長長的，連山壁都回了一聲。'],
  'verge-silver-ridge-hushed-bell':['看鈴口','銅邊磨出一圈亮痕。這口鈴從前響過。','摸摸羊毛','軟綿綿的。鈴舌隔著羊毛，碰不到銅邊。'],
  'verge-whisperwood-twig-hat':['看帽沿','草絲讓刺勾得往外翹，伸手一碰就掉了一根。','看帽帶','繩結打得緊緊的，有人怕它再被風吹跑。'],
  'verge-whisperwood-folded-wings':['比一比左翼','少掉的那一角，剛好露在翅膀下面。','看看吊線','吊線扭了好幾圈。風一停，紙龍開始往回轉。'],
  'verge-whisperwood-spine-thread':['只看紅線','旁邊還有三卷一樣紅的線。','找亮金色的細絲','把線頭靠近，亮線繞的方向和間隔都對上了。'],
  'verge-windcut-low-bell':['看草葉','草尖有道新折痕，高度剛好到鈴口。','聽另一口鈴','那一口隔兩下才跟著響，風得先吹過草坡。'],
  'verge-windcut-wing-fold':['從中間摺起','兩邊的斑點疊在一起，連小缺口也對上了。','對著光看','紙背有一道長長的摺痕，剛好從蝶身中間穿過。'],
  'verge-windcut-golden-hitch':['沿上面的繩子找','它跨過三股繩子，在石頭後面打了個圈。','看看底下','底下還藏著一個活結，繩頭繞回石頭正面。'],
  'verge-old-riverbed-branching-lines':['從細線往下找','走過三個岔口，手指落在最寬的溝上。','逆著寬溝走','手指在第一個岔口停住了。往哪邊走，都能找到更細的線。'],
  'verge-old-riverbed-pear-marker':['轉一轉梨子','才轉半圈，梨園就跑到腳底下去了。','找固定的記號','路碑上也刻著一顆梨，旁邊的小箭頭指著山坡。'],
  'verge-old-riverbed-circle-seat':['挪到石柱左邊','山口讓石頭擋住了，眼前只剩一小片天。','站回中間','兩塊石頭一左一右，正好把山口夾在中間。'],
  'verge-three-lamps-wind-race':['蹲到石頭後頭','這裡連額前的頭髮都不大動。','把藍風車舉高','剛露出石頭，藍風車就追上另外兩架了。'],
  'verge-three-lamps-frosted-wings':['合起兩片翅膀','兩個小黑點只剩下一個。','沿木架往下找','架子下也滴了一點墨。這一點旁邊就沒有伴了。'],
  'verge-lane-0-coil-length':['量內圈','草莖兩頭碰在一起，正好繞完一圈。','量外圈','還差好長一截。外圈繞的路比較遠。'],
  'verge-lane-0-river-breeze':['把手掌擋在前面','掌心涼涼的，手背後方的白布條又往回捲了。','把手移開','白布條抖了兩下，重新朝著藍布條的方向飄。'],
  'verge-lane-1-line-of-stones':['比第一排和第三排','兩排一樣長，各有六顆。','三排合起來','六顆加八顆，再加六顆，一共送了二十本。'],
  'verge-lane-1-straw-watch':['朝頭盔裡喊','麻雀探出頭來，嫌你吵似的叫了兩聲。','看長矛的尖端','矛尖綁著一縷細線，正往山下飄。'],
  'verge-lane-1-sheep-track':['往蹄尖的方向看','窄縫裡卡了一小團白毛。','往回找','來路上的泥比較乾，只剩下淺淺兩點。'],
  'verge-shore-shell-turn':['把凹面朝上','一滴水穩穩坐在殼裡，晃了晃，沒滾出去。','把凸面朝上','水珠沿著貝殼上的細溝滾到木板上。'],
  'verge-shore-cloth-turn':['先排布邊','邊緣是齊了，魚尾巴卻長到魚背上。','沿著魚肚對齊','白線從頭接到尾。你往後一站，箭頭也合起來了。'],
  'verge-mist-road-fingerposts':['摸三道浪','箭頭朝著一段下坡路。霧裡傳來木槳撥水的聲音。','摸圓圓的梨','沿路飄來一陣果香。你記下這條通往果園的路。'],
  'verge-grain-field-squares':['試跳單格','單腳才落地，另一隻腳就想跟著踩下來。把手張開試試看。','試跳雙格','兩腳各落進一畦田，鞋尖剛好都沒碰到白線。'],
  'verge-wax-dragon-shadow':['把雙手張開','地上的木龍多長了一對翅膀，翅尖還會動。','把雙手合起來','翅膀縮成了兩個小角，影子看起來像隻山羊。'],
  'verge-pond-short-strides':['從大腳印出發','步子得愈跨愈小，最後兩隻腳幾乎靠在一起。','從小腳印出發','你愈走愈快，最後那兩步還得用跳的。'],
  'verge-windcut-raised-arrow':['靠近箭頭','箭尖佔了好大一塊天。山肩後面的塔讓它遮住了。','退到路旁','塔尖又露出來了。你在腳邊找了一塊石頭，記下站的位置。'],
  'verge-shore-feather-hats':['順著羽毛找','草裡有半圈帽沿，還在一點一點往前滾。','往另一頭找','風吹得你睜不開眼睛，前面只有兩道細細的車轍。'],
  'verge-tea-scoop-trick':['從上面比','三支木匙的口一樣寬，光看這裡還分不出來。','從旁邊比','最右邊那支的底比另外兩支低了一截。'],
  'verge-windcut-echo-tags':['先記前半句','「風停之前」說的是什麼時候。','再記後半句','「請把帽子戴牢」是提醒你該做的事。'],
};

export const finds = Object.keys(choices);
export function Explore({id}:{id:string}){
  const [side,set]=useState<1|3>();
  const pair=choices[id];
  if(!pair)return null;
  return <div className="road-find">
    <div className="row">{([1,3] as const).map(i=><button key={i} type="button" className="quiet" aria-pressed={side===i}
      onClick={e=>{set(i);const box=e.currentTarget.closest('.road-find');requestAnimationFrame(()=>box?.scrollIntoView?.({block:'nearest'}));}}>{pair[i-1]}</button>)}</div>
    <p className="sample" aria-live="polite">{side && pair[side]}</p>
  </div>;
}
