# 第六題，楔子 b12 採 A 並加深手札線索

主人的決定是 A，補上能認出的伏筆。延續小說 g3-1 的視角差異，孩子看得見那一行，希爾薇看不見。她對手札的來歷知道多少，這裡先不說。原句、b12 編號和下一格的自我介紹保留。

## 給 Claude

```sh
git apply --check assets/ref/review051/notebook.patch
git apply assets/ref/review051/notebook.patch
bun run voice
bun test --timeout 60000 ./tests/{names,wording,content,quest,check-quests,voice}.smoke.ts
git add src/content/story/ch-g0-last-line.json docs/voice-lines.tsv
```

實套 835 項通過。英文旁白跟著調整，請把 b12 交給配音端重錄，這份補丁不含錄音。

後續共讀請對照 docs/story-plan.md 的六年級筆跡安排。「下」字的點往右勾，是這次新增的辨認特徵。可讓孩子在署名的舊文書裡再看見一次，自己拿手札比對。m3-home-lamps 已經重讀過原句。m6-no-answer 的 c10 記著孩子自己寫的四行，後續若修訂可將四行放在題字下方。尚未核定的後文不在補丁裡。
