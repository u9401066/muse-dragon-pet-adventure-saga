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
| `foes/stone-ox-blank.webp` | 石磨鎮戰鬥對手 | 1024x856 WebP | 165084 | `13f8d1bc48a26befbccb193c150658b5e0c2459b0578e25a9a74c6fd9b9d0ca7` | ImageGen、ImageMagick，石牛失名與復名、門獅與紙鳶，石雕與舊紙墨線交錯、透明背景 |
| `foes/stone-ox-restored.webp` | 石磨鎮戰鬥對手 | 1024x847 WebP | 129580 | `bad4ce3166947612967f3589ace73c9c5593fea28cd130b7deb097244fae4b8e` | ImageGen、ImageMagick，石牛失名與復名、門獅與紙鳶，石雕與舊紙墨線交錯、透明背景 |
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
| `battle/actors/dragon-idle.webp` | 幼龍等身站姿（暫用） | 1200×1024 WebP，透明背景 | 81724 | `0001aba40a7e901ecd50ab0664d9c1c70d6a83d3f32eda2f87260cf1a0115b36` | 由 `ref/sylvie-dragon-scale.webp` 裁切去背，等 Codex A 組交件後替換 |
| `battle/actors/sylvie-idle.webp` | 希爾薇拔劍待機 | 1200×1024 WebP，透明背景 | 143306 | `7968e46c604b75be653298de55cb29d24edd848942fa75b77b4725420ecf93d9` | Codex 產圖，腳底中心 (480, 992) |
| `battle/actors/juvenile-idle.webp` | 少年龍等身站姿（暫用） | 1200×1024 WebP，透明背景 | 110998 | `246c750e34993924e1ef71b3f45a37fcb46f30106fa7646d5460afc82d9c61c1` | 由 `ref/sylvie-dragon-scale.webp` 裁切去背；1 公尺＝560 px，腳底中心 (480, 992) |
| `items/item-mill-loaf.webp` | 石磨麥包 | 512×512 WebP，透明背景 | 36048 | `9ac4697e2680662bc0942310fc5e7a8148df5d9211e996d06c0beb97f71b07dd` | ImageGen、ImageMagick，以星莓為參考，石磨麥包單件圖示、深色細輪廓、左上高光、金色細節 |
| `items/item-ridge-pear.webp` | 山泉梨 | 512×512 WebP，透明背景 | 28470 | `a3c39c107fb9f99157fb474420ca50faeb72915c95ea361b2e6482fd44cf8964` | ImageGen、ImageMagick，以星莓為參考，山泉梨單件圖示、深色細輪廓、左上高光、金色細節 |
| `items/item-harbor-fish.webp` | 鹽烤銀魚 | 512×512 WebP，透明背景 | 28782 | `d130e4d2a434fa7f983bbdb0789ed9a78fbdb3b4560258d872f0227eea58c885` | ImageGen、ImageMagick，以星莓為參考，鹽烤銀魚單件圖示、深色細輪廓、左上高光、金色細節 |
| `items/item-grove-honey.webp` | 林間巢蜜 | 512×512 WebP，透明背景 | 38736 | `f1ab7cafb9a6b59b6e4dba2532a808ff86bb2147d5b50a16e784c231b9783276` | ImageGen、ImageMagick，以星莓為參考，林間巢蜜單件圖示、深色細輪廓、左上高光、金色細節 |
| `items/item-star-tart.webp` | 星莓小塔 | 512×512 WebP，透明背景 | 34680 | `e97e4b7ab9ac7429f0c53b01322114822e47b6d25410d505fc47b9c07fbb8fd4` | ImageGen、ImageMagick，以星莓為參考，星莓小塔單件圖示、深色細輪廓、左上高光、金色細節 |
| `items/item-wheat-nest.webp` | 麥穗軟窩 | 512×512 WebP，透明背景 | 38336 | `00619acadf9085252b6fcf5af332ced967ee5324a923635e52cca0ecf2bde927` | ImageGen、ImageMagick，以星莓為參考，麥穗軟窩單件圖示、深色細輪廓、左上高光、金色細節 |
| `items/item-mill-wheel.webp` | 掌心水車 | 512×512 WebP，透明背景 | 40906 | `b942357e247d714396eab319291317287f87882b445b08a3b1355487eb25cc4b` | ImageGen、ImageMagick，以星莓為參考，掌心水車單件圖示、深色細輪廓、左上高光、金色細節 |
| `items/item-tower-lamp.webp` | 長明提燈 | 512×512 WebP，透明背景 | 31408 | `e3d01f49a829602b3264620a2ffe78cb673c07a08d28ce8b32bf004806d838e1` | ImageGen、ImageMagick，以星莓為參考，長明提燈單件圖示、深色細輪廓、左上高光、金色細節 |
| `items/item-ridge-pine.webp` | 銀脊小松 | 512×512 WebP，透明背景 | 28856 | `37522675278bd604ab72f1adf3bc75728b55e464561720dc3ce19b9959563b60` | ImageGen、ImageMagick，以星莓為參考，銀脊小松單件圖示、深色細輪廓、左上高光、金色細節 |
| `items/item-wind-chime.webp` | 聽風鈴 | 512×512 WebP，透明背景 | 24172 | `efb2c618f16ee1b83ca059a86dcee8509c0a64c98d1e4f99b8b394fa7a26a924` | ImageGen、ImageMagick，以星莓為參考，聽風鈴單件圖示、深色細輪廓、左上高光、金色細節 |
| `items/item-red-sail.webp` | 歸港紅帆 | 512×512 WebP，透明背景 | 39608 | `c772b47f1057c98329daeabb16730307b088577ceddf28fa4acb3a87038ee8fa` | ImageGen、ImageMagick，以星莓為參考，歸港紅帆單件圖示、深色細輪廓、左上高光、金色細節 |
| `items/item-blue-quill.webp` | 藍羽墨筆 | 512×512 WebP，透明背景 | 29448 | `c56cc6fe07e6a4baa6c0f8e8a303207b8de0eb2be992546515861981b402882b` | ImageGen、ImageMagick，以星莓為參考，藍羽墨筆單件圖示、深色細輪廓、左上高光、金色細節 |
| `items/item-old-compass.webp` | 舊黃銅羅盤 | 512×512 WebP，透明背景 | 36110 | `c9489731b0ca4a75c2c527f0d0017dd41b48e2c0fea9a78997a2850d6d74445f` | ImageGen、ImageMagick，以星莓為參考，舊黃銅羅盤單件圖示、深色細輪廓、左上高光、金色細節 |
| `items/item-road-map.webp` | 驛路手圖 | 512×512 WebP，透明背景 | 31892 | `7122e15ac09eaff78ae1e861e52ccc7ec33bc2fdaad4f4d31cf2f3846d88f2a1` | ImageGen、ImageMagick，以星莓為參考，驛路手圖單件圖示、深色細輪廓、左上高光、金色細節 |
| `items/item-lookout-glass.webp` | 望海鏡 | 512×512 WebP，透明背景 | 28328 | `653871d247966b19833c478d32059a4dddd39b5852ed940e8defca600df2df18` | ImageGen、ImageMagick，以星莓為參考，望海鏡單件圖示、深色細輪廓、左上高光、金色細節 |
