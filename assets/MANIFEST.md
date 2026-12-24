# 美術資產清單（MANIFEST）

依 SPEC §2.8 登記每個可上線資產。`assets/ref/` 為風格參考圖，不在此列。
圖檔必須以**原始二進位**進 repo（不可存成 base64 文字）；搬進 space 後以
位元組數與 SHA-256 核對，兩者相符才算完整。

| 檔案 | 用途 | 尺寸 / 格式 | 位元組 | SHA-256 | 來源與授權 |
|---|---|---|---|---|---|
| `items/item-star-berry.webp` | 星莓 | 512×512 WebP，透明背景 | 39382 | `deccf20b155b0eda029cea1b022345ebe5cef4cc28de1b3a78cc486cd6ae37ae` | ImageGen、ImageMagick，中古歐洲寫實靜物，星莓，實物比例與手工材質、自然磨損、左上窗光與冷灰暗部，單件去背 |
| `maps/kingdom.webp` | 洛恩王國全圖 | 1800×2520 WebP | 373734 | `7b44986d9a150f8382c9a4ead25097d05b9adc664d489f388906f1f104cb469b` | 本專案以程式繪製（`scripts/maps/draw-kingdom.ts`）；字型霞鶩文楷 TC（OFL） |
| `maps/kingdom/00.webp` | 可行走全圖第 1 列第 1 欄 | 1200×1680 WebP | 46722 | `0683a2c1cead0da6ad273a317bf66dd51a1c5862268ec36519c4a8a28b770a15` | 同上 |
| `maps/kingdom/01.webp` | 可行走全圖第 1 列第 2 欄 | 1200×1680 WebP | 100762 | `562d05751510c695b7234b3882e52722300c3a1dbb485701da6e68cf3361d438` | 同上 |
| `map/house-a.webp` | 石磨鎮民宅 | 944×928 WebP，透明背景 | 174398 | `b9259ad7a4f3ab7b4cff766d78fd6a92ad421b6499d922d118eebe50d6ee9b53` | ImageGen、ImageMagick，歐洲中古奇幻手繪，正面略俯視，木桁架、石砌牆基、赤陶陡屋頂、菱格窗、橡木拱門和窗臺花箱，左上晨光，無地面投影 |
| `map/tree-oak.webp` | 老橡樹 | 1024×976 WebP，透明背景 | 185400 | `3bc611836a0d48876d63c838080c234e66dad1e05044e1d6d36cc6790fe176f7` | ImageGen、ImageMagick，歐洲中古奇幻手繪，正面略俯視，苔綠與金黃樹冠、深褐分岔樹幹與盤根，枝葉間留空，左上晨光，無地面投影 |
| `map/prop-well.webp` | 石砌水井 | 368×400 WebP，透明背景 | 36770 | `02f415741d76f8bb8dfb5ddc41eba773693c38fc2d3116d1100bfe2b46c9916a` | ImageGen、ImageMagick，歐洲中古奇幻手繪，正面略俯視，圓形石井、赤陶瓦頂、橡木絞盤、麻繩與提桶，左上晨光，無地面投影 |
| `map/ground-grass.webp` | 草地材質 | 512×512 WebP，不透明 | 160838 | `1ea8c37902c10e676e6835b78c04f01cfa6cab43f8283ecdb10fe436d312b1a4` | ImageGen、ImageMagick、Node.js，歐洲中古奇幻手繪，俯視四公尺見方的低對比苔綠草地，水彩細草叢，雙軸餘弦混合、四邊無縫拼接，無損 WebP |
| `maps/kingdom.webp` | 洛恩王國全圖 | 1800×2520 WebP | 374842 | `320f9901998f6107811b8044ebd8053c12cd8c5c4c7b9583f8a311fb738a41da` | 本專案以程式繪製（`scripts/maps/draw-kingdom.ts`）；字型霞鶩文楷 TC（OFL） |
| `maps/kingdom/00.webp` | 可行走全圖第 1 列第 1 欄 | 1200×1680 WebP | 49524 | `7b2f109a4057bf0a04417d733af405b7b33d99b78a191050fe7fe1a8fbd7dc58` | 同上 |
| `maps/kingdom/01.webp` | 可行走全圖第 1 列第 2 欄 | 1200×1680 WebP | 98744 | `56660e583e791233b68f509a1e9f79ab4468003099bfe702e75328fddaaa3f60` | 同上 |
| `maps/kingdom/02.webp` | 可行走全圖第 1 列第 3 欄 | 1200×1680 WebP | 75154 | `fef0e462971400b33a39f51bffa9e52e5c6ddca6329cccff49c57b29c1858f4a` | 同上 |
| `maps/kingdom/03.webp` | 可行走全圖第 1 列第 4 欄 | 1200×1680 WebP | 29720 | `e9a719bd11a654bf05251e9552c183d836c7314fe94391e159ea0fd1a1bc1e32` | 同上 |
| `maps/kingdom/10.webp` | 可行走全圖第 2 列第 1 欄 | 1200×1680 WebP | 106714 | `1f62ce5e25cfcbc6eb8f4636b082df1bbc2a8f4f93a069f6635fee14045cc0f2` | 同上 |
| `maps/kingdom/11.webp` | 可行走全圖第 2 列第 2 欄 | 1200×1680 WebP | 130428 | `05b31fde898352c169cedad7d552a21c642978582900ab662ce6e63bdae91fdb` | 同上 |
| `maps/kingdom/12.webp` | 可行走全圖第 2 列第 3 欄 | 1200×1680 WebP | 90452 | `908fe66c6dc8e35425d25789fe568d2663e171dcab7d499585f149f3588a5733` | 同上 |
| `maps/kingdom/13.webp` | 可行走全圖第 2 列第 4 欄 | 1200×1680 WebP | 70038 | `633638a6a96fca033275656e7cbf758aaf5ebee0407db8f55f2a281752032c94` | 同上 |
| `maps/kingdom/20.webp` | 可行走全圖第 3 列第 1 欄 | 1200×1680 WebP | 83918 | `6eb21a80a401087367344d516855f6fceb7b43f7b37d0394682071711f8f540c` | 同上 |
| `maps/kingdom/21.webp` | 可行走全圖第 3 列第 2 欄 | 1200×1680 WebP | 93468 | `8306b4a353bc20048c07e01a6d6805ac90f5b31f42129a991c67e2111e52849c` | 同上 |
| `maps/kingdom/22.webp` | 可行走全圖第 3 列第 3 欄 | 1200×1680 WebP | 84486 | `883cc8ce2e0fb26eca8599a7d4226d31b8042b7b7b9abef4daa6dfb0c6e9e369` | 同上 |
| `maps/kingdom/23.webp` | 可行走全圖第 3 列第 4 欄 | 1200×1680 WebP | 57182 | `25549a7567ee2ed5253fc4c96e4e2c4c3fb25fdbe14aefd6099876a0b83e5719` | 同上 |
| `maps/kingdom/30.webp` | 可行走全圖第 4 列第 1 欄 | 1200×1680 WebP | 35024 | `01ab9fb29d31f3219cf0f960c8d8c5a28d21a286c3dd1133b26f00b99af1f01b` | 同上 |
| `maps/kingdom/31.webp` | 可行走全圖第 4 列第 2 欄 | 1200×1680 WebP | 54686 | `b36abe0323ad609182ace570c553025e2cfa78ef2a0c6f4390e61166f661f1aa` | 同上 |
| `maps/kingdom/32.webp` | 可行走全圖第 4 列第 3 欄 | 1200×1680 WebP | 63160 | `a64f9b475013f74ec4663b4e4c183ca43df6c85a0208e6d51b17924b32d14757` | 同上 |
| `maps/kingdom/33.webp` | 可行走全圖第 4 列第 4 欄 | 1200×1680 WebP | 45722 | `0ca491cb62a6f7603e0bd18c53f2036ad6e93b192e0d37e2f11bddf266a1e4a2` | 同上 |
| `portraits/sylvie-neutral.webp` | 希爾薇・平靜 | 780x1024 WebP | 287498 | `b9b19b48ec0914d45ee6703e90765e5e1253389fcbc4c97cc64071aefcdaa5f1` | ImageGen、ImageMagick，以 sylvie-ref.jpg 為參考，銀髮藍眼、銀甲緋紅披風、正面半身、透明背景 |
| `foes/gate-lion-blank.webp` | 石磨鎮戰鬥對手 | 1024x932 WebP | 197070 | `616b440e4bdea674008ff842fa24c5d9f3ef996ffeada7b708f0a239e35e7a01` | ImageGen、ImageMagick，石牛失名與復名、門獅與紙鳶，石雕與舊紙墨線交錯、透明背景 |
| `foes/paper-kite-blank.webp` | 石磨鎮戰鬥對手 | 1024x1002 WebP | 170064 | `dae826f462c46653b29728bd8788859ab3777a7d9e71c8db2b4c0d7b3d520357` | ImageGen、ImageMagick，石牛失名與復名、門獅與紙鳶，石雕與舊紙墨線交錯、透明背景 |
| `foes/stone-ox-blank.webp` | 石牛失名 | 1024×850 WebP，透明背景 | 75816 | `b1ff1fc44c12f74fd71a79a63390995552e788caa05e86dcc9005971240db643` | ImageGen、ImageMagick，歐洲中古失名者，石牛失名、向左，石雕、羊皮紙與騎士手抄本裝飾，光從左上來 |
| `foes/stone-ox-restored.webp` | 石牛復名 | 1024×850 WebP，透明背景 | 79558 | `bda7564e79ec56325c1ba6940d972530534da13fc380afeb548a9f353b5c8177` | ImageGen、ImageMagick，歐洲中古失名者，石牛復名、向左，石雕、羊皮紙與騎士手抄本裝飾，光從左上來 |
| `battle/millstone-dawn.webp` | 石磨鎮戰鬥背景 | 1600x900 WebP | 380784 | `b272062a436f3378428812b54b2b4267a6c03129278c3fb312b105e6db88783d` | ImageGen、ImageMagick，晨光下的水磨、麥田、糧倉與空曠石板廣場 |
| `portraits/sylvie-gentle.webp` | 希爾薇對話表情 | 821x1024 WebP | 144862 | `5d31b4f71a235f89d1a790f56b1636fc4b435b8e5d00d4053263757ebda4a2bd` | ImageGen、ImageMagick，以平靜版為基準，銀髮騎士溫柔、堅定、驚訝、哀傷 |
| `portraits/sylvie-determined.webp` | 希爾薇對話表情 | 819x1024 WebP | 144032 | `9062be28df74220751a885492659453f92778b755288f7dcf37c8a7aba390511` | ImageGen、ImageMagick，以平靜版為基準，銀髮騎士溫柔、堅定、驚訝、哀傷 |
| `portraits/sylvie-surprised.webp` | 希爾薇對話表情 | 824x1024 WebP | 143206 | `72880b265e15cbe3c26be3c933fdf4ddefb60c9bc04049d046e404b74aab1174` | ImageGen、ImageMagick，以平靜版為基準，銀髮騎士溫柔、堅定、驚訝、哀傷 |
| `portraits/sylvie-sad.webp` | 希爾薇對話表情 | 821x1024 WebP | 143604 | `d56a1c51745bdbe2bbcc33d09095f1086a55ef86c121e5e0ddad775664faab53` | ImageGen、ImageMagick，以平靜版為基準，銀髮騎士溫柔、堅定、驚訝、哀傷 |
| `portraits/dragon-excited.webp` | 幼龍對話表情 | 973x1024 WebP | 139108 | `9e1f067d58ca625ea335be85b5290c2b092128c405d36fb85113bd2735fa3f8e` | ImageGen、ImageMagick，參考 dragon-evolution-ref.jpg，銀白幼龍、緋紅披風，平靜、興奮、哀傷、飢餓 |
| `portraits/dragon-hungry.webp` | 幼龍對話表情 | 776x1024 WebP | 122568 | `06abd78774c535aad45a7fc9b728f815563f832f70697dcfbec968d74613e30a` | ImageGen、ImageMagick，參考 dragon-evolution-ref.jpg，銀白幼龍、緋紅披風，平靜、興奮、哀傷、飢餓 |
| `portraits/dragon-neutral.webp` | 幼龍對話表情 | 802x1024 WebP | 119942 | `2f5f7c60dc4f8e59e7d7ad30e3f0334caee708a3ebb29394d3e2be418e7e8578` | ImageGen、ImageMagick，參考 dragon-evolution-ref.jpg，銀白幼龍、緋紅披風，平靜、興奮、哀傷、飢餓 |
| `portraits/dragon-sad.webp` | 幼龍對話表情 | 805x1024 WebP | 121144 | `c63caaf801bd331ce831ebb21e181781c8d086f322e9d7cb7707e3cd3ce5dc5d` | ImageGen、ImageMagick，參考 dragon-evolution-ref.jpg，銀白幼龍、緋紅披風，平靜、興奮、哀傷、飢餓 |
| `portraits/thomas-moved.webp` | 湯瑪對話表情 | 1024x946 WebP | 159326 | `0edf0a7b640d94ae317ae7fefde9720e152fe65bff5bf8d73dd072af85af748e` | ImageGen、ImageMagick，白髮守倉人穿舊圍裙手持墨桶，平靜與感動 |
| `portraits/thomas-neutral.webp` | 湯瑪對話表情 | 1024x941 WebP | 151194 | `8a4feb61090c5e0feb500ad49a0a61411cdbe2f19d60132d1236bf1b21960087` | ImageGen、ImageMagick，白髮守倉人穿舊圍裙手持墨桶，平靜與感動 |
| `battle/actors/dragon-idle.webp` | 幼龍待機 | 1200×1024 WebP，透明背景 | 65428 | `d3302aca5699482b1186c99102e8083981a37f28751fce03df038d69c70ced7e` | ImageGen、ImageMagick，參照等身待機圖，幼龍待機、向右、晨光自左上，腳底中心 (480, 992) |
| `battle/actors/sylvie-idle.webp` | 希爾薇拔劍待機 | 1200×1024 WebP，透明背景 | 143306 | `7968e46c604b75be653298de55cb29d24edd848942fa75b77b4725420ecf93d9` | Codex 產圖，腳底中心 (480, 992) |
| `battle/actors/juvenile-idle.webp` | 少年龍待機 | 1200×1024 WebP，透明背景 | 93112 | `ff833c0b3e69913968f1abe24f620ca013f9f96995f394c07b9449f92d87ffae` | ImageGen、ImageMagick，參照等身待機圖，少年龍待機、向右、晨光自左上，腳底中心 (480, 992) |
| `items/item-mill-loaf.webp` | 石磨麥穗麵包 | 512×512 WebP，透明背景 | 57394 | `0f3e21420537db8bfa0fb36f86c05ed6d5dfc09ee29d09cf026be4497f0aa1f1` | ImageGen、ImageMagick，中古歐洲寫實靜物，石磨麥穗麵包，實物比例與手工材質、自然磨損、左上窗光與冷灰暗部，單件去背 |
| `items/item-ridge-pear.webp` | 山泉梨 | 512×512 WebP，透明背景 | 29956 | `965555e105fbda3df4e80a366a1725369abbe8eab7b6167325f28d24aac92bfa` | ImageGen、ImageMagick，中古歐洲寫實靜物，山泉梨，實物比例與手工材質、自然磨損、左上窗光與冷灰暗部，單件去背 |
| `items/item-harbor-fish.webp` | 鹽烤銀魚 | 512×512 WebP，透明背景 | 23446 | `35a7111b8e342510be008e28253a83f47c16cbd3cfc60ff6be27727217e554de` | ImageGen、ImageMagick，中古歐洲寫實靜物，鹽烤銀魚，實物比例與手工材質、自然磨損、左上窗光與冷灰暗部，單件去背 |
| `items/item-grove-honey.webp` | 林間巢蜜 | 512×512 WebP，透明背景 | 30094 | `3309179419658ab5cfc05c35f086feb6a1efc7d5676d8e6eddebfbfc000c795d` | ImageGen、ImageMagick，中古歐洲寫實靜物，林間巢蜜，實物比例與手工材質、自然磨損、左上窗光與冷灰暗部，單件去背 |
| `items/item-star-tart.webp` | 星莓蜜餡餅 | 512×512 WebP，透明背景 | 44512 | `079e18748c3c07bc270f54f1f5c0edd96486d1911819398725fbd1d965eaa43e` | ImageGen、ImageMagick，中古歐洲寫實靜物，星莓蜜餡餅，實物比例與手工材質、自然磨損、左上窗光與冷灰暗部，單件去背 |
| `items/item-wheat-nest.webp` | 麥稈軟窩 | 512×512 WebP，透明背景 | 39638 | `47313c6b6f063a7d9eb8dba3a6e743b0ca4a588b601de157eec2718df94647f7` | ImageGen、ImageMagick，中古歐洲寫實靜物，麥稈軟窩，實物比例與手工材質、自然磨損、左上窗光與冷灰暗部，單件去背 |
| `items/item-mill-wheel.webp` | 掌心水車 | 512×512 WebP，透明背景 | 46644 | `68eab98dfb0586254bd958f0793f756f4f7e697ef34460850d718e06c332e71e` | ImageGen、ImageMagick，中古歐洲寫實靜物，掌心水車，實物比例與手工材質、自然磨損、左上窗光與冷灰暗部，單件去背 |
| `items/item-tower-lamp.webp` | 長明提燈 | 512×512 WebP，透明背景 | 22130 | `dbaa0d66b91ec2013ae0b4f66d515bc275f54a9617e1d32f2204975cf41cb079` | ImageGen、ImageMagick，中古歐洲寫實靜物，長明提燈，實物比例與手工材質、自然磨損、左上窗光與冷灰暗部，單件去背 |
| `items/item-ridge-pine.webp` | 銀脊小松 | 512×512 WebP，透明背景 | 52598 | `7a5bb639a2f178025d077d4e2fe2108b9055e1e295f17a4fdc80aa62a26d0760` | ImageGen、ImageMagick，中古歐洲寫實靜物，銀脊小松，實物比例與手工材質、自然磨損、左上窗光與冷灰暗部，單件去背 |
| `items/item-wind-chime.webp` | 哨塔風鈴 | 512×512 WebP，透明背景 | 23060 | `734521ee9af27ee92a2ea3709d7483fd1bda51686de851c1c170d6845be295b1` | ImageGen、ImageMagick，中古歐洲寫實靜物，哨塔風鈴，實物比例與手工材質、自然磨損、左上窗光與冷灰暗部，單件去背 |
| `items/item-red-sail.webp` | 歸港紅帆 | 512×512 WebP，透明背景 | 31636 | `0ac8df196713b2d4c2a51e1c1035dbacfa9f5721093f3375b1c53fbf6cc4d474` | ImageGen、ImageMagick，中古歐洲寫實靜物，歸港紅帆，實物比例與手工材質、自然磨損、左上窗光與冷灰暗部，單件去背 |
| `items/item-blue-quill.webp` | 藍羽鵝毛筆 | 512×512 WebP，透明背景 | 19672 | `00776bae7381678799b2d6c1a040227cdbb2625647c9edb0c4d66fb14d7e5b2c` | ImageGen、ImageMagick，中古歐洲寫實靜物，藍羽鵝毛筆，實物比例與手工材質、自然磨損、左上窗光與冷灰暗部，單件去背 |
| `items/item-old-compass.webp` | 舊黃銅羅盤 | 512×512 WebP，透明背景 | 34482 | `623f6c501fec3b3a24645a24faad579d4fc49c15cd946459a86f6b5d4491f8ab` | ImageGen、ImageMagick，中古歐洲寫實靜物，舊黃銅羅盤，實物比例與手工材質、自然磨損、左上窗光與冷灰暗部，單件去背 |
| `items/item-road-map.webp` | 羊皮旅路圖 | 512×512 WebP，透明背景 | 27756 | `376eb2a01131a0a05b4237b4ec51ad49d7b9fa86b639b4521eb3c477249ad5e7` | ImageGen、ImageMagick，中古歐洲寫實靜物，羊皮旅路圖，實物比例與手工材質、自然磨損、左上窗光與冷灰暗部，單件去背 |
| `items/item-lookout-glass.webp` | 望海銅鏡筒 | 512×512 WebP，透明背景 | 15348 | `01d5d96be40b82bf5fe0340531359f45aab2bd59b646cbd0f826b7d68c2203c7` | ImageGen、ImageMagick，中古歐洲寫實靜物，望海銅鏡筒，實物比例與手工材質、自然磨損、左上窗光與冷灰暗部，單件去背 |
| `battle/actors/sylvie-windup.webp` | 希爾薇舉劍 | 1200×1024 WebP，透明背景 | 92298 | `39a167af6e8052c3ac6a6f7458f95af07e4dbdec9c72d32d9fc41ac8fc677223` | ImageGen、ImageMagick，參照等身待機圖，希爾薇舉劍、向右、晨光自左上，腳底中心 (480, 992) |
| `battle/actors/sylvie-attack.webp` | 希爾薇跨步揮劍 | 1200×1024 WebP，透明背景 | 89510 | `547c2ae493b6b10a565c8fb481455c4a4237e2a5d2ecc8e48a4b5d9cbe70804e` | ImageGen、ImageMagick，參照等身待機圖，希爾薇跨步揮劍、向右、晨光自左上，腳底中心 (480, 992) |
| `battle/actors/sylvie-guard.webp` | 希爾薇橫劍格擋 | 1200×1024 WebP，透明背景 | 90360 | `a7ea9f638faaec57e55facff852e97987493dde97e418581c041ac9d45b9afb1` | ImageGen、ImageMagick，參照等身待機圖，希爾薇橫劍格擋、向右、晨光自左上，腳底中心 (480, 992) |
| `battle/actors/sylvie-hurt.webp` | 希爾薇踉蹌 | 1200×1024 WebP，透明背景 | 84258 | `e2e5f72d8345ab281ecdd30bcaf6e881fd1d96d46407eab024429163b26c752e` | ImageGen、ImageMagick，參照等身待機圖，希爾薇踉蹌、向右、晨光自左上，腳底中心 (480, 992) |
| `battle/actors/dragon-breath.webp` | 幼龍吐息 | 1200×1024 WebP，透明背景 | 74686 | `72acb8308272db5eb0c2bc1caf5d3f46d5a85fe902db82ea781ae26f2f327a7d` | ImageGen、ImageMagick，參照等身待機圖，幼龍吐息、向右、晨光自左上，腳底中心 (480, 992) |
| `battle/actors/dragon-hurt.webp` | 幼龍受擊 | 1200×1024 WebP，透明背景 | 53966 | `e95b5136a12018b90a61e04448a665f6d2dc5712238915b8bf9754c51a7f4f92` | ImageGen、ImageMagick，參照等身待機圖，幼龍受擊、向右、晨光自左上，腳底中心 (480, 992) |
| `battle/actors/juvenile-breath.webp` | 少年龍吐息 | 1200×1024 WebP，透明背景 | 92586 | `4261a95f3093b9f531738dbed26160b7087ef27bc94ca3b74b6114d9964d69a5` | ImageGen、ImageMagick，參照等身待機圖，少年龍吐息、向右、晨光自左上，腳底中心 (480, 992) |
| `battle/actors/juvenile-hurt.webp` | 少年龍受擊 | 1200×1024 WebP，透明背景 | 68818 | `1241b3417eaa96f335e8ed91cddb821841f491b2daf196a7fc889f14d0f48a19` | ImageGen、ImageMagick，參照等身待機圖，少年龍受擊、向右、晨光自左上，腳底中心 (480, 992) |
| `battle/gear/frost-blade.webp` | 霜紋劍刃 | 426×70 WebP，透明背景 | 8888 | `2b948f0082f6f262db69e94eed70c40ef61caa31147c0be13a00bb402ce5ad84` | ImageGen、ImageMagick，左上晨光、王國金邊、霜紋劍刃獨立穿戴圖層 |
| `battle/gear/lion-shield.webp` | 獅徽盾 | 205×274 WebP，透明背景 | 20770 | `ad506ec3e26d18f7ad48454daf86cbc03e735a8270f2d2e7c9dba91ce5796f77` | ImageGen、ImageMagick，左上晨光、王國金邊、獅徽盾獨立穿戴圖層 |
| `battle/gear/jade-pin.webp` | 翠玉胸針 | 261×274 WebP，透明背景 | 21168 | `17cec78fa8b2d0289470488e1544865165800b067b1ac709816fe26d551bdb64` | ImageGen、ImageMagick，左上晨光、王國金邊、翠玉胸針獨立穿戴圖層 |
| `battle/gear/tidal-scarf.webp` | 潮紋圍巾 | 274×181 WebP，透明背景 | 13382 | `c05fd3813b2daef6126af300717158c28848329bbbb8c124c38606a795967bdf` | ImageGen、ImageMagick，左上晨光、王國金邊、潮紋圍巾獨立穿戴圖層 |
| `battle/gear/dawn-bell.webp` | 晨光鈴 | 274×236 WebP，透明背景 | 24194 | `9e46ac6c313415168f74e972e6c18abfa3a919f53ad6dd0c7dc8a7d59d8357c3` | ImageGen、ImageMagick，左上晨光、王國金邊、晨光鈴獨立穿戴圖層 |
| `battle/gear/star-cape.webp` | 星夜披風 | 274×219 WebP，透明背景 | 19958 | `25670418a4a5643755a4577ca82f7613ed81c03f992bc2c2e3257dfcd6f767fe` | ImageGen、ImageMagick，左上晨光、王國金邊、星夜披風獨立穿戴圖層 |
| `foes/stone-ox-charge.webp` | 石牛蓄力 | 1024×850 WebP，透明背景 | 75560 | `ee86e8f38bbd850e9902b10aafde98737616c6e7b30fa15cb1718b1cf5d60fb2` | ImageGen、ImageMagick，歐洲中古失名者，石牛蓄力、向左，石雕、羊皮紙與騎士手抄本裝飾，光從左上來 |
| `foes/gate-lion-charge.webp` | 門獅俯身蓄力 | 1024×932 WebP，透明背景 | 130750 | `a3b896f65ed8837db560da890fd454972654f7022f3d1421edf0f6ade5bd3ffd` | ImageGen、ImageMagick，參照失銘原圖、左向、清晨柔光、門獅俯身蓄力 |
| `foes/paper-kite-charge.webp` | 紙鳶高舉雙翼 | 1024×1002 WebP，透明背景 | 113926 | `fd6a08398548faa09e9129c1be86c2ec03f40ca21d1028d8d2f3d39fdb7e08eb` | ImageGen、ImageMagick，參照失銘原圖、左向、清晨柔光、紙鳶高舉雙翼 |
| `foes/gate-lion-restored.webp` | 門獅石雕復原 | 1024×932 WebP，透明背景 | 153376 | `354d663209e4d7710078070d7c2e02240ad94630d4547fb846a04f4f5c83f21f` | ImageGen、ImageMagick，參照失銘原圖、左向、清晨柔光、門獅石雕復原 |
| `foes/paper-kite-restored.webp` | 紙鳶金線復原 | 1024×1002 WebP，透明背景 | 144712 | `9544da04ffc6715967b0a5a18f6787e71a93c042a862f00f24efd462e7cec357` | ImageGen、ImageMagick，參照失銘原圖、左向、清晨柔光、紙鳶金線復原 |
| `items/item-mill-blade.webp` | 石磨鎮長劍 | 512×512 WebP，透明背景 | 12060 | `329564c2a4aa3fd4c676fa3bb91a982c65f70797a87a018e87e737c3e164a7ba` | ImageGen、ImageMagick，中古歐洲寫實靜物，石磨鎮長劍，實物比例與手工材質、自然磨損、左上窗光與冷灰暗部，單件去背 |
| `items/item-ridge-sword.webp` | 銀脊長劍 | 512×512 WebP，透明背景 | 11826 | `10e4db162f75a620284cf862c6cddc06b856b10d5d121d18c3181a9ea756034e` | ImageGen、ImageMagick，中古歐洲寫實靜物，銀脊長劍，實物比例與手工材質、自然磨損、左上窗光與冷灰暗部，單件去背 |
| `items/item-door-shield.webp` | 倉門木盾 | 512×512 WebP，透明背景 | 31604 | `dc3b2a6b6b7bdcd4b9fbeb34bfb9ca23b35bc18d0e965dd080c2be54e71a5aec` | ImageGen、ImageMagick，中古歐洲寫實靜物，倉門木盾，實物比例與手工材質、自然磨損、左上窗光與冷灰暗部，單件去背 |
| `items/item-weir-shield.webp` | 水閘圓盾 | 512×512 WebP，透明背景 | 38562 | `b2af3d9b23372f4c1dd81bd6c64eb08fd3e4b54074d2b95ed8ec6f8da6f3227c` | ImageGen、ImageMagick，中古歐洲寫實靜物，水閘圓盾，實物比例與手工材質、自然磨損、左上窗光與冷灰暗部，單件去背 |
| `items/item-wheat-knot.webp` | 麥稈結 | 512×512 WebP，透明背景 | 33950 | `2a2b23e26fd9e880f1b23d7a1506e531c316b0e9e032e2acbb85a3889172de21` | ImageGen、ImageMagick，中古歐洲寫實靜物，麥稈結，實物比例與手工材質、自然磨損、左上窗光與冷灰暗部，單件去背 |
| `items/item-wool-cape.webp` | 雲羊毛披風 | 512×512 WebP，透明背景 | 32728 | `6656d535e8091c2b9b16d3b9a8891af90f6f776b904a81bc2f4c226f8cc1ff8a` | ImageGen、ImageMagick，中古歐洲寫實靜物，雲羊毛披風，實物比例與手工材質、自然磨損、左上窗光與冷灰暗部，單件去背 |
| `items/item-guard-scarf.webp` | 看守人的圍巾 | 512×512 WebP，透明背景 | 54256 | `1de2382de5e53004235f5d130f9c2f26287b180a20a0664d2b8487e857de0222` | ImageGen、ImageMagick，中古歐洲寫實靜物，看守人的圍巾，實物比例與手工材質、自然磨損、左上窗光與冷灰暗部，單件去背 |
| `items/item-sheep-bell.webp` | 領頭羊鈴 | 512×512 WebP，透明背景 | 18598 | `a07232db81e8918f8bfeba730b0f13354d0b4bc2f27bf30f6111074e320c8174` | ImageGen、ImageMagick，中古歐洲寫實靜物，領頭羊鈴，實物比例與手工材質、自然磨損、左上窗光與冷灰暗部，單件去背 |
| `items/item-ship-bell.webp` | 小船鐘 | 512×512 WebP，透明背景 | 17816 | `e07a5d21571c8e8ea7689870f2bee65c8562d63f5e2a73f971ba2d46a0d91653` | ImageGen、ImageMagick，中古歐洲寫實靜物，小船鐘，實物比例與手工材質、自然磨損、左上窗光與冷灰暗部，單件去背 |
| `items/item-proof-slip.webp` | 抄寫士木籤 | 512×512 WebP，透明背景 | 26640 | `d47d835962833c69da58574eb5e0dcf0c480a80ad4f830229679f5885f7a9a22` | ImageGen、ImageMagick，中古歐洲寫實靜物，抄寫士木籤，實物比例與手工材質、自然磨損、左上窗光與冷灰暗部，單件去背 |
| `items/item-soup-jar.webp` | 旅店熱湯罐 | 512×512 WebP，透明背景 | 32462 | `69e73f3bb7126708f166f99405f3435ddb01d7495eb0a4e920e2bd1785083fa4` | ImageGen、ImageMagick，中古歐洲寫實靜物，旅店熱湯罐，實物比例與手工材質、自然磨損、左上窗光與冷灰暗部，單件去背 |
| `items/item-homing-stone.webp` | 歸途符石 | 512×512 WebP，透明背景 | 33892 | `3c37962b1750e7e042da1966c7286c4ccda5e79c8a348bab6cfa1340dad6f0bb` | ImageGen、ImageMagick，中古歐洲寫實靜物，歸途符石，實物比例與手工材質、自然磨損、左上窗光與冷灰暗部，單件去背 |
| `foes/parchment-wyvern-blank.webp` | 羊皮飛龍失名 | 1024×875 WebP，透明背景 | 85838 | `1916ee86939a97202663cb380264f6f37095ccacf14d50835f1fba64490a6405` | ImageGen、ImageMagick，歐洲中古失名者，羊皮飛龍失名、向左，石雕、羊皮紙與騎士手抄本裝飾，光從左上來 |
| `foes/parchment-wyvern-charge.webp` | 羊皮飛龍蓄力 | 1024×875 WebP，透明背景 | 84450 | `9648c14501345b068128ecde7e70764c4baf186148381fb723df314fd61d7f71` | ImageGen、ImageMagick，歐洲中古失名者，羊皮飛龍蓄力、向左，石雕、羊皮紙與騎士手抄本裝飾，光從左上來 |
| `foes/parchment-wyvern-restored.webp` | 羊皮飛龍復名 | 1024×875 WebP，透明背景 | 89196 | `ae3d2518fa421e0be442cbae59ad4ce627bff1f78bd266025923477c7e7ec598` | ImageGen、ImageMagick，歐洲中古失名者，羊皮飛龍復名、向左，石雕、羊皮紙與騎士手抄本裝飾，光從左上來 |
| `foes/gate-gargoyle-blank.webp` | 石像鬼失名 | 896×1024 WebP，透明背景 | 73060 | `2fd070f8678574abd38cad760158872a3570761f1e85f705027a2189d916aced` | ImageGen、ImageMagick，歐洲中古失名者，石像鬼失名、向左，石雕、羊皮紙與騎士手抄本裝飾，光從左上來 |
| `foes/gate-gargoyle-charge.webp` | 石像鬼蓄力 | 896×1024 WebP，透明背景 | 97972 | `ebb8eb7aa449f4ce2502c0b15b8f6221b5392fa2c934ad7d72489cfb46ad3b23` | ImageGen、ImageMagick，歐洲中古失名者，石像鬼蓄力、向左，石雕、羊皮紙與騎士手抄本裝飾，光從左上來 |
| `foes/gate-gargoyle-restored.webp` | 石像鬼復名 | 896×1024 WebP，透明背景 | 71404 | `f2f5f0340f0cbbcc0fd6cba9b36261944cd5cd7866a0a6f996b6a0876ff7c899` | ImageGen、ImageMagick，歐洲中古失名者，石像鬼復名、向左，石雕、羊皮紙與騎士手抄本裝飾，光從左上來 |
| `foes/straw-guard-blank.webp` | 稻草衛士失名 | 1024×800 WebP，透明背景 | 66264 | `355c7c834af3340b9e945d8178093ff4f54e45010321dda5d80a851cbaa832a9` | ImageGen、ImageMagick，歐洲中古失名者，稻草衛士失名、向左，石雕、羊皮紙與騎士手抄本裝飾，光從左上來 |
| `foes/straw-guard-charge.webp` | 稻草衛士蓄力 | 1024×800 WebP，透明背景 | 68530 | `a445322df033d912f8bc911c45bd580001adff94aafefc6e29cb8c12caea7da5` | ImageGen、ImageMagick，歐洲中古失名者，稻草衛士蓄力、向左，石雕、羊皮紙與騎士手抄本裝飾，光從左上來 |
| `foes/straw-guard-restored.webp` | 稻草衛士復名 | 1024×800 WebP，透明背景 | 55740 | `171becda30ed273080c72e7cdad878f47cdfee6ed244fbae5e4810dac53c5d08` | ImageGen、ImageMagick，歐洲中古失名者，稻草衛士復名、向左，石雕、羊皮紙與騎士手抄本裝飾，光從左上來 |
| `foes/grain-measure-blank.webp` | 石斗失名 | 1024×912 WebP，透明背景 | 109298 | `c6f1f9852543ead5f8ead0af0fddd4bfaeff2e72f735836967342f587176de3f` | ImageGen、ImageMagick，歐洲中古失名者，石斗失名、向左，石雕、羊皮紙與騎士手抄本裝飾，光從左上來 |
| `foes/grain-measure-charge.webp` | 石斗蓄力 | 1024×912 WebP，透明背景 | 107590 | `1c0dd82584d8ebc1dd80a007f4a67b0f2b671c3c8a35f6169ae8adc9ffe86641` | ImageGen、ImageMagick，歐洲中古失名者，石斗蓄力、向左，石雕、羊皮紙與騎士手抄本裝飾，光從左上來 |
| `foes/grain-measure-restored.webp` | 石斗復名 | 1024×912 WebP，透明背景 | 111242 | `fb749e678ec68bbfd13bd658b1767911231ee981b9e5070d0e87a4656ad3db8e` | ImageGen、ImageMagick，歐洲中古失名者，石斗復名、向左，石雕、羊皮紙與騎士手抄本裝飾，光從左上來 |
| `foes/loose-page-blank.webp` | 帳頁失名 | 1024×840 WebP，透明背景 | 93836 | `911e5097870282c26e69037ba43c9f161ee37f2fd90683535c137e8918cd0c71` | ImageGen、ImageMagick，歐洲中古失名者，帳頁失名、向左，石雕、羊皮紙與騎士手抄本裝飾，光從左上來 |
| `foes/loose-page-charge.webp` | 帳頁蓄力 | 1024×840 WebP，透明背景 | 80800 | `33417ff5c5837d7900c4cbf5ed383e2ef9726966f8040798fa3a01afbd0af6af` | ImageGen、ImageMagick，歐洲中古失名者，帳頁蓄力、向左，石雕、羊皮紙與騎士手抄本裝飾，光從左上來 |
| `foes/loose-page-restored.webp` | 帳頁復名 | 1024×840 WebP，透明背景 | 69130 | `a49e8f21bc05ed5ebaab50b1f870a7cf448696d0caa6856292967be57e3c5859` | ImageGen、ImageMagick，歐洲中古失名者，帳頁復名、向左，石雕、羊皮紙與騎士手抄本裝飾，光從左上來 |
| `battle/silent-granary.webp` | 無聲穀窖戰鬥背景 | 1600×900 WebP | 252430 | `ffb45d50d6b4aac6f91fe8baf895b094c8a58dbafbca5fd7ebf8210d121f759e` | ImageGen、ImageMagick，山腹石窖空了十六年，只有穀格一角留有幾粒麥子，兩座燭台、天秤、窗光與空石地 |
| `items/item-court-carrots.webp` | 學徒庭甜胡蘿蔔 | 512×512 WebP，透明背景 | 38654 | `80dceeecb0cd9c439518e579806485f5ffd7e38be526712172cc2fcad8d5df6c` | ImageGen、ImageMagick，中古歐洲寫實靜物，學徒庭甜胡蘿蔔，實物比例與手工材質、自然磨損、左上窗光與冷灰暗部，單件去背 |
| `items/item-oven-onion.webp` | 爐烤起司洋蔥 | 512×512 WebP，透明背景 | 39918 | `faf21d3a56f3bcb916e5fafc1010804497c85641ee73c5123f3d6ea7f924b5ee` | ImageGen、ImageMagick，中古歐洲寫實靜物，爐烤起司洋蔥，實物比例與手工材質、自然磨損、左上窗光與冷灰暗部，單件去背 |
| `items/item-plum-braid.webp` | 李子辮子酥 | 512×512 WebP，透明背景 | 31806 | `a09f127801507e7de4dfbc1b96a849de7d89815a1c9d50b03c593b054d7736dc` | ImageGen、ImageMagick，中古歐洲寫實靜物，李子辮子酥，實物比例與手工材質、自然磨損、左上窗光與冷灰暗部，單件去背 |
| `items/item-candle-swan.webp` | 白蠟天鵝 | 512×512 WebP，透明背景 | 26094 | `0c4696e0379da78d3fe6937d78c476154039c3d07444837ee7cd0b365a2e43fd` | ImageGen、ImageMagick，中古歐洲寫實靜物，白蠟天鵝，實物比例與手工材質、自然磨損、左上窗光與冷灰暗部，單件去背 |
| `items/item-oak-lectern.webp` | 橡木讀書架 | 512×512 WebP，透明背景 | 29606 | `fe8925e07eda4e03e6bf6e5326a398d588dd709341752dd699b840c3ef922f4d` | ImageGen、ImageMagick，中古歐洲寫實靜物，橡木讀書架，實物比例與手工材質、自然磨損、左上窗光與冷灰暗部，單件去背 |
| `items/item-gate-wax.webp` | 城門火漆印 | 512×512 WebP，透明背景 | 25730 | `f2fa509d4bd8375b4f23e1943d9701bef444a51b66a075d67b5575ac0c9ba186` | ImageGen、ImageMagick，中古歐洲寫實靜物，城門火漆印，實物比例與手工材質、自然磨損、左上窗光與冷灰暗部，單件去背 |
| `items/item-breakwater-blade.webp` | 防波堤長劍 | 512×512 WebP，透明背景 | 13348 | `900d525089433c2678330540649183d3eba6a304c100117dc45cf4b35adf3cd6` | ImageGen、ImageMagick，中古歐洲寫實靜物，防波堤長劍，實物比例與手工材質、自然磨損、左上窗光與冷灰暗部，單件去背 |
| `items/item-lobster-shield.webp` | 龍蝦盾 | 512×512 WebP，透明背景 | 31176 | `96e76df0d6a13c7044a42ce0121bdcae1cf152250a81164326307743e66b487e` | ImageGen、ImageMagick，中古歐洲寫實靜物，龍蝦盾，實物比例與手工材質、自然磨損、左上窗光與冷灰暗部，單件去背 |
| `items/item-tide-hourglass.webp` | 潮汐沙漏 | 512×512 WebP，透明背景 | 22234 | `9ff524a617f2b7f7420f7c584eec4e35920cffbc10508e72ab1a04c7a2143384` | ImageGen、ImageMagick，中古歐洲寫實靜物，潮汐沙漏，實物比例與手工材質、自然磨損、左上窗光與冷灰暗部，單件去背 |
| `items/item-sail-cape.webp` | 風帆披風 | 512×512 WebP，透明背景 | 33030 | `34f9c2045d37881a61a7d505bfa86e6fa3180a0cf6fd17f24c4860af83877f44` | ImageGen、ImageMagick，中古歐洲寫實靜物，風帆披風，實物比例與手工材質、自然磨損、左上窗光與冷灰暗部，單件去背 |
| `items/item-conch-bell.webp` | 海螺鈴 | 512×512 WebP，透明背景 | 25044 | `90b2125bda49ccd7f5cf0e4d48d88280b57b3873d7042851cc32789fdc7f636e` | ImageGen、ImageMagick，中古歐洲寫實靜物，海螺鈴，實物比例與手工材質、自然磨損、左上窗光與冷灰暗部，單件去背 |
| `map/player.webp` | 補頁人正面 | 512×768 WebP，透明背景 | 7156 | `9b9f1496cf3ff8c8ad9b6206ad0287c74190abf221872f406a5b766b16fc47fc` | ImageGen、ImageMagick，中古奇幻地圖立牌，黃褐兜帽遮臉，皮革行囊，懷抱旅人手札，正面，光從左上來，無地面影子 |
| `map/player-side.webp` | 補頁人右側面 | 512×768 WebP，透明背景 | 7410 | `8b3b3b436f74437eabce4ccd78047cf49b1e499096150fcde6f679989a3a220a` | ImageGen、ImageMagick，中古奇幻地圖立牌，黃褐兜帽遮臉，皮革行囊，懷抱旅人手札，右側面，光從左上來，無地面影子 |
| `map/player-back.webp` | 補頁人背面 | 512×768 WebP，透明背景 | 6802 | `5cea50fc35bab0155ad53c09bde9b7bce3e3c7db2db8f0c06f359010466f91ca` | ImageGen、ImageMagick，中古奇幻地圖立牌，黃褐兜帽遮臉，皮革行囊，懷抱旅人手札，背面，光從左上來，無地面影子 |
| `map/sylvie.webp` | 希爾薇正面 | 512×768 WebP，透明背景 | 10642 | `075839077716ca85c84a7ec19c462109a0497b1b4eae432525db8ceac95f94e5` | ImageGen、ImageMagick，中古奇幻地圖立牌，十八歲銀甲騎士，銀髮、舊紅緞帶與緋紅披風，雙手留給換裝，正面，光從左上來，無地面影子 |
| `map/sylvie-side.webp` | 希爾薇右側面 | 512×768 WebP，透明背景 | 10732 | `479c4abd1478c4c4cd597c1605ef5b7557b68f3f66ea5326682c9dbf5ef77185` | ImageGen、ImageMagick，中古奇幻地圖立牌，十八歲銀甲騎士，銀髮、舊紅緞帶與緋紅披風，雙手留給換裝，右側面，光從左上來，無地面影子 |
| `map/sylvie-back.webp` | 希爾薇背面 | 512×768 WebP，透明背景 | 9694 | `199408e61a986e34bb78eba4f7e054c6723e890541ce75768d62b0b185ebef3e` | ImageGen、ImageMagick，中古奇幻地圖立牌，十八歲銀甲騎士，銀髮、舊紅緞帶與緋紅披風，雙手留給換裝，背面，光從左上來，無地面影子 |
| `map/dragon.webp` | 幼龍正面 | 512×768 WebP，透明背景 | 4662 | `e9cab4e50dfdb0dbee8933c40903880a2225e314df14cb36bf9836e7cc43e01e` | ImageGen、ImageMagick，中古奇幻地圖立牌，銀白鱗片、金角、緋紅小披風，正面，光從左上來，無地面影子 |
| `map/dragon-side.webp` | 幼龍右側面 | 512×768 WebP，透明背景 | 5860 | `1e443856786d74c69487ad638374f9abd5247a2c8e6f8b06b1a674e76ad39bc2` | ImageGen、ImageMagick，中古奇幻地圖立牌，銀白鱗片、金角、緋紅小披風，右側面，光從左上來，無地面影子 |
| `map/dragon-back.webp` | 幼龍背面 | 512×768 WebP，透明背景 | 4480 | `b8f3d220c7b2f2faf2bbb1ac04e4bf2543bab4d55ca72e75b6f200d895bb68ff` | ImageGen、ImageMagick，中古奇幻地圖立牌，銀白鱗片、金角、緋紅小披風，背面，光從左上來，無地面影子 |
| `map/juvenile.webp` | 少年龍正面 | 512×768 WebP，透明背景 | 12298 | `65c398ba024ef739f1e0a537ea60ba2a68e963c055fbe1f9e622449916c902f8` | ImageGen、ImageMagick，中古奇幻地圖立牌，銀白長頸、收攏雙翼、緋紅領巾，正面，光從左上來，無地面影子 |
| `map/juvenile-side.webp` | 少年龍右側面 | 512×768 WebP，透明背景 | 19498 | `a32f4cbd7862cdbda61cede191b30e99ba4cc3dce6f4839f4bf818efe605c01f` | ImageGen、ImageMagick，中古奇幻地圖立牌，銀白長頸、收攏雙翼、緋紅領巾，右側面，光從左上來，無地面影子 |
| `map/juvenile-back.webp` | 少年龍背面 | 512×768 WebP，透明背景 | 11652 | `1b899be5b582989165615afb6fdb77fe6968a01c8679957fb145a6aa2868dffe` | ImageGen、ImageMagick，中古奇幻地圖立牌，銀白長頸、收攏雙翼、緋紅領巾，背面，光從左上來，無地面影子 |
