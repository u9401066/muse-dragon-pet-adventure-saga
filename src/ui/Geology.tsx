import { useState } from 'react';

// 圖說與圖形分開，手機放大文字時仍能閱讀。圖均為教學示意，沒有任務座標。
export const fieldNotes = [
  ['w5-shells-on-the-ridge','山頂的貝殼從哪裡來？','貝殼埋在岩層裡，岩層向上彎曲','山路上撿到一枚貝殼，能說這裡以前是海底嗎？','也許是誰從海邊帶來的。要是整排海貝的化石都埋在同一層岩石裡，就值得沿著那層岩石找下去。海底的泥沙變成岩石以後，地殼抬升，也能把它帶到山上。'],
  ['w3-rain-on-the-other-side','山的兩面，哪邊的衣服先乾？','風吹向山坡，雨落在迎風面','海風吹來，半山腰的衣服還在滴水。翻過山頭，另一邊已經有人在收衣服了。雨都下在哪裡？','潮溼的空氣遇到山，往上爬的時候會變冷，水氣容易凝結成雲。雨常下在迎風的這一面。風向一換，記得重新找一次迎風面。'],
  ['w3-left-by-the-ice','山腰上怎麼有一只大碗？','兩側山壁圍著湖，水從較低的一端流出','高山上有個凹地，三面是陡坡，只有一邊比較低。如果雨一直下，水會從哪邊流出去？','水面升到最低的缺口，就能往外流。有些凹地是古老的冰河磨出來的。要知道這裡以前有沒有冰河，還得找岩石上的擦痕、冰河留下的石堆。'],
  ['ch-g4-unseen-river','溪水躲到哪裡去了？','乾河床下的砂礫層裡仍有水','上游有水，走到一大片圓石頭旁，溪水不見了。再往下走一段，石頭底下怎麼又冒出水來？','水能沿著砂石間的空隙慢慢流。河床低到碰上地下水的地方，水就可能露出來。光看水清不清，沒辦法知道它能不能喝。'],
  ['m5-still-holding','橋下的石頭去了哪裡？','橋墩旁的河床被水沖出一個坑','兩根橋墩一樣高，退了水，怎麼有一根露出來的部分特別長？','水撞上橋墩，會往下鑽、打轉，把腳邊的砂石帶走。河床低了，橋墩看起來就長了。比一比大水前後同一處的河床，才知道少了多少砂石。'],
  ['ch-g5-river-moved','河彎的兩邊','俯看河彎，外岸受沖刷，內岸堆砂','河水往前流，為什麼一岸的田愈來愈小，對岸卻多了一片沙地？','河道轉彎的地方，水流常把外岸的泥沙沖走。到了內岸，水流比較慢，砂石容易停下來。一次大水過後，再把兩張河岸圖疊起來看，河彎可能已經挪了位置。'],
  ['q5-third-layer-spoon','泥牆裡的一場大水','底下是細沙，中間夾著一層圓石，上面又是細沙','細沙裡夾著一排比拳頭還大的圓石，誰有力氣把它們搬來？','急流搬得動大石頭，水慢下來，細沙才漸漸沉下去。這裡也許發過大水。若想知道水淹到哪裡，還能到附近找找看，同一層圓石延伸了多遠。'],
  ['q4-chalk-line','老河床怎麼跑到半山腰？','谷底的河水比兩岸舊河床低','站在山路旁，腳下是一大片平地，泥土裡全是溪裡常見的圓石頭。現在的溪，卻在好遠的下方。','河水把河床往下切，原來的谷底有一部分留在兩旁，像一級級的臺階，叫做河階。山地也可能同時往上升。想知道高低差怎麼來的，兩件事都得查。'],
  ['w5-counting-in-the-fog','塔上看得見腳下的船嗎？','山路通到高塔，岬角外有一道小旗臺。岩礁沿山稜伸入海裡。','守塔的人看得見遠處的帆，卻看不見近處的礁石。往海邊走一小段，站上旗臺，怎麼就看見了？','山崖的邊緣擋住了視線。洛恩的路塔看守山路，海邊的人站在旗臺上，把礁石旁的消息傳回去。臺東三仙台原本也是伸進海裡的岬角，海浪長年沖刷，岬角和陸地才分開。到富岡地質公園（小野柳），還能看到一層厚砂岩、一層薄泥岩。猜猜哪一層先凹進去？'],
] as const;

const water='#337789',rock='#916542',sand='#deb67a',leaf='#697c50',snow='#fffdf0';
function Section({index}:{index:number}){
  // 沿用手札紙色。剖面由下往上畫，虛線標示較早的地面。
  const hill='M0 108L24 94 42 96 63 75 78 71 108 36 126 44 138 39 177 89 206 104 228 99 260 113 300 119V160H0Z';
  const layers=(d:string)=><>{[0,14,27,39].map((y,i)=><path key={i} transform={'translate(0 '+y+')'} d={d} fill={[index===2?'#9b8d70':leaf,sand,'#b57d54','#795d49'][i]} stroke="#674a32" strokeWidth=".9"/>)}</>;
  const pebbles=(x:number,y:number,n:number)=><g>{Array.from({length:n},(_,j)=><ellipse key={j} cx={x+16*j} cy={y+(j%3)*1.6} rx={6+j%2} ry={3+j%3} fill={j%2?'#a78d72':'#ead5ad'} stroke="#765d48"/>)}</g>;
  const wave=(x:number,y:number)=><path d={'M'+x+' '+y+'q8 -2 16 0t16 0'} fill="none" stroke={snow} strokeWidth="1.2"/>;
  const label=(x:number,y:number,s:string)=><text x={x} y={y} textAnchor="middle" style={{font:'bold 14px var(--kai,serif)',paintOrder:'stroke'}} fill="#342617" stroke="#fff4d6" strokeWidth="3">{s}</text>;
  const arrow=(x:number,y:number,r:number)=><path transform={'translate('+x+' '+y+') rotate('+r+')'} d="M-13 0H13M7 -5L13 0 7 5" stroke="#fdf4d9" strokeWidth="2" fill="none"/>;
  let picture;
  switch(index){
    case 0: picture=<>
      {layers('M0 109Q41 109 73 69T143 32Q174 29 220 75T300 114V160H0Z')}
      {[[56,94],[90,61],[128,42],[164,42],[204,68]].map(([x,y])=><path key={x} transform={'translate('+x+' '+y+')'} d="M0 0Q-12 -7 -4 -9Q0 -12 5 -9Q11 -6 0 0M-3 -8L0 0 3 -8" fill={snow} stroke={rock}/>)}
      {label(152,19,'含有海貝的岩層')}{arrow(145,126,-90)}
    </>;break;
    case 1: picture=<>
      {layers(hill)}<circle cx="241" cy="35" r="17" fill="#dfa43e"/>
      <path d="M13 47Q2 24 29 27Q34 2 59 19Q86 10 83 31Q104 36 87 47Z" fill="#738e94"/>
      {arrow(48,34,-10)}{[18,33,48,63,78].map(x=><path key={x} d={'M'+x+' 53l-4 13m-3 5l-2 6'} stroke={water} strokeWidth="2"/>)}
      {label(53,114,'迎風面')}{label(229,104,'背風面')}
    </>;break;
    case 2: picture=<>
      {layers('M0 44L29 15 55 43 69 38 88 112Q143 146 191 91L204 85 230 108 271 114 300 139V160H0Z')}
      <path d="M75 84H204L230 104 271 110 300 135V140L271 115 230 109 204 87 191 93Q143 148 88 113Z" fill={water}/>
      {wave(110,95)}{arrow(243,110,12)}{label(127,74,'湖面')}{label(209,65,'缺口')}
    </>;break;
    case 3: picture=<>
      {layers('M0 53L52 57 86 69 152 65 224 92 300 99V160H0Z')}
      <path d="M0 44Q77 86 152 85L300 89V115Q138 116 0 67Z" fill={water}/>
      {pebbles(25,60,10)}{pebbles(64,72,9)}{pebbles(14,82,12)}{pebbles(118,102,9)}
      {wave(247,96)}{label(116,46,'乾河床')}{label(128,140,'砂石間的水')}{arrow(90,96,5)}
    </>;break;
    case 4: picture=<>
      <path fill={water} d="M0 62H300V160H0Z"/>{wave(12,77)}{wave(227,71)}
      {[56,192].map(x=><path key={x} d={'M'+x+' 39h24v112h-24Z'} stroke="#654631" fill="#cdb18c"/>)}
      <path d="M0 39H300" stroke="#705238" strokeWidth="12"/>
      <path d="M0 91H141C169 92 171 139 200 139S236 91 274 91H300V160H0Z" fill={sand} stroke={rock}/>
      <path d="M133 91H275" stroke={snow} strokeDasharray="4 3"/>
      {pebbles(12,97,8)}{label(154,23,'橋面')}{label(249,142,'沖刷坑')}{arrow(165,93,72)}
    </>;break;
    case 5: picture=<>
      <rect width="300" height="160" fill="#a8b27a"/>
      <path d="M-5 131C84 129 82 15 170 36S227 136 306 119" fill="none" stroke={rock} strokeWidth="51"/>
      <path d="M-5 131C84 129 82 15 170 36S227 136 306 119" fill="none" stroke={water} strokeWidth="46"/>
      <path d="M80 121Q132 21 200 83Q146 47 117 116Z" fill={sand}/>
      {arrow(46,110,-32)}{arrow(144,35,0)}{arrow(241,102,43)}{label(73,22,'外岸')}{label(146,98,'內岸')}
    </>;break;
    case 6: picture=<>
      <path d="M0 37Q103 20 300 40V160H0Z" fill={sand}/>
      <path d="M0 37Q103 20 300 40" stroke={leaf} strokeWidth="10" fill="none"/>
      <path d="M0 77H300V103H0Z" fill="#997557"/>
      {pebbles(6,80,19)}{pebbles(13,93,18)}{label(148,59,'細沙')}{label(148,97,'圓石')}{label(148,134,'細沙')}
    </>;break;
    case 8: picture=<>
      <path fill={water} d="M0 125H300V160H0Z"/>
      <path fill="#c0996e" d="M0 97L58 62L126 65L148 86L155 135L184 140L209 113L219 117L228 144L300 158V160H0Z"/>
      <path d="M0 106L59 71L124 74L141 94M0 121L62 87L123 89L147 109M0 137L65 105L125 106L147 122M0 150L67 120L127 122L153 135" fill="none" stroke={rock} strokeWidth="6"/>
      <path d="M0 97L58 62L126 65L148 86" stroke={leaf} strokeWidth="5" fill="none"/>
      <path d="M48 64L51 23H64L68 63Z" stroke="#523f2b" strokeWidth="2" fill="#edd9b4"/>
      <path d="M45 24L58 10L71 24Z" fill="#904326"/>
      <path d="M54 30H61V38H54Z" fill="#45392b"/>
      <path d="M62 37L212 113" stroke="#8c4528" strokeDasharray="4 3" strokeWidth="2"/>
      <path d="M123 65V39L142 45L123 50M114 64V55H132V68" stroke="#654322" strokeWidth="2" fill="#a3462d"/>
      <path d="M133 54L212 113" stroke="#016354" strokeWidth="2"/>
      {wave(156,131)}{wave(230,133)}{wave(264,140)}
      {label(29,48,'路塔')}{label(142,31,'旗臺')}{label(231,104,'礁岩')}{label(92,149,'岬角')}
    </>;break;
    default: picture=<>
      {layers('M0 25L41 64H98L117 95H148L161 134H204L226 68H267L300 27V160H0Z')}
      <path d="M93 65H237" stroke={rock} strokeDasharray="5 4" strokeWidth="2"/>
      <path d="M156 121H208L204 135H161Z" fill={water}/>{pebbles(47,71,4)}{pebbles(231,75,3)}
      {label(153,51,'舊河床')}{label(171,109,'今天的溪')}
    </>;
  }
  return <svg viewBox="0 0 300 160" role="img" aria-label={fieldNotes[index]![2]} style={{display:'block',width:'100%',background:'#eee3c8',overflow:'hidden'}}>{picture}</svg>;
}

export function Outcrop({index,showTitle=true}:{index:number;showTitle?:boolean}){
  const [,title,,question,answer]=fieldNotes[index]!;
  return <article>{showTitle&&<b>{title}</b>}<Section index={index}/><p>{question}</p>
    <details key={title}><summary style={{cursor:'pointer',paddingBlock:9}}>翻過來看線索</summary><p>{answer}</p></details>
    <small>地形示意圖，沒有按比例繪製。</small></article>;
}

export function Geology({id}:{id?:string}){
  const [page,setPage]=useState(0),[open,setOpen]=useState(false);
  const index=id?fieldNotes.findIndex(row=>row[0]===id):page;
  if(index<0)return null;
  return <details onToggle={e=>setOpen(e.currentTarget.open)} style={{marginBlock:8}}>
    <summary style={{cursor:'pointer',paddingBlock:10}}>{id?'看地質小圖':'地質誌　山裡的線索'}</summary>
    {open&&<>
      {!id&&<select aria-label="選一張地質小圖" style={{font:'inherit',width:'100%',minHeight:44,marginBottom:8}} value={page} onChange={e=>setPage(Number(e.target.value))}>
        {fieldNotes.map(([,title],i)=><option key={title} value={i}>{title}</option>)}
      </select>}
      <Outcrop index={index} showTitle={!!id}/>
    </>}
  </details>;
}
