#!/usr/bin/env python3
"""把寫好的手札小註放進劇本，並產生 docs/notes-art.md：python3 -I scripts/notes/import.py <交件.json>…

交件格式見 docs/notes.md。文字放進劇本；畫面說明與英文提示存在 docs/notes-art.json，不進遊戲。只插入或更新 remark，不重排檔案其他地方。"""
import glob, json, os, re, sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
ART = f'{ROOT}/docs/notes-art.json'
KINDS = {'place': '地方與從前', 'wild': '山海鳥獸', 'why': '東西的道理', 'word': '字與話', 'life': '過日子'}
KEYS = ('questId', 'taleId', 'chapterId', 'readingId')

def files():
    out = {}
    for f in sorted(glob.glob(f'{ROOT}/src/content/quests/*.json') + glob.glob(f'{ROOT}/src/content/roads/*.json') + glob.glob(f'{ROOT}/src/content/story/*.json') + glob.glob(f'{ROOT}/src/content/readings/*.json')):
        d = json.load(open(f, encoding='utf-8'))
        if isinstance(d, dict) and (key := next((k for k in KEYS if k in d), None)): out[d[key]] = f
    return out

def put(f, remark):
    text = open(f, encoding='utf-8').read(); line = '  "remark": ' + json.dumps(remark, ensure_ascii=False)
    found = re.search(r'^  "remark": ', text, re.M)
    if found:
        _, size = json.JSONDecoder().raw_decode(text[found.end():]); text = text[:found.start()] + line + text[found.end() + size:]
    else:
        at = re.search(r'^  "(status|nodes|beats)": ', text, re.M)
        text = text[:at.start()] + line + ',\n' + text[at.start():]
    json.loads(text); open(f, 'w', encoding='utf-8').write(text)

def main():
    where, art = files(), json.load(open(ART, encoding='utf-8')) if os.path.exists(ART) else {}
    for src in sys.argv[1:]:
        for id_, n in json.load(open(src, encoding='utf-8')).items():
            old = json.load(open(where[id_], encoding='utf-8')).get('remark', {})
            put(where[id_], {k: v for k, v in {'title': n.get('title') or old['title'], 'kind': n['kind'], 'text': n.get('text') or old['text'], 'sketch': n['sketch']['labels'], 'sources': n.get('sources') or old['sources']}.items()})
            art[id_] = {'draw': n['sketch']['draw'], 'prompt': n['sketch']['prompt']}
    json.dump(dict(sorted(art.items())), open(ART, 'w', encoding='utf-8'), ensure_ascii=False, indent=1); open(ART, 'a').write('\n')
    rows = {}
    for id_, a in sorted(art.items()):
        d = json.load(open(where[id_], encoding='utf-8')); r = d['remark']; done = os.path.exists(f'{ROOT}/assets/notes/{id_}.webp')
        rows.setdefault(r['kind'], []).append(f"### {'✅' if done else '⬜'} `{id_}`　{r['title']}\n\n- 故事：〈{d['title']}〉\n- 標示：{'、'.join(f'{i}. {x}' for i, x in enumerate(r['sketch'], 1))}\n- 畫面：{a['draw']}\n- prompt: {a['prompt']}\n")
    done = sum(x.startswith('### ✅') for v in rows.values() for x in v)
    head = f"""# 手稿圖清單

由 `scripts/notes/import.py` 產生，不要手改。畫法、尺寸、交件方式看 `docs/notes.md` 的〈手稿圖〉。

共 {sum(map(len, rows.values()))} 張，已交 {done} 張。{'、'.join(f'{KINDS[k]} {len(rows[k])}' for k in KINDS if k in rows)}。

"""
    open(f'{ROOT}/docs/notes-art.md', 'w', encoding='utf-8').write(head + '\n'.join(f"## {KINDS[k]}\n\n" + '\n'.join(rows[k]) for k in KINDS if k in rows))
    print(f'{len(art)} 則')

main()
