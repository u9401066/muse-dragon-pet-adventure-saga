# 石磨鎮英文配音交接

Muse 的 `agent/muse/voice-ch-g3` 在 `94d7354` 交付 22 個分卷，內容是 Base64 文字。已逐卷解碼、合併、檢查 ZIP 與檔名，只取出 48 個原始 MP3，總共 1,861,056 位元組，未轉碼。請合併 `agent/codex/voice-g3`，不用把分卷再合進遊戲。

錄音由 Muse 內建 TTS 產生，為 AI 生成語音。聲線和語速沿用 Muse 的交件紀錄。希爾薇 Lily 95、旁白 TruthTeller 95、湯瑪 hubert 90、蘿絲 paloma 95、小布 chip 95、幼龍 rumi 100。正式對外發布前請由 Muse 核對使用條款及署名。

## 共同入口

- `src/ui/voice.ts` 以「劇本 ID／節點」查表，核對說話者和英文。劇情對話、手札和章末聽寫共用同一份錄音。一般速度 1 倍，慢放 0.8 倍。換句先停止前句，舊播放事件不影響新句的背景音量。沒有對應錄音時沿用主線原有的裝置語音與字幕處理。
- 單一檔案版把錄音內嵌；分包版（`dist/game/`）每句各自成檔，播到才下載。這一章增加約 2.48 MB。日後章數增多時，建議由 Muse 的線上版按章取得素材，離線版只包所選章節。
- 請 Claude 在 `src/ui/Settings.tsx` 將「正式配音錄好後會換上」更新成「石磨鎮有英文配音。其他章節若沒有錄音，會使用裝置上的英文語音。」保留原本的配音開關。請 Muse 在手機上測試首次點按、連切對話、慢放及從背景返回。

## 追加與檢查

1. 錄音交付時保留錄製當下的台詞表，在 `recorded.tsv` 加入已交付的列，音檔放在 `assets/voice/<章節>/<節點>.mp3`。劇本改字或換角色，請找 Muse 重錄，不要直接用新的台詞表覆蓋錄音紀錄。
   要找還沒錄、或錄完後又改過字的句子，執行 `bun assets/voice/pending.ts`，清單寫到 `dist/voice-pending.tsv`，不會動到錄音紀錄。
2. 在專案根目錄執行 `bun assets/voice/register.ts`。需有 ffprobe。會檢查角色、台詞、重複、缺檔、多餘音檔、長度與音訊規格。只執行檢查可加 `--check`。編譯遊戲不需要 ffprobe。
3. 執行 `bun test ./tests/voice.smoke.ts ./tests/reading.smoke.ts ./tests/save.smoke.ts`、`bun run typecheck`、`bun run demo`。石磨鎮須涵蓋 48 句及其中 15 個聽寫節點。瀏覽器模擬可檢查解碼、速度及中斷，無法驗證實機喇叭音量、口音與逐字內容。
