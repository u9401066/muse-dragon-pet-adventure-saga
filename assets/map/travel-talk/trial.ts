import { passages, stops, type Place, type Visit, type Passage } from './passages.ts';
import { available, cooldown, type Pace } from './travel.ts';
declare const art: Record<string,string>;
const $ = (id:string) => document.getElementById(id)!;
const select = $('place') as HTMLSelectElement;
const modal = document.querySelector('dialog')!;
const tabs = Array.from(document.querySelectorAll<HTMLButtonElement>('nav button'));
const keys = Object.keys(stops) as Place[];
const labels = ['初訪','事後','重遊'];
const history = new Map<string,Passage>();
let place: Place = 'everlight', visit: Visit = 0, index = 0, line = 0, playing = false, pace: Pace = 'normal', song = '', coal = '';
let timer: ReturnType<typeof setTimeout>;
const options = (field:HTMLSelectElement, items:Record<string,string>) => {
  for (const [k,v] of Object.entries(items)) field.add(new Option(v,k));
};
options(select, Object.fromEntries(keys.map(k=>[k,stops[k].name])));
function setArt(id:string,key:string) {
  const img = $(id) as HTMLImageElement;
  if (img.dataset.key !== key) { img.dataset.key = key; img.src = art[key]!; }
}
setArt('kid','player');
setArt('knight','sylvie');
setArt('pet','dragon');
function list() {
  const gates = stops[place].gates;
  return available({ place, free:true, dragon:true, sylvie:true, hasFlag:key=>song===key || coal===key,
    completed:id=>!gates.slice(visit+1).some(g=>g===id) });
}
function toggleTimer() {
  clearTimeout(timer);
  $('play').textContent = playing ? '暫停' : '自動播放';
  if (!playing || modal.open || document.hidden) return;
  // 試讀時保留每句的閱讀時間，只有兩段之間的冷卻加速。
  const wait = line === 0 ? 5000 : 4500 + cooldown[pace] / 30;
  timer = setTimeout(() => {
    if (index === list().length-1 && line === 1) { playing = false; toggleTimer(); }
    else next();
  },wait);
}
function show() {
  const batch = list(), p = batch[index]!, row = p.lines[line]!;
  if (line === 1) history.set(p.id,p);
  select.value = place;
  tabs.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===visit)));
  setArt('view',place);
  $('view').style.objectPosition = ({ everlight:50, millstone:14, 'silent-granary':42, 'three-lamps-harbor':36 })[place] + '% center';
  $('what').textContent = '◇  ' + p.spot;
  $('trail').textContent = '沿路聽見的話　·　' + (index+1) + ' / ' + batch.length;
  $('who').textContent = row.speaker;
  $('words').textContent = row.text;
  $('portrait').hidden = row.speaker === '路旁';
  if (!$('portrait').hidden) setArt('portrait',row.speaker);
  $('next').textContent = line===0 ? '下一句 ›' : index===batch.length-1 ? '從頭聽' : '下一段 ›';
  $('say').classList.remove('fresh');
  $('pet').classList.remove('perk');
  void $('say').offsetWidth;
  $('say').classList.add('fresh');
  if(row.speaker==='小龍') $('pet').classList.add('perk');
  toggleTimer();
}
function next() {
  if (line===1) index=(index+1)%list().length;
  line=1-line;
  show();
}
function to(i=0) { index=i; line=0; show(); }
select.onchange=()=>{place=select.value as Place;to()};
tabs.forEach((b,i)=>b.onclick=()=>{visit=i as Visit;to()});
$('play').onclick=()=>{playing=!playing;toggleTimer()};
$('next').onclick=next;
$('prev').onclick=()=>to((index+list().length-1)%list().length);
document.addEventListener('visibilitychange',toggleTimer);
function openPage(title:string) {
  clearTimeout(timer);
  modal.querySelector('h2')!.textContent=title;
  $('body').replaceChildren();
  if (!modal.open) modal.showModal();
  modal.scrollTop=0;
}
function add<T extends keyof HTMLElementTagNameMap>(tag:T,text:string) {
  const el=document.createElement(tag); el.textContent=text; $('body').append(el); return el;
}
function detail(p:Passage, back=false) {
  openPage(stops[p.place].name+'・'+p.spot);
  history.set(p.id,p);
  for(const row of p.lines) {
    add('p','').append(Object.assign(document.createElement('b'),{textContent:row.speaker+'　'}),row.text);
  }
  if (p.note) add('aside', p.note);
  if (p.id.startsWith('millstone/rope/') && !back) add('button','試試教小布唱歌').onclick=teach;
  if (p.id==='millstone/cat/2') {
    const btn=add('button','把木牌翻過來');
    btn.onclick=()=>{btn.remove();add('aside','背面沾了一點麵粉。粉上印著四瓣小小的梅花腳印。')};
  }
  if (back) add('button','回手札').onclick=book;
}
function book() {
  openPage('旅人手札');
  if (!history.size) add('p','聽完一段，或點開對話，就能在這裡重讀。');
  for (const p of Array.from(history.values()).reverse()) {
    add('button',stops[p.place].name+'・'+p.spot+'　'+labels[p.visit]).onclick=()=>detail(p,true);
  }
}
function teach() {
  openPage('石磨鎮・教小布唱歌');
  add('p','你想教他哪一句？選好就回到橋頭，聽聽孩子們怎麼唱。');
  for(const [value,label] of Object.entries({'song-reed':'蘆花點頭','song-bell':'銅鐘點頭','song-both':'兩種都教','':'還沒教過'})){
    add('button',label).onclick=()=>{
      song=value; place='millstone'; visit=2;
      modal.close(); to(list().findIndex(p=>p.id==='millstone/rope/2'));
    };
  }
}
function night() {
  openPage('無聲穀窖・最冷的一夜');
  add('p','重回倉門前，看看那晚留下的木板。');
  for (const [value,label] of Object.entries({'coal-stopped':'先追問，留下炭爐在屋外','coal-hurt':'當晚曾發生事故','':'沒有這晚的紀錄'})) {
    add('button',label).onclick=()=>{
      coal=value; place='silent-granary'; visit=2;
      modal.close(); to(list().findIndex(p=>p.id==='silent-granary/numbers/2'));
    };
  }
}
$('settings').onclick=()=>{
  openPage('旅途試讀');
  add('p','四地各有五個地方。換個時候再來，同一個地方會聽見不一樣的話。');
  add('button','試試教小布唱歌').onclick=teach;
  add('button','試試最冷的一夜').onclick=night;
  add('p','自動播放的間隔');
  const field=add('select','');
  field.setAttribute('aria-label','自動播放的間隔');
  options(field,{quiet:'安靜',normal:'適中',chatty:'健談'}); field.value=pace;
  field.onchange=()=>{pace=field.value as Pace};
  add('aside','試讀共 '+passages.length+' 段，含部分劇情。自動播放會縮短段落間隔，每組五段聽完就停。手札只保留到關閉或重新整理這一頁，不會變更遊戲存檔。');
};
$('say').onclick=()=>detail(list()[index]!);
$('notebook').onclick=book;
$('close').onclick=()=>modal.close();
modal.onclose=toggleTimer;
show();
