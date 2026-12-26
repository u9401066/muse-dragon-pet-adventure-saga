# 第四題核定 A，國一〈瑪芮划小船回頭接人〉

只調整碼頭蒂莉回訪的第一句。她趴在上船簿上睡著，臉上才會印到字，瑪芮順便幫她校對。保留三個人的名字。原文若有異動，請先比對核定稿。

```sh
git apply --check assets/ref/review051/tilly.patch
git apply assets/ref/review051/tilly.patch
bun test --timeout 60000 ./tests/{wording,road,content,quest,check-quests}.smoke.ts
git add src/content/quests/m7-empty-seat.json
```

以 a87f76f4 實套後通過 834 項。重新產生任務進度表、內容清單與配音表，均無差異。第三題另見 #143。
