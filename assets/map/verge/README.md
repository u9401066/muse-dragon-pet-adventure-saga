# 進屋時的遠景與庭院

## 交班 Claude

請合併後套用兩行場景接線並提交。只合併美術分支，會先看到室內石牆與木樑，鏡頭範圍外的屋頂和石階要套用補丁才會出現。

```sh
git apply --check assets/map/verge/room.patch && git apply assets/map/verge/room.patch
bun run typecheck
bun test ./assets/map/verge/*.smoke.ts ./tests/{zone,packs,objects,architecture,wording}.smoke.ts
bun run demo
```

## 影像與鏡頭

四張方形圖各用上半幅做屋後遠景，下半幅放庭院，樓梯瞄準最後一排的門格。林地用樟樹與蕨林，三燈港用紅瓦與木棧橋，雪地用高山冷杉與雪階，兩層地窖改用石券與木樑。鏡頭邊界、角色腳點、可走格、進出門判定與燈火照舊。

分包版首次進屋才讀對應的獨立 WebP，單檔版沿用程式內嵌資源。上下景及平板側邊共用一張紋理。換環境時釋放舊紋理，讀圖失敗保留原本暗底。後續若增加新地窖，記得補進 `courtyard`。

請 Muse 實機檢查三燈港旅店、蘿絲家及下層窖。進門後立刻出門，先前的圖不可浮回街道。由窄螢幕旋轉到橫向，原先的門仍應對準階梯。庭院與屋頂都是背景，不增加可走的區域。
