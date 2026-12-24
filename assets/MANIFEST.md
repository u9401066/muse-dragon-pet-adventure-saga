# 美術資產清單（MANIFEST）

依 SPEC §2.8 登記每個可上線資產。`assets/ref/` 為風格參考圖，不在此列。
圖檔必須以**原始二進位**進 repo（不可存成 base64 文字）；搬進 space 後以
位元組數與 SHA-256 核對，兩者相符才算完整。

| 檔案 | 用途 | 尺寸 / 格式 | 位元組 | SHA-256 | 來源與授權 |
|---|---|---|---|---|---|
| `items/item-star-berry.webp` | 星莓果：幼龍食物，餵食按鈕與背包圖示 | 512×512 WebP，透明背景 | 72374 | `3949a6fed33cfc83aff9e8939d0442ce16d9082d1ce16c94d11d443f2949f56c` | 本專案以 SVG 自繪；原始檔 `items/src/item-star-berry.svg`（供修改，不載入遊戲） |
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
| `items/item-mill-loaf.webp` | 石磨麥包 | 512×512 WebP，透明背景 | 36048 | `9ac4697e2680662bc0942310fc5e7a8148df5d9211e996d06c0beb97f71b07dd` | ImageGen、ImageMagick，以星莓為參考，石磨麥包單件圖示、深色細輪廓、左上高光、金色細節 |
| `items/item-ridge-pear.webp` | 山泉梨 | 512×512 WebP，透明背景 | 28470 | `a3c39c107fb9f99157fb474420ca50faeb72915c95ea361b2e6482fd44cf8964` | ImageGen、ImageMagick，以星莓為參考，山泉梨單件圖示、深色細輪廓、左上高光、金色細節 |
| `items/item-harbor-fish.webp` | 鹽烤銀魚 | 512×512 WebP，透明背景 | 28782 | `d130e4d2a434fa7f983bbdb0789ed9a78fbdb3b4560258d872f0227eea58c885` | ImageGen、ImageMagick，以星莓為參考，鹽烤銀魚單件圖示、深色細輪廓、左上高光、金色細節 |
| `items/item-grove-honey.webp` | 林間巢蜜 | 512×512 WebP，透明背景 | 38736 | `f1ab7cafb9a6b59b6e4dba2532a808ff86bb2147d5b50a16e784c231b9783276` | ImageGen、ImageMagick，以星莓為參考，林間巢蜜單件圖示、深色細輪廓、左上高光、金色細節 |
| `items/item-star-tart.webp` | 星莓小塔 | 512×512 WebP，透明背景 | 34680 | `e97e4b7ab9ac7429f0c53b01322114822e47b6d25410d505fc47b9c07fbb8fd4` | ImageGen、ImageMagick，以星莓為參考，星莓小塔單件圖示、深色細輪廓、左上高光、金色細節 |
| `items/item-wheat-nest.webp` | 麥稈軟窩 | 512×512 WebP，透明背景 | 55684 | `f7f68a2e194863d533fb90bf97e1e0708218667a546cfb415bb7cda6d801371b` | ImageGen、ImageMagick，麥稈編成圓窩，鋪羊毛氈，縫上紅布補丁，左上高光 |
| `items/item-mill-wheel.webp` | 掌心水車 | 512×512 WebP，透明背景 | 40906 | `b942357e247d714396eab319291317287f87882b445b08a3b1355487eb25cc4b` | ImageGen、ImageMagick，以星莓為參考，掌心水車單件圖示、深色細輪廓、左上高光、金色細節 |
| `items/item-tower-lamp.webp` | 長明提燈 | 512×512 WebP，透明背景 | 31408 | `e3d01f49a829602b3264620a2ffe78cb673c07a08d28ce8b32bf004806d838e1` | ImageGen、ImageMagick，以星莓為參考，長明提燈單件圖示、深色細輪廓、左上高光、金色細節 |
| `items/item-ridge-pine.webp` | 銀脊小松 | 512×512 WebP，透明背景 | 28856 | `37522675278bd604ab72f1adf3bc75728b55e464561720dc3ce19b9959563b60` | ImageGen、ImageMagick，以星莓為參考，銀脊小松單件圖示、深色細輪廓、左上高光、金色細節 |
| `items/item-wind-chime.webp` | 哨塔風鈴 | 512×512 WebP，透明背景 | 27602 | `a2305ff3e5184f71a7bc122872ef10221058638507794122aca4aec855cdc0d5` | ImageGen、ImageMagick，鍛鐵圓環、五根長短不同的銅管、一片藍玻璃，左上高光 |
| `items/item-red-sail.webp` | 歸港紅帆 | 512×512 WebP，透明背景 | 39608 | `c772b47f1057c98329daeabb16730307b088577ceddf28fa4acb3a87038ee8fa` | ImageGen、ImageMagick，以星莓為參考，歸港紅帆單件圖示、深色細輪廓、左上高光、金色細節 |
| `items/item-blue-quill.webp` | 藍羽墨筆 | 512×512 WebP，透明背景 | 29448 | `c56cc6fe07e6a4baa6c0f8e8a303207b8de0eb2be992546515861981b402882b` | ImageGen、ImageMagick，以星莓為參考，藍羽墨筆單件圖示、深色細輪廓、左上高光、金色細節 |
| `items/item-old-compass.webp` | 舊黃銅羅盤 | 512×512 WebP，透明背景 | 36110 | `c9489731b0ca4a75c2c527f0d0017dd41b48e2c0fea9a78997a2850d6d74445f` | ImageGen、ImageMagick，以星莓為參考，舊黃銅羅盤單件圖示、深色細輪廓、左上高光、金色細節 |
| `items/item-road-map.webp` | 驛路手圖 | 512×512 WebP，透明背景 | 31892 | `7122e15ac09eaff78ae1e861e52ccc7ec33bc2fdaad4f4d31cf2f3846d88f2a1` | ImageGen、ImageMagick，以星莓為參考，驛路手圖單件圖示、深色細輪廓、左上高光、金色細節 |
| `items/item-lookout-glass.webp` | 望海鏡 | 512×512 WebP，透明背景 | 28328 | `653871d247966b19833c478d32059a4dddd39b5852ed940e8defca600df2df18` | ImageGen、ImageMagick，以星莓為參考，望海鏡單件圖示、深色細輪廓、左上高光、金色細節 |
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
| `items/item-mill-blade.webp` | 石磨鎮長劍 | 512×512 WebP，透明背景 | 16244 | `4706cd765a029f6828c92b6d39b41cdf07a394f33ac6d05d85652fa2c53da7d5` | ImageGen、ImageMagick，歐洲中古奇幻道具，石磨鎮長劍單件圖示，深墨描線、左上高光與舊金細節 |
| `items/item-ridge-sword.webp` | 銀脊長劍 | 512×512 WebP，透明背景 | 21028 | `d9f77a33f1f6bae62083e8a214f51d30b20a47a05ad542aab6ac93b70098c3d8` | ImageGen、ImageMagick，歐洲中古奇幻道具，銀脊長劍單件圖示，深墨描線、左上高光與舊金細節 |
| `items/item-door-shield.webp` | 倉門盾 | 512×512 WebP，透明背景 | 26124 | `ed269f3066bb1d01c8d31ce03882079c2143a8335f4b86af5989a5606c106c72` | ImageGen、ImageMagick，歐洲中古奇幻道具，倉門盾單件圖示，深墨描線、左上高光與舊金細節 |
| `items/item-weir-shield.webp` | 水閘圓盾 | 512×512 WebP，透明背景 | 34314 | `ca8c2a0ec46a744597e93007b15f2ea84cfca0803ae86adb33c534777da8e13a` | ImageGen、ImageMagick，歐洲中古奇幻道具，水閘圓盾單件圖示，深墨描線、左上高光與舊金細節 |
| `items/item-wheat-knot.webp` | 麥稈結 | 512×512 WebP，透明背景 | 52934 | `f52821b27d4be258e02adb7a4a9d1e6d1bb70502bb3b1beb1de250ffaaac3005` | ImageGen、ImageMagick，歐洲中古奇幻道具，麥稈結單件圖示，深墨描線、左上高光與舊金細節 |
| `items/item-wool-cape.webp` | 羊毛小披風 | 512×512 WebP，透明背景 | 28348 | `feb40d6580e30116fbe832476f7f5502153b4f7b7dc260acd23c95dbfe63d048` | ImageGen、ImageMagick，歐洲中古奇幻道具，羊毛小披風單件圖示，深墨描線、左上高光與舊金細節 |
| `items/item-guard-scarf.webp` | 看守人的圍巾 | 512×512 WebP，透明背景 | 36600 | `04b0c1493843c35e6ce43f6d8f913b5c0d6a5da4477973b7eff69a308feb035d` | ImageGen、ImageMagick，歐洲中古奇幻道具，看守人的圍巾單件圖示，深墨描線、左上高光與舊金細節 |
| `items/item-sheep-bell.webp` | 羊鈴 | 512×512 WebP，透明背景 | 20046 | `e6f81ff066c9f6efba5f0b23a8218425280f46d4ac7ef446ffc4bd55e993ec3f` | ImageGen、ImageMagick，歐洲中古奇幻道具，羊鈴單件圖示，深墨描線、左上高光與舊金細節 |
| `items/item-ship-bell.webp` | 小船鐘 | 512×512 WebP，透明背景 | 19928 | `7b5a75aea50e918fc82e7cb80894f51257ccae7cfa0149e9416d5e6aa4c8e7c1` | ImageGen、ImageMagick，歐洲中古奇幻道具，小船鐘單件圖示，深墨描線、左上高光與舊金細節 |
| `items/item-proof-slip.webp` | 校對籤 | 512×512 WebP，透明背景 | 29972 | `1cd59da72aec3a49dc55c95de75b8575574b691733d1c7f75911959d7047c812` | ImageGen、ImageMagick，歐洲中古奇幻道具，校對籤單件圖示，深墨描線、左上高光與舊金細節 |
| `items/item-soup-jar.webp` | 熱湯罐 | 512×512 WebP，透明背景 | 30366 | `e068a5fa55ca324699d49dcabc8767ee6e4d9abce17a9822d7fe4868d8867f51` | ImageGen、ImageMagick，歐洲中古奇幻道具，熱湯罐單件圖示，深墨描線、左上高光與舊金細節 |
| `items/item-homing-stone.webp` | 歸途石 | 512×512 WebP，透明背景 | 23938 | `b69b1aa1d71eb3d07a7d4cb8b1ba150423210abba3d25cc22aaf3a0667ce961e` | ImageGen、ImageMagick，歐洲中古奇幻道具，歸途石單件圖示，深墨描線、左上高光與舊金細節 |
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
| `foes/fog-bell-blank.webp` | 霧鐘失名 | 1024×896 WebP，透明背景 | 122080 | `f3136ad0f765866b440838f8b052e4e794d526cf637b1e49d8c9f9feba734b19` | ImageGen、ImageMagick，中古奇幻圖鑑，霧鐘向左，斷木樑懸著長滿藤壺的銅鐘，鐘舌不見，背面淡成墨稿，左上光、手繪墨線 |
| `foes/fog-bell-charge.webp` | 霧鐘蓄力 | 1024×896 WebP，透明背景 | 161632 | `e0657454e9ba94e2676887f94b12b636964e35749e3ae78960fdcde18e7aa47b` | ImageGen、ImageMagick，中古奇幻圖鑑，霧鐘向左，鐘口向前盪出海霧，斷繩飛起，左上光、手繪墨線 |
| `foes/fog-bell-restored.webp` | 霧鐘復名 | 1024×896 WebP，透明背景 | 104584 | `637cafe55670ed570c18932bb2822891b27a2d21a6c5ae0f32568c202d0a55c9` | ImageGen、ImageMagick，中古奇幻圖鑑，霧鐘向左，青銅回暖，鐘舌垂直掛在正中，左上光、手繪墨線 |
| `foes/chest-mimic-blank.webp` | 寶箱怪失名 | 1024×1000 WebP，透明背景 | 128548 | `c425b3f69f307d92b2c433ccc82e01dbd7e3e0310143de7a3217d8657f80bd55` | ImageGen、ImageMagick，中古奇幻圖鑑，寶箱怪向左，鐵箍木箱半張，木齒間垂下紅襯布，箱側淡成墨稿，左上光、手繪墨線 |
| `foes/chest-mimic-charge.webp` | 寶箱怪蓄力 | 1024×1000 WebP，透明背景 | 158060 | `07bcf06d80df3c14bc14c7ebc2dba8cea6a705f111852f5caecdc55d9b006185` | ImageGen、ImageMagick，中古奇幻圖鑑，寶箱怪向左，箱蓋大張，鐵爪前撲，襯布翻飛，左上光、手繪墨線 |
| `foes/chest-mimic-restored.webp` | 寶箱怪復名 | 1024×1000 WebP，透明背景 | 128118 | `68a1f0008b9eb83755a755cc8a3ec0dfe1edd15850b9454133b6c12e46707ccd` | ImageGen、ImageMagick，中古奇幻圖鑑，寶箱怪向左，木箱闔好，黃銅鎖孔插著一把鑰匙，左上光、手繪墨線 |
| `foes/old-treant-blank.webp` | 老樹人失名 | 1024×1024 WebP，透明背景 | 169036 | `9b7c4dff61a0f788af57669d8be0b96501348338e3ca340d2b20948c94b082e0` | ImageGen、ImageMagick，中古奇幻圖鑑，老樹人向左，老橡樹鬍鬚覆苔，背後樹皮淡成墨稿，左上光、手繪墨線 |
| `foes/old-treant-charge.webp` | 老樹人蓄力 | 1024×1024 WebP，透明背景 | 200208 | `6ef6fa4b5bd0b58235269fd73776642d09699dab270d3d4e7ba9c1ab8b73e48f` | ImageGen、ImageMagick，中古奇幻圖鑑，老樹人向左，雙臂高舉，一側樹根拔地，左上光、手繪墨線 |
| `foes/old-treant-restored.webp` | 老樹人復名 | 1024×1024 WebP，透明背景 | 246722 | `565ebde1fbefcd67d14a6782e79bb64778c8df6410a5ee1bfc0c31af51228d89` | ImageGen、ImageMagick，中古奇幻圖鑑，老樹人向左，枝頭冒出新綠，手指托住鳥巢，左上光、手繪墨線 |
| `foes/prow-siren-blank.webp` | 船首塞壬像失名 | 1024×970 WebP，透明背景 | 119722 | `5d755d27a8d9dabad5806492aabbc9ed45488725a355afd331a2afc0b642d6ef` | ImageGen、ImageMagick，中古奇幻圖鑑，船首塞壬像向左，木翼與斷船板淡成墨稿，穿海綠長袍的木雕低頭伸手，左上光、手繪墨線 |
| `foes/prow-siren-charge.webp` | 船首塞壬像蓄力 | 1024×970 WebP，透明背景 | 158668 | `00ac83d351dc4b532808a2bebd65256f7ae741ac76e00b6d28b801cc406e8d82` | ImageGen、ImageMagick，中古奇幻圖鑑，船首塞壬像向左，仰頭唱歌，掌上捲起海霧，左上光、手繪墨線 |
| `foes/prow-siren-restored.webp` | 船首塞壬像復名 | 1024×970 WebP，透明背景 | 120222 | `3c2299b301f25c8a95e81bdb72ccf20dc3d2b69dc63af2aa2b1283f6842479d6` | ImageGen、ImageMagick，中古奇幻圖鑑，船首塞壬像向左，木翼漆色恢復，扶住船首閉眼微笑，左上光、手繪墨線 |
| `foes/hollow-armor-blank.webp` | 空盔甲失名 | 1024×1024 WebP，透明背景 | 99816 | `db91fcdd30ba9429ab053e62ee10abe49fc118bd9a22096323266e8b9a783ba5` | ImageGen、ImageMagick，中古奇幻圖鑑，空盔甲向左，頭盔浮在護頸上方，雙手拄劍，紅披風一側淡成墨稿，左上光、手繪墨線 |
| `foes/hollow-armor-charge.webp` | 空盔甲蓄力 | 1024×1024 WebP，透明背景 | 136748 | `027ff6d6e9d18d3887afddfd5bb2f6f5403e2dc8cbd91b1a2a9a455d681065a5` | ImageGen、ImageMagick，中古奇幻圖鑑，空盔甲向左，弓步向前，雙手舉劍過頂，左上光、手繪墨線 |
| `foes/hollow-armor-restored.webp` | 空盔甲復名 | 1024×1024 WebP，透明背景 | 96240 | `58c4f5ed1526a49b3ee155ddaad7a97ce7e45464d97f02648496d4826c84fd7a` | ImageGen、ImageMagick，中古奇幻圖鑑，空盔甲向左，單膝跪地，雙手將劍橫放在膝上，左上光、手繪墨線 |
| `foes/ink-wraith-blank.webp` | 墨漬鬼影失名 | 1024×945 WebP，透明背景 | 132006 | `cb60ad44cae3847ea21519dd5814d739c63af86cc619fbcd0c14ab6c120454af` | ImageGen、ImageMagick，中古奇幻圖鑑，墨漬鬼影向左，白羽筆別在兜帽，墨影從羊皮紙伸出手，左上光、手繪墨線 |
| `foes/ink-wraith-charge.webp` | 墨漬鬼影蓄力 | 1024×945 WebP，透明背景 | 153638 | `5be3ea318e70daba933e13007baafd79c038bb0882b15867f1576c4dbe71cc27` | ImageGen、ImageMagick，中古奇幻圖鑑，墨漬鬼影向左，衣袖化成墨潮，捲起羽筆，左上光、手繪墨線 |
| `foes/ink-wraith-restored.webp` | 墨漬鬼影復名 | 1024×945 WebP，透明背景 | 131250 | `713499cf942118c003cdbbbb32360c17849f18ca7ad4d0954448307dd42e1a00` | ImageGen、ImageMagick，中古奇幻圖鑑，墨漬鬼影向左，還原成羊皮紙手抄本單頁，金箔小鳥和藤蔓取代文字，左上光、手繪墨線 |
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
| `map/npc-thomas.webp` | 湯瑪地圖立牌 | 512×768 WebP，透明背景 | 8980 | `568a11e99bc018cf59658fbf130f3a36a3f4951869c6ecfb1469a1ccb7cf9e0b` | ImageGen、ImageMagick，中古歐洲奇幻，七十歲守倉人，白鬍子，舊皮圍裙，捧著墨桶，正面站姿，依立繪配色，左上光，無地面陰影 |
| `map/npc-rose.webp` | 蘿絲地圖立牌 | 512×768 WebP，透明背景 | 9128 | `f37c325a8c4927a0f8d03da133c6f3b6e25a0fee13961b748c088a61063b6372` | ImageGen、ImageMagick，中古歐洲奇幻，栗紅辮子、白頭巾、綠長裙、沾滿麵粉的圍裙和麥穗，正面站姿，依立繪配色，左上光，無地面陰影 |
| `map/npc-glenn.webp` | 葛蘭地圖立牌 | 512×768 WebP，透明背景 | 10318 | `be5281299647e2f4847ae07068c72308e4c89aba3b7ebe665b726e1815b6d7f1` | ImageGen、ImageMagick，中古歐洲奇幻，寬肩司庫，深藍斗篷、金扣、鑰匙串與湯碗，正面站姿，依立繪配色，左上光，無地面陰影 |
| `map/npc-bart.webp` | 巴特地圖立牌 | 512×768 WebP，透明背景 | 10062 | `74b42a20a07c1855bd48ddadac1151c15b974812a48c9417dcb26ee8047ffd62` | ImageGen、ImageMagick，中古歐洲奇幻，白鬍老廚子，磚紅捲袖、補丁圍裙與大木勺，正面站姿，依立繪配色，左上光，無地面陰影 |
| `map/npc-mira.webp` | 米菈地圖立牌 | 512×768 WebP，透明背景 | 7360 | `ba6a3ee37f679d3993a7e4f53d0b5d4e094d83a7bfcf5f2a56b8c73b6c72d753` | ImageGen、ImageMagick，中古歐洲奇幻，十歲短髮女孩，磚紅斗篷、深藍上衣與黃銅礦燈，正面站姿，依立繪配色，左上光，無地面陰影 |
| `map/npc-bram.webp` | 小布地圖立牌 | 512×768 WebP，透明背景 | 7670 | `141a0550e9b331cceb0801ec305c9cb60e12f278d009f6d7a35fdccd85684675` | ImageGen、ImageMagick，中古歐洲奇幻，石磨鎮八歲男孩，過大軟帽、缺一顆門牙、補丁短斗篷與皮靴，依小布立繪，左上光，無地面陰影 |
| `map/npc-finn.webp` | 芬恩地圖立牌 | 512×768 WebP，透明背景 | 13082 | `6c066bc3438e123b61a1047aae1fece97f52b1e67639df81b37fec57d4ab2129` | ImageGen、ImageMagick，中古歐洲奇幻，海民商人，頭巾、金耳環與比肩膀寬的木背架，正面站姿，依立繪配色，左上光，無地面陰影 |
| `map/npc-clerk.webp` | 燭匠地圖立牌 | 512×768 WebP，透明背景 | 9742 | `297d877567f019a314ccf1415b409200725d12d843ed1bcc0fbad0b78ea7cf75` | ImageGen、ImageMagick，中古歐洲奇幻，燭火商鋪店主，苔綠衣、沾蠟的圍裙、腰掛蠟燭與銅燭台，正面站姿，依立繪配色，左上光，無地面陰影 |
| `map/house-b.webp` | 石磨鎮民宅乙 | 576×640 WebP，透明背景 | 83022 | `ebb725f04cbe6d62ab2aa105776c269817aeac3351e781df0abbfd6533a504cc` | ImageGen、ImageMagick，中古歐洲奇幻，藍灰石板屋頂、苔綠窗板與紫花，正面微俯、左上光、深褐粗輪廓，無地面陰影 |
| `map/house-c.webp` | 石磨鎮民宅丙 | 576×640 WebP，透明背景 | 83978 | `0235ad82c3acd07cef5075f9d44d63e0743b5953a59564b9965683ff04a6aafb` | ImageGen、ImageMagick，中古歐洲奇幻，金黃茅草屋頂、紅窗板與閣樓，正面微俯、左上光、深褐粗輪廓，無地面陰影 |
| `map/inn.webp` | 岔路旅店 | 576×696 WebP，透明背景 | 84252 | `55f6d616cafa41b887b1d9d5c16b05aebec05e521e99483b2d50d2f7b1e75762` | ImageGen、ImageMagick，中古歐洲奇幻，雙層紅瓦旅店，木杯招牌與暖窗，正面微俯、左上光、深褐粗輪廓，無地面陰影 |
| `map/smithy.webp` | 鐵匠鋪 | 576×698 WebP，透明背景 | 72248 | `4a679efa2b555dfc1c38fa98eae1045e2187dcf9b0cbff0e5043a78da8d43a62` | ImageGen、ImageMagick，中古歐洲奇幻，灰瓦石煙囪、馬蹄鐵、鐵砧與爐火，正面微俯、左上光、深褐粗輪廓，無地面陰影 |
| `map/mill.webp` | 水磨坊 | 768×648 WebP，透明背景 | 114722 | `82090953798405199330cd91cadcda5db05b5c918c79b8ca4d76134a599e45cd` | ImageGen、ImageMagick，中古歐洲奇幻，紅瓦木桁架磨坊、圓磨盤、吊索與大型木水車，正面微俯、左上光、深褐粗輪廓，無地面陰影 |
| `map/granary.webp` | 石磨鎮糧倉 | 1152×544 WebP，透明背景 | 125136 | `652858c11ddc5bfa86b02e1287735994dace8fda5bfba2af42b428a145a05110` | ImageGen、ImageMagick，中古歐洲奇幻，陶瓦屋頂、鐵門釘與空白石灰牆，牆面預留文字位置，正面微俯、左上光、深褐粗輪廓，無地面陰影 |
| `map/ground-dirt.webp` | 泥路材質 | 512×512 WebP | 182030 | `7185adde542ded5aa53c1167600002919df955b48869e1681dac0602eb9b5bfb` | ImageGen、ImageMagick，Node.js，俯視四公尺見方低對比手繪，淡赭色乾土、細沙與稀疏碎石，雙軸最小色差接縫與餘弦混合，四邊逐像素對齊，無損 WebP |
| `map/ground-snow.webp` | 雪地材質 | 512×512 WebP | 103138 | `050b89f898477be22edce346a4f1e5627ef41c349ff94aa3f03b3154be7b7e40` | ImageGen、ImageMagick，Node.js，俯視四公尺見方低對比手繪，細緻雪紋與冰藍陰影，雙軸最小色差接縫與餘弦混合，四邊逐像素對齊，無損 WebP |
| `map/ground-cobble.webp` | 卵石路材質 | 512×512 WebP | 189012 | `3769afd134af8b4550bf8c79e1a80b47dcf3002f5f77cc337d81cc17f10f1ce8` | ImageGen、ImageMagick，Node.js，俯視四公尺見方低對比手繪，橢圓石子鋪路，灰褐泥縫，雙軸最小色差接縫與餘弦混合，四邊逐像素對齊，無損 WebP |
| `map/ground-stone.webp` | 石板地材質 | 512×512 WebP | 168286 | `a992287aeda057c1eff8fe66682da5c91a6f77d698bebea24a9df11f5a64141b` | ImageGen、ImageMagick，Node.js，俯視四公尺見方低對比手繪，灰米色石板、錯開接縫，磨舊的邊角，四邊逐像素對齊，無損 WebP |
| `map/ground-plank.webp` | 木地板材質 | 512×512 WebP | 161928 | `b14f59b6293b36fec3565274ad4f750f649b71c889cb749d3afee14438d29e28` | ImageGen、ImageMagick，Node.js，俯視四公尺見方低對比手繪，橫鋪橡木地板，暖棕木紋與樹節，雙軸最小色差接縫與餘弦混合，四邊逐像素對齊，無損 WebP |
| `map/tree-oak-1.webp` | 夏綠橡樹甲 | 388×548 WebP，透明背景 | 36654 | `ad75c1ca0a6ad969f16ff97e8c83dbf2f02cb2de4c260210ca5703093afa55ee` | ImageGen、ImageMagick，中古歐洲奇幻，挺立老橡樹與層疊嫩綠樹冠，大色塊明暗、深色輪廓，光從左上來，無地面投影 |
| `map/tree-oak-2.webp` | 夏綠橡樹乙 | 524×460 WebP，透明背景 | 40076 | `e7f4be355929e3a77ef0f5d169220447c73e21282764ef0e7d950618432db7a5` | ImageGen、ImageMagick，中古歐洲奇幻，古橡樹雙幹向外分岔，明亮寬冠，大色塊明暗、深色輪廓，光從左上來，無地面投影 |
| `map/tree-oak-3.webp` | 夏綠橡樹丙 | 652×432 WebP，透明背景 | 33602 | `67fb915939021cd6c683ceb89579092eb5055387853a5ecefa11d8498129d454` | ImageGen、ImageMagick，中古歐洲奇幻，迎風曲幹橡樹，深綠樹冠向右舒展，大色塊明暗、深色輪廓，光從左上來，無地面投影 |
| `map/tree-pine.webp` | 松樹 | 408×568 WebP，透明背景 | 29666 | `bfe6ad2809dc1f6ef169cdfc1157693b3442d7e1ed782fd9ec04e91284b6d61b` | ImageGen、ImageMagick，中古歐洲奇幻，森林綠松樹，錐形樹冠與層疊枝葉，大色塊明暗、深色輪廓，光從左上來，無地面投影 |
| `map/tree-birch.webp` | 白樺 | 380×556 WebP，透明背景 | 42900 | `739e23fa5e85492d5f40f357dcee040260a63799e0747b6fc8083b9283213c1c` | ImageGen、ImageMagick，中古歐洲奇幻，白色斑紋樹幹，嫩綠樹葉下垂，大色塊明暗、深色輪廓，光從左上來，無地面投影 |
| `map/bush.webp` | 灌木 | 208×172 WebP，透明背景 | 9874 | `b6d7995bf269b7c7c5c9c79f8f4890e377983325ac981d3d4e9c331900ce4dc8` | ImageGen、ImageMagick，中古歐洲奇幻，夏綠野薔薇灌木與紅色果實，大色塊明暗、深色輪廓，光從左上來，無地面投影 |
| `map/rock-a.webp` | 岩石甲 | 276×208 WebP，透明背景 | 9884 | `c1c8bf429eb42a956e7e7acab4cabdf1c52d520069aa3bf26e1aa1860356b426` | ImageGen、ImageMagick，中古歐洲奇幻，粗圓岩石，邊緣覆苔，大色塊明暗、深色輪廓，光從左上來，無地面投影 |
| `map/rock-b.webp` | 岩石乙 | 280×232 WebP，透明背景 | 9676 | `91496e6aab09cfa5e2d0b76975e12bbb4a3629ede8ea594cf3ee18ce3efbba41` | ImageGen、ImageMagick，中古歐洲奇幻，稜角岩塊與一線白色石英，大色塊明暗、深色輪廓，光從左上來，無地面投影 |
| `map/cliff.webp` | 山壁 | 316×268 WebP，透明背景 | 15584 | `3253ee3287011b7f7a98d10e3e7e9f11fbdda73c0bef8e758e55264267e647b6` | ImageGen、ImageMagick，中古歐洲奇幻，直立陡峭灰色岩層，崖頂草皮，大色塊明暗、深色輪廓，光從左上來，無地面投影 |
| `map/prop-barrel.webp` | 木桶 | 128×176 WebP，透明背景 | 9422 | `4c5dc59afb3afee1355e6ea0792573abcb8eecd1f9e391e1b962169c66ff6efe` | ImageGen、ImageMagick，中古歐洲村鎮地圖物件，正面略俯視、左上光、無地面投影，三道鐵箍、木塞與橡木桶板 |
| `map/prop-crate.webp` | 木箱 | 168×192 WebP，透明背景 | 12404 | `25e82e97b62771c7d5845c59b89a41aebf51dbddace97efcbd1dcc177147d658` | ImageGen、ImageMagick，中古歐洲村鎮地圖物件，正面略俯視、左上光、無地面投影，交叉木撐、鐵護角 |
| `map/prop-cart.webp` | 糧車 | 320×272 WebP，透明背景 | 25722 | `b3b03c5fc5a4d3218b2a7bb27bc76fc750a967be607d7d1bcbd7c1cd55c14fc4` | ImageGen、ImageMagick，中古歐洲村鎮地圖物件，正面略俯視、左上光、無地面投影，兩輪木車、鐵箍輪輻與兩袋麥子 |
| `map/prop-haystack.webp` | 乾草堆 | 240×256 WebP，透明背景 | 21250 | `c77b07339b69009117583bfe2fe60fb123d20263f8ba5ae0429e357c7b928be9` | ImageGen、ImageMagick，中古歐洲村鎮地圖物件，正面略俯視、左上光、無地面投影，繩綁木樁與金黃色乾草 |
| `map/prop-signpost.webp` | 木路標 | 240×240 WebP，透明背景 | 9480 | `27f1bef8616d4a9b3d80a0200df5fffe68025248abfdd0f7bf94bd8104334979` | ImageGen、ImageMagick，中古歐洲村鎮地圖物件，正面略俯視、左上光、無地面投影，向左的留白箭頭木牌與鐵箍木柱 |
| `map/prop-noticeboard.webp` | 告示板 | 264×248 WebP，透明背景 | 19252 | `09155323754d475d244a68d08ee483643405d1bc09692de0e8bf969579123a30` | ImageGen、ImageMagick，中古歐洲村鎮地圖物件，正面略俯視、左上光、無地面投影，陶瓦小簷、三份留白羊皮紙、緋紅蠟印 |
| `map/prop-brazier.webp` | 火盆 | 144×216 WebP，透明背景 | 11156 | `402a37d5ce09b0f038cb01e3d6c0c736bf3b625821279a757a83aef61f5b4da6` | ImageGen、ImageMagick，中古歐洲村鎮地圖物件，正面略俯視、左上光、無地面投影，鍛鐵架、炭火與橘黃火舌 |
| `map/prop-gravestone.webp` | 墓碑 | 136×168 WebP，透明背景 | 7764 | `0d529e5a9e44ef40bdf318ff8073950daec02a56621bd77e5a964306dc16180b` | ImageGen、ImageMagick，中古歐洲村鎮地圖物件，正面略俯視、左上光、無地面投影，圓拱砂岩碑、淺雕麥穗與青苔 |
| `map/prop-fence.webp` | 木柵欄 | 400×180 WebP，透明背景 | 23830 | `a1e2f72c75c0e6d2ade62c8fbba5a92b52f0f88709ed24232abf4e6e105a6a2b` | ImageGen、ImageMagick，中古歐洲村鎮地圖物件，正面略俯視、左上光、無地面投影，四根木柱與兩根橫木、鍛鐵釘 |
| `map/prop-stall.webp` | 市集攤位 | 388×320 WebP，透明背景 | 37402 | `818ec56f5a53d84925e3ac3cd55315eccc29cb6ebdce0735a9d96cfe31abe075` | ImageGen、ImageMagick，中古歐洲村鎮地圖物件，正面略俯視、左上光、無地面投影，緋紅米白條紋棚布、木台、蘋果、梨與麵包 |
| `map/prop-lamp.webp` | 街燈 | 112×336 WebP，透明背景 | 26368 | `1d71744794cfb8a3d57ee94dfde528c9152be22165cf8c2f201d92336ae1acaf` | ImageGen、ImageMagick，中古歐洲村鎮地圖物件，正面略俯視、左上光、無地面投影，石座、木柱、尖頂銅燈，燈芯未點亮 |
| `map/prop-lamp-lit.webp` | 街燈點亮 | 112×336 WebP，透明背景 | 26990 | `14732c14f45bfaf8b09038a732ad2effd4be3463d3809913affa616c9cb3b49d` | ImageGen、ImageMagick，中古歐洲村鎮地圖物件，正面略俯視、左上光、無地面投影，石座、木柱、尖頂銅燈，玻璃內的燭光 |
| `map/prop-chest.webp` | 木寶箱 | 208×216 WebP，透明背景 | 45120 | `d0bd5c2c840da36abb9fade94a480746ffa0612c16c165cd61eaadcdf9f3a883` | ImageGen、ImageMagick，中古歐洲村鎮地圖物件，正面略俯視、左上光、無地面投影，胡桃木箱、弧形箱蓋、鐵箍與黃銅鎖孔 |
| `map/prop-chest-open.webp` | 木寶箱開啟 | 208×216 WebP，透明背景 | 52120 | `0f242afde33f01bbd143dc26cf6d1a97f377e55aa06633fbe18a1a701b41e01f` | ImageGen、ImageMagick，中古歐洲村鎮地圖物件，正面略俯視、左上光、無地面投影，胡桃木箱、弧形箱蓋向上掀起、內裡空蕩、鐵箍與黃銅鎖孔 |
| `map/in-hearth.webp` | 石砌壁爐 | 356×440 WebP，透明背景 | 53288 | `793fc5cae249fe2317bca53dc1d6e14f92eeb02c5ea9d4951ca916e5421ae36c` | ImageGen、ImageMagick，中古奇幻室內立牌，明火、懸在爐心的黑鐵燉鍋與銅壺，正面略俯視、左上光、無地面陰影 |
| `map/in-bookshelf.webp` | 橡木書架 | 188×344 WebP，透明背景 | 23770 | `24c53a8dfd2106fc800d29302781bd6e35f545830e1d61b469590694ed69029b` | ImageGen、ImageMagick，中古奇幻室內立牌，四層精裝書、紅繩卷軸與百合木雕，正面略俯視、左上光、無地面陰影 |
| `map/in-desk.webp` | 書桌 | 192×188 WebP，透明背景 | 12250 | `bb47dfdd39ce017187d1ba3ebf1e67d9f4e118f29ee9a22078a54d5aaae82019` | ImageGen、ImageMagick，中古奇幻室內立牌，攤開的帳冊、紅書籤、墨水壺、鵝毛筆與兩截殘燭，正面略俯視、左上光、無地面陰影 |
| `map/in-bed.webp` | 拼布床鋪 | 160×304 WebP，透明背景 | 18108 | `f5c1e9a5bd6bf5d52b808bf2423e1d7f960e24fee0174a387c29582b1f29b37a` | ImageGen、ImageMagick，中古奇幻室內立牌，奶白枕頭與紅金藍綠舊布被，長向朝下，正面略俯視、左上光、無地面陰影 |
| `map/in-table.webp` | 矮桌和凳子 | 364×232 WebP，透明背景 | 30258 | `ec70f0a66fbaa54f6628f5991719faefa267dd2bc5e822341ff5c1cc5d26f4d9` | ImageGen、ImageMagick，中古奇幻室內立牌，長桌下收著矮凳，燭淚從桌角垂到桌腳，正面略俯視、左上光、無地面陰影 |
| `map/in-ladder.webp` | 閣樓木梯 | 168×440 WebP，透明背景 | 24600 | `ea4dc086b5cc29d48d585657116d3da9f8ae56f320e26e6f07c79c8e6310d069` | ImageGen、ImageMagick，中古奇幻室內立牌，麻繩綁住兩端的九級木梯，踏板間鏤空，正面略俯視、左上光、無地面陰影 |
| `map/in-sacks.webp` | 麥袋與空麻袋 | 324×236 WebP，透明背景 | 28124 | `a228d493b46ca8338ab0c7cd99944108da29ee0b23cc32e96e84568fb40068af` | ImageGen、ImageMagick，中古奇幻室內立牌，兩個草繩結與折好的空麻袋，布上織著雙紅條，正面略俯視、左上光、無地面陰影 |
| `map/in-door.webp` | 石拱木門 | 232×328 WebP，透明背景 | 29040 | `a00a487568f8ed60f829fbaae6733f496a51b8d8d171b1af7c702f99b85f1ced` | ImageGen、ImageMagick，中古奇幻室內立牌，圓拱石框、直木板、兩道鍛鐵鉸鏈與圓門環，正面略俯視、左上光、無地面陰影 |
| `map/prop-bin.webp` | 穀窖的空倉格 | 576×516 WebP，透明背景 | 73748 | `ff78fa575f12c5c7247e935f6e6674768cce3803fab96723327e459da9a0a2b5` | ImageGen、ImageMagick，小地圖戶外立牌，略俯視、左上光、無地面投影，圓木空倉與石檻，正中有鐵環活板 |
| `map/prop-stone-wall.webp` | 兩兄弟的石牆 | 384×152 WebP，透明背景 | 20306 | `7204e0f14536c52e86ba4d27159dc49b54f451ef27c3df952f5c500d9ff8908a` | ImageGen、ImageMagick，小地圖戶外立牌，略俯視、左上光、無地面投影，交錯乾砌的石塊，頂端用扁石壓平 |
| `map/prop-dead-tree.webp` | 雷劈過的枯樹 | 344×392 WebP，透明背景 | 26852 | `da0fa87701eedd1f9d857aa30fc2cb9f04574002b2398dee9eb1dca3213df810` | ImageGen、ImageMagick，小地圖戶外立牌，略俯視、左上光、無地面投影，灰白枯枝、斷木和貫穿樹皮的焦痕 |
| `map/prop-boat-hull.webp` | 架在岸上的小船 | 480×420 WebP，透明背景 | 35152 | `45b82e7e5a81db233b522e8a8f3dbca08359b368b25b6236c9f632e6fc5ff176` | ImageGen、ImageMagick，小地圖戶外立牌，略俯視、左上光、無地面投影，木墩托起船底，船舷漆成海藍色，短桅桿還沒掛上帆 |
| `map/prop-net.webp` | 港口的漁網 | 344×308 WebP，透明背景 | 35348 | `4fb9a827a7b059314cf72f7d2ec84ce4c34b92efcf2234678bb986dcfce1e084` | ImageGen、ImageMagick，小地圖戶外立牌，略俯視、左上光、無地面投影，紅藍線補過的漁網，三顆浮子與小木牌 |
| `map/prop-fishrack.webp` | 曬魚架 | 360×284 WebP，透明背景 | 24416 | `4c3379bcae2583366d221e5737a2e24a54152ade137d2cb50aa9d07e20fafb58` | ImageGen、ImageMagick，小地圖戶外立牌，略俯視、左上光、無地面投影，一排銀魚中間留出少了一條魚的空位 |
| `map/prop-anchor.webp` | 舊船錨 | 188×232 WebP，透明背景 | 9200 | `e0724979420ff2dcebabb305157340dd148de5c10af080d497843c2779d99184` | ImageGen、ImageMagick，小地圖戶外立牌，略俯視、左上光、無地面投影，斑駁鐵錨、橫木和勾住錨尖的一截海草 |
| `map/in-shelf-jars.webp` | 陶罐架 | 188×248 WebP，透明背景 | 14982 | `90b63787da29a19887c674eb348de1cb3f0ac1e9bb5daa087ecea40b62e05d59` | ImageGen、ImageMagick，小地圖室內立牌，略俯視、左上光、無地面投影，三層木架上的彩釉陶器 |
| `map/in-table-bread.webp` | 擺著麥餅的矮桌 | 364×232 WebP，透明背景 | 18742 | `3a3c866aa54d05097cad2306fe5016032b1a401e317fed6fb00da9402bcceaf5` | ImageGen、ImageMagick，小地圖室內立牌，略俯視、左上光、無地面投影，左側點燭，五塊留著拇指印的麥餅與藍陶壺 |
| `map/in-candles.webp` | 三叉燭臺 | 136×276 WebP，透明背景 | 7008 | `f21256baab69c7790981ac25bc74ccd8c8dad8c43077cf2d87b73de938c4a3c6` | ImageGen、ImageMagick，小地圖室內立牌，略俯視、左上光、無地面投影，鍛鐵架上三支淌著燭淚的蠟燭 |
| `map/in-tally.webp` | 刻著記號的石板 | 176×236 WebP，透明背景 | 16408 | `2a552ebef826038828c31a513624882c4a3c1cac083890546885a126edc3da47` | ImageGen、ImageMagick，小地圖室內立牌，略俯視、左上光、無地面投影，石面上只刻劃計數記號，無文字 |
| `map/in-spindle.webp` | 蘿絲的紡車 | 188×196 WebP，透明背景 | 11070 | `9b75660d29243a27e53cdf038cbb6488c4a31d44152acd23b02e395abba1567c` | ImageGen、ImageMagick，小地圖室內立牌，略俯視、左上光、無地面投影，木輪與纏著羊毛線的紡錘 |
| `map/in-brushes.webp` | 牆邊的一罐刷子 | 116×140 WebP，透明背景 | 5006 | `a0dc8884a210936c06d3d0701c47f56f62a2b8eee538cf07f6d535bd5dc791b8` | ImageGen、ImageMagick，小地圖室內立牌，略俯視、左上光、無地面投影，有磨損痕跡的寬頭木刷與鐵箍木罐 |
| `map/in-measure-box.webp` | 量麥的方斗 | 128×132 WebP，透明背景 | 6358 | `24460a6818af6e953b516204f7e4143532a9047e6e7e1b4b8cf4582f148e7b7c` | ImageGen、ImageMagick，小地圖室內立牌，略俯視、左上光、無地面投影，裝滿麥粒的木斗，斗口光亮，兩道鐵箍固定 |
