"""從根目錄執行 python3 assets/ref/acts065/scan.py 輸出目錄。只讀取目前工作樹的追蹤檔。"""
import collections as C
import csv, hashlib, json, re, subprocess, sys
from pathlib import Path

def run(*args):
    return subprocess.check_output(args, text=True)

def read(f):
    return json.loads(Path(f).read_text())

def save(name, headings, items):
    with (out/name).open('w', newline='',encoding='utf-8-sig') as stream:
        w=csv.writer(stream,delimiter='\t')
        w.writerow(headings.split())
        w.writerows(items)

out=Path(sys.argv[1])
out.mkdir(exist_ok=True,parents=True)
files=sorted(run('git','ls-files','-z','src','data','assets','daemon','docs').strip('\0').split('\0'))
sources=[p for p in files if not re.search(r'^assets/ref/|^docs/(?!novel/|novel-outline-|main-g|quests-g|outline-full|story-plan)|\.smoke\.ts$|\.test\.ts$',p)]
paths=[p for p in sources if p.endswith('.json') or re.match(r'docs/(novel/.*|novel-outline-.*|quests-g.*|main-g.*|outline-full|story-plan)\.md$',p)]
# 用 TypeScript 語法樹擷取字串，略過程式註解。模板、JSX 的片段以行號定位。
tokens=json.loads(subprocess.check_output(['bun','-e',r"""
import ts from 'typescript';
const found={};
for(const p of JSON.parse(await Bun.stdin.text())){
 const s=await Bun.file(p).text(), values=found[p]=[];
 if(!/\p{Script=Han}/u.test(s))continue;
 const f=ts.createSourceFile(p,s,ts.ScriptTarget.Latest);
 function each(n){
  if(ts.isStringLiteralLike(n)||ts.isJsxText(n)||ts.isTemplateMiddle(n)||ts.isTemplateHead(n)||ts.isTemplateTail(n)){
   const {line,character}=f.getLineAndCharacterOfPosition(n.getStart(f));
   if(/\p{Script=Han}/u.test(n.text)) values.push(['L'+(line+1)+':'+(character+1),n.text]);
  }
  ts.forEachChild(n,each);
 }
 each(f);
}
console.log(JSON.stringify(found))
"""],input=json.dumps([p for p in sources if p.endswith(('.ts','.tsx','.cjs'))]).encode()))
zones={z['story']:z for p in paths if p.startswith('src/content/maps/') and 'story' in (z:=read(p))}
book={}
for p in paths:
    if not re.match(r'src/content/(story|quests|roads)/',p):continue
    d=read(p)
    k=d.get('chapterId') or d.get('questId') or d['taleId']
    z=zones.get(k,{})
    category='主線' if z or d.get('thread')=='main' else '旅途' if 'taleId' in d else '支線'
    assert k==Path(p).stem and k not in book
    book[k]=dict(file=p,title=d['title'],zone=z.get('id') or d.get('zone') or d.get('station') or d.get('region',''),
                 grade=z.get('grade') or d['grade'],kind=category,act='章檔' if z else d.get('act',''),
                 nodes=d['nodes'],beats=z.get('beats',d.get('beats',[])),cast=d.get('cast',{}))
location={z['id']:z['name'] for z in zones.values()}
# 核對遊戲的幕序，不能靠 m 或 q 猜主支線。
order=[a for f in paths if '/narration/' in f for a in read(f)['acts']]
main={k for k,a in book.items() if a['kind']=='主線'}
assert len(order)==len(main) and set(order)==main,main.symmetric_difference(order)
manifest={k:(v['grade'],v['kind'],location.get(v['zone'],v['zone']),v['act'],v['title']) for k,v in book.items()}
rows=[]
han=re.compile('[㐀-䶿一-鿿豈-﫿\U00020000-\U000323AF]')
def put(f,key,text,who='',k=''):
    if not han.search(text):return
    labels=[]
    # 關聯的回顧、目標、聽力、線索跟著該幕；跨幕共用資料另列，避免重計。
    if k in book: labels=[k]
    elif k: labels=[i for i in k.split('|') if i in book]
    rows.append((f,key,who,'|'.join(labels),text))

def extract(f,v,key='',who='',k=''):
    if isinstance(v,str): put(f,key,v,who,k)
    elif isinstance(v,list):
        for i,a in enumerate(v):extract(f,a,key+f'[{i}]',who,k)
    elif isinstance(v,dict):
        who=v.get('speaker') or v.get('who') or who
        if '/heard/' in f and 'at' in v:k=v['at'].split('/')[0]
        if '/clues/' in f and isinstance(v.get('from'),str):k=v['from']
        if '/ponder/' in f and isinstance(v.get('from'),list):k='|'.join(v['from'])
        for name,child in v.items():
            sub=name if key=='acts' and '/narration/' in f else v['story'] if name=='beats' and 'story' in v else k
            extract(f,child,(key+'.' if key else '')+name,'dragon' if name=='dragon' else who,sub)

counts={}
for f in paths+list(tokens):
    start=len(rows)
    if f in tokens:
        for key,t in tokens[f]:put(f,key,t)
    elif f.endswith('.md'):
        for i,t in enumerate(Path(f).read_text().splitlines(),1):put(f,'L'+str(i),t)
    else:
        k=Path(f).stem
        if k not in book or book[k]['file']!=f:k=''
        extract(f,read(f),k=k)
    counts[f]=len(rows)-start

def style(t):
    return re.sub('[，。！？「」『』…、：；《》\\s]','',t)

def scene(key):
    m=re.match(r'nodes\.([^.]+)\.',key)
    return m[1] if m else ''
def narrative(f,key,k):
    return k in book and f==book[k]['file'] and key.startswith('nodes.') and key.endswith('.text') and key.count('.')==2
def sentences(t):
    return set(x for x in map(style,re.split('[。！？\\n]',t)) if 12<=len(x)<=90)

shared=C.defaultdict(set)
for f,key,who,k,t in rows:
    if narrative(f,key,k):
        for s in sentences(t):shared[s].add(k)
smoke=Path('tests/wording.smoke.ts').read_text()
simplified=set(re.search("SIMPLIFIED = new Set\\('([^']+)'",smoke)[1])
words=dict(re.findall(r"(\w+): '([^']+)'",smoke.split('const WORDS:')[1].split('};')[0]))
words.update(dict(x.split('/') for x in '''曉得/知道 趕緊/趕快 老頭子/老爺爺 咱們/我們 曬/晒 嗓子/喉嚨 腦袋/頭 這麼一說/聽你這樣說 第一回/第一次 裡頭/裡面 前頭/前面 外頭/外面 後頭/後面 上頭/上面 一個勁/一直 跟前/面前 老半天/好久 頭疼/頭痛 肚子疼/肚子痛 還得/還要 就得/就要 得先/要先 替我看看/幫我看看 替我拿/幫我拿 吆喝/喊 瞧/看 挺好/很好 信息/訊息 加載/載入 默認/預設 反饋/回饋 激活/啟用 打印/列印 緩存/快取 優化/改善 文件夾/資料夾 點擊/點選 服務器/伺服器 曬/晒 姐姐/姊姊 台灣/臺灣 舞台/舞臺 台階/臺階 台詞/臺詞 台語/臺語 一塊兒/一起 這麼一來/這樣一來 伙伴/夥伴 甭/不用 奶奶/阿嬤 反饋/回饋 咱們/我們 賬本/帳本 跟你講個事/有件事要跟你說 女孩子家/女孩 給我站住/站住 可不是嘛/對啊 早飯/早餐 晚飯/晚餐 做飯/煮飯 信息/訊息 幹活/做事'''.split()))
vocab=re.compile('|'.join(map(re.escape,sorted(words,key=len,reverse=True))))
def flag(f,key,who,k,t):
    tags=[]
    if re.search(r'(^|\.)(source[s]?|url|remark|curriculum|en)(?:\.|\[|$)',key):return ['出處或編輯資料']
    if k=='ch-g7-sixth-chair' and key=='nodes.b32.text' and t.endswith('你一點也沒有辦法討厭他。'):return ['核定保留']
    if f=='src/engine/chinesegen-words.ts' and t in ('汽水气一人:4/7/3','晚日免儿刀:7/11/4') or f=='src/engine/chinesegen-words.ts' and '[怪|圣]人' in t:return ['字形部件']
    if simplified.intersection(t):tags.append('簡體候選 '+''.join(sorted(simplified.intersection(t))))
    for m in vocab.finditer(t):
        w=m[0]
        if re.match(r'第一回合|得先[生]|(裡頭|上頭|前頭|後頭)髮|就得[到分獎]|還得[到分獎]',t[m.start():]):continue
        around=t[max(m.start()-2,0):m.end()+4]
        if re.search('值得先|就得不到|就得票|還得[了意晚真完]|晚上頭|跟前兩|瞧不起|立上頭|交通網絡|第[一二三]回合',around):continue
        if w in ('得先','跟前','上頭','後頭','就得') and (t[max(m.start()-1,0):m.start()] in '獲記覺還懂看認想難贏取' or re.match('跟前[一二三四五六七八九十幾面天後次年]|上頭[頂巾髮盔]',t[m.start():])):continue
        tags.append('用語 '+w+'→'+words[w])
    if re.search(r'(?<!耽)擱(?!淺)',t):tags.append('用語 擱→放')
    if re.search(r'[一二三四五六七八九十兩幾這那]只(?:[小大木舊船新補網]{0,2}[碗燈桶箱盆碟盒籃瓶鐘罐]|$)',t):tags.append('用語 只→核對量詞')
    if who=='dragon' and '您' in t and not re.search(r'\.(evidence|claims|choices|questions)\[',key):tags.append('幼龍敬稱')
    if (k in book and key.startswith('nodes.') and key.endswith(('.text','.entry','.reply','.prompt','.explanation'))) or any(x in f for x in ['/narration/','/overheard','/folk/','/ponder/','/traces/','/readings/','/goods/','/maps/','/stones.json','/travel-talk/','docs/novel/']):
        if re.search('你(?:忽然|終於|這才|一下子|也就|慢慢|這下)(?:明白|懂|知道|了解)|你(?:學會了|忍不住覺得|心裡很清楚)|這讓你|你一定也',t):tags.append('旁白代答')
        if re.search('真正的.{1,12}是|這(?:件事|個故事)告訴|你有沒有想過|這就是.{1,12}的意義|最重要的[，是]|這一刻.{0,8}明白|值得我們|讓我們一起|不禁陷入|蘊含著',t):tags.append('說理或套話')
        if re.search('不是[^。！？]{1,18}[，。](?:而|也不)?是|沒有[^。！？]{1,14}[，。]只(?:有|剩)|與其.{1,18}不如',t):tags.append('對偶重述')
        if re.search('像[^。！？]*[。！？][^。]*像',t):tags.append('連用比喻')
        if re.search(r'(?:^|[。！？])(?:[^。！？\n]{1,5}[。！？]){3}',t): tags.append('連續短句')
        if re.search('你(?:忽然|突然|這才)?(?:覺得|發現|明白)[^。]{0,30}原來|你也許會|你這一輩子都|你從來沒有這麼|誰也沒(?:有)?(?:再)?說話.{0,4}$|誰都沒有再開口',t):tags.append('情緒與收尾')
        if re.search('然而這一切|彷彿在訴說|深深地?烙印|一股暖流|心中湧起|眼神中流露|不僅.{1,24}更是|在這個充滿|令人不禁|無聲的承諾|如此一來',t):tags.append('抽象套語')
        if narrative(f,key,k):
            for s in sorted(sentences(t)):
                if len(shared[s])>=3:tags.append(f'跨篇重句 {len(shared[s])} 篇「{s}」')
    return list(dict.fromkeys(tags))

by=C.defaultdict(list)
nodecounts=C.Counter()
allflags=[]
hashes=C.defaultdict(hashlib.sha256)
for a,v in book.items():
    # 分支跳轉、角色與幕內順序變動都需要重讀。
    hashes[a].update(json.dumps(v,ensure_ascii=False).encode())
for i,(f,key,who,k,t) in enumerate(rows):
    tags=flag(f,key,who,k,t)
    allflags.append('｜'.join(tags))
    for a in k.split('|'):
        if not a:continue
        by[a].append(i)
        hashes[a].update(json.dumps(rows[i],ensure_ascii=False).encode())
        if f==book[a]['file'] and scene(key):nodecounts[(a,scene(key))]+=1

indices=[]
for a,v in book.items():
    ids=by[a]
    assert ids,a
    labels=[allflags[i] for i in ids if allflags[i] not in ('字形部件','出處或編輯資料','核定保留','')]
    indices.append([a,*manifest[a],len(v['beats']),len(v['nodes']),sum((a,node) in nodecounts for node in v['nodes']),
        sum(rows[i][0]==v['file'] for i in ids),sum(rows[i][0]!=v['file'] for i in ids),
        sum(any(w in x for w in ('用語 ','簡體候選','幼龍敬稱')) for x in labels),
        sum(any(w in x for w in ('旁白','說理','對偶','比喻','短句','重句','情緒','套語')) for x in labels),
        len(labels),hashes[a].hexdigest()[:16]])
indices.sort(key=lambda r:(r[2],order.index(r[0]) if r[0] in main else -1,r[1],r[3],r[0]))
save('acts.tsv','識別碼 年級 類別 地點 幕次 標題 任務段 節點 有中文節點 本篇中文欄 關聯欄 用語提示 口吻提示 候選欄 內容指紋',indices)
save('files.tsv','來源 中文欄數',counts.items())
save('nodes.tsv','篇幕 節點 類型 中文欄數 下一格',([k,n,x['type'],nodecounts[k,n],x.get('next','')] for k,v in book.items() for n,x in v['nodes'].items()))
save('text.tsv','來源 欄位 角色 篇幕 原文 提示',([*r,t] for r,t in zip(rows,allflags)))
save('hits.tsv','來源 欄位 角色 篇幕 原文 提示',([*r,t] for r,t in zip(rows,allflags) if t and t not in ('字形部件','出處或編輯資料','核定保留')))
print(len(counts),'files',len(rows),'fields',len(book),'scripts',sum(len(v['nodes']) for v in book.values()),'nodes')
print(C.Counter(t.split(' ')[0] for labels in allflags for t in labels.split('｜') if t))

# 不用字母前綴猜分支所在位置。跳轉與未附 beats 的旅途故事仍全數保留在 nodes.tsv。
beats=[]
for a,*_ in indices:
    v=book[a]
    for n,b in enumerate(v['beats'],1):
        start=b['at']
        assert start in v['nodes'],(a,start)
        end=b.get('until','')
        if end:assert end in v['nodes'],(a,end)
        beats.append([a,v['title'],n,start,end,b['object'],b.get('objective',''),v['nodes'][start].get('text','')])
save('beats.tsv','識別碼 標題 任務段 起點 下段起點 物件 目標 開頭',beats)
print(len(beats),'beats')
