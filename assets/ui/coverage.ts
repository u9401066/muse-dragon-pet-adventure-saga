// 與遊戲同一批物件。現有檔案清冊不會列出還沒有圖的道具。
import { existsSync, readFileSync } from 'node:fs'
import { crops, itemById } from '../../src/ui/content.ts'
import { foodOf } from '../../src/engine/plots.ts'
import { itemFileSchema } from '../../src/content/schema.ts'
import { files } from '../../src/content/goods/index.ts'
import { forgeable } from '../../src/engine/gear.ts'
import { iconOf } from '../../src/ui/item-art.ts'
import gear from '../../src/content/gear.json'
import items from '../../src/content/items.json'

const ids = new Set([...crops.map(foodOf),...items.items,...gear.items,...files.flatMap(f=>itemFileSchema.parse(f).items)].map(x=>x.id))
const list = [...ids].sort().map(id=>{
  const item=itemById(id)
  if(!item) throw Error('物品未登錄 '+id)
  const url=iconOf(item)
  const state=url.startsWith('data:') ? (existsSync('assets/items/item-'+id+'.webp') ? '已有圖未接' : '通用圖示') :
    existsSync(url) && readFileSync(url).subarray(8,12).toString()==='WEBP' ? '有圖' : '檔案異常'
  return {id,name:item.name,kind:item.kind,forge:forgeable(item),state}
})
const missing=list.filter(x=>x.state!=='有圖')
console.log('總數',list.length,'待補或查核',missing.length,'可強化',list.filter(x=>x.forge).length,'可強化待補',missing.filter(x=>x.forge).length)
console.log([...new Set(missing.map(x=>x.state))])
const table=[['代號','名稱','種類','可上路砧','現況'],...missing.map(x=>[x.id,x.name,x.kind,x.forge?'可':'否',x.state])]
await Bun.write(process.argv[2]??import.meta.dir+'/gaps.csv','\ufeff'+table.map(r=>r.map(v=>'"'+v.replaceAll('"','""')+'"').join(',')).join('\n')+'\n')
