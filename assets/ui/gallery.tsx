/** 產生可離線直接開啟的靜態展示頁，遊戲只需匯入 kit.tsx。 */
import { renderToStaticMarkup } from 'react-dom/server'
import { AnvilWork, BuffIcon, ChapterCard, Combo, CompareMark, ItemFrame, Loading, LevelUp, LootCard, QuestBanner, SaveMark, StarRow, VitalBar, XPBar } from './kit.tsx'

const portrait = '../portraits/sylvie-neutral.webp'
const goods = [
  { image: '../items/item-grove-honey.webp', name: '林間巢蜜', quantity: 3 },
  { image: '../items/item-breakwater-blade.webp', name: '防波堤長劍', quantity: 1 },
  { image: '../items/item-tower-lamp.webp', name: '長明提燈', quantity: 1 },
  { image: '../items/item-clinging-ring.webp', name: '指環', quantity: 1 },
  { image: '../items/item-blue-quill.webp', name: '藍羽筆', quantity: 2 },
]

const blade = '../items/item-breakwater-blade.webp'
const anvil = '../map/prop-road-anvil.webp'
const frames = [['plain','平常'], ['polished','打磨過'], ['engraved','刻銘過'], ['edged','鑲過邊'], ['cursed','詛咒'], ['local','當地才有']] as const
const effects = [['ember','餘燼'], ['friend','夥伴幫忙'], ['hungry','肚子餓'], ['full','吃飽'], ['curse','詛咒']] as const

function Gallery() {
  return <html lang="zh-Hant-TW">
    <head>
      <meta charSet="utf-8"/>
      <meta name="viewport" content="width=device-width, initial-scale=1"/>
      <title>旅人手札 · 成長與收穫</title>
      <link rel="icon" href="data:,"/>
      <link rel="stylesheet" href="controls.css"/>
      <link rel="stylesheet" href="kit.css"/>
      <link rel="stylesheet" href="gallery.css"/>
    </head>
    <body className="phone">
      <header>
        <p>石磨鎮　·　旅人手札</p>
        <h1>成長與收穫</h1>
        <button id="replay" type="button">重播動態</button>
      </header>
      <nav aria-label="手札目錄">
        <a href="#journey">裝備與旅程</a>
        <a href="#companions">旅伴與收穫</a>
      </nav>
      <main>
        <div id="journey">
          <section>
            <h2>裝備印記</h2>
            <div className="examples">
              {frames.map(([state, label]) => <span key={state}>
                <ItemFrame name="防波堤長劍" state={state}><img src={blade} alt=""/></ItemFrame>{label}
              </span>)}
            </div>
          </section>
          <section>
            <h2>和身上的相比</h2>
            <div className="pair"><CompareMark state="better"/><CompareMark state="same"/><CompareMark state="worse"/></div>
          </section>
          <section>
            <h2>旅伴狀態</h2>
            <div className="examples">
              {effects.map(([state, label]) => <span key={state}><BuffIcon state={state}/>{label}</span>)}
            </div>
          </section>
          <section>
            <h2>連對題數</h2>
            <div className="pair ranks"><Combo count={2}/><Combo count={3}/><Combo count={5}/></div>
            <button type="button" data-repeat="">重播連對</button>
          </section>
          <section>
            <h2>路砧</h2>
            <div className="pair works">
              <AnvilWork action="polish" anvil={anvil}><img src="../items/item-weir-shield.webp" alt="水閘圓盾" /></AnvilWork>
              <AnvilWork action="engrave" anvil={anvil}><img src="../items/item-mill-blade.webp" alt="石磨鎮長劍" /></AnvilWork>
              <AnvilWork action="edge" anvil={anvil}><img src="../items/item-breakwater-blade.webp" alt="" /></AnvilWork>
            </div>
            <button type="button" data-repeat="">再敲三下</button>
          </section>
        </div>
        <div>
          <section>
            <h2>新的一幕</h2>
            <div className="chapter-example">
              <ChapterCard chapter="岔路旅店" act="第六支路標" landmark="../maps/depth/crossroads-inn.webp"/>
            </div>
            <button type="button" data-repeat="">重播開場</button>
          </section>
          <section>
            <h2>途中</h2>
            <Loading proverb="有燈的地方，就有人等你回家。" dragonSide="../map/dragon-side.webp" mapTile="../maps/kingdom/11.webp"/>
          </section>
        </div>
        <div id="companions">
          <section>
            <h2>旅伴經驗</h2>
            <div className="pair"><span>旅伴牌</span><XPBar size="party" before={12} value={69} max={100}/></div>
            <XPBar size="companion" label="旅伴頁" before={18} value={46} max={90}/>
            <XPBar size="result" label="戰後結算 · 升級" before={86} beforeMax={100} value={25} max={120} leveled/>
          </section>
          <section>
            <h2>旅伴升級</h2>
            <div id="level" className="sample">
              <LevelUp name="希爾薇" portrait={portrait} level={3} gain="體力上限增加 5 點"/>
            </div>
            <div className="pair"><small>演出中點一下橫幅就能跳過</small><button type="button" id="repeat">再看一次</button></div>
          </section>
          <section>
            <h2>體力與真名</h2>
            <VitalBar state="safe" value={93} max={100}/>
            <VitalBar state="worn" value={44} before={74} max={100}/>
            <VitalBar state="danger" value={12} before={45} max={100}/>
            <VitalBar state="true" value={4} before={3} max={6}/>
          </section>
          <section>
            <h2>技能星</h2>
            <div className="pair"><span>尚未獲得</span><StarRow value={0}/></div>
            <div className="pair"><span>累積中</span><StarRow value={2}/></div>
            <div className="pair"><span>剛得到</span><StarRow value={4} before={2}/></div>
            <div className="pair"><span>合擊</span><StarRow value={5} ready/></div>
          </section>
        </div>
        <div>
          <section>
            <h2>旅途收穫</h2>
            <LootCard items={goods.slice(0,1)}/>
            <LootCard items={goods}/>
          </section>
          <section>
            <h2>任務記事</h2>
            <QuestBanner state="accepted" title="去糧倉前找那位老人"/>
            <QuestBanner state="progress" title="到河邊聽小布唱歌"/>
            <QuestBanner state="completed" title="石磨鎮的歌聲"/>
          </section>
          <section>
            <h2>留下足跡</h2>
            <div className="pair"><SaveMark/><SaveMark failed/></div>
          </section>
        </div>
      </main>
      <script dangerouslySetInnerHTML={{ __html: replay }}/>
    </body>
  </html>
}

// 靜態展示頁保留最後一格以便檢查。正式元件由 React 在 1.42 秒後卸下。
const replay = `
const level = document.getElementById('level')
const content = document.querySelector('main')
let end
function restart(target) {
  target.classList.add("c17-still")
  void target.offsetWidth
  target.classList.remove("c17-still")
}
for (const button of content.querySelectorAll("[data-repeat]")) {
  button.onclick = () => restart(button.closest("section"))
}
function show(all) {
  clearTimeout(end)
  level.classList.remove('sample')
  restart(all ? content : level)
  end = setTimeout(() => level.classList.add('sample'), 1420)
}
document.getElementById('replay').onclick = () => show(true)
document.getElementById('repeat').onclick = () => show(false)
level.onclick = () => level.classList.add('sample')
`
export function renderGallery() {
  return '<!doctype html>\n' + renderToStaticMarkup(<Gallery/>).replaceAll('</section>', '</section>\n') + '\n'
}
if (import.meta.main) await Bun.write(import.meta.dir + '/gallery.html', renderGallery())
