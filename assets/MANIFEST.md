# 美術資產清單（MANIFEST）

依 SPEC §2.8 登記每個可上線資產。`assets/ref/` 為風格參考圖，不在此列。
圖檔必須以**原始二進位**進 repo（不可存成 base64 文字）；搬進 space 後以
位元組數與 SHA-256 核對，兩者相符才算完整。

| 檔案 | 用途 | 尺寸 / 格式 | 位元組 | SHA-256 | 來源與授權 |
|---|---|---|---|---|---|
| `ui/travel-kit.webp` | 龍巢、行囊、手札、指南針、出口、地圖、守護、龍息、合擊、金幣、設定、商店 | 480×360 WebP，透明背景 | 100468 | `8dc9a87432c16cc6ea084a7fa66f87e70b45f71e6dda77d8366e6b9a8109e32e` | ImageGen 原創，四欄三列，ImageMagick 縮放轉檔 |
| `items/item-star-berry.webp` | 星莓 | 512×512 WebP，透明背景 | 39382 | `deccf20b155b0eda029cea1b022345ebe5cef4cc28de1b3a78cc486cd6ae37ae` | ImageGen、ImageMagick，中古歐洲寫實靜物，星莓，實物比例與手工材質、自然磨損、左上窗光與冷灰暗部，單件去背 |
| `maps/kingdom.webp` | 洛恩王國全圖 | 1800×2520 WebP | 451504 | `b434c3acc61a7d7585f60a3a6b342b18f4cf8e8c29abd6678d0f6c66bd0267f8` | 王國大地圖，依原地形路線用 Canvas 與微縮景製作，見 assets/maps/depth/README.md |
| `maps/depth/signpost.webp` | 王國行走圖，岔路木牌 | 178×228 WebP，透明背景 | 15554 | `59117f5fa3255c6018c70d31b596aad09d32e95769509d29511b4967a925e193` | ImageGen、ImageMagick，中古寫實微縮景，斜俯視、左上光，岔路木牌 |
| `maps/depth/waystone.webp` | 王國行走圖，羅盤指路石 | 172×228 WebP，透明背景 | 15686 | `eec87e9bbaaed140f49cd95150b5bb7d006f301dd89fb8407ead8b6c05f6da54` | ImageGen、ImageMagick，中古寫實微縮景，斜俯視、左上光，羅盤指路石 |
| `maps/depth/cairn.webp` | 王國行走圖，紅旗石堆 | 194×228 WebP，透明背景 | 14914 | `9a3e00236693e5869c05410c45dd25e118955f751069be8e297f321613ef941e` | ImageGen、ImageMagick，中古寫實微縮景，斜俯視、左上光，紅旗石堆 |
| `maps/depth/lantern.webp` | 王國行走圖，驛路油燈 | 160×228 WebP，透明背景 | 15830 | `7a66aa896df62d39e88bbf88b9f4978f76c69489e8dc2e50b3a28576e65f650e` | ImageGen、ImageMagick，中古寫實微縮景，斜俯視、左上光，驛路油燈 |
| `maps/depth/shelter.webp` | 王國行走圖，歇腳亭 | 222×206 WebP，透明背景 | 21170 | `a37053fc37bb0a232642c6b90a8e3c9dfb99ee5e1f8b0033a03c467f3f17fb59` | ImageGen、ImageMagick，中古寫實微縮景，斜俯視、左上光，歇腳亭 |
| `maps/depth/arrow.webp` | 王國行走圖，百合指路石 | 174×228 WebP，透明背景 | 16570 | `a015fcbdc6f3e6344041861a4e471d46068dad468af5eb22a8d11941f4484978` | ImageGen、ImageMagick，中古寫實微縮景，斜俯視、左上光，百合指路石 |
| `maps/depth/cypress.webp` | 王國行走圖，臺灣紅檜 | 222×224 WebP，透明背景 | 27624 | `bbc2abff47b5b26edbd2055937976401afd1b6c0f281f3355c8d1d76bd83dad3` | ImageGen、ImageMagick，中古寫實微縮景，斜俯視、左上光，臺灣紅檜 |
| `maps/depth/basalt.webp` | 王國行走圖，六角玄武岩 | 214×228 WebP，透明背景 | 20494 | `4c68adc16ac4588e0ee233cb6feda1786a7b7246348f8b1d87972f3291154436` | ImageGen、ImageMagick，中古寫實微縮景，斜俯視、左上光，六角玄武岩 |
| `maps/depth/fir.webp` | 王國行走圖，高山冷杉 | 208×228 WebP，透明背景 | 24432 | `4e539e60e360c570c6070c02f0721662016506dee0538f5454fe049afdccd8dd` | ImageGen、ImageMagick，中古寫實微縮景，斜俯視、左上光，高山冷杉 |
| `maps/depth/stone-bridge.webp` | 王國行走圖，青苔石橋 | 306×136 WebP，透明背景 | 18598 | `127830dce11a6c01711cb84f0e594d131eb15a565472377b48e11e614c5b880b` | ImageGen、ImageMagick，中古寫實微縮景，斜俯視、左上光，青苔石橋 |
| `maps/depth/rope-bridge.webp` | 王國行走圖，繩欄木橋 | 306×136 WebP，透明背景 | 17482 | `c768bae66e264f64519ff3fde26d2053d45d6b2b40ba01fe3297be1345dfd7fb` | ImageGen、ImageMagick，中古寫實微縮景，斜俯視、左上光，繩欄木橋 |
| `maps/depth/arch-bridge.webp` | 王國行走圖，石拱橋 | 302×314 WebP，透明背景 | 21554 | `8da252d6c54cc9d374f973256334d8c215073c4516731e8c3f5e32133d3ad5e7` | ImageGen、ImageMagick，中古寫實微縮景，斜俯視、左上光，石拱橋 |
| `maps/depth/plank-bridge.webp` | 王國行走圖，斜木橋 | 298×314 WebP，透明背景 | 21278 | `3aca40a982697d2de921c0f4900ad9f98cb8321483f46baf96b8f2fb8b9f435f` | ImageGen、ImageMagick，中古寫實微縮景，斜俯視、左上光，斜木橋 |
| `maps/depth/seven-wells.webp` | 王國行走圖，七井礦場 | 356×364 WebP，透明背景 | 45320 | `2d11d0be86a3a486c6a48ed7e8534f845188d98048861dc657f4422ec3688c0f` | ImageGen、ImageMagick，中古寫實微縮景，斜俯視、左上光，七井礦場 |
| `maps/depth/parchment-mill.webp` | 王國行走圖，羊皮紙坊 | 356×312 WebP，透明背景 | 46080 | `a25fd6bdf9369450c4f0108aa519b05eba206450b6c74fda215377d018256613` | ImageGen、ImageMagick，中古寫實微縮景，斜俯視、左上光，羊皮紙坊 |
| `maps/depth/chime-watch.webp` | 王國行走圖，風鈴哨塔 | 332×366 WebP，透明背景 | 40888 | `666cbab2f634d75813cdb0832b080c42aa1865126242a77a090502594dca235a` | ImageGen、ImageMagick，中古寫實微縮景，斜俯視、左上光，風鈴哨塔 |
| `maps/depth/cloud-pasture.webp` | 王國行走圖，雲上牧場 | 350×366 WebP，透明背景 | 55654 | `31d4f66d9274fd0fe35eb5e3ce87de018fc68d4a4fc2c47a33358334db635353` | ImageGen、ImageMagick，中古寫實微縮景，斜俯視、左上光，雲上牧場 |
| `maps/depth/east-post.webp` | 王國行走圖，東境哨站 | 356×344 WebP，透明背景 | 41252 | `0750bbd96c35db7425dc7fdf792696dce54e159275e64537c6f60166e46093ab` | ImageGen、ImageMagick，中古寫實微縮景，斜俯視、左上光，東境哨站 |
| `maps/depth/old-ferry.webp` | 王國行走圖，舊渡口 | 356×314 WebP，透明背景 | 45386 | `9200e1bf82aa61e725b5d654281cf75ee66091823b4f9c1ff0a26d7dad1c0124` | ImageGen、ImageMagick，中古寫實微縮景，斜俯視、左上光，舊渡口 |
| `maps/depth/east-bridge.webp` | 王國行走圖，東橋遺址 | 356×312 WebP，透明背景 | 48566 | `97009de5550267f9b9924994a394d692cb009782b2d269bfb546f701835ffe1d` | ImageGen、ImageMagick，中古寫實微縮景，斜俯視、左上光，東橋遺址 |
| `maps/depth/glass-lake.webp` | 王國行走圖，玻璃匠村 | 356×354 WebP，透明背景 | 50268 | `e7f427e0c8d865bd498fb7c17520d21b5a80861b2b35e94f65fd7d2271acf7ec` | ImageGen、ImageMagick，中古寫實微縮景，斜俯視、左上光，玻璃匠村 |
| `maps/depth/knights.webp` | 王國行走圖，騎士校場 | 356×350 WebP，透明背景 | 47556 | `237d2bb38a04d44bd7ff6d6f11171af3099fe05259493d9adb9ef903d620b4fd` | ImageGen、ImageMagick，中古寫實微縮景，斜俯視、左上光，騎士校場 |
| `maps/depth/book-tower.webp` | 王國行走圖，書塔 | 348×386 WebP，透明背景 | 63808 | `37fb7f5678a84cc6a91cfcbceedcfafd56ba9a8f3d82578cea23ceb2cc79b6e6` | ImageGen、ImageMagick，中古寫實微縮景，斜俯視、左上光，書塔 |
| `maps/depth/scale-tower.webp` | 王國行走圖，衡塔 | 362×386 WebP，透明背景 | 43724 | `c6a25dd3df48383db185edd633aef701fc285e9ded166bd83f03aeb9047fe7bf` | ImageGen、ImageMagick，中古寫實微縮景，斜俯視、左上光，衡塔 |
| `maps/depth/star-tower.webp` | 王國行走圖，星塔 | 330×386 WebP，透明背景 | 37034 | `43bdc8ef5aefc093a3e48177631c947c2199a617c59d87d8a3e6599aa377a173` | ImageGen、ImageMagick，中古寫實微縮景，斜俯視、左上光，星塔 |
| `maps/depth/road-tower.webp` | 王國行走圖，路塔 | 316×386 WebP，透明背景 | 40494 | `c6c8cb2f5dfdb858adabb8bb0c9e7a27cc38b28beae79ad00756c3d540226669` | ImageGen、ImageMagick，中古寫實微縮景，斜俯視、左上光，路塔 |
| `maps/depth/tide-tower.webp` | 王國行走圖，潮塔 | 356×386 WebP，透明背景 | 38612 | `f4669dd78a125f487b6e774cdd47bdeaea772e2950d6798a731147869d3d301f` | ImageGen、ImageMagick，中古寫實微縮景，斜俯視、左上光，潮塔 |
| `maps/depth/lantern-street.webp` | 王國行走圖，燭匠街 | 370×386 WebP，透明背景 | 47590 | `83b1ea4efc51b88d6e6459ea49476cb1ac09e3f62f3677d7127422819e5c836e` | ImageGen、ImageMagick，中古寫實微縮景，斜俯視、左上光，燭匠街 |
| `maps/depth/evening-bell.webp` | 王國行走圖，晚鐘號 | 332×386 WebP，透明背景 | 54752 | `bae3429f5059fd42a1c4b33e6f1f95ca80f9b34e2c97a0d115c94ef3959eacbd` | ImageGen、ImageMagick，中古寫實微縮景，斜俯視、左上光，晚鐘號 |
| `maps/depth/turnback-reef.webp` | 王國行走圖，回頭礁 | 376×386 WebP，透明背景 | 46672 | `22b4882cf751afdfd74446baaad7aaf36b82451f17409e45b8e4e07f1e6dd839` | ImageGen、ImageMagick，中古寫實微縮景，斜俯視、左上光，回頭礁 |
| `maps/depth/summit.webp` | 王國行走圖，銀脊群峰 | 376×382 WebP，透明背景 | 47144 | `2031ed076a79d0654b21d1b6986d2ee1b18860b1f75b821772d9e13b021ca111` | ImageGen、ImageMagick，中古寫實微縮景，斜俯視、左上光，銀脊群峰 |
| `maps/depth/castle.webp` | 大地圖行走・長明城 | 512×376 WebP，透明背景 | 71454 | `75e9cfc0288d7db59f797c703eeb71e5efa88ae3ca050a14042e1068c99926f9` | ImageGen、ImageMagick，依既有圖章繪製寫實立體微縮景，五座紅頂塔、長明塔火與城牆，左上光，底端錨點 0.97 |
| `maps/depth/millstone.webp` | 大地圖行走・石磨鎮 | 480×348 WebP，透明背景 | 63560 | `2773ba891a21f28bf28f7d0aacbcca6f92cdd6bba5831691a86422094a584c80` | ImageGen、ImageMagick，依既有圖章繪製寫實立體微縮景，木桁磨坊、大水輪與圓頂糧倉，左上光，底端錨點 0.97 |
| `maps/depth/crossroads-inn.webp` | 大地圖行走・岔路旅店 | 480×364 WebP，透明背景 | 71244 | `604dc0836a89f569fe42c2daf92c4bad4e9720c6b29c6b7921768a55124983ff` | ImageGen、ImageMagick，依既有圖章繪製寫實立體微縮景，雙層木樓、六孔路標與門燈，左上光，底端錨點 0.97 |
| `maps/depth/three-lamps-harbor.webp` | 大地圖行走・三燈港 | 480×320 WebP，透明背景 | 51790 | `dde878da315bf08ca0dc30e4ae22c5f4b4a33c6e5f508b380b6f1e1b1db7a38d` | ImageGen、ImageMagick，依既有圖章繪製寫實立體微縮景，棧橋三燈兩亮一暗、漁網與繫舟，左上光，底端錨點 0.97 |
| `maps/depth/silent-granary.webp` | 大地圖行走・無聲穀窖 | 480×316 WebP，透明背景 | 58440 | `39e9f6b2b19a899c03c053dfead2e61324025837c582df14854152384efbbf93` | ImageGen、ImageMagick，依既有圖章繪製寫實立體微縮景，山腹石拱、閉合的雙門和麻袋，左上光，底端錨點 0.97 |
| `maps/depth/thunder-cliff.webp` | 大地圖行走・雷痕崖 | 480×360 WebP，透明背景 | 62096 | `320f50b77bd897934b82fefbc0e40855114afb580bebf1475dc8a305f718a8ee` | ImageGen、ImageMagick，依既有圖章繪製寫實立體微縮景，雪崖、白色雷痕與劈裂枯樹，左上光，底端錨點 0.97 |
| `maps/depth/sealed-library.webp` | 大地圖行走・封印書庫 | 480×380 WebP，透明背景 | 70248 | `b0523ff0374b4fc84c292d55a41b406aaa05cff9b8c7bcf5cd0e74d2a38eb33c` | ImageGen、ImageMagick，依既有圖章繪製寫實立體微縮景，尖拱石造書庫與交叉門鍊，左上光，底端錨點 0.97 |
| `maps/depth/practice.webp` | 大地圖行走・學徒庭 | 400×300 WebP，透明背景 | 44186 | `b2f1af5b54c31848ae036968a715c457c912a24a1691a1ec74772e3aebeaaec1` | ImageGen、ImageMagick，依既有圖章繪製寫實立體微縮景，圍欄草靶與紅旗，左上光，底端錨點 0.97 |
| `maps/depth/walk/00.webp` | 立體行走底圖第 1 列第 1 欄 | 1200×1680 WebP | 49308 | `19c882dfec8fece833d8e50302b1009ef20b24bbbb9445767b813baef4e49e42` | 王國大地圖，依原地形路線用 Canvas 與微縮景製作，見 assets/maps/depth/README.md |
| `maps/depth/walk/01.webp` | 立體行走底圖第 1 列第 2 欄 | 1200×1680 WebP | 196030 | `fd45b8623f594f2490d33884d39e196b1fc765c26410e55921a46177b1595061` | 王國大地圖，依原地形路線用 Canvas 與微縮景製作，見 assets/maps/depth/README.md |
| `maps/depth/walk/02.webp` | 立體行走底圖第 1 列第 3 欄 | 1200×1680 WebP | 197038 | `b8bf0c592743559b3ccabd7c1100d3a73b6f178d5cd08c1e6d293a4114b83aa9` | 王國大地圖，依原地形路線用 Canvas 與微縮景製作，見 assets/maps/depth/README.md |
| `maps/depth/walk/03.webp` | 立體行走底圖第 1 列第 4 欄 | 1200×1680 WebP | 41656 | `4807814ef27c224bda16886dd64dbdc9633010a7e090ea0c610c7540157f4649` | 王國大地圖，依原地形路線用 Canvas 與微縮景製作，見 assets/maps/depth/README.md |
| `maps/depth/walk/10.webp` | 立體行走底圖第 2 列第 1 欄 | 1200×1680 WebP | 206756 | `a00d1fa9bcf4b9b4f7603ba95e2dc8da41f4cc6c2f7087389893727569328bc0` | 王國大地圖，依原地形路線用 Canvas 與微縮景製作，見 assets/maps/depth/README.md |
| `maps/depth/walk/11.webp` | 立體行走底圖第 2 列第 2 欄 | 1200×1680 WebP | 261516 | `2a4d59fdcb512a42010a327f641c421e4eaf57ff4a82407215781ec8d794bc23` | 王國大地圖，依原地形路線用 Canvas 與微縮景製作，見 assets/maps/depth/README.md |
| `maps/depth/walk/12.webp` | 立體行走底圖第 2 列第 3 欄 | 1200×1680 WebP | 118476 | `3675ea4671da95fec7c5c0348646adc3fe23258eb3c232241dbf3f3ad02f1881` | 王國大地圖，依原地形路線用 Canvas 與微縮景製作，見 assets/maps/depth/README.md |
| `maps/depth/walk/13.webp` | 立體行走底圖第 2 列第 4 欄 | 1200×1680 WebP | 48792 | `1ea01efb26e56157ed56fae5c9c98d09baf6cf1e83f3139e0c00555c19fd31c2` | 王國大地圖，依原地形路線用 Canvas 與微縮景製作，見 assets/maps/depth/README.md |
| `maps/depth/walk/20.webp` | 立體行走底圖第 3 列第 1 欄 | 1200×1680 WebP | 133890 | `1d69477ae0a77b41e0243c0f986d52545cae23e7b366838f03277f3e6dc87138` | 王國大地圖，依原地形路線用 Canvas 與微縮景製作，見 assets/maps/depth/README.md |
| `maps/depth/walk/21.webp` | 立體行走底圖第 3 列第 2 欄 | 1200×1680 WebP | 162624 | `193e42d90d002f29ce9eeb5eaabc44afe5969f2e32af75808978f504ea3f73af` | 王國大地圖，依原地形路線用 Canvas 與微縮景製作，見 assets/maps/depth/README.md |
| `maps/depth/walk/22.webp` | 立體行走底圖第 3 列第 3 欄 | 1200×1680 WebP | 72392 | `bc7f867b1f89d440a4bcf7c39493c4586f5d0770b10ad512ca35af2a3fc6c982` | 王國大地圖，依原地形路線用 Canvas 與微縮景製作，見 assets/maps/depth/README.md |
| `maps/depth/walk/23.webp` | 立體行走底圖第 3 列第 4 欄 | 1200×1680 WebP | 48144 | `6a41214d23cb9f66dff2feaebfbfd69d36b2e4e0e7d7b40163133060ef72d9c2` | 王國大地圖，依原地形路線用 Canvas 與微縮景製作，見 assets/maps/depth/README.md |
| `maps/depth/walk/30.webp` | 立體行走底圖第 4 列第 1 欄 | 1200×1680 WebP | 35832 | `7911969f25311657eee4e0219e582dbad684d44c87b3223b648581f781c4078c` | 王國大地圖，依原地形路線用 Canvas 與微縮景製作，見 assets/maps/depth/README.md |
| `maps/depth/walk/31.webp` | 立體行走底圖第 4 列第 2 欄 | 1200×1680 WebP | 48738 | `df67a9c3b5fce200d33a24683e64d554cdfd19319f51fc095c17cb3915382e29` | 王國大地圖，依原地形路線用 Canvas 與微縮景製作，見 assets/maps/depth/README.md |
| `maps/depth/walk/32.webp` | 立體行走底圖第 4 列第 3 欄 | 1200×1680 WebP | 56306 | `14eab540d2ba3031317856d562afdaba3dd8bab0bbe9d01736f856541b5170a6` | 王國大地圖，依原地形路線用 Canvas 與微縮景製作，見 assets/maps/depth/README.md |
| `maps/depth/walk/33.webp` | 立體行走底圖第 4 列第 4 欄 | 1200×1680 WebP | 48314 | `a74cef5859e9543c78b94013e7351b7d68aaf7322f4420333cea3660aa22e32c` | 王國大地圖，依原地形路線用 Canvas 與微縮景製作，見 assets/maps/depth/README.md |
| `maps/kingdom/00.webp` | 可行走全圖第 1 列第 1 欄 | 1200×1680 WebP | 53724 | `e8eb541a6fe20af05733a4c0cbb3f88618a99842dfc87fcc48335d32eca61034` | 同上 |
| `maps/kingdom/01.webp` | 可行走全圖第 1 列第 2 欄 | 1200×1680 WebP | 114814 | `96337f6e3a9f4e4472db9ae9710e757e9d7487f6a6539e7e4cfb50029912b74b` | 同上 |
| `map/house-a.webp` | 石磨鎮民宅 | 944×928 WebP，透明背景 | 174398 | `b9259ad7a4f3ab7b4cff766d78fd6a92ad421b6499d922d118eebe50d6ee9b53` | ImageGen、ImageMagick，歐洲中古奇幻手繪，正面略俯視，木桁架、石砌牆基、赤陶陡屋頂、菱格窗、橡木拱門和窗臺花箱，左上晨光，無地面投影 |
| `map/tree-oak.webp` | 老橡樹 | 1024×976 WebP，透明背景 | 185400 | `3bc611836a0d48876d63c838080c234e66dad1e05044e1d6d36cc6790fe176f7` | ImageGen、ImageMagick，歐洲中古奇幻手繪，正面略俯視，苔綠與金黃樹冠、深褐分岔樹幹與盤根，枝葉間留空，左上晨光，無地面投影 |
| `map/prop-well.webp` | 石砌水井 | 368×400 WebP，透明背景 | 36770 | `02f415741d76f8bb8dfb5ddc41eba773693c38fc2d3116d1100bfe2b46c9916a` | ImageGen、ImageMagick，歐洲中古奇幻手繪，正面略俯視，圓形石井、赤陶瓦頂、橡木絞盤、麻繩與提桶，左上晨光，無地面投影 |
| `map/ground-grass.webp` | 草地材質 | 512×512 WebP，不透明 | 160838 | `1ea8c37902c10e676e6835b78c04f01cfa6cab43f8283ecdb10fe436d312b1a4` | ImageGen、ImageMagick、Node.js，歐洲中古奇幻手繪，俯視四公尺見方的低對比苔綠草地，水彩細草叢，雙軸餘弦混合、四邊無縫拼接，無損 WebP |
| `maps/kingdom/02.webp` | 可行走全圖第 1 列第 3 欄 | 1200×1680 WebP | 99084 | `9b81bc66f6891c44bc8f5830c8395e7917b2d0585cdadae2466b350bcbb7da1f` | 同上 |
| `maps/kingdom/03.webp` | 可行走全圖第 1 列第 4 欄 | 1200×1680 WebP | 37554 | `4fc605e92b183b703ba8c1b2124ca6286ba1373e710a9d844174f4517b988cec` | 同上 |
| `maps/kingdom/10.webp` | 可行走全圖第 2 列第 1 欄 | 1200×1680 WebP | 136476 | `bf966959537ceca375b16b80d4cfb4e6e0268a6ed89cc8e5e8514ea21f5e64d5` | 同上 |
| `maps/kingdom/11.webp` | 可行走全圖第 2 列第 2 欄 | 1200×1680 WebP | 171898 | `004269f9f9a281f91f5c6628f2caf8f4cf85a1e3c8f43ea25644dc471348ebc1` | 同上 |
| `maps/kingdom/12.webp` | 可行走全圖第 2 列第 3 欄 | 1200×1680 WebP | 104360 | `4ec365f2a9a9e6800acb5e629382850cf5c293dbe226cf8770ba163595efce15` | 同上 |
| `maps/kingdom/13.webp` | 可行走全圖第 2 列第 4 欄 | 1200×1680 WebP | 69874 | `7593ef3e6f25f66c43d284769aa8fe50bf6764abb2291b19534c466a1be5b5cc` | 同上 |
| `maps/kingdom/20.webp` | 可行走全圖第 3 列第 1 欄 | 1200×1680 WebP | 100272 | `6f0c76a0dd03a150ccd1b3d34f8e3ba8e638740203ad5453e306d0738e7e81f8` | 同上 |
| `maps/kingdom/21.webp` | 可行走全圖第 3 列第 2 欄 | 1200×1680 WebP | 124330 | `2733064109a561a542b9264db823fdc16cedce49749e9137deb3b7993b43ce64` | 同上 |
| `maps/kingdom/22.webp` | 可行走全圖第 3 列第 3 欄 | 1200×1680 WebP | 90306 | `67b35eefd091b56da6085cba8ce0ae449ce5f38bfbbb2522513baa3b78f25336` | 同上 |
| `maps/kingdom/23.webp` | 可行走全圖第 3 列第 4 欄 | 1200×1680 WebP | 69734 | `81e18bb700a030a8edc2c0804bec24fa1f00a1602e25001296684abf1ec81b44` | 同上 |
| `maps/kingdom/30.webp` | 可行走全圖第 4 列第 1 欄 | 1200×1680 WebP | 36426 | `997f67cc4c0698db8a2244e53c3a2b9a47e0c1941eac4c142f8b8528a7295a5d` | 同上 |
| `maps/kingdom/31.webp` | 可行走全圖第 4 列第 2 欄 | 1200×1680 WebP | 62034 | `0c5a21f4e5ce959ea54fb3a7ad44487adcbb04c5121c137068c2454a451ccedd` | 同上 |
| `maps/kingdom/32.webp` | 可行走全圖第 4 列第 3 欄 | 1200×1680 WebP | 66080 | `7d6ea340adad0e1114a5375d01a88a053fe367f78051195bd9c15a7be282869f` | 同上 |
| `maps/kingdom/33.webp` | 可行走全圖第 4 列第 4 欄 | 1200×1680 WebP | 55524 | `68e2d3fc845218e4b71d62f0a4304ef0a4cd0b9bd0c6aa62498d70c48036a42d` | 同上 |
| `portraits/sylvie-neutral.webp` | 希爾薇・平靜 | 780x1024 WebP | 287498 | `b9b19b48ec0914d45ee6703e90765e5e1253389fcbc4c97cc64071aefcdaa5f1` | ImageGen、ImageMagick，以 sylvie-ref.jpg 為參考，銀髮藍眼、銀甲緋紅披風、正面半身、透明背景 |
| `foes/gate-lion-blank.webp` | 石磨鎮戰鬥對手 | 1024x932 WebP | 197070 | `616b440e4bdea674008ff842fa24c5d9f3ef996ffeada7b708f0a239e35e7a01` | ImageGen、ImageMagick，石牛失名與復名、門獅與紙鳶，石雕與舊紙墨線交錯、透明背景 |
| `foes/paper-kite-blank.webp` | 石磨鎮戰鬥對手 | 1024x1002 WebP | 170064 | `dae826f462c46653b29728bd8788859ab3777a7d9e71c8db2b4c0d7b3d520357` | ImageGen、ImageMagick，石牛失名與復名、門獅與紙鳶，石雕與舊紙墨線交錯、透明背景 |
| `foes/stone-ox-blank.webp` | 石牛失名 | 1024×850 WebP，透明背景 | 75816 | `b1ff1fc44c12f74fd71a79a63390995552e788caa05e86dcc9005971240db643` | ImageGen、ImageMagick，歐洲中古失名者，石牛失名、向左，石雕、羊皮紙與騎士手抄本裝飾，光從左上來 |
| `foes/stone-ox-restored.webp` | 石牛復名 | 1024×850 WebP，透明背景 | 79558 | `bda7564e79ec56325c1ba6940d972530534da13fc380afeb548a9f353b5c8177` | ImageGen、ImageMagick，歐洲中古失名者，石牛復名、向左，石雕、羊皮紙與騎士手抄本裝飾，光從左上來 |
| `battle/millstone-dawn.webp` | 石磨鎮戰鬥背景 | 1600x900 WebP | 380784 | `b272062a436f3378428812b54b2b4267a6c03129278c3fb312b105e6db88783d` | ImageGen、ImageMagick，晨光下的水磨、麥田、糧倉與空曠石板廣場 |
| `battle/open-road.webp` | 野外大道戰鬥背景 | 1600×900 WebP | 345428 | `c4078a23e6a6f229b839b76a7123698a269c17061820e8b2e488917d6d73a951` | ImageGen、ImageMagick，秋日遠山、零星樹叢與石里程碑，土路上的兩道車轍貫穿前景 |
| `battle/whisperwood.webp` | 低語林戰鬥背景 | 1600×900 WebP | 325520 | `cc390e0d86eb4c53b6fe03d302dbf8d1be550ade4eca9df1f113d80e152e13e9` | ImageGen、ImageMagick，巨木間斜射的陽光落在林地，苔石旁的樹皮像空白的羊皮紙 |
| `battle/crossroads-inn.webp` | 岔路旅店・初春雨夜 | 1600x900 WebP | 333268 | `35685e45b7438c122e6e19d4a3d4823dc53c6a4e5c834253ba60f4565dc5e7c6` | ImageGen 依原稿修改、ImageMagick 轉檔，雨痕、初春新芽、五片路牌，移除秋色 |
| `battle/sealed-library.webp` | 封印書庫戰鬥背景 | 1600×900 WebP | 308266 | `d35ed4b91302ae1dfccb22c447a1194f2259c7a9584a065ff7c87878ab47cfa3` | ImageGen、ImageMagick，月光照亮三層書架間的浮塵，鎖鏈閱讀桌與螺旋石階分列兩側 |
| `battle/goose-relay.webp` | 雁歸驛戰鬥背景 | 1600×900 WebP | 323694 | `c0ef3ad3083e56e4da39bd5946e45538b51ff72ae5e434ff5753655a571170e7` | ImageGen、ImageMagick，黃昏風沙中的東方驛站，殘簷下的題詩白牆與碑亭，石階半埋在沙裡 |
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
| `battle/looks/flame-idle.webp` | 赤焰少年龍待機 | 1200×1024 WebP，透明背景 | 208026 | `584882863eee0b2cd8830676fce8e0d8d023fe92b7ea02d07b12706dfdd075b7` | ImageGen、ImageMagick，依本專案銀白少年龍待機姿勢繪製，赤紅鱗甲與金紋翼膜，保留緋紅披巾與腳底中心 (480, 992) |
| `battle/looks/flame-breath.webp` | 赤焰少年龍吐息 | 1200×1024 WebP，透明背景 | 196034 | `91d2ea44a01fdbebf36dced151ba4b84cdee30e78bbf3c31b61178d214f0ee6e` | ImageGen、ImageMagick，依本專案銀白少年龍吐息姿勢繪製，赤紅鱗甲與金紋翼膜，保留緋紅披巾與腳底中心 (480, 992) |
| `battle/looks/flame-hurt.webp` | 赤焰少年龍受擊 | 1200×1024 WebP，透明背景 | 145848 | `fca507ab0f27e00bfae246617c6f1347008cf0c4e6477f542c0441bbd5b7d1e8` | ImageGen、ImageMagick，依本專案銀白少年龍受擊姿勢繪製，赤紅鱗甲與金紋翼膜，保留緋紅披巾與腳底中心 (480, 992) |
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
| `battle/silent-granary.webp` | 無聲穀窖戰鬥背景 | 1600×900 WebP | 347252 | `c7f3f556ef3c7c3e4933c320807091eea62fa9d7e9f32f579027627706629053` | ImageGen、ImageMagick，山腹石窖空了十六年，只有木格角落幾粒麥子，遠處書桌上留一盞燈 |
| `items/pack/art/armor.webp` | 行囊試作・雕紋胸甲 | 256×256 WebP，透明背景 | 13450 | `b2c02d720b33869d2fe0b4659852338bc026a059349af777b588318c6978db5a` | ImageGen、ImageMagick，寫實西歐中古奇幻裝備介面，雕紋胸甲，自然磨損，暖色高光與冷灰暗面 |
| `items/pack/art/bag.webp` | 行囊試作・黃銅扣旅行皮囊 | 128×128 WebP，透明背景 | 6928 | `18a19064845f6209223f46af28d49464fedff57c7449ebc5a1a6812855b996d6` | ImageGen、ImageMagick，寫實西歐中古奇幻裝備介面，黃銅扣旅行皮囊，自然磨損，暖色高光與冷灰暗面 |
| `items/pack/art/belt.webp` | 行囊試作・舊皮帶 | 256×256 WebP，透明背景 | 9362 | `98ffeaafdfc4a704f6006fba78830ce113d9e0d6d8578cba687ca2e75e1cc0f5` | ImageGen、ImageMagick，寫實西歐中古奇幻裝備介面，舊皮帶，自然磨損，暖色高光與冷灰暗面 |
| `items/pack/art/boots.webp` | 行囊試作・銀護脛皮靴 | 256×256 WebP，透明背景 | 9460 | `17a5a518315aca843c9a690bbeaf90cdaf80b525ff2171eb09fd80fcadd0d2ad` | ImageGen、ImageMagick，寫實西歐中古奇幻裝備介面，銀護脛皮靴，自然磨損，暖色高光與冷灰暗面 |
| `items/pack/art/bound.webp` | 行囊試作・紅寶石墨戒試樣 | 256×256 WebP，透明背景 | 10510 | `14f7ff12a8dfb60cc9d45294a7de88c7bee682cd4d2ba0cec34763424275a743` | ImageGen、ImageMagick，寫實西歐中古奇幻裝備介面，紅寶石墨戒試樣，自然磨損，暖色高光與冷灰暗面 |
| `items/pack/art/coins.webp` | 行囊試作・星紋金幣 | 256×256 WebP，透明背景 | 13154 | `1ab148e5a2f4098d3ef60c31ef68cc24ccec08be44879b00de14e2ac9b5725cb` | ImageGen、ImageMagick，寫實西歐中古奇幻裝備介面，星紋金幣，自然磨損，暖色高光與冷灰暗面 |
| `items/pack/art/corner.webp` | 行囊試作・銅雕葉角 | 128×123 WebP，透明背景 | 4848 | `cdda7058d3f5b3d3aa8d3dda4e034ce56abcd6e1d431e6a315a6c4d582da797c` | ImageGen、ImageMagick，寫實西歐中古奇幻裝備介面，銅雕葉角，自然磨損，暖色高光與冷灰暗面 |
| `items/pack/art/crest.webp` | 行囊試作・翼形龍額飾 | 256×256 WebP，透明背景 | 9112 | `e252ed18b827a59397fb6a939785ea8397f3c0705e0e82e87e70777d78cd23c6` | ImageGen、ImageMagick，寫實西歐中古奇幻裝備介面，翼形龍額飾，自然磨損，暖色高光與冷灰暗面 |
| `items/pack/art/dark.webp` | 行囊試作・深色石紋按鈕 | 660×134 WebP，透明背景 | 25816 | `28863479dbff47b48fe3e4f60109489a344dcadfbab664c739cf87681a1490f7` | ImageGen、ImageMagick，寫實西歐中古奇幻裝備介面，深色石紋按鈕，自然磨損，暖色高光與冷灰暗面 |
| `items/pack/art/gloves.webp` | 行囊試作・銀甲手套 | 256×256 WebP，透明背景 | 15536 | `a4934dec36d7be0727ae1624ae1263f96005444c0d0e4c5aaf4d6222ffe63f87` | ImageGen、ImageMagick，寫實西歐中古奇幻裝備介面，銀甲手套，自然磨損，暖色高光與冷灰暗面 |
| `items/pack/art/hall.webp` | 行囊試作・燭光石拱與遠山城堡 | 920×920 WebP | 160232 | `851e37f78ce66262ef8c1491e6028810ab560c4eda73ee9471c1d71a1d2a75bd` | ImageGen、ImageMagick，寫實西歐中古奇幻裝備介面，燭光石拱與遠山城堡，自然磨損，暖色高光與冷灰暗面 |
| `items/pack/art/helm.webp` | 行囊試作・紅羽銀盔 | 256×256 WebP，透明背景 | 12290 | `50714f33d00a61a27291a38fbfadd271a62fa95692c512bb13e5caef9051f010` | ImageGen、ImageMagick，寫實西歐中古奇幻裝備介面，紅羽銀盔，自然磨損，暖色高光與冷灰暗面 |
| `items/pack/art/knight.webp` | 行囊試作・希爾薇銀甲紅披風全身，雙手留空供穿戴 | 640×960 WebP，透明背景 | 164324 | `a91a69638464c87056edb985b70fdb640ed472aa2be2ae8df0311d770c44dc4f` | ImageGen、ImageMagick，寫實西歐中古奇幻裝備介面，希爾薇銀甲紅披風全身，雙手留空供穿戴，自然磨損，暖色高光與冷灰暗面 |
| `items/pack/art/label.webp` | 行囊試作・金邊姓名牌 | 600×67 WebP，透明背景 | 9414 | `bef5524d4f73aae2caa3a664a7f5b232ac2c26a55ff7c81ff4a2e236a668fe05` | ImageGen、ImageMagick，寫實西歐中古奇幻裝備介面，金邊姓名牌，自然磨損，暖色高光與冷灰暗面 |
| `items/pack/art/pocket.webp` | 行囊試作・舊皮革物品框 | 220×220 WebP | 10740 | `bba642241e2780e2f2e0c0f5cb1cdbd5cc8a46371cef665d303a83c355384e36` | ImageGen、ImageMagick，寫實西歐中古奇幻裝備介面，舊皮革物品框，自然磨損，暖色高光與冷灰暗面 |
| `items/pack/art/red.webp` | 行囊試作・酒紅按鈕 | 660×134 WebP，透明背景 | 24936 | `fa8d353d786607b4a4c260f812607f04a575ab733e3016543aabaf64485854cb` | ImageGen、ImageMagick，寫實西歐中古奇幻裝備介面，酒紅按鈕，自然磨損，暖色高光與冷灰暗面 |
| `items/pack/art/ring.webp` | 行囊試作・綠寶石戒 | 256×256 WebP，透明背景 | 9072 | `5dfb4676186156090b11a0a3cadb3cc15a1f229cd52d6cd69fd12a25e78c4d99` | ImageGen、ImageMagick，寫實西歐中古奇幻裝備介面，綠寶石戒，自然磨損，暖色高光與冷灰暗面 |
| `items/pack/art/socket.webp` | 行囊試作・暗紅絨面穿戴框 | 220×220 WebP | 11040 | `30262032428a73dc847fa373c920d25812c26eb09efefb7c34be58de3f52ffd3` | ImageGen、ImageMagick，寫實西歐中古奇幻裝備介面，暗紅絨面穿戴框，自然磨損，暖色高光與冷灰暗面 |
| `items/pack/art/stone.webp` | 行囊試作・黑石底紋 | 320×320 WebP | 22364 | `0b0b8dcb5526cad19749943a2cc95a2e5e58a8fcb7144e3bb5f57551f096d984` | ImageGen、ImageMagick，寫實西歐中古奇幻裝備介面，黑石底紋，自然磨損，暖色高光與冷灰暗面 |
| `foes/fog-bell-blank.webp` | 霧鐘失名 | 1024×896 WebP，透明背景 | 122080 | `f3136ad0f765866b440838f8b052e4e794d526cf637b1e49d8c9f9feba734b19` | ImageGen、ImageMagick，中古奇幻圖鑑，霧鐘向左，斷木樑懸著長滿藤壺的銅鐘，鐘舌不見，背面淡成墨稿，左上光、手繪墨線 |
| `foes/fog-bell-charge.webp` | 霧鐘蓄力 | 1024×896 WebP，透明背景 | 131654 | `aebfbfefd9b60660c34569e7bf17945f3c5c88a10d9cccebf4a93e82cace924b` | ImageGen、ImageMagick，中古奇幻圖鑑，霧鐘向左，鐘口向前盪出海霧，斷繩飛起，左上光、手繪墨線 |
| `foes/fog-bell-restored.webp` | 霧鐘復名 | 1024×896 WebP，透明背景 | 104584 | `637cafe55670ed570c18932bb2822891b27a2d21a6c5ae0f32568c202d0a55c9` | ImageGen、ImageMagick，中古奇幻圖鑑，霧鐘向左，青銅回暖，鐘舌垂直掛在正中，左上光、手繪墨線 |
| `foes/chest-mimic-blank.webp` | 寶箱怪失名 | 1024×1000 WebP，透明背景 | 128548 | `c425b3f69f307d92b2c433ccc82e01dbd7e3e0310143de7a3217d8657f80bd55` | ImageGen、ImageMagick，中古奇幻圖鑑，寶箱怪向左，鐵箍木箱半張，木齒間垂下紅襯布，箱側淡成墨稿，左上光、手繪墨線 |
| `foes/chest-mimic-charge.webp` | 寶箱怪蓄力 | 1024×1000 WebP，透明背景 | 121510 | `120ec6d9db6ea2efc25230810722b19d79f2fbef12e07461750547ca2d42f018` | ImageGen、ImageMagick，中古奇幻圖鑑，寶箱怪向左，箱蓋大張，鐵爪前撲，襯布翻飛，左上光、手繪墨線 |
| `foes/chest-mimic-restored.webp` | 寶箱怪復名 | 1024×1000 WebP，透明背景 | 128118 | `68a1f0008b9eb83755a755cc8a3ec0dfe1edd15850b9454133b6c12e46707ccd` | ImageGen、ImageMagick，中古奇幻圖鑑，寶箱怪向左，木箱闔好，黃銅鎖孔插著一把鑰匙，左上光、手繪墨線 |
| `foes/old-treant-blank.webp` | 老樹人失名 | 1024×1024 WebP，透明背景 | 121024 | `cfee0a185c0e25bc233cf08def8a6658773ebde2fd27daa09f4e2ad6bca36e10` | ImageGen、ImageMagick，中古奇幻圖鑑，老樹人向左，老橡樹鬍鬚覆苔，背後樹皮淡成墨稿，左上光、手繪墨線 |
| `foes/old-treant-charge.webp` | 老樹人蓄力 | 1024×1024 WebP，透明背景 | 144048 | `5ef6a4043fd49366ac6ab2b039bcdbb25c577164ea671f86fb43893f60c98c7b` | ImageGen、ImageMagick，中古奇幻圖鑑，老樹人向左，雙臂高舉，一側樹根拔地，左上光、手繪墨線 |
| `foes/old-treant-restored.webp` | 老樹人復名 | 1024×1024 WebP，透明背景 | 148082 | `486b3f79083d8af264805904167c8b6b96c375b30c8b8de536c0e0de2f033fb2` | ImageGen、ImageMagick，中古奇幻圖鑑，老樹人向左，枝頭冒出新綠，手指托住鳥巢，左上光、手繪墨線 |
| `foes/prow-siren-blank.webp` | 船首塞壬像失名 | 1024×970 WebP，透明背景 | 119722 | `5d755d27a8d9dabad5806492aabbc9ed45488725a355afd331a2afc0b642d6ef` | ImageGen、ImageMagick，中古奇幻圖鑑，船首塞壬像向左，木翼與斷船板淡成墨稿，穿海綠長袍的木雕低頭伸手，左上光、手繪墨線 |
| `foes/prow-siren-charge.webp` | 船首塞壬像蓄力 | 1024×970 WebP，透明背景 | 126038 | `d41fff4afb90ac8d9d734362acd8e389cba1e384c9fbf4d0e10f7e6c730df31d` | ImageGen、ImageMagick，中古奇幻圖鑑，船首塞壬像向左，仰頭唱歌，掌上捲起海霧，左上光、手繪墨線 |
| `foes/prow-siren-restored.webp` | 船首塞壬像復名 | 1024×970 WebP，透明背景 | 120222 | `3c2299b301f25c8a95e81bdb72ccf20dc3d2b69dc63af2aa2b1283f6842479d6` | ImageGen、ImageMagick，中古奇幻圖鑑，船首塞壬像向左，木翼漆色恢復，扶住船首閉眼微笑，左上光、手繪墨線 |
| `foes/hollow-armor-blank.webp` | 空盔甲失名 | 1024×1024 WebP，透明背景 | 99816 | `db91fcdd30ba9429ab053e62ee10abe49fc118bd9a22096323266e8b9a783ba5` | ImageGen、ImageMagick，中古奇幻圖鑑，空盔甲向左，頭盔浮在護頸上方，雙手拄劍，紅披風一側淡成墨稿，左上光、手繪墨線 |
| `foes/hollow-armor-charge.webp` | 空盔甲蓄力 | 1024×1024 WebP，透明背景 | 136748 | `027ff6d6e9d18d3887afddfd5bb2f6f5403e2dc8cbd91b1a2a9a455d681065a5` | ImageGen、ImageMagick，中古奇幻圖鑑，空盔甲向左，弓步向前，雙手舉劍過頂，左上光、手繪墨線 |
| `foes/hollow-armor-restored.webp` | 空盔甲復名 | 1024×1024 WebP，透明背景 | 96240 | `58c4f5ed1526a49b3ee155ddaad7a97ce7e45464d97f02648496d4826c84fd7a` | ImageGen、ImageMagick，中古奇幻圖鑑，空盔甲向左，單膝跪地，雙手將劍橫放在膝上，左上光、手繪墨線 |
| `foes/half-thunderbird-blank.webp` | 只剩一半的雷鳥失名 | 1024×1024 WebP，透明背景 | 149876 | `b9a00750b061d4408ffdcaafcd3159b7c7ab2a0cba85072094ebaed14b167473` | ImageGen、ImageMagick，中古奇幻圖鑑，雷鳥棲於焦木樁，面向左，左翼閃電、右翼褪成墨線與空白羊皮紙，張喙無聲，左上光 |
| `foes/half-thunderbird-charge.webp` | 只剩一半的雷鳥蓄力 | 1024×1024 WebP，透明背景 | 132278 | `4e7eccf97bd06ec559a9bb1d9c29ad7d7075680f527e478c801be2abde97a3e8` | ImageGen、ImageMagick，中古奇幻圖鑑，雷鳥棲於焦木樁，面向左，收攏雙翼，胸口聚起白光，左上光 |
| `foes/half-thunderbird-restored.webp` | 只剩一半的雷鳥復名 | 1024×1024 WebP，透明背景 | 147790 | `92bdca2c6499f54d430f961b43c4d0c00de4242fe52ce853b14a945db9900bed` | ImageGen、ImageMagick，中古奇幻圖鑑，雷鳥棲於焦木樁，面向左，雙翼長回深藍羽毛，翼尖有銀色聲紋，左上光 |
| `foes/ink-wraith-blank.webp` | 墨漬鬼影失名 | 1024×945 WebP，透明背景 | 132006 | `cb60ad44cae3847ea21519dd5814d739c63af86cc619fbcd0c14ab6c120454af` | ImageGen、ImageMagick，中古奇幻圖鑑，墨漬鬼影向左，白羽筆別在兜帽，墨影從羊皮紙伸出手，左上光、手繪墨線 |
| `foes/ink-wraith-charge.webp` | 墨漬鬼影蓄力 | 1024×945 WebP，透明背景 | 123490 | `66a32ee0c480c88a243216be5b3f2fda81a3b7382606bb82d2d6902c5807307b` | ImageGen、ImageMagick，中古奇幻圖鑑，墨漬鬼影向左，衣袖化成墨潮，捲起羽筆，左上光、手繪墨線 |
| `foes/ink-wraith-restored.webp` | 墨漬鬼影復名 | 1024×945 WebP，透明背景 | 131250 | `713499cf942118c003cdbbbb32360c17849f18ca7ad4d0954448307dd42e1a00` | ImageGen、ImageMagick，中古奇幻圖鑑，墨漬鬼影向左，還原成羊皮紙手抄本單頁，金箔小鳥和藤蔓取代文字，左上光、手繪墨線 |
| `portraits/hank-neutral.webp` | 漢克（平常） | 870×1024 WebP，透明背景 | 129846 | `a5c1f23a0f40f4c7e18cbb4a7db625ab67022c124c74c0da79b40c282524319e` | ImageGen、ImageMagick，中古奇幻半身立繪，左上暖色輪廓光，五十五歲掌鐘人，短灰鬍、厚呢帽與深綠油布外衣，手提防風燈，平常 |
| `portraits/hank-sad.webp` | 漢克（難過） | 870×1024 WebP，透明背景 | 130008 | `cd7446c899ca4cdb0028e393fde03b5bcba2a2b57dc26f3b9ca764735e207072` | ImageGen、ImageMagick，中古奇幻半身立繪，左上暖色輪廓光，五十五歲掌鐘人，短灰鬍、厚呢帽與深綠油布外衣，手提防風燈，難過 |
| `portraits/hank-surprised.webp` | 漢克（吃驚） | 870×1024 WebP，透明背景 | 132574 | `0ce30f5a034a864a6748905265c0050d38889ac6de3ed222650ccc8aee5a469a` | ImageGen、ImageMagick，中古奇幻半身立繪，左上暖色輪廓光，五十五歲掌鐘人，短灰鬍、厚呢帽與深綠油布外衣，手提防風燈，吃驚 |
| `portraits/glenn-neutral.webp` | 葛蘭（平常） | 893×1024 WebP，透明背景 | 122404 | `ce5e20021732a0ce23f6c7ed5a6099c7606eec9815ac5b445219cf92354f7b7d` | ImageGen、ImageMagick，中古奇幻半身立繪，左上暖色輪廓光，五十餘歲的司庫，寬肩、灰鬢、深藍羊毛斗篷、舊鑰匙，雙手捧木碗熱湯，平常 |
| `portraits/glenn-weary.webp` | 葛蘭（疲倦） | 893×1024 WebP，透明背景 | 123674 | `67dcb6847b156488d06ccd2af311c16fd44e56826bf9d4b0614baa3a1a087aeb` | ImageGen、ImageMagick，中古奇幻半身立繪，左上暖色輪廓光，五十餘歲的司庫，寬肩、灰鬢、深藍羊毛斗篷、舊鑰匙，雙手捧木碗熱湯，疲倦 |
| `portraits/glenn-exposed.webp` | 葛蘭（被問倒） | 893×1024 WebP，透明背景 | 122944 | `03fadc1db93cc2631192101ad9b79bfaaea5f0c06d3bb07a0355bfda3044fc94` | ImageGen、ImageMagick，中古奇幻半身立繪，左上暖色輪廓光，五十餘歲的司庫，寬肩、灰鬢、深藍羊毛斗篷、舊鑰匙，雙手捧木碗熱湯，被問倒 |
| `portraits/bart-neutral.webp` | 巴特（平常） | 918×1024 WebP，透明背景 | 161912 | `1a227fd6ce3dcad95597f3369711a0a0ed78b72f5d53376d653247adfe52124c` | ImageGen、ImageMagick，中古奇幻半身立繪，左上暖色輪廓光，六十多歲老廚子，白鬍子、木長勺、補丁圍裙，手臂有鍋沿的舊燙疤，平常 |
| `portraits/bart-gentle.webp` | 巴特（溫和） | 918×1024 WebP，透明背景 | 160724 | `2e7485dc17adfdf892f614c68e12a81e94bc00495717329454ded796252dfc6b` | ImageGen、ImageMagick，中古奇幻半身立繪，左上暖色輪廓光，六十多歲老廚子，白鬍子、木長勺、補丁圍裙，手臂有鍋沿的舊燙疤，溫和 |
| `portraits/bart-sad.webp` | 巴特（難過） | 918×1024 WebP，透明背景 | 163584 | `6be614afb1ccd2cc3c4e2c6c087fc99fa68626e7bcadbe2b7e24e742320b048d` | ImageGen、ImageMagick，中古奇幻半身立繪，左上暖色輪廓光，六十多歲老廚子，白鬍子、木長勺、補丁圍裙，手臂有鍋沿的舊燙疤，難過 |
| `portraits/rose-neutral.webp` | 蘿絲（平常） | 908×1024 WebP，透明背景 | 156708 | `332fc8e7c64972ffc2aac6f7feaff80ef240a73ca5bba3ceb5c0eff3edee1b65` | ImageGen、ImageMagick，中古奇幻半身立繪，左上暖色輪廓光，四十歲磨坊主人，紅棕辮子、白頭巾、捲袖、臉頰與圍裙上的麵粉、腰間麥穗，平常 |
| `portraits/rose-gentle.webp` | 蘿絲（溫和） | 908×1024 WebP，透明背景 | 155304 | `657360bf64b4f7c1b40de2f66145a192fa07efe398e513714aaa3c1c3f6b995b` | ImageGen、ImageMagick，中古奇幻半身立繪，左上暖色輪廓光，四十歲磨坊主人，紅棕辮子、白頭巾、捲袖、臉頰與圍裙上的麵粉、腰間麥穗，溫和 |
| `portraits/boy-neutral.webp` | 小布（平常） | 888×1024 WebP，透明背景 | 163558 | `1ad37020a8eef779aa24a39c312ae8ff6eb4e61da040a57a61a1a93a62c83471` | ImageGen、ImageMagick，中古奇幻半身立繪，左上暖色輪廓光，八歲男孩，過大補丁軟帽、金棕捲髮、缺一顆門牙，雙手拉著赭黃披肩，平常 |
| `portraits/boy-sad.webp` | 小布（難過） | 888×1024 WebP，透明背景 | 163488 | `b7de028c6db7bde9fe6f09abdb3f6ca756b67acda3d397535d466d831d4ad147` | ImageGen、ImageMagick，中古奇幻半身立繪，左上暖色輪廓光，八歲男孩，過大補丁軟帽、金棕捲髮、缺一顆門牙，雙手拉著赭黃披肩，難過 |
| `portraits/mira-neutral.webp` | 米菈（平常） | 866×1024 WebP，透明背景 | 134680 | `dd1a216498cd25683087684e803b9cbb8d4fcaebcc276f99e72592d755d9eebf` | ImageGen、ImageMagick，中古奇幻半身立繪，左上暖色輪廓光，十歲礦工女兒，深棕短髮、磚紅斗篷與深藍衣袖，手捧擦亮的黃銅小礦燈，平常 |
| `portraits/mira-smile.webp` | 米菈（笑） | 866×1024 WebP，透明背景 | 134750 | `e27ed3b54f49b87aca9aea844d8b193fce16e8cc67543965e862fec66d0e875e` | ImageGen、ImageMagick，中古奇幻半身立繪，左上暖色輪廓光，十歲礦工女兒，深棕短髮、磚紅斗篷與深藍衣袖，手捧擦亮的黃銅小礦燈，笑 |
| `scenes/ch-g5-silent-granary--t01.webp` | 第四十一頁・第一章〈車輪唱歌的路〉 | 1080×720 WebP，不透明 | 196268 | `3b8a267016660d1adb305b58a5d37988ea81023262b97e42bf871b492158364a` | ImageGen、ImageMagick，參照補頁人與幼龍的地圖背影，午夜從石屋門口仰望雪線，山壁外有紅火、內有黃燈，深藍水彩與墨線淡入羊皮紙 |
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
| `ref/npc-martha.webp` | 三燈港人物設定稿：瑪莎 | 1600×1000 WebP | 144428 | `581ee577866f472012abf73e8520234f95eeffdb71ef28e9be30891ba0144296` | ImageGen、ImageMagick、SVG，五十歲旅店主人，深棕灰髮盤髻，海風吹紅單頰，深藍裙與白圍裙，木碗湯匙托盤，身高 1.62 公尺，對照希爾薇 1.60 公尺剪影 |
| `ref/npc-hank.webp` | 三燈港人物設定稿：漢克 | 1600×1000 WebP | 167436 | `9f8ba56b2882070f224e58be31364114addb30ff77100dfd2f46683a5db1971c` | ImageGen、ImageMagick、SVG，五十五歲掌鐘人，灰短鬍、厚呢帽與深綠油布外衣，防風提燈與鐘繩，身高 1.74 公尺，對照希爾薇 1.60 公尺剪影 |
| `ref/npc-anno.webp` | 三燈港人物設定稿：安諾 | 1600×1000 WebP | 138310 | `3922702754bb39225908e3377c7e376472fe6df106aa4e7f066687f6bc0781a9` | ImageGen、ImageMagick、SVG，二十二歲船匠學徒，濃眉、深棕髮夾著刨花，棕色背心，刻刀入鞘，身高 1.77 公尺，對照希爾薇 1.60 公尺剪影 |
| `ref/npc-tilly.webp` | 三燈港人物設定稿：蒂莉 | 1600×1000 WebP | 164256 | `4c36182d6397177ae58353179e30f388ea8b47dd491af9772cf395ad12d0d5ef` | ImageGen、ImageMagick、SVG，九歲女孩，深棕辮子一長一短，過大的圍裙、條紋襪與疊起的木碗，身高 1.30 公尺，對照希爾薇 1.60 公尺剪影 |
| `ref/npc-shipwright.webp` | 三燈港人物設定稿：歐文 | 1600×1000 WebP | 169920 | `90c8fd5a97462f54e559e2882786820ad641af7cff27afcb13e67cbb7277fbec` | ImageGen、ImageMagick、SVG，七十歲老船匠，禿頂、長白鬍夾著刨花，多口袋帆布圍裙與摸亮的鐵釘，身高 1.65 公尺，對照希爾薇 1.60 公尺剪影 |
| `ref/npc-cora.webp` | 三燈港人物設定稿：珂拉 | 1600×1000 WebP | 158524 | `ae2f4444fbe51ae00f167c93e19398d345667b5e40823c0f08baa19285d5633a` | ImageGen、ImageMagick、SVG，回憶中十五歲的少女，唱歌時張著嘴，深棕雙辮、旅行斗篷與布包，身高 1.56 公尺，對照希爾薇 1.60 公尺剪影 |
| `map/npc-finn.webp` | 芬恩地圖立牌 | 512×768 WebP，透明背景 | 13082 | `6c066bc3438e123b61a1047aae1fece97f52b1e67639df81b37fec57d4ab2129` | ImageGen、ImageMagick，中古歐洲奇幻，海民商人，頭巾、金耳環與比肩膀寬的木背架，正面站姿，依立繪配色，左上光，無地面陰影 |
| `map/npc-clerk.webp` | C14 燭匠地圖立牌，正面 | 512×768 WebP，透明背景 | 12584 | `90cf1cc816c346694e0e91562a12e634ee9806dad5caf523ee9ff66905551ff2` | ImageGen、ImageMagick，依燭匠設定圖與頭像統一灰金色髮髻、燭芯鑷子、紅裙與芥末黃蠟漬圍裙，手持燭臺，正面，沿用舊圖 217 像素實高與腳底定位 |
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
| `map/in-hearth.webp` | 石砌壁爐 | 356×440 WebP，透明背景 | 53288 | `793fc5cae249fe2317bca53dc1d6e14f92eeb02c5ea9d4951ca916e5421ae36c` | ImageGen、ImageMagick，中古奇幻室內立牌，明火、懸在爐心的黑鐵燉鍋與銅壺，正面略俯視、左上光、無地面陰影 |
| `map/in-bookshelf.webp` | 橡木書架 | 188×344 WebP，透明背景 | 23770 | `24c53a8dfd2106fc800d29302781bd6e35f545830e1d61b469590694ed69029b` | ImageGen、ImageMagick，中古奇幻室內立牌，四層精裝書、紅繩卷軸與百合木雕，正面略俯視、左上光、無地面陰影 |
| `map/in-desk.webp` | 書桌 | 192×188 WebP，透明背景 | 12250 | `bb47dfdd39ce017187d1ba3ebf1e67d9f4e118f29ee9a22078a54d5aaae82019` | ImageGen、ImageMagick，中古奇幻室內立牌，攤開的帳冊、紅書籤、墨水壺、鵝毛筆與兩截殘燭，正面略俯視、左上光、無地面陰影 |
| `map/in-bed.webp` | 拼布床鋪 | 160×304 WebP，透明背景 | 18108 | `f5c1e9a5bd6bf5d52b808bf2423e1d7f960e24fee0174a387c29582b1f29b37a` | ImageGen、ImageMagick，中古奇幻室內立牌，奶白枕頭與紅金藍綠舊布被，長向朝下，正面略俯視、左上光、無地面陰影 |
| `map/in-table.webp` | 矮桌和凳子 | 364×232 WebP，透明背景 | 30258 | `ec70f0a66fbaa54f6628f5991719faefa267dd2bc5e822341ff5c1cc5d26f4d9` | ImageGen、ImageMagick，中古奇幻室內立牌，長桌下收著矮凳，燭淚從桌角垂到桌腳，正面略俯視、左上光、無地面陰影 |
| `map/in-ladder.webp` | 閣樓木梯 | 168×440 WebP，透明背景 | 24600 | `ea4dc086b5cc29d48d585657116d3da9f8ae56f320e26e6f07c79c8e6310d069` | ImageGen、ImageMagick，中古奇幻室內立牌，麻繩綁住兩端的九級木梯，踏板間鏤空，正面略俯視、左上光、無地面陰影 |
| `map/in-sacks.webp` | 麥袋與空麻袋 | 324×236 WebP，透明背景 | 28124 | `a228d493b46ca8338ab0c7cd99944108da29ee0b23cc32e96e84568fb40068af` | ImageGen、ImageMagick，中古奇幻室內立牌，兩個草繩結與折好的空麻袋，布上織著雙紅條，正面略俯視、左上光、無地面陰影 |
| `map/in-door.webp` | 石拱木門 | 232×328 WebP，透明背景 | 29040 | `a00a487568f8ed60f829fbaae6733f496a51b8d8d171b1af7c702f99b85f1ced` | ImageGen、ImageMagick，中古奇幻室內立牌，圓拱石框、直木板、兩道鍛鐵鉸鏈與圓門環，正面略俯視、左上光、無地面陰影 |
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
| `map/tree-oak-1.webp` | 夏綠橡樹甲 | 388×548 WebP，透明背景 | 36654 | `ad75c1ca0a6ad969f16ff97e8c83dbf2f02cb2de4c260210ca5703093afa55ee` | ImageGen、ImageMagick，中古歐洲奇幻，挺立老橡樹與層疊嫩綠樹冠，大色塊明暗、深色輪廓，光從左上來，無地面投影 |
| `map/tree-oak-2.webp` | 夏綠橡樹乙 | 524×460 WebP，透明背景 | 40076 | `e7f4be355929e3a77ef0f5d169220447c73e21282764ef0e7d950618432db7a5` | ImageGen、ImageMagick，中古歐洲奇幻，古橡樹雙幹向外分岔，明亮寬冠，大色塊明暗、深色輪廓，光從左上來，無地面投影 |
| `map/tree-oak-3.webp` | 夏綠橡樹丙 | 652×432 WebP，透明背景 | 33602 | `67fb915939021cd6c683ceb89579092eb5055387853a5ecefa11d8498129d454` | ImageGen、ImageMagick，中古歐洲奇幻，迎風曲幹橡樹，深綠樹冠向右舒展，大色塊明暗、深色輪廓，光從左上來，無地面投影 |
| `map/tree-pine.webp` | 松樹 | 408×568 WebP，透明背景 | 29666 | `bfe6ad2809dc1f6ef169cdfc1157693b3442d7e1ed782fd9ec04e91284b6d61b` | ImageGen、ImageMagick，中古歐洲奇幻，森林綠松樹，錐形樹冠與層疊枝葉，大色塊明暗、深色輪廓，光從左上來，無地面投影 |
| `map/tree-birch.webp` | 白樺 | 380×556 WebP，透明背景 | 42900 | `739e23fa5e85492d5f40f357dcee040260a63799e0747b6fc8083b9283213c1c` | ImageGen、ImageMagick，中古歐洲奇幻，白色斑紋樹幹，嫩綠樹葉下垂，大色塊明暗、深色輪廓，光從左上來，無地面投影 |
| `map/bush.webp` | 灌木 | 208×172 WebP，透明背景 | 9874 | `b6d7995bf269b7c7c5c9c79f8f4890e377983325ac981d3d4e9c331900ce4dc8` | ImageGen、ImageMagick，中古歐洲奇幻，夏綠野薔薇灌木與紅色果實，大色塊明暗、深色輪廓，光從左上來，無地面投影 |
| `map/rock-a.webp` | 岩石甲 | 276×208 WebP，透明背景 | 9884 | `c1c8bf429eb42a956e7e7acab4cabdf1c52d520069aa3bf26e1aa1860356b426` | ImageGen、ImageMagick，中古歐洲奇幻，粗圓岩石，邊緣覆苔，大色塊明暗、深色輪廓，光從左上來，無地面投影 |
| `map/rock-b.webp` | 岩石乙 | 280×232 WebP，透明背景 | 9676 | `91496e6aab09cfa5e2d0b76975e12bbb4a3629ede8ea594cf3ee18ce3efbba41` | ImageGen、ImageMagick，中古歐洲奇幻，稜角岩塊與一線白色石英，大色塊明暗、深色輪廓，光從左上來，無地面投影 |
| `map/cliff.webp` | 山壁 | 316×268 WebP，透明背景 | 15584 | `3253ee3287011b7f7a98d10e3e7e9f11fbdda73c0bef8e758e55264267e647b6` | ImageGen、ImageMagick，中古歐洲奇幻，直立陡峭灰色岩層，崖頂草皮，大色塊明暗、深色輪廓，光從左上來，無地面投影 |
| `battle/three-lamps-harbor.webp` | 三燈港戰鬥背景 | 1600×900 WebP | 279148 | `391003984a840c3a2c58451f77500a07bc381387432c4ec3f72a42f194de8d85` | ImageGen、ImageMagick，霧中的黃昏石棧橋，兩燈亮、一燈熄，漁網與木箱置於邊緣，中央留空 |
| `battle/thunder-cliff.webp` | 雷痕崖戰鬥背景 | 1600×900 WebP | 325792 | `5c6844bbadd852f4dfd1985e589a5632691cd85c483a98fb51b4260b44a7cec0` | ImageGen、ImageMagick，暴風前的高原，東歪的樹與石堆路標，遠方雲下閃過一道細光 |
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
| `foes/net-crab-blank.webp` | 解不開結的補網蟹・失名 | 1024×720 WebP，透明背景 | 134496 | `8d2ec8c898895a23eb4b875146693b03e1081d824b866f806fa717d7827c29e4` | ImageGen、ImageMagick，三燈港補網蟹向左，青灰濕甲、鏽紅雙鉗，打死結的漁網纏住腳，背上卡著木梭與軟木浮子，右側甲殼與腳褪成羊皮紙墨線 |
| `scenes/ch-g0-last-line--b13.webp` | 序章〈最後一行〉希爾薇行禮 | 1080×720 WebP，不透明 | 217318 | `225833f15635392fd5d6a8b6149e594ea01cabc8b2cc14ea890c79290f222f4b` | ImageGen、ImageMagick，清晨城門下，希爾薇向抱書的孩子行禮，幼龍探頭望她，河畔山路蜿蜒經過水車，水彩墨線淡入羊皮紙 |
| `scenes/ch-g3-harbor-bowl--t01.webp` | 第五只碗・第一章〈往海邊走〉 | 1080×720 WebP，不透明 | 213106 | `ab181299d01c168275c847b4578fdb6ab79b41137d962dee6f80d71d54012f9b` | ImageGen、ImageMagick，黃昏三燈港，希爾薇護住孩子，幼龍從斗篷裡探鼻，兩燈照著潮水，遠處鐘架只剩斷繩，水彩墨線淡入羊皮紙 |
| `foes/net-crab-charge.webp` | 補網蟹・收緊漁網與復名 | 1024x720 WebP | 132060 | `cfe2353a84f7bf00ac504cacf3cc88cc745b7b326ce0ef4a902f8ce64dbae6cc` | ImageGen 依失名原稿繪製、ImageMagick 分切與轉檔，透明底 |
| `foes/net-crab-restored.webp` | 補網蟹・收緊漁網與復名 | 1024x720 WebP | 131194 | `bfca547418a6a11cac7cd994eedcbeb72b0da891beb4b7aa4d32549c7f3505b2` | ImageGen 依失名原稿繪製、ImageMagick 分切與轉檔，透明底 |
| `foes/cairn-hound-blank.webp` | 石堆犬失名 | 1024×840 WebP，透明背景 | 143872 | `a37fba00d1862e8413d08d4eb8cb7c67ea73268ec5c578469ba877dd0479e924` | ImageGen、ImageMagick，中古奇幻圖鑑，石堆犬向左，後腿和尾巴褪成羊皮紙色，浮石以墨線相連，左上光、手繪墨線 |
| `foes/cairn-hound-charge.webp` | 石堆犬蓄力 | 1024×840 WebP，透明背景 | 146546 | `400a7a9a53e3dabe5aeb1c2332be6007600d2edacf042b7d7697c49b5fc3cd2b` | ImageGen、ImageMagick，中古奇幻圖鑑，石堆犬向左，前腳壓低，背上石片豎起，左上光、手繪墨線 |
| `foes/cairn-hound-restored.webp` | 石堆犬復名 | 1024×840 WebP，透明背景 | 93652 | `ebdf141c47780eb7e63f367241ff8f2ee99e7f2c491e06b9d66761fd3f3be919` | ImageGen、ImageMagick，中古奇幻圖鑑，石堆犬向左，石片歸位，端坐頂著一顆小石子，左上光、手繪墨線 |
| `items/item-sack-grip-gloves.webp` | 扛麥手套 | 256×256 WebP，透明背景 | 11922 | `dde29d108c9301d400f1aac07306906e48cb4d567b65557a3472a9d5418f13b7` | ImageGen、ImageMagick，石磨鎮物品圖示，掌心有麻布壓痕的粗皮補片 |
| `items/item-millstone-ring.webp` | 小磨盤銅戒 | 256×256 WebP，透明背景 | 11242 | `336b179c72ea47ea6e451fa2fa3a000e73bddbaf174ec7ebc4f8f65283acff63` | ImageGen、ImageMagick，石磨鎮物品圖示，銅戒上兩層磨盤共用一根軸 |
| `items/item-loft-key-belt.webp` | 閣樓鑰匙帶 | 256×256 WebP，透明背景 | 12692 | `046fd39d9df1feac6dca6a55d233edfca2fd775bc0c815996b57065cc25b10e1` | ImageGen、ImageMagick，石磨鎮物品圖示，紅布包住鑰匙環的舊皮帶 |
| `items/item-rain-brim-helm.webp` | 旅人擋雨盔 | 256×256 WebP，透明背景 | 9796 | `0d714288151687b8802c5fe6c4fff4345c1a03e79145edb429c5d24c23921c69` | ImageGen、ImageMagick，石磨鎮物品圖示，盔沿兩旁的導水溝與下巴扣帶 |
| `items/item-wayfarer-belt.webp` | 旅人雙面腰帶 | 256×256 WebP，透明背景 | 15118 | `234aa930915c94900992aa8a3b9411e4cda47cef89eb516fe7b97f241d8b8dab` | ImageGen、ImageMagick，石磨鎮物品圖示，捲起的羊毛襯裡與牛皮腰帶 |
| `items/item-first-flight-bell.webp` | 試飛小銅鈴 | 512×512 WebP，透明背景 | 20638 | `228cc46d5f3d5c124f7e045493139e60b1b68216180d536263f5b2cb02eba6f1` | ImageGen、ImageMagick，石磨鎮物品圖示，藍繩穿過帶翼紋的小銅鈴 |
| `items/item-ox-hoof-flint.webp` | 石牛蹄下的火石 | 256×256 WebP，透明背景 | 11320 | `88b08368cc53236727025da58e553bf94714b618b4c0b78ab52b0560f1da0a56` | ImageGen、ImageMagick，石磨鎮物品圖示，石灰外殼下露出深色火石 |
| `items/item-wyvern-wing-trim.webp` | 飛龍的金邊紙 | 256×256 WebP，透明背景 | 10890 | `1bf3894bb0c3b07972068a9cc5153db7a93c301f8c3cb0b54532cd00fa280154` | ImageGen、ImageMagick，石磨鎮物品圖示，殘存金葉的羊皮紙花邊 |
| `items/item-waterwheel-pin.webp` | 水車木釘 | 256×256 WebP，透明背景 | 7518 | `05c48c2d897fdace06f108194bb1e0eca58172c71c3edd485164a60c2fe6aa34` | ImageGen、ImageMagick，石磨鎮物品圖示，一端泡黑、一端剛削過的橡木釘 |
| `items/item-guest-thumbcake.webp` | 留客麥餅 | 256×256 WebP，透明背景 | 13286 | `f79658bb7d9ca1b9456fee4e04770ee7e8998ac63c65e26e35fc7b7a8876c09e` | ImageGen、ImageMagick，石磨鎮物品圖示，木盤中三塊留著拇指印的麥餅 |
| `items/item-hearth-bean-stew.webp` | 爐邊燉豆 | 256×256 WebP，透明背景 | 11934 | `35831e429fe35fe1aa56ae174cb13bd2068daadfa6be93a4740e30a73ad50d5b` | ImageGen、ImageMagick，石磨鎮物品圖示，雙耳鐵鍋裡的白豆和蕪菁 |
| `items/item-honeycomb-wafer.webp` | 蜂巢脆餅 | 256×256 WebP，透明背景 | 14180 | `766429a1a156427f0cccc99356c35692a4ca350ff8d52336e40386e3d6f78b32` | ImageGen、ImageMagick，石磨鎮物品圖示，蜂巢紋的薄脆麥餅與蜂蜜 |
| `items/item-wheat-swallow.webp` | 麥稈燕子 | 256×256 WebP，透明背景 | 11312 | `3b621b1a056355252d20d5af255639ec8aca777e9d7e66282f01d04ed55988e3` | ImageGen、ImageMagick，石磨鎮物品圖示，麥稈編成的燕子與掛繩 |
| `items/item-mill-window-box.webp` | 磨坊花槽 | 256×256 WebP，透明背景 | 19066 | `f409eb639462c887847168377123c90cbe71e2e7bb452a61b0c07e0e0ed8a2b9` | ImageGen、ImageMagick，石磨鎮物品圖示，舊水槽裡開滿藍色矢車菊 |
| `items/item-harvest-rocker.webp` | 麥穗搖椅 | 256×256 WebP，透明背景 | 14458 | `ed11fd427e773ad4ec5761dd0a4fde39ec96e0a1e3ca3ba6be3d07e63374b41f` | ImageGen、ImageMagick，石磨鎮物品圖示，刻有麥穗的椅背為幼龍尾巴留了空隙 |
| `items/item-mill-fish-head.webp` | 魚頭木牌 | 256×256 WebP，透明背景 | 12686 | `3951057bebd8d4a8c486ab1c3450ccbd7930b5101f13de0cb5ed654d6589c210` | ImageGen、ImageMagick，石磨鎮物品圖示，對開木牌的左半，魚嘴穿了麻繩 |
| `items/item-seventh-rung-wedge.webp` | 梯子下的木片 | 256×256 WebP，透明背景 | 7778 | `348515983556e4790d9ae84e93c09ad96b6a4de14d74c310cb62df8894f01a78` | ImageGen、ImageMagick，石磨鎮物品圖示，前薄後厚的三角木楔 |
| `items/item-finns-wind-pouch.webp` | 芬恩的空布袋 | 256×256 WebP，透明背景 | 16004 | `42b1eaeff6ccdda8b9ccf0fe71fefaa19affc99deb2e2e6b9473e80e4a71a587` | ImageGen、ImageMagick，石磨鎮物品圖示，袋底沾著鹽粒的束口布袋 |
| `items/item-guest-quilt-square.webp` | 藍格子布角 | 256×256 WebP，透明背景 | 22882 | `b782977afb337e62bfdf709106af43a2a7909bc9b49aadbf165fdaaae216e14c` | ImageGen、ImageMagick，石磨鎮物品圖示，藍白格子布與鬚邊 |
| `items/item-mill-fish-tail.webp` | 魚尾木牌 | 256×256 WebP，透明背景 | 13538 | `fec50712c5fec7a7e78026acad2868b4bb7011129177fb9712040d29831b005b` | ImageGen、ImageMagick，石磨鎮物品圖示，對開木牌的右半，魚尾塗了紅漆 |
| `items/item-open-house-knocker.webp` | 卸下的門環 | 256×256 WebP，透明背景 | 9942 | `7d59fd72c8ce5c780f92f988dfcb8721a7faff74bb6ae97672a5d96fb8954ec9` | ImageGen、ImageMagick，石磨鎮物品圖示，座上留著兩枚彎釘的舊鐵門環 |
| `items/item-calf-stone-shoe.webp` | 小石牛的鞋 | 256×256 WebP，透明背景 | 17386 | `3aaf61800e17a292a171e6c9e104ec5293ea1bf5e8486f933e3150391a25f6de` | ImageGen、ImageMagick，石磨鎮物品圖示，石片上刻有牛蹄形凹槽 |
| `items/item-sill-tapping-spoon.webp` | 窗邊的木匙 | 256×256 WebP，透明背景 | 6062 | `94ebcd8a779e85632cdc19ee4dc1e83e3485c2e1d9ebc1a12017931a6ab9f83a` | ImageGen、ImageMagick，石磨鎮物品圖示，木柄邊緣磨出小溝的湯匙 |
| `scenes/ch-g3-harbor-bowl--k01.webp` | 章回轉折・解開繩結與發現帳本 | 1080x720 WebP | 210836 | `63afdefef0eb074092e1f87234b4ca83b984e7c86c3f7a527cbe8905e605134a` | ImageGen 依核可的章回風格繪製，ImageMagick 轉檔 |
| `scenes/ch-g5-silent-granary--n01.webp` | 章回轉折・解開繩結與發現帳本 | 1080x720 WebP | 214222 | `43dfff873bf20440e22cf16b9ef2f6051050c4a1bbf8909b51c2d9e5bc54fe87` | ImageGen 依核可的章回風格繪製，ImageMagick 轉檔 |
| `battle/chime-watch.webp` | 風鈴哨塔戰鬥背景 | 1600×900 WebP | 318904 | `ba845121d6d89fa3c982a12432e698c3f6f7508594c4b3121adf83918ec147c8` | ImageGen、ImageMagick，雲海上的石造塔頂，十二組銅管風鈴靜垂，左端繫布條，下方三分之一留作平地 |
| `battle/east-post.webp` | 東境哨站戰鬥背景 | 1600×900 WebP | 291544 | `7b8a0c92849f42f326466998559e23f7f76510bd089143f5fb15b49257b6fdfa` | ImageGen、ImageMagick，晨霧中的營地，烽火台旁有拒馬，空旗座立在瞭望台前，下方三分之一留作平地 |
| `battle/turnback-reef.webp` | 回頭礁戰鬥背景 | 1600×900 WebP | 306236 | `808909df595b1f3c939118451ac5ecd05fc6879995a920bd1ffb82444b309ff0` | ImageGen、ImageMagick，退潮的濕亮礁岸，沉船僅餘半截，桅杆繫著褪色紅緞帶，下方三分之一留作平地 |
| `battle/east-bridge.webp` | 東橋遺址戰鬥背景 | 1600×900 WebP | 318832 | `e031938026220c2e83862ebde42a6ab8a659939c46f76f855930bdbb2cd17a27` | ImageGen、ImageMagick，乾河床旁立著舊界碑，夕陽照過石拱橋斷處，下方三分之一留作平地 |
| `battle/tower-scales.webp` | 衡塔對證・演出試稿 | 1600x900 WebP | 286858 | `f9ca04f6a1a0e954f9cb8dc2f94324efac84cb452ee92381c3afc56dd0c4fa5f` | ImageGen、ImageMagick。依葛蘭設定稿與第四十一頁製作，天平另以程式繪製 |
| `battle/masters/glenn-stand.webp` | 衡塔對證・演出試稿 | 704x1024 WebP | 110996 | `5ea902ea6dca5409b93387b5c818bd489ea7bc2e030166d7561647821aad9a27` | ImageGen、ImageMagick。依葛蘭設定稿與第四十一頁製作，天平另以程式繪製 |
| `battle/masters/glenn-yield.webp` | 衡塔對證・演出試稿 | 704x1024 WebP | 108926 | `169087d0e4b8063e085e5f2d110df611e638e51e9a90e290528a71a62569ee80` | ImageGen、ImageMagick。依葛蘭設定稿與第四十一頁製作，天平另以程式繪製 |
| `scenes/ch-g3-millstone-wall--n10.webp` | 石牛復名・山林與藍鵲 | 1080x720 WebP | 217488 | `890677d8a9219391ed9a4c035a10f30d4ec42a3898804a7231d08bffb2686acc` | ImageGen 原創、ImageMagick 轉檔，參照石牛設定，生態查證見 ART-DIRECTION.md |
| `ref/npc-ruben.webp` | 雷痕崖人物設定圖 · 魯本 | 1600×1000 WebP，羊皮紙色底 | 168328 | `cfea12f34a964714be556651a9da21c63633993549d8084ef0a729ca14e09e22` | ImageGen、ImageMagick 與專案共用設定圖版面，60 歲，1.72 公尺，寬鼻與花白鬍鬚，灰外套、牽手石和破洞手套，以希爾薇 1.60 公尺剪影對照 |
| `ref/npc-ike.webp` | 雷痕崖人物設定圖 · 艾克 | 1600×1000 WebP，羊皮紙色底 | 161236 | `b1c1fbc634f2d0b13cf36f16e1f4491afd260c57854e6e5a8680da3688ed2370` | ImageGen、ImageMagick 與專案共用設定圖版面，55 歲，1.70 公尺，寬鼻、刮淨鬍鬚，褐外套、低帽簷與留有茶印的半張紙條，以希爾薇 1.60 公尺剪影對照 |
| `ref/npc-cairn-man.webp` | 雷痕崖人物設定圖 · 阿石（洛伊） | 1600×1000 WebP，羊皮紙色底 | 152820 | `f55b523baaa2dd1e0f51caa05491699730c78d4444a22b8db6e37632452b2e7d` | ImageGen、ImageMagick 與專案共用設定圖版面，35 歲，1.73 公尺，栗色長髮、薄灰衫、扁石與三結羊毛鞋墊，以希爾薇 1.60 公尺剪影對照 |
| `ref/npc-salt-peddler.webp` | 雷痕崖人物設定圖 · 鹽販 | 1600×1000 WebP，羊皮紙色底 | 161882 | `733f630b4754abcb649b7afcf7ae6dae8b9e310ddfc36a1685bbfac09d097fd4` | ImageGen、ImageMagick 與專案共用設定圖版面，50 歲，1.70 公尺，紅臉、兩撮鬍子、寬邊帽、鹽漬外套、蠟布推車與驢子，以希爾薇 1.60 公尺剪影對照 |
| `ref/npc-boy.webp` | 石磨鎮與無聲穀窖・人物比例 | 1600x1000 WebP | 116764 | `7d40b944d164bb98cbd92319f5d444dc5e1069db10f0182bbaed43f6441e28a4` | ImageGen 依已核准的半身立繪繪製，以希爾薇 1.60 公尺及每公尺 475px 校準 |
| `ref/npc-thomas.webp` | 石磨鎮與無聲穀窖・人物比例 | 1600x1000 WebP | 124032 | `2c40aed4a4c9251ea54953b490e85ca9305ece2847c1bf5a9990b1eb35ea81d3` | ImageGen 依已核准的半身立繪繪製，以希爾薇 1.60 公尺及每公尺 475px 校準 |
| `ref/npc-mira.webp` | 石磨鎮與無聲穀窖・人物比例 | 1600x1000 WebP | 113718 | `69bb67b22288da193a37a0bcc88bad1a7eb11b19823474b9c401d4a2688bfa5c` | ImageGen 依已核准的半身立繪繪製，以希爾薇 1.60 公尺及每公尺 475px 校準 |
| `ref/npc-rose.webp` | 石磨鎮與無聲穀窖・人物比例 | 1600x1000 WebP | 133610 | `53c055f6aa9ae61871e93f81b357f0ee52b70f873c23e028eef96ea5f3dbbdec` | ImageGen 依已核准的半身立繪繪製，以希爾薇 1.60 公尺及每公尺 475px 校準 |
| `scenes/ch-g5-silent-granary--c01.webp` | 第四十一頁・熱湯、空倉、燈與重逢 | 1080x720 WebP | 198080 | `7d855a411492027ea34299510151adbf9824522dfcb3c193c697ab87bb87a9f6` | ImageGen 依巴特葛蘭設定與既有插圖繪製、ImageMagick 轉檔 |
| `scenes/ch-g5-silent-granary--t02.webp` | 第四十一頁・熱湯、空倉、燈與重逢 | 1080x720 WebP | 191808 | `9af74624a4e2ce693c80775a8d778cdc6e1ac0e1460950d7054f496c465d9130` | ImageGen 依巴特葛蘭設定與既有插圖繪製、ImageMagick 轉檔 |
| `scenes/ch-g5-silent-granary--p02.webp` | 第四十一頁・熱湯、空倉、燈與重逢 | 1080x720 WebP | 199970 | `1bc42b8c5cbb132fbef0cd94b4b6bc0fc21e8021136ce5b753ff355556fa2408` | ImageGen 依巴特葛蘭設定與既有插圖繪製、ImageMagick 轉檔 |
| `scenes/ch-g5-silent-granary--t04a.webp` | 第四十一頁・熱湯、空倉、燈與重逢 | 1080x720 WebP | 213986 | `22e5d7e73f70a3e5b93e658033eaf7c67c9cd65ed96d361fe38e558176564bcb` | ImageGen 依巴特葛蘭設定與既有插圖繪製、ImageMagick 轉檔 |
| `scenes/ch-g5-silent-granary--t04b.webp` | 第四十一頁・並肩守火 | 1080x720 WebP | 207268 | `cf7d4da6dbe222a15949a35b4d8098329aa1ca18a7a74ff749683f54272e895d` | ImageGen 依巴特、葛蘭與希爾薇設定繪製，確認門內空倉、ImageMagick 轉檔 |
| `ref/npc-shepherd.webp` | 葛妲人物設定圖 | 1600×1000 WebP | 160348 | `59c59a46372d9c201d35dd3d4b1bc0bc77e9738c6c70b28142da17725fca85a7` | ImageGen、ImageMagick、SVG，1.60 公尺，歪帽、三結收邊與十六道刻痕的彎頭牧杖，附希爾薇等比例剪影與色票 |
| `ref/npc-nisha.webp` | 妮莎人物設定圖 | 1600×1000 WebP | 157220 | `c4cead506eead186579f8859dd3295a213f0c0886f26cd85650697f0fd7c8401` | ImageGen、ImageMagick、SVG，1.35 公尺，承襲祖母的瞇眼笑，羊毛背心與綁髮的紅毛線，附希爾薇等比例剪影與色票 |
| `ref/npc-cian.webp` | 席恩人物設定圖 | 1600×1000 WebP | 130368 | `d4f7ab091b878f1d1a26ced534b9fc1cbec01772aaf3e314c9613cbd9f20c467` | ImageGen、ImageMagick、SVG，1.79 公尺，亞麻色束髮、沾泥深藍長袍、厚簿子與舊紙條，附希爾薇等比例剪影與色票 |
| `ref/npc-cian-boy.webp` | 少年席恩人物設定圖 | 1600×1000 WebP | 134798 | `3ba821d8efc96acbb18dd47297aeee52fbb12b538137f41f90bc04d0e6b54d31` | ImageGen、ImageMagick、SVG，1.58 公尺，十四歲短髮，袖口捲三摺，攜銅鈴舌布袋與結霜手套，附希爾薇等比例剪影與色票 |
| `ref/npc-elaine.webp` | 伊蓮人物設定圖 | 1600×1000 WebP | 161570 | `3d27b679b1d26112a4b28143f8db8c4ad2194987f9554599c50d38ee0824487a` | ImageGen、ImageMagick、SVG，1.72 公尺，深色亂髮、褪色星圖刺繡長袍與黃銅星盤，附希爾薇等比例剪影與色票 |
| `ref/npc-clerk.webp` | 石磨鎮、商鋪與礦工・人物設定 | 1600x1000 WebP | 111978 | `9a09fce9927d09b2660a5dbfc9b06f4f437d4f158d2d17891bc73a0336370b2d` | ImageGen 原創、ImageMagick 裁切轉檔，希爾薇 1.60m 比例對照 |
| `ref/npc-torben.webp` | 石磨鎮、商鋪與礦工・人物設定 | 1600x1000 WebP | 116636 | `22ee71474c6199856402a96b464104102ff5d310b92dc8b1a1236ba1ce19224c` | ImageGen 原創、ImageMagick 裁切轉檔，希爾薇 1.60m 比例對照 |
| `ref/npc-dugan.webp` | 石磨鎮、商鋪與礦工・人物設定 | 1600x1000 WebP | 117768 | `c7ffd5d419c99921483d76e0bbeebafac62a68ae875aa21dbedbc4f19f63548f` | ImageGen 原創、ImageMagick 裁切轉檔，希爾薇 1.60m 比例對照 |
| `ref/npc-ada.webp` | 石磨鎮、商鋪與礦工・人物設定 | 1600x1000 WebP | 107170 | `78844d755bf66f69e73ef9a0405b114ef885313e495ac8fc02f6a1b16664d6d2` | ImageGen 原創、ImageMagick 裁切轉檔，希爾薇 1.60m 比例對照 |
| `ref/npc-kober.webp` | 無聲穀窖與三燈港・人物設定 | 1600x1000 WebP | 109134 | `e6dbb3f4488884ff98190f916fbae9d7b9213b76f6e39d87894060285d2d5cb3` | ImageGen 依人物清單繪製、ImageMagick 裁切轉檔，希爾薇 1.60m 比例對照 |
| `ref/npc-finn.webp` | 無聲穀窖與三燈港・人物設定 | 1600x1000 WebP | 128778 | `4c7e09ca579d527ee7212738df3e3475ef417c2310093941db21466105fe6a11` | ImageGen 依人物清單繪製、ImageMagick 裁切轉檔，希爾薇 1.60m 比例對照 |
| `foes/lost-courier-horse-blank.webp` | 岔路旅店・信使馬三態 | 1024x1024 WebP | 135496 | `4013655fb72fe6033bd3a6479d30b4eb8795a355d5bf29e30b982c159c3d873d` | ImageGen 原創，以石牛的墨線與羊皮紙質感為準，ImageMagick 透明轉檔，蹄底 y=1018 |
| `foes/lost-courier-horse-charge.webp` | 岔路旅店・信使馬三態 | 1024x1024 WebP | 148446 | `1bbcc282e0e11ff00fb790b67f727dd42f52205035f3672063ea4de1808814ff` | ImageGen 原創，以石牛的墨線與羊皮紙質感為準，ImageMagick 透明轉檔，蹄底 y=1018 |
| `foes/lost-courier-horse-restored.webp` | 岔路旅店・信使馬三態 | 1024x1024 WebP | 141336 | `063c10c85784f21b1618b55355238783dabc3748ab1c91d6d28d4903ab85a562` | ImageGen 原創，以石牛的墨線與羊皮紙質感為準，ImageMagick 透明轉檔，蹄底 y=1018 |
| `items/item-quay-rope-boots.webp` | 繩底短靴 | 256×256 WebP，透明背景 | 13324 | `38194efb6828f445a854aafa769822bb4ea10411fe090216bc9a16beecae1754` | ImageGen、ImageMagick，三燈港物品圖示，繩編鞋底的碼頭短靴 |
| `items/item-oar-leather-vest.webp` | 划槳皮甲 | 256×256 WebP，透明背景 | 11286 | `26a55d021522304515cd81dbae8cc1ce2c38f2bddecfb23560ddffd473f26ed9` | ImageGen、ImageMagick，三燈港物品圖示，皮甲兩側留有弧形缺口，方便划槳 |
| `items/item-net-menders-mitts.webp` | 補網手套 | 256×256 WebP，透明背景 | 13252 | `779f32849f90d425b6092583d3289093c233e67a5177d1bd57fe4b9439348a7e` | ImageGen、ImageMagick，三燈港物品圖示，掌心和拇指補皮，兩根食指露出指尖 |
| `items/item-wayfarer-quilted-coat.webp` | 旅人厚布甲 | 256×256 WebP，透明背景 | 14186 | `6a74521b72de46f2e8544b14173c9c045f2ce0e6f27fc90037a9f5165b02e2b3` | ImageGen、ImageMagick，三燈港物品圖示，夾著羊毛的麻布護甲，左胸口有小口袋 |
| `items/item-mill-watch-brooch.webp` | 守夜銅扣 | 512×512 WebP，透明背景 | 43096 | `7c04afd096ad9c5ff7c0fdc3e8b7a7fd231cca7428f973387bb0b7172c5e0673` | ImageGen、ImageMagick，三燈港物品圖示，麥穗紋給人摸得發亮的舊銅扣 |
| `items/item-first-flight-crest.webp` | 小帆額帶 | 256×256 WebP，透明背景 | 7120 | `f1b01200c91d2fbae862d6476010940688db3643098710629f74447e631c0ada` | ImageGen、ImageMagick，三燈港物品圖示，額帶上縫著迎風揚起的三角小白帆 |
| `items/item-stamping-boots.webp` | 愛跺腳的靴子 | 256×256 WebP，透明背景 | 12188 | `58aa9ff48a34cabcbe141711285790b1b7237da9b697af72b0c3f19dd65b94db` | ImageGen、ImageMagick，三燈港物品圖示，兩隻自己跳起舞的紅靴，鞋跟有鐵片和微捲的墨線 |
| `items/item-mistbell-patina.webp` | 霧鐘的銅綠 | 256×256 WebP，透明背景 | 15656 | `337cde69ff8e216b1af370d537aec5b26fee63fd41c777c5bc1a073cbdd01fdc` | ImageGen、ImageMagick，三燈港物品圖示，一片曲面銅綠，帶有鐘口葉紋 |
| `items/item-treant-bud-scales.webp` | 老樹人的芽衣 | 256×256 WebP，透明背景 | 9276 | `b386250ef7810ad1f4d916efe0dcb3f5d035640fcbb9c5ba0ee80640b4595272` | ImageGen、ImageMagick，三燈港物品圖示，褐色薄殼裡還帶了初春的嫩綠 |
| `items/item-pitch-shaving.webp` | 船棚松脂 | 256×256 WebP，透明背景 | 11970 | `f5c6bf266c238e6e6b3e4e8e5654bd579b6708bb2025437d9137e18fd65429ad` | ImageGen、ImageMagick，三燈港物品圖示，琥珀色松脂裡黏著一點木屑 |
| `scenes/ch-g5-silent-granary--t03.webp` | 第四十一頁・稻草站過的夜 | 1080x720 WebP | 196852 | `6d3d15da8405706e5c18d3945e58faf2ca61d680b58a7d67a82ef2fed70fb57a` | ImageGen 依寇爾設定、復名稻草騎士和空倉插圖繪製，ImageMagick 轉檔 |
| `portraits/tilly-neutral.webp` | 蒂莉（平常） | 731×1024 WebP，透明背景 | 160920 | `064379fca958cb0db564bae88fa35c8dc72981d5c0f0e22b289a843d82828e97` | ImageGen、ImageMagick，沿用 C10 人物設定原稿裁成半身立繪，深棕長短辮、寬大圍裙，抱著五只疊起的木碗 |
| `portraits/ruben-neutral.webp` | 魯本（平常） | 903×1024 WebP，透明背景 | 182098 | `f86162545256fd6cbdee3f3188be8fd281d1d32403cc20cba2336984f5faa31f` | ImageGen、ImageMagick，沿用 C10 人物設定原稿裁成半身立繪，寬鼻、花白大鬍子，破手套捧著砌牆石 |
| `portraits/nisha-neutral.webp` | 妮莎（平常） | 743×1024 WebP，透明背景 | 150900 | `4f1016567fc4151a7a6cb34b8f741be5c7ed7c31c9f0b63e2f99e5a039827eb4` | ImageGen、ImageMagick，沿用 C10 人物設定原稿裁成半身立繪，紅毛線綁辮、袖口沾羊毛，雙手捧著一團紅毛線 |
| `portraits/ike-neutral.webp` | 艾克（平常） | 847×1024 WebP，透明背景 | 150788 | `57eaa6aca80ea50c94f6142889d6f6eb69d59709de0c546006f71c2a8c063d55` | ImageGen、ImageMagick，沿用 C10 人物設定原稿裁成半身立繪，寬鼻、褐外套，壓低帽子，手持半張舊紙條 |
| `maps/stamps/castle.webp` | 長明城圖章 | 1520×1320 WebP，透明背景 | 119292 | `41bdfd400088433e37acf8b6b8c4a0439a264713019925ed92340a74bc1caef1` | ImageGen、ImageMagick，中古手繪地圖，山丘上的五座紅頂塔，中央長明塔最高，塔頂燃著金色火光，褐墨淡彩、底部中央定位 |
| `maps/stamps/millstone.webp` | 石磨鎮圖章 | 640×480 WebP，透明背景 | 47806 | `9a38c72088df2b5fde2d7e33ac93f39afa3ec5fb95a34ba5db4c048f53200bc3` | ImageGen、ImageMagick，中古手繪地圖，水車磨坊與紅瓦圓頂糧倉，褐墨淡彩、底部中央定位 |
| `maps/stamps/oak-1.webp` | 闊葉樹叢圖章 | 240×272 WebP，透明背景 | 8796 | `2bd822d324e80eb5d503dcc2bfdf79245f45756e1272d97f68e5ccd7c4468f00` | ImageGen、ImageMagick，中古手繪地圖，闊葉樹冠連成一叢，右側排線、樹幹底部收線，褐墨淡彩、底部中央定位 |
| `battle/looks/frost-idle.webp` | 霜晶少年龍待機 | 1200×1024 WebP，透明背景 | 178438 | `a6b6f76af2f4ca837889a3b88fd2b047ca5c49890f4863f6140f372f94d2029c` | ImageGen、ImageMagick，依銀白少年龍姿勢與龍族圖鑑繪製，冰藍晶角與霜紋翼膜，緋紅披巾，腳底中心 (480, 992) |
| `battle/looks/frost-breath.webp` | 霜晶少年龍吐息 | 1200×1024 WebP，透明背景 | 174816 | `03b1b62f51092a66de2cdeec6b6182f2fd2c3753bee8875139036db0511c7630` | ImageGen、ImageMagick，依銀白少年龍姿勢與龍族圖鑑繪製，冰藍晶角與霜紋翼膜，緋紅披巾，腳底中心 (480, 992) |
| `battle/looks/frost-hurt.webp` | 霜晶少年龍受擊 | 1200×1024 WebP，透明背景 | 129912 | `f5fae378d12d6af896bad494aacca1fe7dd74d38cc28109798fa62eed5b2dc0c` | ImageGen、ImageMagick，依銀白少年龍姿勢與龍族圖鑑繪製，冰藍晶角與霜紋翼膜，緋紅披巾，腳底中心 (480, 992) |
| `battle/looks/branch-idle.webp` | 森枝少年龍待機 | 1200×1024 WebP，透明背景 | 179020 | `753e753cde436d6080a07b8f8c197dc0b99a472b1c762eb667c742199c2defc8` | ImageGen、ImageMagick，依銀白少年龍姿勢與龍族圖鑑繪製，枝椏雙角與層疊綠葉翼，緋紅披巾，腳底中心 (480, 992) |
| `battle/looks/branch-breath.webp` | 森枝少年龍吐息 | 1200×1024 WebP，透明背景 | 174492 | `7e4b1d213ad131d5add408f14728545ec484ba193dc8bc7b1d47bad27e878880` | ImageGen、ImageMagick，依銀白少年龍姿勢與龍族圖鑑繪製，枝椏雙角與層疊綠葉翼，緋紅披巾，腳底中心 (480, 992) |
| `battle/looks/branch-hurt.webp` | 森枝少年龍受擊 | 1200×1024 WebP，透明背景 | 131172 | `667159e67e16e5e4c869f8cea40b120edc978bc813b95520a16a6d8be924ccb6` | ImageGen、ImageMagick，依銀白少年龍姿勢與龍族圖鑑繪製，枝椏雙角與層疊綠葉翼，緋紅披巾，腳底中心 (480, 992) |
| `battle/looks/cloud-idle.webp` | 流雲少年龍待機 | 1200×1024 WebP，透明背景 | 161756 | `cfd5536a19aa7d19924370a54a5707b1c6de3f6b9ee2ede0f65c64737f4be71c` | ImageGen、ImageMagick，依銀白少年龍姿勢與龍族圖鑑繪製，淡紫雲羽與細長捲角，緋紅披巾，腳底中心 (480, 992) |
| `battle/looks/cloud-breath.webp` | 流雲少年龍吐息 | 1200×1024 WebP，透明背景 | 165378 | `b5dd13cdd684262eadeb45bc1e270043bc19b1c6a878194b019379f8719539bf` | ImageGen、ImageMagick，依銀白少年龍姿勢與龍族圖鑑繪製，淡紫雲羽與細長捲角，緋紅披巾，腳底中心 (480, 992) |
| `battle/looks/cloud-hurt.webp` | 流雲少年龍受擊 | 1200×1024 WebP，透明背景 | 111816 | `b5eb44a4cb05c832e035d76a0396f411860bf117e1d29a7b563e54a9fadbc2af` | ImageGen、ImageMagick，依銀白少年龍姿勢與龍族圖鑑繪製，淡紫雲羽與細長捲角，緋紅披巾，腳底中心 (480, 992) |
| `battle/looks/rock-idle.webp` | 磐岩少年龍待機 | 1200×1024 WebP，透明背景 | 174808 | `e88d914b0ff03608a78d6e67166ad0c02e29a4e80cfcf8aca39b75a837e4651d` | ImageGen、ImageMagick，依銀白少年龍姿勢與龍族圖鑑繪製，盤曲羊角與岩金鎧鱗，緋紅披巾，腳底中心 (480, 992) |
| `battle/looks/rock-breath.webp` | 磐岩少年龍吐息 | 1200×1024 WebP，透明背景 | 177536 | `9de5df6e9fa3e591a90c1b287901b603b3a93872d68884e78ba91089945907ac` | ImageGen、ImageMagick，依銀白少年龍姿勢與龍族圖鑑繪製，盤曲羊角與岩金鎧鱗，緋紅披巾，腳底中心 (480, 992) |
| `battle/looks/rock-hurt.webp` | 磐岩少年龍受擊 | 1200×1024 WebP，透明背景 | 125498 | `29a9c939999efa157b68542438d2e75dd88d4c322e609bfb35a620e6063d3b4e` | ImageGen、ImageMagick，依銀白少年龍姿勢與龍族圖鑑繪製，盤曲羊角與岩金鎧鱗，緋紅披巾，腳底中心 (480, 992) |
| `foes/tankard-imp-blank.webp` | 岔路旅店與封印書庫・酒杯小妖及書蠹三態 | 640x1024 WebP | 77220 | `5fbb019582abd9f7d0e80d0a117ee4d72a41a419a1fb23c75cee15ee50d2004f` | ImageGen 原創、ImageMagick 切分校準，透明底，腳底 y=1018 |
| `foes/tankard-imp-charge.webp` | 岔路旅店與封印書庫・酒杯小妖及書蠹三態 | 640x1024 WebP | 104602 | `8c3a83686a12fc4d563376af6f93457df42cbf76685d8afd99cd06428f4c98c7` | ImageGen 原創、ImageMagick 切分校準，透明底，腳底 y=1018 |
| `foes/tankard-imp-restored.webp` | 岔路旅店與封印書庫・酒杯小妖及書蠹三態 | 640x1024 WebP | 79324 | `ccf3bab05f804832bb7329520a84714eb83a2444629f5c4e383c1faf346dcf92` | ImageGen 原創、ImageMagick 切分校準，透明底，腳底 y=1018 |
| `foes/bookworm-blank.webp` | 岔路旅店與封印書庫・酒杯小妖及書蠹三態 | 800x1024 WebP | 79992 | `0973597002e9c4558f99ed6c44ccc54c86b8a4331234c5c08dda4fb2eb6c7fdc` | ImageGen 原創、ImageMagick 切分校準，透明底，腳底 y=1018 |
| `foes/bookworm-charge.webp` | 岔路旅店與封印書庫・酒杯小妖及書蠹三態 | 800x1024 WebP | 82076 | `f8c5b687b2003bc98d85ca13d3efa4605deee2211f3b6dd40cb973fbf4021a49` | ImageGen 原創、ImageMagick 切分校準，透明底，腳底 y=1018 |
| `foes/bookworm-restored.webp` | 岔路旅店與封印書庫・酒杯小妖及書蠹三態 | 800x1024 WebP | 86532 | `2fa019aa4e8b46697597c9060ca75f867092750a3431d31f57ee9027f31eeb4d` | ImageGen 原創、ImageMagick 切分校準，透明底，腳底 y=1018 |
| `items/item-kelp-twists.webp` | 海菜脆捲 | 256×256 WebP，透明背景 | 12026 | `7ad314aaf867c5a383a213e30464d7e53c1db7cb87b27c0f40c74568f17973b0` | ImageGen、ImageMagick，三燈港物品圖示，木盤上的中空海菜脆捲 |
| `items/item-harbor-fish-soup.webp` | 白蘿蔔魚湯 | 256×256 WebP，透明背景 | 11734 | `a0731bd207ae023632170f1ae728716450a8fc8f1aad9accaad1e0bd30fc132a` | ImageGen、ImageMagick，三燈港物品圖示，木碗裡盛著白蘿蔔片與銀皮魚肉 |
| `items/item-sailor-pear.webp` | 熱蜜烤梨 | 256×256 WebP，透明背景 | 12546 | `df5fc32551c205e0f79146312af385e789b44cffeeddb9a81f54e1b87ebee631` | ImageGen、ImageMagick，三燈港物品圖示，烤梨填入碎胡桃，蜂蜜流到藍釉盤裡 |
| `items/item-tide-shell-rosette.webp` | 貝殼小花 | 256×256 WebP，透明背景 | 16146 | `84f870f6d8fec5267113adf3aac07abefe39259ee2427ef1da927499700aabd4` | ImageGen、ImageMagick，三燈港物品圖示，五片貝殼圍著麻繩結 |
| `items/item-quay-net-hammock.webp` | 補花吊床 | 256×256 WebP，透明背景 | 23148 | `02df9ce38f0b6e78d805eea89fb2d59e3cda884a4a2e4b0cb367e2c74ff431a3` | ImageGen、ImageMagick，三燈港物品圖示，漁網上織補的七朵彩花 |
| `items/item-three-light-beacon.webp` | 三燈港夜燈 | 256×256 WebP，透明背景 | 15152 | `119e2735d3e41a44f3e09aebbd27e7a62b56485eac3f81cb1b77c87541c3f5dc` | ImageGen、ImageMagick，三燈港物品圖示，木雕碼頭邊三盞黃玻璃燈 |
| `items/item-yellow-waving-sleeve.webp` | 黃袖套 | 256×256 WebP，透明背景 | 8420 | `521b61b4e897df8bd8693499bc59a45ad43feee6c50bf053f196a40c6fa31cf6` | ImageGen、ImageMagick，三燈港物品圖示，黃裙布做的小袖套，與槳上黃旗有相同花邊 |
| `items/item-shipwright-half-rule.webp` | 歐文的短尺 | 256×256 WebP，透明背景 | 8148 | `5ae5fd81faa146a681006542d4a08a80b09bf8cba5d6cb8022ff81414e21dc6f` | ImageGen、ImageMagick，三燈港物品圖示，船匠的木尺，斷口磨去木刺 |
| `items/item-bucket-fish-tag.webp` | 水桶的魚牌 | 256×256 WebP，透明背景 | 10242 | `3069a8d4ed267cc1f18a41a768ec330ef5e964eb1cc7bc8ce91a67ec658747b6` | ImageGen、ImageMagick，三燈港物品圖示，木牌上的小魚和短繩 |
| `items/item-knotted-soup-ladle.webp` | 打結的湯勺 | 256×256 WebP，透明背景 | 7822 | `804d01b220f6817ad998f49153f706508d205a8e969f80352fb946469e4028fe` | ImageGen、ImageMagick，三燈港物品圖示，木湯勺長柄上的止滑繩結 |
| `items/item-waiting-cat-skewer.webp` | 烤魚的木籤 | 256×256 WebP，透明背景 | 5054 | `8358e7ceef306beac5fd052734def8c3c39351648b4780213dcc73b85b733a61` | ImageGen、ImageMagick，三燈港物品圖示，烤焦的木籤另一頭沾了白貓毛 |
| `items/item-yellow-oar-pennant.webp` | 槳上的黃旗 | 256×256 WebP，透明背景 | 8770 | `39ceab3454b48e862c624e28c57ef9b98f714df44ceb423a363bb80ad9da69eb` | ImageGen、ImageMagick，三燈港物品圖示，小木槳綁著有鹽漬的黃旗，花邊與袖套相同 |
| `items/item-pocket-sheep.webp` | 船上的木羊 | 256×256 WebP，透明背景 | 12124 | `c07374e88a7b83ebc1114bca4379847e91694b2a7b35f92b3a791cc589820893` | ImageGen、ImageMagick，三燈港物品圖示，白木小羊，蹄下沾著炭灰 |
| `items/item-split-homecoming-shell.webp` | 對半的貝殼 | 256×256 WebP，透明背景 | 12510 | `297bc947c50e0bf54c87de93e8947734a19ec9794bd741ec2c599f751003bba5` | ImageGen、ImageMagick，三燈港物品圖示，兩片碎殼上的淡紅紋路可以合在一起 |
| `foes/chained-tome-blank.webp` | C2 封印書庫・鎖鏈書三態 | 1024x1024 WebP | 112452 | `b67bd4bef60c7d1be9ba8f8fc97f482cee63980ca555317469bbcf87307242e6` | ImageGen，西方中古手抄本淡彩、皮革詩冊與蕨葉銅扣，斷鏈露齒、拱脊繃鏈、解鎖攤上木架垂紅書帶，無字透明 |
| `foes/chained-tome-charge.webp` | C2 封印書庫・鎖鏈書三態 | 1024x1024 WebP | 119330 | `7f02ffc2bb9d5dccac5dd8de3e43d5b2804c934353d2277a9c1562801b5461c8` | ImageGen，西方中古手抄本淡彩、皮革詩冊與蕨葉銅扣，斷鏈露齒、拱脊繃鏈、解鎖攤上木架垂紅書帶，無字透明 |
| `foes/chained-tome-restored.webp` | C2 封印書庫・鎖鏈書三態 | 1024x1024 WebP | 125914 | `f0aebfe00fe5dddc34e534c0b5af9d988b35851b176dde9ba8e3bc9a674717a3` | ImageGen，西方中古手抄本淡彩、皮革詩冊與蕨葉銅扣，斷鏈露齒、拱脊繃鏈、解鎖攤上木架垂紅書帶，無字透明 |
| `items/item-snow-rim-helm.webp` | 羊皮沿盔 | 256x256 WebP | 11930 | `63694e7926b0ff5e70bf9c59a12c423d32295031b3a59916ffcac1e2e6743f87` | ImageGen、ImageMagick，無聲穀窖，寫實靜物，透明背景 |
| `items/item-carter-belt.webp` | 趕車人的腰帶 | 256x256 WebP | 13738 | `e9b5cdc8b4b49da903bd53324a2d98c732c3df458d2032d975f6a2cce0c9a9e6` | ImageGen、ImageMagick，無聲穀窖，寫實靜物，透明背景 |
| `items/item-snow-road-bell.webp` | 雪道鈴 | 512x512 WebP | 19624 | `f1ec1f97748463b39db775db9ab23fd9fc5d9e7d75793bf877de403b1641e76b` | ImageGen、ImageMagick，無聲穀窖，寫實靜物，透明背景 |
| `items/item-threshing-hat.webp` | 曬麥草帽 | 256x256 WebP | 14364 | `0ca043c3a57c42335f7bf6aa32f738e27474ac71dd01a6cd82ae6992d12d9b43` | ImageGen、ImageMagick，無聲穀窖，寫實靜物，透明背景 |
| `items/item-granary-watch-blade.webp` | 穀窖守衛劍 | 512x512 WebP | 18442 | `89cadf739d43a67042ef2eebaa8cb7a7f218ed185e0e7abf53dc4241aab559c9` | ImageGen、ImageMagick，無聲穀窖，寫實靜物，透明背景 |
| `items/item-snowpass-mittens.webp` | 雪嶺補皮手套 | 256x256 WebP | 16570 | `ebfdbbe5eee56ebbe5cf47416c24888203b3ac9ec7af26fd4595ee0ec6d604e7` | ImageGen、ImageMagick，無聲穀窖，寫實靜物，透明背景 |
| `items/item-granary-wheat-signet.webp` | 穀窖麥穗戒 | 512x512 WebP | 38134 | `37235b4d683999c4a5e122f60c893e15c41aec58686cebf3ebb01cf769991baa` | ImageGen、ImageMagick，無聲穀窖，寫實靜物，透明背景 |
| `items/item-debt-sword.webp` | 討債的劍 | 512x512 WebP | 21520 | `70384da86cd5b48eaa0669e6d70003a103e0757a9544d060ea2f93ecc2b6aadb` | ImageGen、ImageMagick，解咒裝備，寫實靜物，透明背景 |
| `items/item-clinging-ring.webp` | 不肯放手的戒指 | 512x512 WebP | 36346 | `53db91da5ff7f16040628b36c34e4765112602a76efa59b6b225e395c4d4dd8b` | ImageGen、ImageMagick，解咒裝備，寫實靜物，透明背景 |
| `items/item-watch-straw.webp` | 站崗的稻草 | 256x256 WebP | 16036 | `dc70538de5d3cca0738add253ec48808d99d61e94539e8e6f10e2fe09a604b20` | ImageGen、ImageMagick，無聲穀窖，寫實靜物，透明背景 |
| `items/item-bushel-rim.webp` | 量麥斗的石沿 | 256x256 WebP | 14186 | `cfb409d917a7843604d2aab1939fe26b78c66ad4a137b77520356b81dda2cec0` | ImageGen、ImageMagick，無聲穀窖，寫實靜物，透明背景 |
| `items/item-gatebook-twine.webp` | 簿子的舊麻繩 | 256x256 WebP | 17790 | `5378daccf57a2441c2ecc8cf365697ec1805ba1144c7fc33f01fbe5ac1f36142` | ImageGen、ImageMagick，無聲穀窖，寫實靜物，透明背景 |
| `items/item-carters-onion-cakes.webp` | 車伕的洋蔥餅 | 256x256 WebP | 13994 | `b1f3ebb33edf031ac2410ae62163632b887d95533592c5d4d3df7af14287e7ac` | ImageGen、ImageMagick，無聲穀窖，寫實靜物，透明背景 |
| `items/item-bart-barley-broth.webp` | 巴特的麥粒湯 | 256x256 WebP | 15272 | `8650565032fd8b127bc15532a4a091251af8735a5caca5fc23ba9e7c56fd5ec6` | ImageGen、ImageMagick，無聲穀窖，寫實靜物，透明背景 |
| `items/item-snowline-apples.webp` | 雪線蜜蘋果 | 256x256 WebP | 13410 | `c6e02c774a9500887f49315841612ca7567426b830e250da5aa5e030fc5f89a2` | ImageGen、ImageMagick，無聲穀窖，寫實靜物，透明背景 |
| `items/item-straw-round.webp` | 綠線草墊 | 256x256 WebP | 17260 | `ff784cc34c550a490feb3c60bf983110d315a9767e3a6f992a79c027f46d4dcd` | ImageGen、ImageMagick，無聲穀窖，寫實靜物，透明背景 |
| `items/item-hearth-bench.webp` | 爐邊短凳 | 256x256 WebP | 11474 | `a8197f9ade47b5a2eaaedf6f29b6bea492145bb1b9315be6cc637c8c1435c89a` | ImageGen、ImageMagick，無聲穀窖，寫實靜物，透明背景 |
| `items/item-snowpost-lamp.webp` | 雪哨小燈 | 256x256 WebP | 11684 | `bb5187e081b3452e91299777bf5b935a9fa36eff6ebbd9859922e213b899de78` | ImageGen、ImageMagick，無聲穀窖，寫實靜物，透明背景 |
| `items/item-pierced-ladle.webp` | 穿孔的湯勺 | 256x256 WebP | 6766 | `a28ff79d129e392183eaaaf8e2d7807294ab3d4d8089a5d81c04afa90c5e2bc5` | ImageGen、ImageMagick，無聲穀窖，寫實靜物，透明背景 |
| `items/item-one-ear-cup.webp` | 獨耳木碗 | 256x256 WebP | 9564 | `69b332b382e03db629dd02c89b0f3a1da13c57dc06948dc2b655c6c4f6891f70` | ImageGen、ImageMagick，無聲穀窖，寫實靜物，透明背景 |
| `items/item-blue-axle-pin.webp` | 藍布車銷 | 256x256 WebP | 9210 | `9b80c1ce192d6bed251a33037cf1d79aa39c7a36ba207fcb7668931e04841534` | ImageGen、ImageMagick，無聲穀窖，寫實靜物，透明背景 |
| `items/item-pocket-grain-cart.webp` | 掌心糧車 | 256x256 WebP | 13274 | `015a93408dacf14ae3dc2402db030ddfa1e609abbad45716c06a17bf9de296e6` | ImageGen、ImageMagick，無聲穀窖，寫實靜物，透明背景 |
| `items/item-headwater-pebble.webp` | 冰時獸彩石 | 256x256 WebP | 14786 | `75e5c7ccc765733f78d37c341de7f2175d1cd4eabd734e6710613e00971c4391` | ImageGen、ImageMagick，無聲穀窖，冰時獸取材自台灣的山椒魚，見台灣題材查證筆記 A03，寫實靜物，透明背景 |
| `items/item-upland-trout.webp` | 木刻的鮭 | 256x256 WebP | 7906 | `f38766b3d232f35675985eb0bd7184f9f7e0727dd4615900f67360e5cf471892` | ImageGen、ImageMagick，無聲穀窖，冷溪的鮭取材自櫻花鉤吻鮭，見台灣題材查證筆記 A04，寫實靜物，透明背景 |
| `items/item-tally-charcoal.webp` | 纏布的木炭 | 256x256 WebP | 9610 | `4758473d907c181fc92f4ce64e87fc59923ce81b495a28789d475fc38a98da5d` | ImageGen、ImageMagick，無聲穀窖，寫實靜物，透明背景 |
| `items/item-worn-thimble.webp` | 穿了洞的頂針 | 256x256 WebP | 15446 | `c0176f8cf1608e9e51ad61737caec1ab1d0c59d3cc50d4a3bb5aa4c5405fcf2c` | ImageGen、ImageMagick，無聲穀窖，寫實靜物，透明背景 |
| `items/item-breakwater-blade.webp` | 防波堤長劍 | 512×512 WebP，透明背景 | 13348 | `900d525089433c2678330540649183d3eba6a304c100117dc45cf4b35adf3cd6` | ImageGen、ImageMagick，中古歐洲寫實靜物，防波堤長劍，實物比例與手工材質、自然磨損、左上窗光與冷灰暗部，單件去背 |
| `items/item-candle-swan.webp` | 白蠟天鵝 | 512×512 WebP，透明背景 | 26094 | `0c4696e0379da78d3fe6937d78c476154039c3d07444837ee7cd0b365a2e43fd` | ImageGen、ImageMagick，中古歐洲寫實靜物，白蠟天鵝，實物比例與手工材質、自然磨損、左上窗光與冷灰暗部，單件去背 |
| `items/item-conch-bell.webp` | 海螺鈴 | 512×512 WebP，透明背景 | 25044 | `90b2125bda49ccd7f5cf0e4d48d88280b57b3873d7042851cc32789fdc7f636e` | ImageGen、ImageMagick，中古歐洲寫實靜物，海螺鈴，實物比例與手工材質、自然磨損、左上窗光與冷灰暗部，單件去背 |
| `items/item-court-carrots.webp` | 學徒庭甜胡蘿蔔 | 512×512 WebP，透明背景 | 38654 | `80dceeecb0cd9c439518e579806485f5ffd7e38be526712172cc2fcad8d5df6c` | ImageGen、ImageMagick，中古歐洲寫實靜物，學徒庭甜胡蘿蔔，實物比例與手工材質、自然磨損、左上窗光與冷灰暗部，單件去背 |
| `items/item-gate-wax.webp` | 城門火漆印 | 512×512 WebP，透明背景 | 25730 | `f2fa509d4bd8375b4f23e1943d9701bef444a51b66a075d67b5575ac0c9ba186` | ImageGen、ImageMagick，中古歐洲寫實靜物，城門火漆印，實物比例與手工材質、自然磨損、左上窗光與冷灰暗部，單件去背 |
| `items/item-lobster-shield.webp` | 龍蝦盾 | 512×512 WebP，透明背景 | 31176 | `96e76df0d6a13c7044a42ce0121bdcae1cf152250a81164326307743e66b487e` | ImageGen、ImageMagick，中古歐洲寫實靜物，龍蝦盾，實物比例與手工材質、自然磨損、左上窗光與冷灰暗部，單件去背 |
| `items/item-oak-lectern.webp` | 橡木讀書架 | 512×512 WebP，透明背景 | 29606 | `fe8925e07eda4e03e6bf6e5326a398d588dd709341752dd699b840c3ef922f4d` | ImageGen、ImageMagick，中古歐洲寫實靜物，橡木讀書架，實物比例與手工材質、自然磨損、左上窗光與冷灰暗部，單件去背 |
| `items/item-oven-onion.webp` | 爐烤起司洋蔥 | 512×512 WebP，透明背景 | 39918 | `faf21d3a56f3bcb916e5fafc1010804497c85641ee73c5123f3d6ea7f924b5ee` | ImageGen、ImageMagick，中古歐洲寫實靜物，爐烤起司洋蔥，實物比例與手工材質、自然磨損、左上窗光與冷灰暗部，單件去背 |
| `items/item-plum-braid.webp` | 李子辮子酥 | 512×512 WebP，透明背景 | 31806 | `a09f127801507e7de4dfbc1b96a849de7d89815a1c9d50b03c593b054d7736dc` | ImageGen、ImageMagick，中古歐洲寫實靜物，李子辮子酥，實物比例與手工材質、自然磨損、左上窗光與冷灰暗部，單件去背 |
| `items/item-sail-cape.webp` | 風帆披風 | 512×512 WebP，透明背景 | 33030 | `34f9c2045d37881a61a7d505bfa86e6fa3180a0cf6fd17f24c4860af83877f44` | ImageGen、ImageMagick，中古歐洲寫實靜物，風帆披風，實物比例與手工材質、自然磨損、左上窗光與冷灰暗部，單件去背 |
| `items/item-tide-hourglass.webp` | 潮汐沙漏 | 512×512 WebP，透明背景 | 22234 | `9ff524a617f2b7f7420f7c584eec4e35920cffbc10508e72ab1a04c7a2143384` | ImageGen、ImageMagick，中古歐洲寫實靜物，潮汐沙漏，實物比例與手工材質、自然磨損、左上窗光與冷灰暗部，單件去背 |
| `scenes/ch-g3-harbor-bowl--g01.webp` | C8 第五只碗・漢克的燈 | 1080x720 WebP | 213502 | `ecd30841c54f1d01a16561942ee219a02bf4d57aa62e059401ed7642280df148` | ImageGen，手抄本墨線淡彩、羊皮紙暈邊、霧藍與琥珀光，漢克提燈看半白霧鐘，回家掛燈照亮旅店門把 |
| `scenes/ch-g3-harbor-bowl--x01.webp` | C8 第五只碗・漢克的燈 | 1080x720 WebP | 192770 | `d8f8cc4a141a7ac0f66a49f20031b670954410e4f9a4ef7d39c50b0b582cdf54` | ImageGen，手抄本墨線淡彩、羊皮紙暈邊、霧藍與琥珀光，漢克提燈看半白霧鐘，回家掛燈照亮旅店門把 |
| `maps/stamps/mountain-1.webp` | C12 大地圖・山脊 | 880x1040 WebP | 81790 | `51a05e4f758b44a227d44b29e7625ce19aaee0755904fa346a44c2570c636506` | ImageGen，中古羊皮紙淡彩地圖，高山折稜、背風積雪、雙峰、碎石、腰雲、低峰與山松，深褐疏排線，山腳淡出無底線 |
| `maps/stamps/mountain-2.webp` | C12 大地圖・山脊 | 880x1040 WebP | 85798 | `e0f8bfc6e011ae6c0ed56c136e0c9624be196bb7a690248d1b84065ae2fe1f11` | ImageGen，中古羊皮紙淡彩地圖，高山折稜、背風積雪、雙峰、碎石、腰雲、低峰與山松，深褐疏排線，山腳淡出無底線 |
| `maps/stamps/mountain-3.webp` | C12 大地圖・山脊 | 720x832 WebP | 63600 | `aefb9af2601b674d7ad12ee2e9a161112a98e923f7c870ccaf477ec32890a43a` | ImageGen，中古羊皮紙淡彩地圖，高山折稜、背風積雪、雙峰、碎石、腰雲、低峰與山松，深褐疏排線，山腳淡出無底線 |
| `maps/stamps/mountain-4.webp` | C12 大地圖・山脊 | 720x832 WebP | 59028 | `5d4c7b94eb90094bd7d60c1cbbaeb3b9372f5f889fff1c0882d0cd0f43d848ec` | ImageGen，中古羊皮紙淡彩地圖，高山折稜、背風積雪、雙峰、碎石、腰雲、低峰與山松，深褐疏排線，山腳淡出無底線 |
| `maps/stamps/mountain-5.webp` | C12 大地圖・山脊 | 512x560 WebP | 23118 | `373734845bb45ead12ecf2132a7d6235a7b4dcb24f75e16919197b77afc819ca` | ImageGen，中古羊皮紙淡彩地圖，高山折稜、背風積雪、雙峰、碎石、腰雲、低峰與山松，深褐疏排線，山腳淡出無底線 |
| `maps/stamps/mountain-6.webp` | C12 大地圖・山脊 | 512x560 WebP | 28744 | `fe3a937e98829700ef8026fb22b1b8db1fe23ea82ba3c8e5828c9bc7c130ba75` | ImageGen，中古羊皮紙淡彩地圖，高山折稜、背風積雪、雙峰、碎石、腰雲、低峰與山松，深褐疏排線，山腳淡出無底線 |
| `maps/stamps/three-lamps-harbor.webp` | C12 中古王國地標 | 768x576 WebP | 58514 | `50d62eefaac51a89cd8a63d14abd1ff2515ff9fe8951b1058b07247f0cc297ad` | ImageGen，依城堡與石磨鎮的淡彩墨線，正面地標、木樑瓦頂與石材，地面錨點置中，透明無字 |
| `maps/stamps/crossroads-inn.webp` | C12 中古王國地標 | 720x480 WebP | 66170 | `5b308005c70c35d20a0fec02f6ea371c17e9159a2475259ed40fbac95b1313e5` | ImageGen，依城堡與石磨鎮的淡彩墨線，正面地標、木樑瓦頂與石材，地面錨點置中，透明無字 |
| `maps/stamps/thunder-cliff.webp` | C12 中古王國地標 | 640x576 WebP | 57484 | `11bc08417118a4094f25c35c7fe85784528ea8c88d3dafe3cad95c86ea2ddb32` | ImageGen，依城堡與石磨鎮的淡彩墨線，正面地標、木樑瓦頂與石材，地面錨點置中，透明無字 |
| `maps/stamps/sealed-library.webp` | C12 中古王國地標 | 720x576 WebP | 77222 | `3fb28d84a35de0fc7382be474e285ff825be307e2ee9f7a33b12d8622e101c21` | ImageGen，依城堡與石磨鎮的淡彩墨線，正面地標、木樑瓦頂與石材，地面錨點置中，透明無字 |
| `maps/stamps/silent-granary.webp` | C12 中古王國地標 | 640x480 WebP | 54486 | `cdbd551add236b892ad8f9d5c94b15dc986bc5ea9ebca78eea4c5e4fbba08224` | ImageGen，依城堡與石磨鎮的淡彩墨線，正面地標、木樑瓦頂與石材，地面錨點置中，透明無字 |
| `maps/stamps/chime-watch.webp` | C12 中古王國地標 | 576x608 WebP | 44496 | `260389f92836a95dfdf081745017ebe1623511a202cd9f79ba2bb2bf19b5a3ba` | ImageGen，依城堡與石磨鎮的淡彩墨線，正面地標、木樑瓦頂與石材，地面錨點置中，透明無字 |
| `maps/stamps/seven-wells.webp` | C12 中古王國地標 | 640x480 WebP | 47456 | `1a81fdd85c0646379d9c97a702e4865564527ab07b75741cde9fc0c0bb8baefd` | ImageGen，依城堡與石磨鎮的淡彩墨線，正面地標、木樑瓦頂與石材，地面錨點置中，透明無字 |
| `maps/stamps/parchment-mill.webp` | C12 中古王國地標 | 640x480 WebP | 55850 | `abc7ea7ea03dd9e146e810754a06b4972144c4b2a406a02e901d37ef5468c5ea` | ImageGen，依城堡與石磨鎮的淡彩墨線，正面地標、木樑瓦頂與石材，地面錨點置中，透明無字 |
| `maps/stamps/cloud-pasture.webp` | C12 中古王國地標 | 640x528 WebP | 51206 | `400659bb1423add0108c093bad7b897d664e30c5501cf54708359c1b8b2efcf1` | ImageGen，依城堡與石磨鎮的淡彩墨線，正面地標、木樑瓦頂與石材，地面錨點置中，透明無字 |
| `maps/stamps/east-post.webp` | C12 中古王國地標 | 576x608 WebP | 45406 | `85a7913474ef1925c99bb14e839560764e423a882635a50844748092d9fd5b7b` | ImageGen，依城堡與石磨鎮的淡彩墨線，正面地標、木樑瓦頂與石材，地面錨點置中，透明無字 |
| `maps/stamps/old-ferry.webp` | C12 中古王國地標 | 672x480 WebP | 53462 | `1720fa55aa98faa9af7cf6c799999554b5cef049fafbe98948491d023c324dbc` | ImageGen，依城堡與石磨鎮的淡彩墨線，正面地標、木樑瓦頂與石材，地面錨點置中，透明無字 |
| `maps/stamps/east-bridge.webp` | C12 中古王國地標 | 800x384 WebP | 44438 | `ede753bd72963474dfed06dd4bd3370b37f4566936994d1b143c81be87692800` | ImageGen，依城堡與石磨鎮的淡彩墨線，正面地標、木樑瓦頂與石材，地面錨點置中，透明無字 |
| `maps/stamps/evening-bell.webp` | C12 中古王國地標 | 704x640 WebP | 71278 | `cefa0f6acbdee1b86c5ab491bafc2639da4b9064432dd5ee7f3265460354734f` | ImageGen，依城堡與石磨鎮的淡彩墨線，正面地標、木樑瓦頂與石材，地面錨點置中，透明無字 |
| `maps/stamps/turnback-reef.webp` | C12 中古王國地標 | 880x576 WebP | 70252 | `b86271441c92827af3004c0da274e9f17629828b2f86cc3448d59cc0bdc438c7` | ImageGen，依城堡與石磨鎮的淡彩墨線，正面地標、木樑瓦頂與石材，地面錨點置中，透明無字 |
| `maps/stamps/practice.webp` | C12 中古王國地標 | 512x384 WebP | 32474 | `d0f7d1155bc8954e060ddf8d4e6a6501c801f5b873738d53dffe17650ad0bf58` | ImageGen，依城堡與石磨鎮的淡彩墨線，正面地標、木樑瓦頂與石材，地面錨點置中，透明無字 |
| `maps/stamps/glass-lake.webp` | C12 中古王國地標 | 640x416 WebP | 55518 | `770178f48be4b024e9ebf0b2913ba75e71d1f4e50f9b39b5d43134d3f1a3f485` | ImageGen，依城堡與石磨鎮的淡彩墨線，正面地標、木樑瓦頂與石材，地面錨點置中，透明無字 |
| `maps/stamps/knights.webp` | C12 中古王國地標 | 640x416 WebP | 48514 | `a4c3d0e8ee221620294357f404e3daae1b3793c94bddada0724f6b77dcd9c5a2` | ImageGen，依城堡與石磨鎮的淡彩墨線，正面地標、木樑瓦頂與石材，地面錨點置中，透明無字 |
| `maps/stamps/lantern-street.webp` | C12 中古王國地標 | 640x416 WebP | 56788 | `666daaf46e5fde1d516dc2384d1f665a53626fd416afaed146b9f88118a9b14f` | ImageGen，依城堡與石磨鎮的淡彩墨線，正面地標、木樑瓦頂與石材，地面錨點置中，透明無字 |
| `icons/pin-main.webp` | 主線目標 | 128×128 WebP，透明背景 | 7338 | `95cf8bc92d3b422cfd5fa928a58a9029216d4af9b86aa91f1430b5626ffe921b` | ImageGen、ImageMagick，中古手繪地圖圖示，褐墨淡彩，紅色火漆印，中間一支羽毛筆 |
| `icons/pin-quest.webp` | 可以接的支線 | 128×128 WebP，透明背景 | 6948 | `85b75b0dd636bc252abb3d679831dc539d3ea3f422775219a32a2d7396fbfbba` | ImageGen、ImageMagick，中古手繪地圖圖示，褐墨淡彩，摺角的藍灰信紙 |
| `icons/pin-hard.webp` | 太難的失名者 | 128×128 WebP，透明背景 | 7040 | `013b45b33be9cc66d2fced2d9b5a4a732bddbe0fb14301ecad8a00a25b82c7b7` | ImageGen、ImageMagick，中古手繪地圖圖示，褐墨淡彩，交叉的斷劍 |
| `icons/pin-foe.webp` | 能喚名的失名者 | 128×128 WebP，透明背景 | 5576 | `2bf4d7b03e17bc4eff52be9dee050d68858f2d9b7c54ac0727495d1c64f824d8` | ImageGen、ImageMagick，中古手繪地圖圖示，褐墨淡彩，缺了一角的名牌 |
| `icons/pin-friend.webp` | 已復名的夥伴 | 128×128 WebP，透明背景 | 6038 | `536aa47f0d6e652cb5eccce00c6a554212745d9975110e18bea3be8a724a5cd7` | ImageGen、ImageMagick，中古手繪地圖圖示，褐墨淡彩，完整的名牌，繫一條緞帶 |
| `icons/pin-read.webp` | 可以讀的文字 | 128×128 WebP，透明背景 | 7256 | `92ead7e9776b82f2a52b8f7be9bc2ff51b3039765a26c66f1af8432755f21e84` | ImageGen、ImageMagick，中古手繪地圖圖示，褐墨淡彩，攤開的小卷軸 |
| `icons/pin-listen.webp` | 英文聽寫 | 128×128 WebP，透明背景 | 5070 | `11db7006c170693419501ef33407097582dc3dd57636095b539200de3a458756` | ImageGen、ImageMagick，中古手繪地圖圖示，褐墨淡彩，一只手搖鈴 |
| `icons/place-new.webp` | 還沒去過的地方 | 128×128 WebP，透明背景 | 5466 | `a703edd81fc2875e05976343cf685dc8e96fc3f2205e633e98f85f37ee048969` | ImageGen、ImageMagick，中古手繪地圖圖示，褐墨淡彩，空心墨圈 |
| `icons/place-been.webp` | 去過的地方 | 128×128 WebP，透明背景 | 8084 | `5d191aa349c28d464c022592bcc69c24af65809cc41c140f78a886020d01b7d7` | ImageGen、ImageMagick，中古手繪地圖圖示，褐墨淡彩，蓋了印的墨圈 |
| `icons/place-lit.webp` | 已經恢復的地方 | 128×128 WebP，透明背景 | 6240 | `ceda99e855012ae2b845a2b221bd4701a0859d676fadc0dac6a6f01e51758d84` | ImageGen、ImageMagick，中古手繪地圖圖示，褐墨淡彩，點亮的提燈 |
| `icons/place-tower.webp` | 五座塔 | 128×128 WebP，透明背景 | 5688 | `9807c80c837d54f3a21194ab79d2655cf8e74025dd0a85648000d55ab68d7246` | ImageGen、ImageMagick，中古手繪地圖圖示，褐墨淡彩，塔頂一點火 |
| `icons/place-inn.webp` | 可以休息 | 128×128 WebP，透明背景 | 7082 | `c0b00c2f1bb803b5a5b77bda8dfe460577beaa4d994712e46b8b1e22f7ddb122` | ImageGen、ImageMagick，中古手繪地圖圖示，褐墨淡彩，冒煙的湯碗 |
| `icons/place-shop.webp` | 商店 | 128×128 WebP，透明背景 | 9172 | `2f1ca8dab586363ea789221ec857a6d209f0f7ec9da5d9e00397bc3cc5477d8b` | ImageGen、ImageMagick，中古手繪地圖圖示，褐墨淡彩，天平與錢袋 |
| `icons/place-smith.webp` | 鐵匠 | 128×128 WebP，透明背景 | 6500 | `974fa441affa01b4c010b4c5c66d69811042a5c4fb22598e49abf4018ef4c8d0` | ImageGen、ImageMagick，中古手繪地圖圖示，褐墨淡彩，鐵砧與錘 |
| `icons/place-ship.webp` | 可以搭船 | 128×128 WebP，透明背景 | 6836 | `d83062e6c756a67900e63ef8149c731e0db4652434136b031285f0d4e20b2046` | ImageGen、ImageMagick，中古手繪地圖圖示，褐墨淡彩，船錨 |
| `icons/place-door.webp` | 進屋 | 128×128 WebP，透明背景 | 7148 | `1f822c1244119c5ed3b0e1325e4909331a9b27d1f703ec64f85a1848f209fdfa` | ImageGen、ImageMagick，中古手繪地圖圖示，褐墨淡彩，半開的木門 |
| `icons/exit-map.webp` | 回大地圖 | 128×128 WebP，透明背景 | 6300 | `36f331c992b6a0c981f28fe05168540ad96cf65c79b9ffa77217f0b92157b2c8` | ImageGen、ImageMagick，中古手繪地圖圖示，褐墨淡彩，捲起的地圖 |
| `icons/you-are-here.webp` | 自己的位置 | 128×128 WebP，透明背景 | 7728 | `34968d6f14c29d88ae7e192b24f8b72eb56b1a95759a2e539b73c40e4ae10b9c` | ImageGen、ImageMagick，中古手繪地圖圖示，褐墨淡彩，羽毛筆尖插在圖上 |
| `maps/life/boat-side.webp` | 小船側面 | 384×384 WebP，透明背景 | 22794 | `8467c5147f89ce562a700b53676ae9b2c0d588976085ebf99d24ec0571792e19` | ImageGen、ImageMagick，中古手繪地圖，藍邊木造空船，船首向右 |
| `maps/life/boat-front.webp` | 小船正面 | 384×384 WebP，透明背景 | 32306 | `6d08d1dd04824f81f8eb17b227f37d99568f15ab2158ba2ce3f027aafa4905cf` | ImageGen、ImageMagick，中古手繪地圖，藍邊木造空船，尖船首朝向玩家 |
| `maps/life/boat-back.webp` | 小船背面 | 384×384 WebP，透明背景 | 36518 | `e486939e064a9562c9b716984a28c55b3305ac830237f0edce061c5c02ee566b` | ImageGen、ImageMagick，中古手繪地圖，藍邊木造空船，方船尾朝向玩家 |
| `maps/life/cart.webp` | 運糧車 | 256×192 WebP，透明背景 | 18450 | `fd6e5338c8917b9273dcffdd0deb6b9ed3cc65e9d93dc136cb961907061b37a3` | ImageGen、ImageMagick，中古手繪地圖，木輪車上載著三袋穀物，車轅向右 |
| `maps/life/flock.webp` | 高原羊群 | 256×160 WebP，透明背景 | 16122 | `f8c59a48461d1776127e5fbb73e494651b63eb8717c855296b3d9d6efe055307` | ImageGen、ImageMagick，中古手繪地圖，四頭羊聚在一處，一頭抬頭張望 |
| `maps/life/whale.webp` | 外海鯨尾 | 320×224 WebP，透明背景 | 16788 | `7df845414bd1e7aefa1b3e4144cd777142eb870fd546cf9945e205d39f216acb` | ImageGen、ImageMagick，中古手繪地圖，靛青鯨尾伸出海面，分岔的尾鰭上有細排線 |
| `maps/life/gull-1.webp` | 海鷗展翅 | 128×96 WebP，透明背景 | 3000 | `948d1e4ecbcf83ba2c7ee4a4dc69390a2edcd219694433231a89d0d221d9288b` | ImageGen、ImageMagick，中古手繪地圖，白羽黑翅尖，向右飛，雙翼抬起 |
| `maps/life/gull-2.webp` | 海鷗振翅 | 128×96 WebP，透明背景 | 2602 | `d12b64d71bcb8e89d0baed4dd7941fae8732c3b2c93b54b8ccb3c38f828b68a1` | ImageGen、ImageMagick，中古手繪地圖，白羽黑翅尖，向右飛，雙翼下拍 |
| `maps/life/crow-1.webp` | 烏鴉展翅 | 128×96 WebP，透明背景 | 2938 | `fa875d5c0b6fb9bb3366d327631752b93c80fae426a56c2fc8f52d50b724ad9f` | ImageGen、ImageMagick，中古手繪地圖，黑羽帶靛色，向右飛，雙翼抬起 |
| `maps/life/crow-2.webp` | 烏鴉振翅 | 128×96 WebP，透明背景 | 2462 | `8671c2f726d7ce391ff99e8686e53aaf6b52705c5d62cf8c6e015dfab6a36b60` | ImageGen、ImageMagick，中古手繪地圖，黑羽帶靛色，向右飛，雙翼下拍 |
| `maps/life/smoke.webp` | 炊煙 | 128×192 WebP，透明背景 | 5064 | `4955804eebcda4cb7d67bfce0ae98e16d3905d4955975bd1af92acdee6df325d` | ImageGen、ImageMagick，中古手繪地圖，一縷灰白炊煙彎曲向上消散 |
| `maps/life/beam.webp` | 燈塔光束 | 512×256 WebP，透明背景 | 26338 | `03c5adf15eeeac9aa5fb5cefb26093aa5b0ab2323f445eff6ab8fa15f7789c14` | ImageGen、ImageMagick，中古手繪地圖，金黃的扇形燈光，左端聚光，向右漸淡 |
| `map/npc-martha.webp` | 三燈港地圖立牌，瑪莎，正面站姿 | 512x768 WebP | 8392 | `40a440d8ea73d83e46c156e214199f00ea434f1e12685221fc0ce77497469475` | ImageGen、ImageMagick，依 npc-martha 設定稿，中古寫實，灰棕低髻、深藍長裙、白圍裙，手擦木碗，正面站姿，墨線輪廓、透明底、無投影 |
| `map/npc-martha-side.webp` | 三燈港地圖立牌，瑪莎，向右走 | 512x768 WebP | 8670 | `55e98d2f6f5af3c93e1a42201fea73493250833d42872a94b941cbc6b764755a` | ImageGen、ImageMagick，依 npc-martha 設定稿，中古寫實，灰棕低髻、深藍長裙、白圍裙，手擦木碗，向右走，墨線輪廓、透明底、無投影 |
| `map/npc-martha-back.webp` | 三燈港地圖立牌，瑪莎，背面站姿 | 512x768 WebP | 7154 | `22216558f571dfa57945c19708d80dd69bd6d30307f4e90e28eb66a706b47582` | ImageGen、ImageMagick，依 npc-martha 設定稿，中古寫實，灰棕低髻、深藍長裙、白圍裙，手擦木碗，背面站姿，墨線輪廓、透明底、無投影 |
| `map/npc-tilly.webp` | 三燈港地圖立牌，蒂莉，正面站姿 | 512x768 WebP | 7170 | `b5bb5731104c9cc7b1a49f8f5084765043d4e91271277cbb91c95d890a2face3` | ImageGen、ImageMagick，依 npc-tilly 設定稿，中古寫實，九歲雙辮紅髮帶、苔綠裙、寬圍裙、條紋襪，捧五只碗，正面站姿，墨線輪廓、透明底、無投影 |
| `map/npc-tilly-side.webp` | 三燈港地圖立牌，蒂莉，向右走 | 512x768 WebP | 7596 | `aad20b5b7b129ffee219275c8941913f6c5bc8f600afd581df4bc76f3eae19b6` | ImageGen、ImageMagick，依 npc-tilly 設定稿，中古寫實，九歲雙辮紅髮帶、苔綠裙、寬圍裙、條紋襪，捧五只碗，向右走，墨線輪廓、透明底、無投影 |
| `map/npc-tilly-back.webp` | 三燈港地圖立牌，蒂莉，背面站姿 | 512x768 WebP | 6700 | `0496082c7eda43acd60c063468f970b6a2b7fe9b639f645b6b80b148cea07966` | ImageGen、ImageMagick，依 npc-tilly 設定稿，中古寫實，九歲雙辮紅髮帶、苔綠裙、寬圍裙、條紋襪，捧五只碗，背面站姿，墨線輪廓、透明底、無投影 |
| `map/npc-anno.webp` | 三燈港地圖立牌，安諾，正面站姿 | 512x768 WebP | 9368 | `5c570eb07c00f1f56d7a2bec2c0fb2ca1b05993e7e9ae23d48874b40b8f286df` | ImageGen、ImageMagick，依 npc-anno 設定稿，中古寫實，深棕捲髮夾木屑、皮背心、腰掛入鞘刻刀，正面站姿，墨線輪廓、透明底、無投影 |
| `map/npc-anno-side.webp` | 三燈港地圖立牌，安諾，向右走 | 512x768 WebP | 10106 | `d1a64cb01cc0a740e10d93659a912a0609f71d7d5c5c7a2d34dec6e50cd377d9` | ImageGen、ImageMagick，依 npc-anno 設定稿，中古寫實，深棕捲髮夾木屑、皮背心、腰掛入鞘刻刀，向右走，墨線輪廓、透明底、無投影 |
| `map/npc-anno-back.webp` | 三燈港地圖立牌，安諾，背面站姿 | 512x768 WebP | 8812 | `a439eae632aae11f8ff7230e14890c3b9a00e5fb3e177f9af06d9343b244247e` | ImageGen、ImageMagick，依 npc-anno 設定稿，中古寫實，深棕捲髮夾木屑、皮背心、腰掛入鞘刻刀，背面站姿，墨線輪廓、透明底、無投影 |
| `map/npc-hank.webp` | 三燈港地圖立牌，漢克，正面站姿 | 512x768 WebP | 10396 | `cea431d4e3f30927d46ad26a6b778d5ef73c5cd1470db844fef1ad60059ab1bf` | ImageGen、ImageMagick，依 npc-hank 設定稿，中古寫實，短灰鬍、厚呢帽、海風吹舊的墨綠油布衣，提黃銅風燈，正面站姿，墨線輪廓、透明底、無投影 |
| `map/npc-hank-side.webp` | 三燈港地圖立牌，漢克，向右走 | 512x768 WebP | 10846 | `fa3a1cb602302371c59adc3204e5e35c1cb57349d89f8de4d46461ac904761ac` | ImageGen、ImageMagick，依 npc-hank 設定稿，中古寫實，短灰鬍、厚呢帽、海風吹舊的墨綠油布衣，提黃銅風燈，向右走，墨線輪廓、透明底、無投影 |
| `map/npc-hank-back.webp` | 三燈港地圖立牌，漢克，背面站姿 | 512x768 WebP | 8736 | `14ea525fc9bf321b2909f4971f9ddee848a7f0216872bc885da088e6c2c4b0cd` | ImageGen、ImageMagick，依 npc-hank 設定稿，中古寫實，短灰鬍、厚呢帽、海風吹舊的墨綠油布衣，提黃銅風燈，背面站姿，墨線輪廓、透明底、無投影 |
| `map/npc-shipwright.webp` | 三燈港地圖立牌，歐文，正面站姿 | 512x768 WebP | 11444 | `e2d4d73051984d16848e8e4a26623e114a32ea573f81070ca235b599b27be8af` | ImageGen、ImageMagick，依 npc-shipwright 設定稿，中古寫實，禿頂白鬍、帆布工具圍裙，舉起一根鐵釘，正面站姿，墨線輪廓、透明底、無投影 |
| `map/npc-shipwright-side.webp` | 三燈港地圖立牌，歐文，向右走 | 512x768 WebP | 10956 | `828899a37ee8c0144d474d2b80d5ddb0ada60a7e42298302bc83e3a8eb716ef0` | ImageGen、ImageMagick，依 npc-shipwright 設定稿，中古寫實，禿頂白鬍、帆布工具圍裙，舉起一根鐵釘，向右走，墨線輪廓、透明底、無投影 |
| `map/npc-shipwright-back.webp` | 三燈港地圖立牌，歐文，背面站姿 | 512x768 WebP | 9768 | `21a5e80310830128328bf727d6de2e2d3624b66ebed5ad7907a491d1e12e7e38` | ImageGen、ImageMagick，依 npc-shipwright 設定稿，中古寫實，禿頂白鬍、帆布工具圍裙，舉起一根鐵釘，背面站姿，墨線輪廓、透明底、無投影 |
| `dragon/forms/aurora.webp` | 進化圖鑑小卡 | 240×240 WebP | 14906 | `f6a6a24a5e110261817e267e860790f8305463165292b82261c6b8be09544596` | 由 Codex 的 `ref/dragon-subject-lineages.webp` 裁切 |
| `dragon/forms/banyan.webp` | 進化圖鑑小卡 | 240×240 WebP | 12936 | `1a9f4a10bc8e04568d5b8b600f580779f09be5d0e156b27ddefb8ccc2b1fd136` | 由 Codex 的 `ref/dragon-subject-lineages.webp` 裁切 |
| `dragon/forms/blizzard.webp` | 進化圖鑑小卡 | 240×240 WebP | 11952 | `fdc66729e58959cc44a27cff79d5e6ba3abf87190dafc603f10518aa25bca12b` | 由 Codex 的 `ref/dragon-subject-lineages.webp` 裁切 |
| `dragon/forms/blossom.webp` | 進化圖鑑小卡 | 240×240 WebP | 12384 | `5a4ca40406e1e5ce404ec86ffb29798ec8697d5e5bd6e69d39298636d31e2a49` | 由 Codex 的 `ref/dragon-subject-lineages.webp` 裁切 |
| `dragon/forms/branch.webp` | 進化圖鑑小卡 | 240×240 WebP | 12010 | `77d5094f88bcd58c3f0b10ede3e1dc0fb072cf3f1fa37fbcf2cd92e0c6dcfd8b` | 由 Codex 的 `ref/dragon-subject-lineages.webp` 裁切 |
| `dragon/forms/cloud.webp` | 進化圖鑑小卡 | 240×240 WebP | 11290 | `220d9b8701321874b7b4ee69fd8d57b9cc9ccb2d1ba29825e85e6edd7ce1c5d5` | 由 Codex 的 `ref/dragon-subject-lineages.webp` 裁切 |
| `dragon/forms/flame.webp` | 進化圖鑑小卡 | 240×240 WebP | 11504 | `ab016606ff7f77f729deb8de43d27cef6ce67edfd986262bbfa36ba7f8a5fec5` | 由 Codex 的 `ref/dragon-subject-lineages.webp` 裁切 |
| `dragon/forms/frost.webp` | 進化圖鑑小卡 | 240×240 WebP | 11804 | `b42679c60a33573ee3e1d058afcd2aa1a619150dc0242472395380f54903a838` | 由 Codex 的 `ref/dragon-subject-lineages.webp` 裁切 |
| `dragon/forms/frostflame.webp` | 進化圖鑑小卡 | 240×240 WebP | 12960 | `493dd3efc19818def8f3210096ee5a00efc73ff4d17082a9d600a45dde8c07b6` | 由 Codex 的 `ref/dragon-subject-lineages.webp` 裁切 |
| `dragon/forms/frostrock.webp` | 進化圖鑑小卡 | 240×240 WebP | 13202 | `ba56ae7ec0601dae8b0d535ce1fcf856d3877900e31e6a4701d41821ff7c103a` | 由 Codex 的 `ref/dragon-subject-lineages.webp` 裁切 |
| `dragon/forms/frostwood.webp` | 進化圖鑑小卡 | 240×240 WebP | 11784 | `576fac0048552ad0dfed7171a1b0e6fd537f5e80b55aecc408bf18029213a010` | 由 Codex 的 `ref/dragon-subject-lineages.webp` 裁切 |
| `dragon/forms/magma.webp` | 進化圖鑑小卡 | 240×240 WebP | 13006 | `00c164841ff8e9c814c5d0f29761eaf3bd871cf175072ba0de1435e4b37f01fb` | 由 Codex 的 `ref/dragon-subject-lineages.webp` 裁切 |
| `dragon/forms/maple.webp` | 進化圖鑑小卡 | 240×240 WebP | 12480 | `b1c378e52e9136e432968b4663fd86d438e58bfe38b5ef0faf27f0698044ca92` | 由 Codex 的 `ref/dragon-subject-lineages.webp` 裁切 |
| `dragon/forms/myriad.webp` | 進化圖鑑小卡 | 240×240 WebP | 15020 | `703445cd04500b6f664ed2a317f6787092e94ebb4baec38e5fe2d859f2862616` | 由 Codex 的 `ref/dragon-subject-lineages.webp` 裁切 |
| `dragon/forms/rock.webp` | 進化圖鑑小卡 | 240×240 WebP | 12698 | `34122ecf1f172ebffc4da93b56b74408923b9f3b54befdfe1a33fc6914a1eccc` | 由 Codex 的 `ref/dragon-subject-lineages.webp` 裁切 |
| `dragon/forms/sandstorm.webp` | 進化圖鑑小卡 | 240×240 WebP | 12316 | `7d37d0fef43ce23e5b1d932702cca01f68afc36c784622da7d059e88bcf327ca` | 由 Codex 的 `ref/dragon-subject-lineages.webp` 裁切 |
| `dragon/forms/stage-adult.webp` | 進化圖鑑小卡 | 240×240 WebP | 8264 | `88172ef85ecd094a4dddd7fda6901fc4d045cebf826973f3146c9e881912e7bb` | 由 Codex 的 `ref/dragon-subject-lineages.webp` 裁切 |
| `dragon/forms/stage-ancient.webp` | 進化圖鑑小卡 | 240×240 WebP | 10278 | `6908ce4cf08ef38c7bca18bb6b51a42406acbc4804e57e15d4311b3632c1579c` | 由 Codex 的 `ref/dragon-subject-lineages.webp` 裁切 |
| `dragon/forms/stage-egg.webp` | 進化圖鑑小卡 | 240×240 WebP | 2128 | `fc20c0257cb25e14fa9cb81984d1ce149730c33db7cc00bb16a460595614dec7` | 由 Codex 的 `ref/dragon-subject-lineages.webp` 裁切 |
| `dragon/forms/stage-hatchling.webp` | 進化圖鑑小卡 | 240×240 WebP | 4748 | `7e695727ebf7dcbfc54e21f75367429c0bd1a2ece5f7ae2bf4917b2bd94adaff` | 由 Codex 的 `ref/dragon-subject-lineages.webp` 裁切 |
| `dragon/forms/stage-juvenile.webp` | 進化圖鑑小卡 | 240×240 WebP | 6628 | `644dce6ee230b97dcb32b1cecae2c6be8f44dd6cf763ff133c10ba5807b69eb4` | 由 Codex 的 `ref/dragon-subject-lineages.webp` 裁切 |
| `dragon/forms/stage-young.webp` | 進化圖鑑小卡 | 240×240 WebP | 6496 | `7d1a986f3a5c3e73022547d85ca4b1a62f8563b0ff36341739a86f57137eb2c0` | 由 Codex 的 `ref/dragon-subject-lineages.webp` 裁切 |
| `dragon/forms/starry.webp` | 進化圖鑑小卡 | 240×240 WebP | 15018 | `c26bfc6e69cdbb0165493fe064d3c587c44d6db15d7ccd03cf5938ce6685e457` | 由 Codex 的 `ref/dragon-subject-lineages.webp` 裁切 |
| `dragon/forms/thunder.webp` | 進化圖鑑小卡 | 240×240 WebP | 12084 | `585444033567f43bd18a72c2f37763ccdd6dd478074763d9ac046390f4f63e0d` | 由 Codex 的 `ref/dragon-subject-lineages.webp` 裁切 |
| `maps/stamps/scale-tower.webp` | 衡塔圖章 | 448×672 WebP，透明背景 | 59574 | `1665675920d15c16cd039db3577451da8b499b2003f64f82fc47e871f56500ef` | ImageGen、ImageMagick，中古手繪地圖，褐墨淡彩，城垛上方立著金色大天平 |
| `maps/stamps/book-tower.webp` | 書塔圖章 | 448×672 WebP，透明背景 | 37042 | `9388ad577d469b125cc9d113553ce379a33a312084d48a6e50d752a9d7d4ed9f` | ImageGen、ImageMagick，中古手繪地圖，褐墨淡彩，狹長紅頂塔，拱窗內滿是藏書 |
| `maps/stamps/star-tower.webp` | 星塔圖章 | 448×672 WebP，透明背景 | 68244 | `b83eac0dbb3fdf4e64514a5c44eb9532407d86f32d16514cec847b0d06b09727` | ImageGen、ImageMagick，中古手繪地圖，褐墨淡彩，觀星臺上的銅星盤，中央一顆金星 |
| `maps/stamps/road-tower.webp` | 路塔圖章 | 448×672 WebP，透明背景 | 53512 | `5dbbddc3c853b6b7a5fc04116152be8ba031ed3c82c2c45ae28dced38fd6af83` | ImageGen、ImageMagick，中古手繪地圖，褐墨淡彩，各地不同顏色的里程石嵌在塔身上 |
| `maps/stamps/tide-tower.webp` | 潮塔圖章 | 448×672 WebP，透明背景 | 44972 | `1132a16d86f7ea183460eafe28ac1910fc88738d012a9f345168d217395f6741` | ImageGen、ImageMagick，中古手繪地圖，褐墨淡彩，燈塔立在海蝕岩上，塔腳有兩道潮線 |
| `maps/stamps/hill-1.webp` | 草丘圖章 | 448×240 WebP，透明背景 | 18990 | `aac07a547b77ecf96568fed39ee68663324c686c09934bbdab675d902161bac9` | ImageGen、ImageMagick，中古手繪地圖，褐墨淡彩，緩坡上兩撮短草，山腳淡出 |
| `maps/stamps/hill-2.webp` | 山徑圖章 | 448×240 WebP，透明背景 | 19140 | `ead397031f11f95efb1f6ec9d7456e5714e71425266fe4afe40e42b373374a78` | ImageGen、ImageMagick，中古手繪地圖，褐墨淡彩，一條小徑蜿蜒翻過丘頂，山腳淡出 |
| `maps/stamps/hill-3.webp` | 石堆丘圖章 | 448×240 WebP，透明背景 | 23474 | `f0858ebd61374831b14618f209a359400e0fe747e9667f911130d659358208c5` | ImageGen、ImageMagick，中古手繪地圖，褐墨淡彩，緩丘上疊著四塊圓石，山腳淡出 |
| `maps/stamps/oak-2.webp` | 老橡圖章 | 240×272 WebP，透明背景 | 12284 | `5ddb7bfdaaedabcd563cc22e7e31fcfdf446b49b8d6a10c3ad2d94321162227b` | ImageGen、ImageMagick，中古手繪地圖，褐墨淡彩，老橡樹幹扭轉向東，樹冠向東傾 |
| `maps/stamps/oak-3.webp` | 雙橡圖章 | 240×272 WebP，透明背景 | 13554 | `21fe02249724b2130836b18569e0b03dc484367dcf38fcaa515fcf2c0fe9d30f` | ImageGen、ImageMagick，中古手繪地圖，褐墨淡彩，兩棵高低相靠的闊葉樹 |
| `maps/stamps/pine-1.webp` | 高松圖章 | 192×288 WebP，透明背景 | 8134 | `557523b1839f128ab94fc4123a6740bb58beb26eeb68e7f0c9cf9406657519ee` | ImageGen、ImageMagick，中古手繪地圖，褐墨淡彩，深綠樹冠分三層的高松 |
| `maps/stamps/pine-2.webp` | 雙松圖章 | 192×288 WebP，透明背景 | 10054 | `9f7206cb9c53e1551040c559f2770b5ca1faa8c8e01c2db7e3513336771e47aa` | ImageGen、ImageMagick，中古手繪地圖，褐墨淡彩，一高一矮兩棵相依的松樹 |
| `maps/stamps/ruin-1.webp` | 斷柱圖章 | 320×288 WebP，透明背景 | 22342 | `d4228b9f65d90a4b15191c544df938d188a28b022b2a06daec668342b7ad44bc` | ImageGen、ImageMagick，中古手繪地圖，褐墨淡彩，石柱僅餘半截門楣 |
| `maps/stamps/ruin-2.webp` | 屋基圖章 | 320×288 WebP，透明背景 | 16816 | `f203512425c72b1a36c8ce6f8ba70197307ead168bb735a48edc456cdafdb577` | ImageGen、ImageMagick，中古手繪地圖，褐墨淡彩，舊屋牆角的石縫長出枯草 |
| `maps/stamps/grass-1.webp` | 枯草圖章 | 256×160 WebP，透明背景 | 11448 | `c53381b2bcf8e4dbc95149d6b338a3d91af297c5ed1a55727f2e3aca7b1159da` | ImageGen、ImageMagick，中古手繪地圖，褐墨淡彩，三叢枯黃野草 |
| `maps/stamps/grass-2.webp` | 里程石圖章 | 256×160 WebP，透明背景 | 11002 | `6f561839c0bb35e5af1f6528efd18e2446d332a80ae9097c5c6a1b02d8c50077` | ImageGen、ImageMagick，中古手繪地圖，褐墨淡彩，枯草間一塊風化的里程石 |
| `maps/stamps/ship-1.webp` | 雙桅商船圖章 | 672×704 WebP，透明背景 | 96072 | `36e1f21093fccca6509d2742c1286de8a3b10f5fb6e1c9104991906544422faa` | ImageGen、ImageMagick，中古手繪地圖，褐墨淡彩，紅旗向西飄，商船滿帆東行 |
| `maps/stamps/ship-2.webp` | 西行漁船圖章 | 672×704 WebP，透明背景 | 70090 | `a9196d1cd603a7d01e558da48e1fd6714b43cafbb73175dac53fc9594be58f12` | ImageGen、ImageMagick，中古手繪地圖，褐墨淡彩，單桅三角帆，船尾拖網 |
| `maps/stamps/serpent.webp` | 瞌睡海蛇圖章 | 1520×592 WebP，透明背景 | 118266 | `7ce693fdb6754c007533643e6914e3c3f5a869766198274b90d9d981e2312f5c` | ImageGen、ImageMagick，中古手繪地圖，褐墨淡彩，長角海蛇閉目打盹，三處拱背露出水面 |
| `maps/stamps/cloud-1.webp` | 吹風雲圖章 | 1040×448 WebP，透明背景 | 82348 | `8b5f48f1c4f5ce0952b8a44cd5835ea221c976a93c33886200c723c0427d108d` | ImageGen、ImageMagick，中古手繪地圖，褐墨淡彩，鼓起腮幫的雲朝右吹出三道風 |
| `maps/stamps/compass.webp` | 羅盤花圖章 | 1520×1520 WebP，透明背景 | 99120 | `25cae721dea45bbe026ddb37107ad3b2e4e6aa876e7f071514329f909d6ec7a2` | ImageGen、ImageMagick，中古手繪地圖，褐墨淡彩，舊金中心的十六方位羅盤，北向上方留字距 |
| `maps/stamps/title.webp` | 標題捲軸圖章 | 4480×960 WebP，透明背景 | 97396 | `2316af0c8ae0c7b96df7331c0aa2a6a7a6afa8ec2125ae9e2a8a260ff545b751` | ImageGen、ImageMagick，中古手繪地圖，褐墨淡彩，兩端向內捲起，中央留白給王國名稱與年代 |
| `scenes/ch-g3-harbor-bowl--t02.webp` | 第五只碗・鐘聲穿霧 | 1080x720 WebP | 211164 | `b0e3fc19f38d1f03942cbe33add5b6b9a1026753bb8935894bbf57ac5c9ca0c7` | ImageGen、ImageMagick，依三燈港章回與人物設定稿，三盞燈亮起，漢克靠著鐘架，歐文披毯拈釘傾聽，山海間星空倒映，墨線水彩淡入羊皮紙 |
| `scenes/ch-g3-harbor-bowl--y01.webp` | 第五只碗・棧橋的熱湯 | 1080x720 WebP | 219100 | `dfb5d9c93af89c6b717fd3bb041ae29ab0227ae7c6904b5ec91308cba7372327` | ImageGen、ImageMagick，依三燈港章回與人物設定稿，希爾薇與安諾抬湯鍋，蒂莉捧五碗隨漢克和瑪莎走向木箱，海上一點船燈，墨線水彩淡入羊皮紙 |
| `scenes/ch-g3-harbor-bowl--n05.webp` | 第五只碗・靠門的空凳 | 1080x720 WebP | 196956 | `c535a896711518ade7bdc9c800c642fd2d4aaed485bbcf1b6e13225ed8c1750f` | ImageGen、ImageMagick，依三燈港章回與人物設定稿，瑪莎、蒂莉、漢克和安諾各吃一碗湯，靠門空凳前的第五只碗還冒熱氣，墨線水彩淡入羊皮紙 |
| `scenes/ch-g3-harbor-bowl--t03.webp` | 第五只碗・遲來的帆布信 | 1080x720 WebP | 199464 | `c0eddc91ae147cb86cd56be9c1dbf53024bb650bc499729c7c56b2e88c96f508` | ImageGen、ImageMagick，依三燈港章回與人物設定稿，瑪莎指尖觸到帆布的鹽漬，芬恩低頭站在門口，蒂莉比著辮子，安諾扶椅，墨線水彩淡入羊皮紙 |
| `avatars/ada.webp` | 對話頭像・沿用人物設定肖像 | 256x256 WebP | 13240 | `64abe678137029465eb598f59f9426fdd17a6f1c55e86535f669ebf92cb427b0` | 由同代號的 ImageGen 定稿 assets/ref/npc-*.webp 擷取正方形胸像，保留羊皮紙底與原人物服裝 |
| `avatars/anno.webp` | 對話頭像・沿用人物設定肖像 | 256x256 WebP | 13470 | `1db9eed47e12ca4b23e1d9b6f5ee18bbdce95d99847d2d2a70209e5e8c87a60e` | 由同代號的 ImageGen 定稿 assets/ref/npc-*.webp 擷取正方形胸像，保留羊皮紙底與原人物服裝 |
| `avatars/cairn-man.webp` | 對話頭像・沿用人物設定肖像 | 256x256 WebP | 15264 | `843d621ad0e6e6381bed0f4e236a37b101264fd83a442acb94fadf2ab486002b` | 由同代號的 ImageGen 定稿 assets/ref/npc-*.webp 擷取正方形胸像，保留羊皮紙底與原人物服裝 |
| `avatars/cian-boy.webp` | 對話頭像・沿用人物設定肖像 | 256x256 WebP | 12898 | `e1734946c1d95a463bd009ebd27ddded24fed4c8ce1b5dfac312789c8c7957f9` | 由同代號的 ImageGen 定稿 assets/ref/npc-*.webp 擷取正方形胸像，保留羊皮紙底與原人物服裝 |
| `avatars/cian.webp` | 對話頭像・沿用人物設定肖像 | 256x256 WebP | 12200 | `6e026f203ef98a9a4075376265d32c834c2f3a23c36ab8efd9ad7e40e2e892f6` | 由同代號的 ImageGen 定稿 assets/ref/npc-*.webp 擷取正方形胸像，保留羊皮紙底與原人物服裝 |
| `avatars/clerk.webp` | 對話頭像・沿用人物設定肖像 | 256x256 WebP | 16524 | `374648410a7c089b712a8dd6afde05e1065523b63bf2327226a1c3bafeaf8b80` | 由同代號的 ImageGen 定稿 assets/ref/npc-*.webp 擷取正方形胸像，保留羊皮紙底與原人物服裝 |
| `avatars/cora.webp` | 對話頭像・沿用人物設定肖像 | 256x256 WebP | 15286 | `e88a62e3aec31aba29c4cd79566954a957ba2eb37f13110e5ad20f1aa6925cbc` | 由同代號的 ImageGen 定稿 assets/ref/npc-*.webp 擷取正方形胸像，保留羊皮紙底與原人物服裝 |
| `avatars/dugan.webp` | 對話頭像・沿用人物設定肖像 | 256x256 WebP | 13652 | `81e517473b489093155501af7a460b6093256d86784f8538e9e18f8be4672172` | 由同代號的 ImageGen 定稿 assets/ref/npc-*.webp 擷取正方形胸像，保留羊皮紙底與原人物服裝 |
| `avatars/elaine.webp` | 對話頭像・沿用人物設定肖像 | 256x256 WebP | 15808 | `52401f953334a93b4c1e3bdcf46c4ad95de583247d26f33051844820295b3b16` | 由同代號的 ImageGen 定稿 assets/ref/npc-*.webp 擷取正方形胸像，保留羊皮紙底與原人物服裝 |
| `avatars/finn.webp` | 對話頭像・沿用人物設定肖像 | 256x256 WebP | 16846 | `3368d9a7d118d9e82d7957ef92b498ccf3220fae5d89df07e7c691ced2d18b70` | 由同代號的 ImageGen 定稿 assets/ref/npc-*.webp 擷取正方形胸像，保留羊皮紙底與原人物服裝 |
| `avatars/kober.webp` | 對話頭像・沿用人物設定肖像 | 256x256 WebP | 15090 | `b8be3e26a3cbbc643bbefbd14d756a0a7f258ff5df948b068dad1a9a39a86294` | 由同代號的 ImageGen 定稿 assets/ref/npc-*.webp 擷取正方形胸像，保留羊皮紙底與原人物服裝 |
| `avatars/martha.webp` | 對話頭像・沿用人物設定肖像 | 256x256 WebP | 14574 | `c5d797e2e61eb63fadc8bc7567b00a7b685772a72a93f70b920f1c55b86ee4dd` | 由同代號的 ImageGen 定稿 assets/ref/npc-*.webp 擷取正方形胸像，保留羊皮紙底與原人物服裝 |
| `avatars/salt-peddler.webp` | 對話頭像・沿用人物設定肖像 | 256x256 WebP | 15028 | `aeb133a247c7c379c44fcc67bfe30026f06952c1fd7dba8c91376becda2b5087` | 由同代號的 ImageGen 定稿 assets/ref/npc-*.webp 擷取正方形胸像，保留羊皮紙底與原人物服裝 |
| `avatars/shepherd.webp` | 對話頭像・沿用人物設定肖像 | 256x256 WebP | 15712 | `091ef9f488a04ca8756091db5ab0a710f959a8a501eb1f3d16e2bc0f1cf539bf` | 由同代號的 ImageGen 定稿 assets/ref/npc-*.webp 擷取正方形胸像，保留羊皮紙底與原人物服裝 |
| `avatars/shipwright.webp` | 對話頭像・沿用人物設定肖像 | 256x256 WebP | 15384 | `52aea23a2feee9cf1375bc2c48ddc725505341dc66fcfd5d033762d3af6e2225` | 由同代號的 ImageGen 定稿 assets/ref/npc-*.webp 擷取正方形胸像，保留羊皮紙底與原人物服裝 |
| `avatars/torben.webp` | 對話頭像・沿用人物設定肖像 | 256x256 WebP | 13952 | `2748847866a2d4ebbbe096b9ba3431c16da949ce0c5ff7c6c669fa352c2b4b5c` | 由同代號的 ImageGen 定稿 assets/ref/npc-*.webp 擷取正方形胸像，保留羊皮紙底與原人物服裝 |
| `avatars/innkeeper.webp` | 人物頭像・岔路旅店與石磨鎮 | 256x256 WebP | 22526 | `cd85c571d4359716a058e609a9f13f9495b5d33307b1642bbd7fd57c76411e28` | ImageGen，參考正式立繪，西方中古奇幻墨線寫實淡彩，羊皮紙底半身胸像，哈洛、老信使、佩拉、潔米、多恩、羅文、班諾、瑪琳及綠斗篷沃恩，按劇本區別臉型、年紀、髮色與衣料，無字 |
| `avatars/old-courier.webp` | 人物頭像・岔路旅店與石磨鎮 | 256x256 WebP | 22282 | `5d4368372d76c6e7691a687f9c5f669faf36e29ea1eed147052f2e60c545dda8` | ImageGen，參考正式立繪，西方中古奇幻墨線寫實淡彩，羊皮紙底半身胸像，哈洛、老信使、佩拉、潔米、多恩、羅文、班諾、瑪琳及綠斗篷沃恩，按劇本區別臉型、年紀、髮色與衣料，無字 |
| `avatars/pella.webp` | 人物頭像・岔路旅店與石磨鎮 | 256x256 WebP | 24414 | `3f0721a88006773cdd3646026f945f8bee0a846eb0ff4276ad62964f91514e18` | ImageGen，參考正式立繪，西方中古奇幻墨線寫實淡彩，羊皮紙底半身胸像，哈洛、老信使、佩拉、潔米、多恩、羅文、班諾、瑪琳及綠斗篷沃恩，按劇本區別臉型、年紀、髮色與衣料，無字 |
| `avatars/jamie.webp` | 人物頭像・岔路旅店與石磨鎮 | 256x256 WebP | 24488 | `8104080b75b168a058d51046ca4a5fa5d667182c16e4513b9599ebc2abc67087` | ImageGen，參考正式立繪，西方中古奇幻墨線寫實淡彩，羊皮紙底半身胸像，哈洛、老信使、佩拉、潔米、多恩、羅文、班諾、瑪琳及綠斗篷沃恩，按劇本區別臉型、年紀、髮色與衣料，無字 |
| `avatars/dorn.webp` | 人物頭像・岔路旅店與石磨鎮 | 256x256 WebP | 23458 | `3fbb02028be403f8f207786714360971dbbe34e41c10552a0f70fc81de4f723c` | ImageGen，參考正式立繪，西方中古奇幻墨線寫實淡彩，羊皮紙底半身胸像，哈洛、老信使、佩拉、潔米、多恩、羅文、班諾、瑪琳及綠斗篷沃恩，按劇本區別臉型、年紀、髮色與衣料，無字 |
| `avatars/rowan.webp` | 人物頭像・岔路旅店與石磨鎮 | 256x256 WebP | 21912 | `1b47c2dc17afd5ebec6af8796c974e042888d3f7d552ddffa36b439ebe918800` | ImageGen，參考正式立繪，西方中古奇幻墨線寫實淡彩，羊皮紙底半身胸像，哈洛、老信使、佩拉、潔米、多恩、羅文、班諾、瑪琳及綠斗篷沃恩，按劇本區別臉型、年紀、髮色與衣料，無字 |
| `avatars/benno.webp` | 人物頭像・岔路旅店與石磨鎮 | 256x256 WebP | 21498 | `b361ed9cb24e136c84ee350b3febcf46757045fd5c244aae3f3e5bcba1d71d21` | ImageGen，參考正式立繪，西方中古奇幻墨線寫實淡彩，羊皮紙底半身胸像，哈洛、老信使、佩拉、潔米、多恩、羅文、班諾、瑪琳及綠斗篷沃恩，按劇本區別臉型、年紀、髮色與衣料，無字 |
| `avatars/marin.webp` | 人物頭像・岔路旅店與石磨鎮 | 256x256 WebP | 24636 | `109d0ce25c1a93a5b77be177fa90ede7112403e55ffdc199896caf31b3745871` | ImageGen，參考正式立繪，西方中古奇幻墨線寫實淡彩，羊皮紙底半身胸像，哈洛、老信使、佩拉、潔米、多恩、羅文、班諾、瑪琳及綠斗篷沃恩，按劇本區別臉型、年紀、髮色與衣料，無字 |
| `avatars/apprentice.webp` | 人物頭像・封印書庫與長明城 | 256x256 WebP | 21632 | `9d3ecead6b9f94736ac9bba1588119bfa7e36381f4c86cfd4d4658a1808b711c` | ImageGen，參考正式立繪，西方中古奇幻墨線寫實淡彩，羊皮紙底半身胸像，主線與支線抄寫士與學徒，長明城騎士、藥草師、老師與孩子，以書庫銀繡深袍、羽筆、青草與童裝辨識人物，無字 |
| `avatars/cyrus.webp` | 人物頭像・封印書庫與長明城 | 256x256 WebP | 21774 | `8efdbdbfbd1c5afd7eb0339d7fc7a14c231a939a934e7a88670eb378be18bc1d` | ImageGen，參考正式立繪，西方中古奇幻墨線寫實淡彩，羊皮紙底半身胸像，主線與支線抄寫士與學徒，長明城騎士、藥草師、老師與孩子，以書庫銀繡深袍、羽筆、青草與童裝辨識人物，無字 |
| `avatars/bess.webp` | 人物頭像・封印書庫與長明城 | 256x256 WebP | 22110 | `dc104ff983219192eb874db2f300873520401e77b36ed00e9cb0e60355feb1a9` | ImageGen，參考正式立繪，西方中古奇幻墨線寫實淡彩，羊皮紙底半身胸像，主線與支線抄寫士與學徒，長明城騎士、藥草師、老師與孩子，以書庫銀繡深袍、羽筆、青草與童裝辨識人物，無字 |
| `avatars/granny-ink.webp` | 人物頭像・封印書庫與長明城 | 256x256 WebP | 21302 | `faa39d345cd130aeb3a298501e3cfe2cd77dfd046526b204cf649fcaeb383ce6` | ImageGen，參考正式立繪，西方中古奇幻墨線寫實淡彩，羊皮紙底半身胸像，主線與支線抄寫士與學徒，長明城騎士、藥草師、老師與孩子，以書庫銀繡深袍、羽筆、青草與童裝辨識人物，無字 |
| `avatars/otis.webp` | 人物頭像・封印書庫與長明城 | 256x256 WebP | 20574 | `249c546389cc2bee2a0ca77b633a37d74d3d49ac8c8cd8eebc4c7a06404f269d` | ImageGen，參考正式立繪，西方中古奇幻墨線寫實淡彩，羊皮紙底半身胸像，主線與支線抄寫士與學徒，長明城騎士、藥草師、老師與孩子，以書庫銀繡深袍、羽筆、青草與童裝辨識人物，無字 |
| `avatars/becca.webp` | 人物頭像・封印書庫與長明城 | 256x256 WebP | 21930 | `1925d6a02ee92328c96a274c9c0a1ec24564c77d2fdae36b97f59ddc5596a4a6` | ImageGen，參考正式立繪，西方中古奇幻墨線寫實淡彩，羊皮紙底半身胸像，主線與支線抄寫士與學徒，長明城騎士、藥草師、老師與孩子，以書庫銀繡深袍、羽筆、青草與童裝辨識人物，無字 |
| `avatars/bern.webp` | 人物頭像・封印書庫與長明城 | 256x256 WebP | 19246 | `e0e68925707af66f698a5215a45e63d51253734ecd3434207480617bc906d0a7` | ImageGen，參考正式立繪，西方中古奇幻墨線寫實淡彩，羊皮紙底半身胸像，主線與支線抄寫士與學徒，長明城騎士、藥草師、老師與孩子，以書庫銀繡深袍、羽筆、青草與童裝辨識人物，無字 |
| `avatars/bran.webp` | 人物頭像・封印書庫與長明城 | 256x256 WebP | 22706 | `865c24014e8e671388cb28b8490cdd156e49ad75f8bd37053c3c1abce7351ddb` | ImageGen，參考正式立繪，西方中古奇幻墨線寫實淡彩，羊皮紙底半身胸像，主線與支線抄寫士與學徒，長明城騎士、藥草師、老師與孩子，以書庫銀繡深袍、羽筆、青草與童裝辨識人物，無字 |
| `avatars/molly.webp` | 人物頭像・封印書庫與長明城 | 256x256 WebP | 22344 | `e62ab1fa16af3de54d3cab6138fcbd12c0cae70215b1a495b6da1f2c5c2699b7` | ImageGen，參考正式立繪，西方中古奇幻墨線寫實淡彩，羊皮紙底半身胸像，主線與支線抄寫士與學徒，長明城騎士、藥草師、老師與孩子，以書庫銀繡深袍、羽筆、青草與童裝辨識人物，無字 |
| `avatars/teacher.webp` | 人物頭像・封印書庫與長明城 | 256x256 WebP | 21508 | `770fdfc062a01dad5b299072764307a4264083eb76dca88eea687bf943cf6e3e` | ImageGen，參考正式立繪，西方中古奇幻墨線寫實淡彩，羊皮紙底半身胸像，主線與支線抄寫士與學徒，長明城騎士、藥草師、老師與孩子，以書庫銀繡深袍、羽筆、青草與童裝辨識人物，無字 |
| `avatars/pip.webp` | 人物頭像・封印書庫與長明城 | 256x256 WebP | 23094 | `65d3ac29186ab002ebefb403cc79545b4a1aa5d365c62a1b4bf38671ed993835` | ImageGen，參考正式立繪，西方中古奇幻墨線寫實淡彩，羊皮紙底半身胸像，主線與支線抄寫士與學徒，長明城騎士、藥草師、老師與孩子，以書庫銀繡深袍、羽筆、青草與童裝辨識人物，無字 |
| `avatars/book-girl.webp` | 人物頭像・封印書庫與長明城 | 256x256 WebP | 20678 | `d3160a5a1446b74a5d0872fecf290b1aae39a620d10154c34c28483bcc55bbab` | ImageGen，參考正式立繪，西方中古奇幻墨線寫實淡彩，羊皮紙底半身胸像，主線與支線抄寫士與學徒，長明城騎士、藥草師、老師與孩子，以書庫銀繡深袍、羽筆、青草與童裝辨識人物，無字 |
| `avatars/window-boy.webp` | 人物頭像・封印書庫與長明城 | 256x256 WebP | 18186 | `eb254569a4a2507682ec1daae003a2f5a995f97b52332d01e621a64a867397fe` | ImageGen，參考正式立繪，西方中古奇幻墨線寫實淡彩，羊皮紙底半身胸像，主線與支線抄寫士與學徒，長明城騎士、藥草師、老師與孩子，以書庫銀繡深袍、羽筆、青草與童裝辨識人物，無字 |
| `avatars/braid-girl.webp` | 人物頭像・封印書庫與長明城 | 256x256 WebP | 22582 | `5618867b1deabc7bf1f40e062126cb9b25f9a5a83ba1a26ea36e266b804e1a25` | ImageGen，參考正式立繪，西方中古奇幻墨線寫實淡彩，羊皮紙底半身胸像，主線與支線抄寫士與學徒，長明城騎士、藥草師、老師與孩子，以書庫銀繡深袍、羽筆、青草與童裝辨識人物，無字 |
| `avatars/hunter.webp` | 石磨鎮・老獵人沃恩 | 256x256 WebP | 19330 | `ea342bdca4d161ce3b4290e5bd552a6666e413d10d7fa190a670e584af826dbb` | ImageGen，六十二歲老獵人，長臉灰白短鬍、眼角笑紋、軟布寬帽和蕨葉銅釦綠斗篷，手抄本淡彩半身頭像 |
| `map/npc-bran.webp` | 長明城與學徒庭・正面地圖人物 | 512x768 WebP | 14468 | `0f2ac6a2eda3adc1fbd744f2f2bad52362b6653d99d98209ad363f240ddb00b0` | ImageGen，依同名肖像繪製中世紀寫實站姿，布蘭持盾、茉莉帶香草、老師抱書及四名學徒，正面透明，128px／公尺，腳底 y=722 |
| `map/npc-molly.webp` | 長明城與學徒庭・正面地圖人物 | 512x768 WebP | 10938 | `c1063d2f4a6d0088b8cc5919f984ea673ff65a2ca1e4e2d737613a643f4a8711` | ImageGen，依同名肖像繪製中世紀寫實站姿，布蘭持盾、茉莉帶香草、老師抱書及四名學徒，正面透明，128px／公尺，腳底 y=722 |
| `map/npc-teacher.webp` | 長明城與學徒庭・正面地圖人物 | 512x768 WebP | 11826 | `afd8c93430447375f036492d8666554ce9fd092132f16e86ef5055f74da34f31` | ImageGen，依同名肖像繪製中世紀寫實站姿，布蘭持盾、茉莉帶香草、老師抱書及四名學徒，正面透明，128px／公尺，腳底 y=722 |
| `map/npc-pip.webp` | 長明城與學徒庭・正面地圖人物 | 512x768 WebP | 8414 | `f5356c250fc24edc633f406d1c7ab21bff2b3f0f01322b111521b61230c1097d` | ImageGen，依同名肖像繪製中世紀寫實站姿，布蘭持盾、茉莉帶香草、老師抱書及四名學徒，正面透明，128px／公尺，腳底 y=722 |
| `map/npc-book-girl.webp` | 長明城與學徒庭・正面地圖人物 | 512x768 WebP | 8028 | `a9b914cea466de38d6f850e02e286de4e1ebcee04062bb4c84183cabea08449a` | ImageGen，依同名肖像繪製中世紀寫實站姿，布蘭持盾、茉莉帶香草、老師抱書及四名學徒，正面透明，128px／公尺，腳底 y=722 |
| `map/npc-window-boy.webp` | 長明城與學徒庭・正面地圖人物 | 512x768 WebP | 7978 | `ecf9eb6e841e436b211f4451d66453cb5da9d84d6c96520b3138c10b4bff702a` | ImageGen，依同名肖像繪製中世紀寫實站姿，布蘭持盾、茉莉帶香草、老師抱書及四名學徒，正面透明，128px／公尺，腳底 y=722 |
| `map/npc-braid-girl.webp` | 長明城與學徒庭・正面地圖人物 | 512x768 WebP | 7368 | `10f52003b6e26b13cd51fbbb032f377fbd8627cc24054c0ec4b11e1b5301caef` | ImageGen，依同名肖像繪製中世紀寫實站姿，布蘭持盾、茉莉帶香草、老師抱書及四名學徒，正面透明，128px／公尺，腳底 y=722 |
| `map/npc-innkeeper.webp` | C14 岔路旅店正面立牌 | 512x768 WebP | 12408 | `c711c0c260a9dbb08a8047345825e9a628b030bf155bf2fa663ee28347335303` | ImageGen，依正式頭像與漢克比例，中古奇幻墨線淡彩，正面全身自然站姿，每公尺128像素，透明背景，哈洛腰間鑰匙、老信使信袋、佩拉湯勺、潔米量桿、多恩韁繩、羅文鐵鎚、班諾工具箱與瑪琳網線，無字 |
| `map/npc-old-courier.webp` | C14 岔路旅店正面立牌 | 512x768 WebP | 11998 | `67f002e908eb49340f3b64405b7756f6da25004052bdae60404994eae8dd84c4` | ImageGen，依正式頭像與漢克比例，中古奇幻墨線淡彩，正面全身自然站姿，每公尺128像素，透明背景，哈洛腰間鑰匙、老信使信袋、佩拉湯勺、潔米量桿、多恩韁繩、羅文鐵鎚、班諾工具箱與瑪琳網線，無字 |
| `map/npc-pella.webp` | C14 岔路旅店正面立牌 | 512x768 WebP | 12584 | `e58f06740f35cb04d5a9b023d9446ec0a399c8f759e592f3ce54d7d0243121f8` | ImageGen，依正式頭像與漢克比例，中古奇幻墨線淡彩，正面全身自然站姿，每公尺128像素，透明背景，哈洛腰間鑰匙、老信使信袋、佩拉湯勺、潔米量桿、多恩韁繩、羅文鐵鎚、班諾工具箱與瑪琳網線，無字 |
| `map/npc-jamie.webp` | C14 岔路旅店正面立牌 | 512x768 WebP | 9082 | `237aba228fffec8252c1024d0a396cb29ab74e5624b466ac4d23f56e0069ef68` | ImageGen，依正式頭像與漢克比例，中古奇幻墨線淡彩，正面全身自然站姿，每公尺128像素，透明背景，哈洛腰間鑰匙、老信使信袋、佩拉湯勺、潔米量桿、多恩韁繩、羅文鐵鎚、班諾工具箱與瑪琳網線，無字 |
| `map/npc-dorn.webp` | C14 岔路旅店正面立牌 | 512x768 WebP | 12726 | `a2c2907a90fa346a731482f5e1ca3171bcf14835c68c64514daf660edda08e17` | ImageGen，依正式頭像與漢克比例，中古奇幻墨線淡彩，正面全身自然站姿，每公尺128像素，透明背景，哈洛腰間鑰匙、老信使信袋、佩拉湯勺、潔米量桿、多恩韁繩、羅文鐵鎚、班諾工具箱與瑪琳網線，無字 |
| `map/npc-rowan.webp` | C14 岔路旅店正面立牌 | 512x768 WebP | 12866 | `b71b824a29dabac20a74ecb03dca82c5b23df1167daab6b39a5ebba13bd9e482` | ImageGen，依正式頭像與漢克比例，中古奇幻墨線淡彩，正面全身自然站姿，每公尺128像素，透明背景，哈洛腰間鑰匙、老信使信袋、佩拉湯勺、潔米量桿、多恩韁繩、羅文鐵鎚、班諾工具箱與瑪琳網線，無字 |
| `map/npc-benno.webp` | C14 岔路旅店正面立牌 | 512x768 WebP | 11314 | `e0acf675618a10a38f264105f60466e56ed504ef7f8256165d3f4d444646fa56` | ImageGen，依正式頭像與漢克比例，中古奇幻墨線淡彩，正面全身自然站姿，每公尺128像素，透明背景，哈洛腰間鑰匙、老信使信袋、佩拉湯勺、潔米量桿、多恩韁繩、羅文鐵鎚、班諾工具箱與瑪琳網線，無字 |
| `map/npc-marin.webp` | C14 岔路旅店正面立牌 | 512x768 WebP | 11662 | `eea1c7232fb689a88dba7b8834ec4cd3bff2509437ee380046c9ced99f2bb3aa` | ImageGen，依正式頭像與漢克比例，中古奇幻墨線淡彩，正面全身自然站姿，每公尺128像素，透明背景，哈洛腰間鑰匙、老信使信袋、佩拉湯勺、潔米量桿、多恩韁繩、羅文鐵鎚、班諾工具箱與瑪琳網線，無字 |
| `map/npc-apprentice.webp` | C14 封印書庫正面立牌 | 512x768 WebP | 7438 | `97d1505fd06c56aed8f5ce10512402e0074dd3dfbb2b1977db29be56f6aec5ce` | ImageGen，依正式頭像與漢克比例，中古奇幻墨線淡彩，正面全身自然站姿，每公尺128像素，透明背景，諾拉抄本、賽勒斯銀繡袍、貝絲鑰匙、墨婆婆灰披肩、奧提斯工具籃、蓓卡紫指尖與柏恩灰藍袍，無字 |
| `map/npc-cyrus.webp` | C14 封印書庫正面立牌 | 512x768 WebP | 11044 | `d0e84bf74352d777c166e31c3d368938bbb6c17eae6b7281466ad8e41768a616` | ImageGen，依正式頭像與漢克比例，中古奇幻墨線淡彩，正面全身自然站姿，每公尺128像素，透明背景，諾拉抄本、賽勒斯銀繡袍、貝絲鑰匙、墨婆婆灰披肩、奧提斯工具籃、蓓卡紫指尖與柏恩灰藍袍，無字 |
| `map/npc-bess.webp` | C14 封印書庫正面立牌 | 512x768 WebP | 10522 | `78ae9ba7cf8baae2285534eeac74092672a57685b0cc5f6d9c47455320e7e8ea` | ImageGen，依正式頭像與漢克比例，中古奇幻墨線淡彩，正面全身自然站姿，每公尺128像素，透明背景，諾拉抄本、賽勒斯銀繡袍、貝絲鑰匙、墨婆婆灰披肩、奧提斯工具籃、蓓卡紫指尖與柏恩灰藍袍，無字 |
| `map/npc-granny-ink.webp` | C14 封印書庫正面立牌 | 512x768 WebP | 8120 | `1ca3fe29a19cec6314a42317a4de4549acf4d0d1462a814bf6800f1a03a8465a` | ImageGen，依正式頭像與漢克比例，中古奇幻墨線淡彩，正面全身自然站姿，每公尺128像素，透明背景，諾拉抄本、賽勒斯銀繡袍、貝絲鑰匙、墨婆婆灰披肩、奧提斯工具籃、蓓卡紫指尖與柏恩灰藍袍，無字 |
| `map/npc-otis.webp` | C14 封印書庫正面立牌 | 512x768 WebP | 11952 | `a023a03aabf8c9f416a41ab7435669d90570b3719f918e2beff9de15dc61b1c7` | ImageGen，依正式頭像與漢克比例，中古奇幻墨線淡彩，正面全身自然站姿，每公尺128像素，透明背景，諾拉抄本、賽勒斯銀繡袍、貝絲鑰匙、墨婆婆灰披肩、奧提斯工具籃、蓓卡紫指尖與柏恩灰藍袍，無字 |
| `map/npc-becca.webp` | C14 封印書庫正面立牌 | 512x768 WebP | 7396 | `b1a53fe8ea08dac4b01b0726a77f9951339acc62f547763543f43a5c7b6d32a7` | ImageGen，依正式頭像與漢克比例，中古奇幻墨線淡彩，正面全身自然站姿，每公尺128像素，透明背景，諾拉抄本、賽勒斯銀繡袍、貝絲鑰匙、墨婆婆灰披肩、奧提斯工具籃、蓓卡紫指尖與柏恩灰藍袍，無字 |
| `map/npc-bern.webp` | C14 封印書庫正面立牌 | 512x768 WebP | 9468 | `39c1ed9a021ca8c75c56942bbf0ae6131dfcfad6d8d1aee813319d95b23c10e9` | ImageGen，依正式頭像與漢克比例，中古奇幻墨線淡彩，正面全身自然站姿，每公尺128像素，透明背景，諾拉抄本、賽勒斯銀繡袍、貝絲鑰匙、墨婆婆灰披肩、奧提斯工具籃、蓓卡紫指尖與柏恩灰藍袍，無字 |
| `map/npc-dugan.webp` | C14 正面立牌・杜根 | 512x768 WebP | 12272 | `2d61142dddccd73a57802d97a5c438ff2a13d92f01a9a4d055c875345c1fdac2` | ImageGen，依人物設定與立繪製作中古奇幻寫實正面全身，深褐輪廓、自然站姿與隨身物，透明無影，每公尺 128 像素 |
| `map/npc-hunter.webp` | C14 正面立牌・沃恩 | 512x768 WebP | 10370 | `72ed399c531c8744cb575ea5deb4d91093cf25925996d2ea78f7b45d5c16350f` | ImageGen，依人物設定與立繪製作中古奇幻寫實正面全身，深褐輪廓、自然站姿與隨身物，透明無影，每公尺 128 像素 |
| `map/npc-ada.webp` | C14 正面立牌・艾妲 | 512x768 WebP | 9154 | `9af8b22116ded079d11acaf9a02f1c8b3d77dd02a16cf6172370c30de4636c87` | ImageGen，依人物設定與立繪製作中古奇幻寫實正面全身，深褐輪廓、自然站姿與隨身物，透明無影，每公尺 128 像素 |
| `map/npc-torben.webp` | C14 正面立牌・托本 | 512x768 WebP | 9840 | `1962ad792f4fbf9d865fb8a02452b79a3b468819f85f9beabbae9421ae7fbe28` | ImageGen，依人物設定與立繪製作中古奇幻寫實正面全身，深褐輪廓、自然站姿與隨身物，透明無影，每公尺 128 像素 |
| `map/npc-shepherd.webp` | C14 正面立牌・葛妲 | 512x768 WebP | 9886 | `51d2476e1628afcba382210339b592e9fc16e12b91684f8af903394df29b6841` | ImageGen，依人物設定與立繪製作中古奇幻寫實正面全身，深褐輪廓、自然站姿與隨身物，透明無影，每公尺 128 像素 |
| `map/npc-nisha.webp` | C14 正面立牌・妮莎 | 512x768 WebP | 7210 | `de4e9bb1d6c1d287d616cdb30ed62fa0771b83b81dc5bccdb76a5964d4bd04f3` | ImageGen，依人物設定與立繪製作中古奇幻寫實正面全身，深褐輪廓、自然站姿與隨身物，透明無影，每公尺 128 像素 |
| `map/npc-cian.webp` | C14 正面立牌・席恩 | 512x768 WebP | 8890 | `83bef9df23e0a77e460251736ca97a6bef56b1bdf263db2a951f39cd0467a73e` | ImageGen，依人物設定與立繪製作中古奇幻寫實正面全身，深褐輪廓、自然站姿與隨身物，透明無影，每公尺 128 像素 |
| `map/npc-ruben.webp` | C14 正面立牌・魯本 | 512x768 WebP | 10114 | `ece86336bfc75c5664a9d67726686ce81400b63d80e1d61e06fc49a66b0b9530` | ImageGen，依人物設定與立繪製作中古奇幻寫實正面全身，深褐輪廓、自然站姿與隨身物，透明無影，每公尺 128 像素 |
| `map/npc-ike.webp` | C14 正面立牌・艾克 | 512x768 WebP | 9160 | `86448b062c0fee17d242ca7b44ac25990b9027b4e7480966311f531229b4d6c9` | ImageGen，依人物設定與立繪製作中古奇幻寫實正面全身，深褐輪廓、自然站姿與隨身物，透明無影，每公尺 128 像素 |
| `map/npc-cairn-man.webp` | C14 正面立牌・阿石 | 512x768 WebP | 9366 | `c238b0903f43455f80e2abf98176f382018fbb9f6ae1b1d610426a5e01ddaaa6` | ImageGen，依人物設定與立繪製作中古奇幻寫實正面全身，深褐輪廓、自然站姿與隨身物，透明無影，每公尺 128 像素 |
| `portraits/apprentice-neutral.webp` | C6 封印書庫・諾拉・平常 | 814x1024 WebP，透明背景 | 151166 | `6de8f5d927ada95f45caa97937d35275f2eaa28f60ed008e99fe371347df70eb` | ImageGen、ImageMagick，依本作角色頭像、立牌與人物設定製作半身立繪 |
| `portraits/cyrus-neutral.webp` | C6 封印書庫・賽勒斯・平常 | 893x1024 WebP，透明背景 | 171824 | `8fdfc63ad96a4e020aa63b2448f31155205bce89d317b9eba932285a31089c4f` | ImageGen、ImageMagick，依本作角色頭像、立牌與人物設定製作半身立繪 |
| `portraits/granny-ink-neutral.webp` | C6 封印書庫・墨婆婆・平常 | 873x1024 WebP，透明背景 | 161260 | `81ce0e7c8b27a037906e65908e6a1c1fb62dbe5f45e0a444ce398df6883ed310` | ImageGen、ImageMagick，依本作角色頭像、立牌與人物設定製作半身立繪 |
| `portraits/apprentice-surprised.webp` | C6 封印書庫・諾拉・吃驚 | 814x1024 WebP，透明背景 | 138798 | `8ace573a38c56004040b0f13061aa4a676b760978e6da883bde9d0944359f2e7` | ImageGen、ImageMagick，依本作角色頭像、立牌與人物設定製作半身立繪 |
| `portraits/cyrus-weary.webp` | C6 封印書庫・賽勒斯・疲倦 | 893x1024 WebP，透明背景 | 156154 | `ce7baea00b27ca7c34c60f6aae38c169bf69098804e65a94bbb1d96a82e669fb` | ImageGen、ImageMagick，依本作角色頭像、立牌與人物設定製作半身立繪 |
| `portraits/cyrus-exposed.webp` | C6 封印書庫・賽勒斯・被問倒 | 893x1024 WebP，透明背景 | 145626 | `d46bfd80ef392b04c9ec613578f0c70ec67d0553481348aba298ceb607e98aae` | ImageGen、ImageMagick，依本作角色頭像、立牌與人物設定製作半身立繪 |
| `portraits/granny-ink-sad.webp` | C6 封印書庫・墨婆婆・難過 | 873x1024 WebP，透明背景 | 145342 | `2b05af760d8827c5734f9a5931e7c346f6f27f2e0822960e08d7d02458228c39` | ImageGen、ImageMagick，依本作角色頭像、立牌與人物設定製作半身立繪 |
| `map/prop-tower.webp` | C3 長明城・長明塔 | 720×990 WebP，透明背景 | 107566 | `af91baf2ec4b26be4e29577f1540d4460747c06322b638f204728b7112ae3c65` | ImageGen，依小地圖既有建築繪製，石砌塔身、塔頂明火、正門透出暗縫，正面無影 |
| `map/prop-bell.webp` | C3 長明城・早課鐘架 | 256×368 WebP，透明背景 | 34346 | `1be872dcf4ed1f4c391b3d64e9dac26956b0f705706fea22ef55e534d216eecf` | ImageGen，依小地圖既有建築繪製，紅瓦木架、青銅鐘與麻繩，正面無影 |
| `map/bldg-school.webp` | C3 長明城・學徒庭 | 576×640 WebP，透明背景 | 99816 | `d42afc0c49d7f8d1e459698a8219e3b7d0e5750250755094222c972e39e46fee` | ImageGen，依小地圖既有建築繪製，尖拱窗、門上無字木書牌，正面無影 |
| `scenes/ch-g0-last-line--t00.webp` | 序章〈最後一行〉章回頁 | 1080×720 WebP，不透明 | 207308 | `12ce3dbe9b470f19b5561a05eb098c519201ecf3092c33c3567ac282e8ea71b6` | ImageGen、ImageMagick，長明城清晨的燭匠吹熄街燈，孩子抱書跑過石板路，水彩墨線淡入羊皮紙 |
| `scenes/ch-g0-last-line--a08.webp` | 序章〈最後一行〉轉折 | 1080×720 WebP，不透明 | 210424 | `8a10ab6c4a6c92c4cbb5c986c47311a817600773d237cf70b9271dd82b8de5e9` | ImageGen、ImageMagick，孩子按著空白書頁，最後一行墨跡亮起，水彩墨線淡入羊皮紙 |
| `scenes/ch-g0-last-line--b03.webp` | 序章〈最後一行〉轉折 | 1080×720 WebP，不透明 | 197810 | `497f6d9c259459ba3f014a594b4cf981e65ab46945c8d4212dc39b7390007be1` | ImageGen、ImageMagick，幼龍頭頂蛋殼，從希爾薇的緋紅披風下探出頭，水彩墨線淡入羊皮紙 |
| `scenes/ch-g3-millstone-wall--t01.webp` | 三上〈牆上的數字〉章回頁 | 1080×720 WebP，不透明 | 202474 | `9eae21320462debad23d94257d460728ac1a8e2ee8616e3d4877a9052263e3f3` | ImageGen、ImageMagick，橋頭空白石碑亮起微光，幼龍嘴邊掛著蘋果皮，水彩墨線淡入羊皮紙 |
| `battle/worn/road-3-coat-idle.webp` | 希爾薇・絎縫衣・待機 | 1200×1024 WebP，透明背景 | 127634 | `0b757885ca8d23b5a495da77dfd0fb7e9dc87eea50aab35320e685b1ff6a0823` | ImageGen 原創，依角色與物品設定製作，切圖、校正比例與對位 |
| `battle/worn/road-3-coat-windup.webp` | 希爾薇・絎縫衣・蓄力 | 1200×1024 WebP，透明背景 | 153368 | `8dc1e3bf7c8255ae0a08d3802737a685bb087c2e606cc7008da46e4e78d109eb` | ImageGen 原創，依角色與物品設定製作，切圖、校正比例與對位 |
| `battle/worn/road-3-coat-attack.webp` | 希爾薇・絎縫衣・出劍 | 1200×1024 WebP，透明背景 | 146564 | `4cd85050a6e3d0906fe4588bfef1831ad96cd068970da21d58425a2b9758c0f3` | ImageGen 原創，依角色與物品設定製作，切圖、校正比例與對位 |
| `battle/worn/road-3-coat-guard.webp` | 希爾薇・絎縫衣・守護 | 1200×1024 WebP，透明背景 | 140830 | `2dbf70cc03786437542208b069a3e638fb895fce548e55603cdd089a3eaac2f4` | ImageGen 原創，依角色與物品設定製作，切圖、校正比例與對位 |
| `battle/worn/road-3-coat-hurt.webp` | 希爾薇・絎縫衣・受擊 | 1200×1024 WebP，透明背景 | 136850 | `3c2e495d45225b037fa84c5b6a3974bf0711ec436fbf4203e5d446dd9fd234e7` | ImageGen 原創，依角色與物品設定製作，切圖、校正比例與對位 |
| `battle/worn/road-3-idle.webp` | 希爾薇・旅人盔甲・待機 | 1200×1024 WebP，透明背景 | 119752 | `c154d054811f0e5094d9e8a776eb92f6d5cc13cf5ead91df2eed622830667488` | ImageGen 原創，依角色與物品設定製作，切圖、校正比例與對位 |
| `battle/worn/road-3-windup.webp` | 希爾薇・旅人盔甲・蓄力 | 1200×1024 WebP，透明背景 | 145458 | `83731236632d8cbd05c7ab7a5f7d0e984ddc3a15d5945883f9db8c00c06e7881` | ImageGen 原創，依角色與物品設定製作，切圖、校正比例與對位 |
| `battle/worn/road-3-attack.webp` | 希爾薇・旅人盔甲・出劍 | 1200×1024 WebP，透明背景 | 136814 | `544975adf6434d6c8b1521552a58d31763be7806ae999511680875e944d7f815` | ImageGen 原創，依角色與物品設定製作，切圖、校正比例與對位 |
| `battle/worn/road-3-guard.webp` | 希爾薇・旅人盔甲・守護 | 1200×1024 WebP，透明背景 | 122676 | `4ebc73e6fc5b31b2308b6bcb1ecbbb0d0f43ba17e8f4240b5e09beb9fd25f51b` | ImageGen 原創，依角色與物品設定製作，切圖、校正比例與對位 |
| `battle/worn/road-3-hurt.webp` | 希爾薇・旅人盔甲・受擊 | 1200×1024 WebP，透明背景 | 123580 | `7642a0aaf4e33c8b1eaec8cbfae417e0e93643ebca0683bf9650f096929af56e` | ImageGen 原創，依角色與物品設定製作，切圖、校正比例與對位 |
| `battle/worn/road-3-helm-idle.webp` | 希爾薇・雨簷盔・待機 | 1200×1024 WebP，透明背景 | 104196 | `cf96281121cdba0c1ca6e79dcece4ec133e1e671aa7ea18592eb5dd0feeb361e` | ImageGen 原創，依角色與物品設定製作，切圖、校正比例與對位 |
| `battle/worn/road-3-helm-windup.webp` | 希爾薇・雨簷盔・蓄力 | 1200×1024 WebP，透明背景 | 144794 | `4f55562a510a3afb358e2a734608e0e5a55a09eca5ff16f60e35a37f7bed83f1` | ImageGen 原創，依角色與物品設定製作，切圖、校正比例與對位 |
| `battle/worn/road-3-helm-attack.webp` | 希爾薇・雨簷盔・出劍 | 1200×1024 WebP，透明背景 | 126812 | `e6d3a467509c30e428791b87114716c94ea4646d659f8c96fecf971573ec61af` | ImageGen 原創，依角色與物品設定製作，切圖、校正比例與對位 |
| `battle/worn/road-3-helm-guard.webp` | 希爾薇・雨簷盔・守護 | 1200×1024 WebP，透明背景 | 122938 | `72282d4ed3d8197840789ecfc67f796aa33b156c4163af328c5717641a1bf9b6` | ImageGen 原創，依角色與物品設定製作，切圖、校正比例與對位 |
| `battle/worn/road-3-helm-hurt.webp` | 希爾薇・雨簷盔・受擊 | 1200×1024 WebP，透明背景 | 117242 | `10815b8ddc122aa3d4e8faede11514fe240e2390998a85cae45da22184628c55` | ImageGen 原創，依角色與物品設定製作，切圖、校正比例與對位 |
| `battle/worn/detail-sack-grip-gloves.webp` | 行囊穿戴・扛麥手套 | 256×256 WebP，透明背景 | 17754 | `9d169e425111a2984600ecd682194cdb647f4a23ae5ff83a99f8aea180fb613a` | ImageGen 原創，依角色與物品設定製作，切圖、校正比例與對位 |
| `battle/worn/detail-net-menders-mitts.webp` | 行囊穿戴・補網手套 | 256×256 WebP，透明背景 | 16836 | `d71326e2e0ffda1e8ceda615e83a1be7fdbb1b4e98707eea887e39d3163c309a` | ImageGen 原創，依角色與物品設定製作，切圖、校正比例與對位 |
| `battle/worn/detail-snowpass-mittens.webp` | 行囊穿戴・雪嶺補皮手套 | 256×256 WebP，透明背景 | 19380 | `c47f87cdb3cde65db5490390f64c65917bcc3fdd9d30a3b9f46c41648d480d32` | ImageGen 原創，依角色與物品設定製作，切圖、校正比例與對位 |
| `battle/worn/detail-wayfarer-belt.webp` | 行囊穿戴・旅人雙面腰帶 | 256×256 WebP，透明背景 | 16862 | `7f0e452930b165de01190f40e586edf8e7ad4a3c54637543efbc352a1f05e8ad` | ImageGen 原創，依角色與物品設定製作，切圖、校正比例與對位 |
| `battle/worn/detail-loft-key-belt.webp` | 行囊穿戴・閣樓鑰匙帶 | 256×256 WebP，透明背景 | 18552 | `fd99df7c8fd63eafb9ee872c786fed9ad5bef65762cd762f1d0fd74e3323e83a` | ImageGen 原創，依角色與物品設定製作，切圖、校正比例與對位 |
| `battle/worn/detail-carter-belt.webp` | 行囊穿戴・趕車人的腰帶 | 256×256 WebP，透明背景 | 14146 | `c9961d04933e4e41d037fabafd88e274dd7df5f36705f8f6f1e429a368b1706d` | ImageGen 原創，依角色與物品設定製作，切圖、校正比例與對位 |
| `battle/worn/detail-quay-rope-boots.webp` | 行囊穿戴・繩底短靴 | 256×256 WebP，透明背景 | 19266 | `f8fdc7ec6b5646406061e674c0f41df2091e7c7242e23dd001cd8cc626f79ff4` | ImageGen 原創，依角色與物品設定製作，切圖、校正比例與對位 |
| `battle/worn/detail-stamping-boots.webp` | 行囊穿戴・愛跺腳的靴子 | 256×256 WebP，透明背景 | 17300 | `595b782bfe52fbcce0bc6dcf03b6afa5cafacb53206cefaa5a1861f0551f5e99` | ImageGen 原創，依角色與物品設定製作，切圖、校正比例與對位 |
| `battle/worn/detail-stamping-front.webp` | 行囊穿戴・愛跺腳的靴子正面 | 256×256 WebP，透明背景 | 12690 | `02aa7e23ee063be17fb6e10f9a3c781fcf22ba1b9df3c883b5e7b74f6d62533a` | ImageGen 原創，依角色與物品設定製作，切圖、校正比例與對位 |
| `scenes/q3-unsold-boat--c06.webp` | 支線插圖：瑪莎釘新船最後一根釘子 | 1080×720 WebP | 83072 | `bc8161d8a16d00f1fbd9580638bcb161cd24efd2171b058a4526924b0c1b9d0e` | Muse ImageGen，參考 npc-martha/shipwright/anno 與 ch-g5-silent-granary--t01 風格，半寫實奇幻墨線，邊緣淡入羊皮紙色 |
| `scenes/q5-miras-lamp--t01.webp` | 支線插圖：雪夜米菈提燈走向路標 | 1080×720 WebP | 86600 | `06d3a2e17d6a036d045b11551869167b0fa71256e5520fe17062dd9cd497b34c` | Muse ImageGen，參考 npc-mira/torben 與 ch-g5-silent-granary--t01 風格，半寫實奇幻墨線，邊緣淡入羊皮紙色 |
| `items/pack/art/quay-rope-front.webp` | 行囊穿戴・繩底短靴正面 | 256×256 WebP，透明背景 | 9324 | `202e153366583230d7a43b4d08ad859ab86acba1d2bdc387e66ea00ad83313ca` | ImageGen 原創，依繩底短靴商品圖與穿戴側面製作 |
| `map/npc-brie.webp` | C14 正面立牌・布莉（1.56 公尺） | 512×768 WebP，透明背景 | 10104 | `29dd6d39d66a0a2c7a19907f34a0c51c5d16f3309799cb8e783220489609fb85` | ImageGen 原創，依無聲穀窖人物設定製作，自然身形、無落影，每公尺 128 像素 |
| `map/npc-quinn.webp` | C14 正面立牌・昆恩（1.88 公尺） | 512×768 WebP，透明背景 | 13450 | `c3f75349eea4bfcdfc8061cd2911148034b7304597db0d9c05056d78bac9324e` | ImageGen 原創，依無聲穀窖人物設定製作，自然身形、無落影，每公尺 128 像素 |
| `map/npc-mori.webp` | C14 正面立牌・莫里（1.66 公尺） | 512×768 WebP，透明背景 | 13544 | `81ce80703f9bc449e8dac8770cbf90b18b38247aabf55c48d11592f9e10e6938` | ImageGen 原創，依無聲穀窖人物設定製作，自然身形、無落影，每公尺 128 像素 |
| `map/npc-ona.webp` | C14 正面立牌・奧娜（1.58 公尺） | 512×768 WebP，透明背景 | 11988 | `9377b6580be3eac0abc568c98f43b40d9316415b7307e88b78f213d776a0f14a` | ImageGen 原創，依無聲穀窖人物設定製作，自然身形、無落影，每公尺 128 像素 |
| `map/npc-becky.webp` | C14 正面立牌・貝琪（1.60 公尺） | 512×768 WebP，透明背景 | 12934 | `ea727c9a15c660fbbdc20efd12ca7b53f5cd94ac4119ad0fd7e35b08878464a7` | ImageGen 原創，依無聲穀窖人物設定製作，自然身形、無落影，每公尺 128 像素 |
| `map/npc-kole.webp` | C14 正面立牌・柯爾（1.76 公尺） | 512×768 WebP，透明背景 | 13114 | `37ab15f1ef0db04690aab43823888d94387170ec325d5294b92426517da7a8e3` | ImageGen 原創，依無聲穀窖人物設定製作，自然身形、無落影，每公尺 128 像素 |
| `map/npc-vera.webp` | C14 正面立牌・薇拉（1.70 公尺） | 512×768 WebP，透明背景 | 12978 | `cf273bc157c855a27756526342e4616e573b25c1bcbf23d8424ee1046380e630` | ImageGen 原創，依無聲穀窖人物設定製作，自然身形、無落影，每公尺 128 像素 |
| `map/npc-norm.webp` | C14 正面立牌・諾姆（1.74 公尺） | 512×768 WebP，透明背景 | 12216 | `aa5c2026b6cb5342068fbdf42985b55efce28e676f93018624a4c9512df45e7e` | ImageGen 原創，依無聲穀窖人物設定製作，自然身形、無落影，每公尺 128 像素 |
| `map/npc-granny-wa.webp` | C14 正面立牌・瓦奶奶（1.48 公尺） | 512×768 WebP，透明背景 | 9892 | `79e4cedddf28526a1993138cd4e879abf0bab901fde2c16830fcc0cefba9e626` | ImageGen 原創，依無聲穀窖人物設定製作，自然身形、無落影，每公尺 128 像素 |
| `map/npc-sunny.webp` | C14 正面立牌・珊妮（1.02 公尺） | 512×768 WebP，透明背景 | 6492 | `a2dbdc486d6090fae8e1bbb18cfcd7ba1feef9966660dadbf8a6eac2acc293c1` | ImageGen 原創，依無聲穀窖人物設定製作，自然身形、無落影，每公尺 128 像素 |
| `map/npc-dirk.webp` | C14 正面立牌・達克 | 512×768 WebP，透明背景 | 17150 | `03368102ee8284a06affd22e38b6f7995d1cc6f5a8b34caa4b7cd0c4e776a12d` | ImageGen 原創，依人物表與劇本製作中古奇幻寫實全身，身高 185 公分，每公尺 128 像素，腳底 94% |
| `map/npc-dora.webp` | C14 正面立牌・朵拉 | 512×768 WebP，透明背景 | 10320 | `8c2f66e56e71c68dda11c1889f971ededf2f817aac8e13307fd35ed3d062b8ce` | ImageGen 原創，依人物表與劇本製作中古奇幻寫實全身，身高 146 公分，每公尺 128 像素，腳底 94% |
| `map/npc-gus.webp` | C14 正面立牌・古斯 | 512×768 WebP，透明背景 | 13846 | `7276c329fb77f438edeeda7cc3124999f6b38a473beddc6e2d14a813d2234c84` | ImageGen 原創，依人物表與劇本製作中古奇幻寫實全身，身高 186 公分，每公尺 128 像素，腳底 94% |
| `map/npc-hugo.webp` | C14 正面立牌・胡戈 | 512×768 WebP，透明背景 | 14838 | `79289b654a7790a72c6b82c273af736f9d663779cad40a48aa1a2f1d959d76dc` | ImageGen 原創，依人物表與劇本製作中古奇幻寫實全身，身高 174 公分，每公尺 128 像素，腳底 94% |
| `map/npc-hunt.webp` | C14 正面立牌・杭特 | 512×768 WebP，透明背景 | 15016 | `cd5a91e33f7af4566790f054249d8b076a3126a67680abeffe69ab1b0364a723` | ImageGen 原創，依人物表與劇本製作中古奇幻寫實全身，身高 176 公分，每公尺 128 像素，腳底 94% |
| `map/npc-nina.webp` | C14 正面立牌・妮娜 | 512×768 WebP，透明背景 | 10746 | `1e56769cd44b74ddc564866b3808d903742a154a56bd89a61488bbbc7f807bb9` | ImageGen 原創，依人物表與劇本製作中古奇幻寫實全身，身高 144 公分，每公尺 128 像素，腳底 94% |
| `map/npc-peggy.webp` | C14 正面立牌・佩姬 | 512×768 WebP，透明背景 | 11050 | `d0d64c09b7ac24ece8cc08e49fdb0e1086f38b6237a929246427a39fb3fc44c4` | ImageGen 原創，依人物表與劇本製作中古奇幻寫實全身，身高 162 公分，每公尺 128 像素，腳底 94% |
| `map/npc-tilda.webp` | C14 正面立牌・蒂爾達 | 512×768 WebP，透明背景 | 14790 | `484d1be77dd65fef887b371ec31c320b0d56fb73bc1608b7055628223a7b61df` | ImageGen 原創，依人物表與劇本製作中古奇幻寫實全身，身高 168 公分，每公尺 128 像素，腳底 94% |
| `map/npc-tir.webp` | C14 正面立牌・提爾 | 512×768 WebP，透明背景 | 15772 | `4fc43f5f8df2e6806b425ac8301e5757bb18093e042549c65bc778db91942d49` | ImageGen 原創，依人物表與劇本製作中古奇幻寫實全身，身高 182 公分，每公尺 128 像素，腳底 94% |
| `map/npc-beth.webp` | C14 石磨鎮・貝嬸・正面 | 512×768 WebP，透明背景 | 13802 | `38e36baaab89d6caac021da0861d813adb21678fc07906a6d9d8aee0898b9921` | ImageGen 原創，中古寫實全身立牌，草帽、鵝毛籃與米白披肩，1.54 公尺，每公尺 128 像素 |
| `map/npc-boton.webp` | C14 石磨鎮・波頓・正面 | 512×768 WebP，透明背景 | 12162 | `edc90102904d63bc19b84c43b98b02c992b903687969de400ad2601d8b349c62` | ImageGen 原創，中古寫實全身立牌，深藍袍與銅鏈，1.82 公尺，每公尺 128 像素 |
| `map/npc-cobbler.webp` | C14 石磨鎮・柯提・正面 | 512×768 WebP，透明背景 | 11340 | `99852caa215004f7bdd99e6700cdc31e6e2268517b4567f94aa24ed6921eff9a` | ImageGen 原創，中古寫實全身立牌，坐矮凳修靴、赭紅衣和皮圍裙，1.20 公尺，每公尺 128 像素 |
| `map/npc-dayan.webp` | C14 石磨鎮・黛恩・正面 | 512×768 WebP，透明背景 | 11886 | `5c904f469faf9743d512b92134c52303f7968f328590e292de9209ac85c53ded` | ImageGen 原創，中古寫實全身立牌，梅紫長裙、灰圍裙與木板，1.64 公尺，每公尺 128 像素 |
| `map/npc-garo.webp` | C14 石磨鎮・葛羅・正面 | 512×768 WebP，透明背景 | 14714 | `dfcc0db29a730df13fcacc039f6b452f3f62a53a30678cf95be992cc79327294` | ImageGen 原創，中古寫實全身立牌，麥黃背心與上翹白鬚，1.72 公尺，每公尺 128 像素 |
| `map/npc-goose-side.webp` | C14 石磨鎮・伯爵夫人・側面 | 512×768 WebP，透明背景 | 7530 | `dade0b822158579e2b64b8f1811fdf855c270669d1353d4561eeb4de4fcc8e62` | ImageGen 原創，中古寫實全身立牌，白鵝戴銅鈴坐在淺色木盆裡，向右，0.85 公尺，每公尺 128 像素 |
| `map/npc-goose.webp` | C14 石磨鎮・伯爵夫人・正面 | 512×768 WebP，透明背景 | 7128 | `03074e0a5343ba028075f5d247fabd886cdde21d61a2ac1de7c6c931a54f12fa` | ImageGen 原創，中古寫實全身立牌，白鵝戴銅鈴坐在墊著補丁枕頭的淺木盆裡，0.85 公尺，每公尺 128 像素 |
| `map/npc-greta.webp` | C14 石磨鎮・葛蕾塔・正面 | 512×768 WebP，透明背景 | 11936 | `08f6d19bcfea4d5ec61c282b93c28bc17676dd354e28d2ec093908aa39a4ca87` | ImageGen 原創，中古寫實全身立牌，白髮盤辮、酒紅長衣與木碗，1.70 公尺，每公尺 128 像素 |
| `map/npc-hawk.webp` | C14 石磨鎮・霍克・正面 | 512×768 WebP，透明背景 | 15318 | `6c8dbe2ea6a54cddd0d52c7cac164fc29387371d7319d7a5160fec6f76fa8aa3` | ImageGen 原創，中古寫實全身立牌，磚紅背心與木尺，1.72 公尺，每公尺 128 像素 |
| `map/npc-liv.webp` | C14 石磨鎮・莉芙・正面 | 512×768 WebP，透明背景 | 14046 | `d5b5cf627ee89531e4cdf4c76995f83db1190407afafac3b15d3c5d09cd92f60` | ImageGen 原創，中古寫實全身立牌，短髮、赤褐斗篷與郵袋，1.70 公尺，每公尺 128 像素 |
| `map/npc-ned.webp` | C14 石磨鎮・奈德・正面 | 512×768 WebP，透明背景 | 14818 | `9306a7292a18e5ac521953380f1507b44665bf2cd72d6a48af28059b78ceee0a` | ImageGen 原創，中古寫實全身立牌，尖頂紫帽、藍綠背心與果乾，1.67 公尺，每公尺 128 像素 |
| `scenes/q3-always-east--c02.webp` | 支線插圖：路標底下，王國地圖攤在地上，三條棉線照 `kingdom.json` 的真實方位 | 1080×720 WebP | 82470 | `b9be7d667b2bcf779f8b53c9c6ba1134af4e1dc011f6c1e3aba3d1f72aeed8cc` | Muse ImageGen，參考 npc/avatars 與 ch-g5-silent-granary--t01 風格，半寫實奇幻墨線，邊緣淡入羊皮紙色 |
| `scenes/q3-always-east--d06.webp` | 支線插圖：空白木牌上刻了一扇亮著燈的小窗子，班諾站在梯子上，手裡拿著刻刀 | 1080×720 WebP | 84552 | `250d145d9067475e372ac6aae670aa0365869accf12af333f7e8fb35e92c04b6` | Muse ImageGen，參考 npc/avatars 與 ch-g5-silent-granary--t01 風格，半寫實奇幻墨線，邊緣淡入羊皮紙色 |
| `scenes/q3-always-east--t01.webp` | 支線插圖：里程石背後刻滿小水波，老客人的手指按在上面；哈洛提著燈，從紅背心裡掏出皺掉的信 | 1080×720 WebP | 82516 | `bd4813511a8eb123595c736435f32ec3dc01d2afd7f86b4277223f9a78e8ddca` | Muse ImageGen，參考 npc/avatars 與 ch-g5-silent-granary--t01 風格，半寫實奇幻墨線，邊緣淡入羊皮紙色 |
| `scenes/q3-ink-trap--c02.webp` | 支線插圖：清晨草叢的草葉之間露出兩隻小耳朵，耳背黑色、中間各有一塊白點；看不見臉。前景是綠 | 1080×720 WebP | 84278 | `695c64ec25463b9f11ece5a3bcae9eba8d3cd5c5eb31f69a22003e6e24a170d5` | Muse ImageGen，參考 npc/avatars 與 ch-g5-silent-granary--t01 風格，半寫實奇幻墨線，邊緣淡入羊皮紙色 |
| `scenes/q3-ink-trap--t01.webp` | 支線插圖：傍晚的石橋南端，小布與獵人把木牌釘好；木牌上只畫一隻身體很長的貓和一個龍的腳印， | 1080×720 WebP | 83200 | `4421655619dc6b1771df21bc193fcbe2c7585ab4b2e9d79e5c15543ff9c13aa5` | Muse ImageGen，參考 npc/avatars 與 ch-g5-silent-granary--t01 風格，半寫實奇幻墨線，邊緣淡入羊皮紙色 |
| `scenes/q3-mill-scale--d03.webp` | 支線插圖：孩子的手托著一塊乾麵糰，正中央有一個大拇指印；背後是大秤 | 1080×720 WebP | 84992 | `a854081b7e52f432358b464606aa35d540a5aea47202e1332681dde668ab0010` | Muse ImageGen，參考 npc/avatars 與 ch-g5-silent-granary--t01 風格，半寫實奇幻墨線，邊緣淡入羊皮紙色 |
| `scenes/q3-mill-scale--t01.webp` | 支線插圖：磨坊門外的大秤平了，蘿絲與杜根站在兩邊笑，小布站在中間，帽子歪著 | 1080×720 WebP | 83730 | `12fe6f3c68c1271f72ac44437bc6ece5db1f9da66fe66a9acccb4ffa713d416a` | Muse ImageGen，參考 npc/avatars 與 ch-g5-silent-granary--t01 風格，半寫實奇幻墨線，邊緣淡入羊皮紙色 |
| `scenes/q3-misplaced-letter--b01.webp` | 支線插圖：櫃台上三隻錫杯疊成歪歪的小人，扳著杯耳數數，哈洛站在旁邊滿臉通紅 | 1080×720 WebP | 84180 | `6aa113c6eb730ff46dd9bc8f91a0b9bdd19085c29361e8dec8a90789f299fbd8` | Muse ImageGen，參考 npc/avatars 與 ch-g5-silent-granary--t01 風格，半寫實奇幻墨線，邊緣淡入羊皮紙色 |
| `scenes/q3-misplaced-letter--d06.webp` | 支線插圖：佩拉站在窗邊讀信，笑得麵粉飛了滿臉 | 1080×720 WebP | 84230 | `c21b8adc1fbee4173983ce58f4b432f6bf2fde702eff35f8649e71a573783056` | Muse ImageGen，參考 npc/avatars 與 ch-g5-silent-granary--t01 風格，半寫實奇幻墨線，邊緣淡入羊皮紙色 |
| `scenes/q3-misplaced-letter--d11.webp` | 支線插圖：傍晚，廚房窗台上一盞燈；路口另一頭，羅文放下鐵鎚抬起頭，另一手拿著用布包的蘋果餅 | 1080×720 WebP | 83940 | `d7b2d22f6409557ec9be415eeb04087d058083d6e0ac0535fbf723e949395259` | Muse ImageGen，參考 npc/avatars 與 ch-g5-silent-granary--t01 風格，半寫實奇幻墨線，邊緣淡入羊皮紙色 |
| `scenes/q3-sea-on-which-side--c08.webp` | 支線插圖：往東的路口，瑪莎背著布包、漢克替她圍圍巾，兩人看著剛釘好的木牌（只看到側面）；海 | 1080×720 WebP | 83574 | `b8e507634f01dd1ee28327aa3ccbaa748d2a59c2a8213cd395d91716abdfa98d` | Muse ImageGen，參考 npc/avatars 與 ch-g5-silent-granary--t01 風格，半寫實奇幻墨線，邊緣淡入羊皮紙色 |
| `scenes/q3-three-lines--d06.webp` | 支線插圖：小布在木板上畫完一條河、一條繩子和一艘寬船，湯瑪替他扶著木板 | 1080×720 WebP | 84034 | `e4f543a4c3dd6c39b7af7c7a23a8f678675120d0403a0460bd499b66c5866cdb` | Muse ImageGen，參考 npc/avatars 與 ch-g5-silent-granary--t01 風格，半寫實奇幻墨線，邊緣淡入羊皮紙色 |
| `scenes/q3-three-lines--t01.webp` | 支線插圖：石橋上，艾妲閉著眼拉繩子的一頭，希爾薇在另一頭；水面倒影裡是一艘寬渡船和一雙大手 | 1080×720 WebP | 84648 | `d45c2532956b2d93c7b1fe61eec717445f3f1a79c8d628cc2ceeb7eccb0c3176` | Muse ImageGen，參考 npc/avatars 與 ch-g5-silent-granary--t01 風格，半寫實奇幻墨線，邊緣淡入羊皮紙色 |
| `scenes/q3-unsold-boat--c08.webp` | 支線插圖：新船滑下水，安諾和歐文在岸邊看；瑪莎走回旅店，正回頭看第三次 | 1080×720 WebP | 81778 | `8fed9d8917d01e1a303142d2153f4f92f697e0df61c4b9d3e160d56d4eb921a2` | Muse ImageGen，參考 npc/avatars 與 ch-g5-silent-granary--t01 風格，半寫實奇幻墨線，邊緣淡入羊皮紙色 |
| `scenes/q5-brothers-wall--j01.webp` | 支線插圖：矮牆兩邊，兩兄弟各捏著半張紙條拼在牆頭，風把紙吹向同一邊，兩人同時伸手去按 | 1080×720 WebP | 84622 | `447637313127cc97c18db1f573cacc75ecd53ca5da7cbab19961d35fb1699f2d` | Muse ImageGen，參考 npc/avatars 與 ch-g5-silent-granary--t01 風格，半寫實奇幻墨線，邊緣淡入羊皮紙色 |
| `scenes/q5-brothers-wall--j04.webp` | 支線插圖：第五段石牆換成一道矮木門，小灰第一個走過去；兩兄弟站在門兩邊，門上沒有門閂 | 1080×720 WebP | 81490 | `fa652df6b91ef63cf675fddeb5c8dbd2d3b2a0bfb6439e00275dd36456dbc729` | Muse ImageGen，參考 npc/avatars 與 ch-g5-silent-granary--t01 風格，半寫實奇幻墨線，邊緣淡入羊皮紙色 |
| `scenes/q5-endless-list--b08.webp` | 支線插圖：墨婆婆提筆寫下一張新的紙片（字不可讀），筆沒有停；希爾薇站在四疊紙片旁邊，神情恍 | 1080×720 WebP | 84556 | `2d17d38f40100edee4c7cdd0f0c8a79aa194b0013c67a714d9ae205e9f9fa09c` | Muse ImageGen，參考 npc/avatars 與 ch-g5-silent-granary--t01 風格，半寫實奇幻墨線，邊緣淡入羊皮紙色 |
| `scenes/q5-endless-list--b10.webp` | 支線插圖：長桌一頭是四疊排好的紙片，另一頭孤零零放著一張；奧提斯坐在倒扣的籃子上 | 1080×720 WebP | 84024 | `4fe7d412d6c546825ef0dfc1e79ec484fadc10fd32671b3a5af829521b3d438f` | Muse ImageGen，參考 npc/avatars 與 ch-g5-silent-granary--t01 風格，半寫實奇幻墨線，邊緣淡入羊皮紙色 |
| `scenes/q5-endless-list--m01.webp` | 支線插圖：抄寫室角落，老抄寫士打著瞌睡，小指綁著一截線，線的另一頭綁在筆上；燭台只剩一小截 | 1080×720 WebP | 83010 | `dd170c4a340ca6aceb679551111d33ca5c1b5798afdfb825c0264f5563544663` | Muse ImageGen，參考 npc/avatars 與 ch-g5-silent-granary--t01 風格，半寫實奇幻墨線，邊緣淡入羊皮紙色 |
| `scenes/q5-kole-went-east--e05.webp` | 支線插圖：清晨岩縫口，巴特在空木牌上刻字，爐邊三只碗都翻正了，其中一只冒著熱氣 | 1080×720 WebP | 82862 | `75381669a190151267bfc56b8978e2a1a97d93a49b30bc51eab0b7514ca3dd42` | Muse ImageGen，參考 npc/avatars 與 ch-g5-silent-granary--t01 風格，半寫實奇幻墨線，邊緣淡入羊皮紙色 |
| `scenes/q5-kole-went-east--t01.webp` | 支線插圖：巴特站在鍋旁，手裡拿著勺子，另一手抓起一把鹽從指縫漏下；身後打開的木桶滿滿是鹽 | 1080×720 WebP | 84268 | `48814653d93863c49d6ca50fb84ca03eb682729b20ff90953b4e350177eeb7a7` | Muse ImageGen，參考 npc/avatars 與 ch-g5-silent-granary--t01 風格，半寫實奇幻墨線，邊緣淡入羊皮紙色 |
| `scenes/q5-miras-lamp--h01.webp` | 支線插圖：米菈蹲在雪地上用樹枝寫字（字被手擋住），托本彎著腰看得很認真 | 1080×720 WebP | 83340 | `4209cda1a859ab887b0570b8c08de1221098200c963eff5d59837ec140bb77b6` | Muse ImageGen，參考 npc/avatars 與 ch-g5-silent-granary--t01 風格，半寫實奇幻墨線，邊緣淡入羊皮紙色 |
| `scenes/q5-returned-poem--f02.webp` | 支線插圖：攤平的詩冊上縫著紫色那面的紙，旁邊夾著一張摺得很小的舊紙，一條紅絲帶垂下來 | 1080×720 WebP | 83236 | `66bdc13788a46e0d40e159a2e3092d00228ec965834d737dd47047af180d638c` | Muse ImageGen，參考 npc/avatars 與 ch-g5-silent-granary--t01 風格，半寫實奇幻墨線，邊緣淡入羊皮紙色 |
| `scenes/q5-returned-poem--g02.webp` | 支線插圖：窗邊，蓓卡低頭寫字；柏恩坐在旁邊，把兩隻手壓在膝蓋底下 | 1080×720 WebP | 83396 | `80f2a01de73909c3e76d9b7ba9522b06c66d5cc7f53835526d7224869d83c6e6` | Muse ImageGen，參考 npc/avatars 與 ch-g5-silent-granary--t01 風格，半寫實奇幻墨線，邊緣淡入羊皮紙色 |
| `scenes/q5-returned-poem--h01.webp` | 支線插圖：閱覽架上的厚書用鐵鍊捆住自己，鎖扣像牙齒，一角紅紙露在外面；蓓卡伸手又縮回來 | 1080×720 WebP | 83074 | `17bf772bd294354a915486073eae4f246f50ec3d6fa3685a2738e237f02797d7` | Muse ImageGen，參考 npc/avatars 與 ch-g5-silent-granary--t01 風格，半寫實奇幻墨線，邊緣淡入羊皮紙色 |
| `scenes/q5-returned-poem--w03.webp` | 支線插圖：一張紙翻到一半，正面一片片紅，背面淡淡的紫（字不可讀）；幼龍湊過去聞，旁邊一碟醋 | 1080×720 WebP | 84194 | `49be061ea0abd27ec5bc37c2be86c8aae3dd4d57b7957201ee0eed6e4ff27be3` | Muse ImageGen，參考 npc/avatars 與 ch-g5-silent-granary--t01 風格，半寫實奇幻墨線，邊緣淡入羊皮紙色 |
| `scenes/q5-steady-shepherd--k09.webp` | 支線插圖：傍晚石屋門口，洛伊拿著洗過的鞋墊；葛妲把椅子往外拉，桌上一碗新倒的羊奶 | 1080×720 WebP | 81944 | `b9f100594ecb7961607aabcf772636e7d09710192ff5237c0d3660f869c03c17` | Muse ImageGen，參考 npc/avatars 與 ch-g5-silent-granary--t01 風格，半寫實奇幻墨線，邊緣淡入羊皮紙色 |
| `battle/tower-deep.webp` | 長明塔底，心石試煉 | 1600×900 WebP | 284482 | `589d45dd9f56b0fccb0247234004de104000bd4c9a8396bcdfbd870cdac10638` | Codex ImageGen，中古世紀寫實奇幻，長明塔地底圓廳，石砌拱頂與青銅燈，天光落在龍蛋座，前景留出完整石板戰場 |
| `hearts/door-fire.webp` | 爐膛門 | 768×768 WebP | 138410 | `74eec942146b784c4dfb2e49b6ee9de462f775da2c5f8201d7029e8c5e90a857` | Codex ImageGen，中古世紀寫實奇幻，玄武岩、黑鐵與暗紅餘燼。正視石拱與門檻，獨立剪影，透明底 |
| `hearts/stone-fire.webp` | 火心石 | 512×512 WebP | 60342 | `151156205394c210a2680a589182935dc722ea1523c7ce531a8e8a1fba3c5a41` | Codex ImageGen，中古世紀寫實奇幻，玄武岩、黑鐵與暗紅餘燼。天然切面，元素封在晶體內，透明底 |
| `hearts/door-earth.webp` | 腳印門 | 768×768 WebP | 164330 | `31dc9ed1070c63cb8fba97e065f039f7823bc303a113db07512d251a2e77ec7d` | Codex ImageGen，中古世紀寫實奇幻，金褐色礦脈與龍爪足跡。正視石拱與門檻，獨立剪影，透明底 |
| `hearts/door-ice.webp` | 潮聲門 | 768×768 WebP | 153794 | `9ae09f83126e98eacc82d47f7766545034197177c1850d71446316b75f23b51b` | Codex ImageGen，中古世紀寫實奇幻，藍色浪花與結霜的銅飾。正視石拱與門檻，獨立剪影，透明底 |
| `hearts/door-wind.webp` | 羽毛門 | 768×768 WebP | 133306 | `3d3cc2a7bd35a489b5436dbaa57308d639bd62ecb0691ec1f513ea7b4048d47c` | Codex ImageGen，中古世紀寫實奇幻，紫水晶與帝雉羽簾。正視石拱與門檻，獨立剪影，透明底 |
| `hearts/door-wood.webp` | 年輪門 | 768×768 WebP | 171054 | `39a115c7e6efaa0b843d076e31fd5fa8683348b8b21848f8c4528f64cfebfa79` | Codex ImageGen，中古世紀寫實奇幻，翠綠嫩葉、紅檜的年輪與山蘇。正視石拱與門檻，獨立剪影，透明底 |
| `hearts/stone-earth.webp` | 土心石 | 512×512 WebP | 71142 | `d632ace05dbc062d41bdcb9023edfef253e6d5620711fab0a57f4678c082b430` | Codex ImageGen，中古世紀寫實奇幻，金褐色礦脈與龍爪足跡。天然切面，元素封在晶體內，透明底 |
| `hearts/stone-ice.webp` | 冰心石 | 512×512 WebP | 84938 | `14d304493574afeeab0dcc202996e2bd432da3412f69dc73edf9c8bb25f59855` | Codex ImageGen，中古世紀寫實奇幻，藍色浪花與結霜的銅飾。天然切面，元素封在晶體內，透明底 |
| `hearts/stone-wind.webp` | 風心石 | 512×512 WebP | 61698 | `085aca46fc3fe084187727867e897f755e5767d7965692f8cd2e41891c6592ab` | Codex ImageGen，中古世紀寫實奇幻，紫水晶與帝雉羽簾。天然切面，元素封在晶體內，透明底 |
| `hearts/stone-wood.webp` | 木心石 | 512×512 WebP | 63466 | `adb78104dc2ad3514055a9f95d25f47ea2288cf9d0007fe28849851993298a8a` | Codex ImageGen，中古世紀寫實奇幻，翠綠嫩葉、紅檜的年輪與山蘇。天然切面，元素封在晶體內，透明底 |
| `map/npc-clerk-side.webp` | C14 燭匠地圖立牌，向右走 | 512×768 WebP，透明背景 | 13176 | `45cc9ba8a5ff7be7560e1819902f20c2758552fc254fdce0f393ca78637bf7b4` | ImageGen、ImageMagick，依燭匠設定圖與頭像統一灰金色髮髻、燭芯鑷子、紅裙與芥末黃蠟漬圍裙，手持燭臺，向右走，沿用舊圖 217 像素實高與腳底定位 |
| `map/npc-bran-side.webp` | C14 布蘭地圖立牌，向右走 | 512×768 WebP，透明背景 | 18062 | `9cd96a21b18cfa8990ddaf49e5709f30a046efad73bcb55d78a070363782b55c` | ImageGen、ImageMagick，依 npc-bran 正面立牌繪製中古寫實奇幻全身人物，向右走，服裝與隨身物沿用角色設定，雙腳對齊原圖，無地面投影 |
| `map/npc-molly-side.webp` | C14 茉莉地圖立牌，向右走 | 512×768 WebP，透明背景 | 13734 | `5fc43328156343ff0537c9964c8b70ec35f346a69d47ebd748c6a04570cdc04b` | ImageGen、ImageMagick，依 npc-molly 正面立牌繪製中古寫實奇幻全身人物，向右走，服裝與隨身物沿用角色設定，雙腳對齊原圖，無地面投影 |
| `map/npc-teacher-side.webp` | C14 老師地圖立牌，向右走 | 512×768 WebP，透明背景 | 13986 | `7614562b6f73d04a4d31462ddd06d9b8d74eae20f8ea7a812a2d40684bb44cde` | ImageGen、ImageMagick，依 npc-teacher 正面立牌繪製中古寫實奇幻全身人物，向右走，服裝與隨身物沿用角色設定，雙腳對齊原圖，無地面投影 |
| `map/npc-pip-side.webp` | C14 皮普地圖立牌，向右走 | 512×768 WebP，透明背景 | 9528 | `1579de8c550e4c8456a0607b398f961be8d8eb7a900024fedf278cc7b715ce17` | ImageGen、ImageMagick，依 npc-pip 正面立牌繪製中古寫實奇幻全身人物，向右走，服裝與隨身物沿用角色設定，雙腳對齊原圖，無地面投影 |
| `map/npc-book-girl-side.webp` | C14 抱著書的女孩地圖立牌，向右走 | 512×768 WebP，透明背景 | 9598 | `8eaa04bfaabd7a93a7c23f8867fdd1008f7d833ebfca1e79dfe915495d8d1a91` | ImageGen、ImageMagick，依 npc-book-girl 正面立牌繪製中古寫實奇幻全身人物，向右走，服裝與隨身物沿用角色設定，雙腳對齊原圖，無地面投影 |
| `map/npc-window-boy-side.webp` | C14 坐窗邊的男孩地圖立牌，向右走 | 512×768 WebP，透明背景 | 9132 | `23c4b4bebce765b0a207bc9a853ba279a11e4fce5efbf22e0c46376df5c06ee0` | ImageGen、ImageMagick，依 npc-window-boy 正面立牌繪製中古寫實奇幻全身人物，向右走，服裝與隨身物沿用角色設定，雙腳對齊原圖，無地面投影 |
| `map/npc-braid-girl-side.webp` | C14 綁辮子的女孩地圖立牌，向右走 | 512×768 WebP，透明背景 | 8424 | `bc086604154205ea8cb895a0a609c2068f89c375acb119bfab1d750af48a6a34` | ImageGen、ImageMagick，依 npc-braid-girl 正面立牌繪製中古寫實奇幻全身人物，向右走，服裝與隨身物沿用角色設定，雙腳對齊原圖，無地面投影 |
| `map/npc-thomas-side.webp` | C14 湯瑪地圖立牌，向右走 | 512×768 WebP，透明背景 | 11740 | `04503ac26c86fb22cf71db6898c980b8b616d7d22b281e31d37e25b8034f41ee` | ImageGen、ImageMagick，依 npc-thomas 正面立牌繪製中古寫實奇幻全身人物，向右走，服裝與隨身物沿用角色設定，雙腳對齊原圖，無地面投影 |
| `map/npc-rose-side.webp` | C14 蘿絲地圖立牌，向右走 | 512×768 WebP，透明背景 | 11862 | `59f42a4ded18d4b585340a0b5c0c1a310c71f608642e3c7a3dfabaa0bf6b8cb3` | ImageGen、ImageMagick，依 npc-rose 正面立牌繪製中古寫實奇幻全身人物，向右走，服裝與隨身物沿用角色設定，雙腳對齊原圖，無地面投影 |
| `map/npc-clerk-back.webp` | C14 燭匠地圖立牌，背面 | 512×768 WebP，透明背景 | 12098 | `5ad30384fd51f9d396ef0a3e31637d35e75b5a208b683f7c43b7943a414c28c6` | ImageGen、ImageMagick，依燭匠設定圖與頭像統一灰金色髮髻、燭芯鑷子、紅裙與芥末黃蠟漬圍裙，手持燭臺，背面，沿用舊圖 217 像素實高與腳底定位 |
| `map/npc-bran-back.webp` | C14 布蘭地圖立牌，背面站姿 | 512×768 WebP，透明背景 | 17428 | `d27650111b9cf78bc2d6835963c02079a40893adf7ba81ad178ccc4a72a807a5` | ImageGen、ImageMagick，依 npc-bran 正面立牌繪製中古寫實奇幻全身人物，背面站姿，服裝與隨身物沿用角色設定，雙腳對齊原圖，無地面投影 |
| `map/npc-molly-back.webp` | C14 茉莉地圖立牌，背面站姿 | 512×768 WebP，透明背景 | 12840 | `d370e08cb79edd47c1ce2e04638d455d41b9dbb68eb87783468f013d1006e596` | ImageGen、ImageMagick，依 npc-molly 正面立牌繪製中古寫實奇幻全身人物，背面站姿，服裝與隨身物沿用角色設定，雙腳對齊原圖，無地面投影 |
| `map/npc-teacher-back.webp` | C14 老師地圖立牌，背面站姿 | 512×768 WebP，透明背景 | 13006 | `3869495e4312443b76f06372f9bb161cf6736e18237f1569181fe44c9e178190` | ImageGen、ImageMagick，依 npc-teacher 正面立牌繪製中古寫實奇幻全身人物，背面站姿，服裝與隨身物沿用角色設定，雙腳對齊原圖，無地面投影 |
| `map/npc-pip-back.webp` | C14 皮普地圖立牌，背面站姿 | 512×768 WebP，透明背景 | 9934 | `bd67514c4433b8fc19e22fb7565316a19c2db1076fd1ece6c35d9e6e4a9679ef` | ImageGen、ImageMagick，依 npc-pip 正面立牌繪製中古寫實奇幻全身人物，背面站姿，服裝與隨身物沿用角色設定，雙腳對齊原圖，無地面投影 |
| `map/npc-book-girl-back.webp` | C14 抱著書的女孩地圖立牌，背面站姿 | 512×768 WebP，透明背景 | 9702 | `344e7b9bd25868418cdff227fb4c12c859097e5b4fdee8f7c8516266b0174107` | ImageGen、ImageMagick，依 npc-book-girl 正面立牌繪製中古寫實奇幻全身人物，背面站姿，服裝與隨身物沿用角色設定，雙腳對齊原圖，無地面投影 |
| `map/npc-window-boy-back.webp` | C14 坐窗邊的男孩地圖立牌，背面站姿 | 512×768 WebP，透明背景 | 9330 | `234278194d5146364c06a5a01c5e01bf59fbeb9e9b6726a80c2d24733ff39a23` | ImageGen、ImageMagick，依 npc-window-boy 正面立牌繪製中古寫實奇幻全身人物，背面站姿，服裝與隨身物沿用角色設定，雙腳對齊原圖，無地面投影 |
| `map/npc-braid-girl-back.webp` | C14 綁辮子的女孩地圖立牌，背面站姿 | 512×768 WebP，透明背景 | 8398 | `3f44bf27ecc72b367bb60f0817119cef7b5718b076835089868df1f6fd063fc8` | ImageGen、ImageMagick，依 npc-braid-girl 正面立牌繪製中古寫實奇幻全身人物，背面站姿，服裝與隨身物沿用角色設定，雙腳對齊原圖，無地面投影 |
| `map/npc-thomas-back.webp` | C14 湯瑪地圖立牌，背面站姿 | 512×768 WebP，透明背景 | 11914 | `d27a949c4941974fb7f2886ae8bf9f8da9ced9d37007a947e8d539614b2b1f29` | ImageGen、ImageMagick，依 npc-thomas 正面立牌繪製中古寫實奇幻全身人物，背面站姿，服裝與隨身物沿用角色設定，雙腳對齊原圖，無地面投影 |
| `map/npc-rose-back.webp` | C14 蘿絲地圖立牌，背面站姿 | 512×768 WebP，透明背景 | 11876 | `c82f84105893082a83fee2bde3af687b1c734f05b9da126f6ad251177feef8a3` | ImageGen、ImageMagick，依 npc-rose 正面立牌繪製中古寫實奇幻全身人物，背面站姿，服裝與隨身物沿用角色設定，雙腳對齊原圖，無地面投影 |
| `map/npc-bram-side.webp` | C14 小布地圖立牌，向右走 | 512×768 WebP，透明背景 | 9594 | `111607c0967c068f5629c27d92d46937327fd66077e11fb8270c93762f261152` | ImageGen、ImageMagick，依 npc-bram 正面立牌繪製中古寫實奇幻全身人物，向右走，服裝與隨身物沿用角色設定，雙腳對齊原圖，無地面投影 |
| `map/npc-finn-side.webp` | C14 芬恩地圖立牌，向右走 | 512×768 WebP，透明背景 | 16304 | `688ffc2ea0ace0be602fd8da78d131add18149bedd092f24791afad0e644b156` | ImageGen、ImageMagick，依 npc-finn 正面立牌繪製中古寫實奇幻全身人物，向右走，服裝與隨身物沿用角色設定，雙腳對齊原圖，無地面投影 |
| `map/npc-hunter-side.webp` | C14 沃恩地圖立牌，向右走 | 512×768 WebP，透明背景 | 13384 | `0ecd679010080ed4c13f7b4e7b5622edc0efbf140451413c045e9fd0946271fc` | ImageGen、ImageMagick，依 npc-hunter 正面立牌繪製中古寫實奇幻全身人物，向右走，服裝與隨身物沿用角色設定，雙腳對齊原圖，無地面投影 |
| `map/npc-dugan-side.webp` | C14 杜根地圖立牌，向右走 | 512×768 WebP，透明背景 | 13922 | `888240c61e47e100ceaa8911fecfb19e8ecab9f80fbf672eafc95b1e1f6e1219` | ImageGen、ImageMagick，依 npc-dugan 正面立牌繪製中古寫實奇幻全身人物，向右走，服裝與隨身物沿用角色設定，雙腳對齊原圖，無地面投影 |
| `map/npc-ada-side.webp` | C14 艾妲地圖立牌，向右走 | 512×768 WebP，透明背景 | 11698 | `757d0f82eec5cca7b398a4c2cdf1be52056cf187e2dd04881814792708efb33f` | ImageGen、ImageMagick，依 npc-ada 正面立牌繪製中古寫實奇幻全身人物，向右走，服裝與隨身物沿用角色設定，雙腳對齊原圖，無地面投影 |
| `map/npc-dorn-side.webp` | C14 多恩地圖立牌，向右走 | 512×768 WebP，透明背景 | 15176 | `72e36e9feb010760c0f495f793fc5b9bd8b0a639bed46d0d1511f082f3a5c702` | ImageGen、ImageMagick，依 npc-dorn 正面立牌繪製中古寫實奇幻全身人物，向右走，服裝與隨身物沿用角色設定，雙腳對齊原圖，無地面投影 |
| `map/npc-marin-side.webp` | C14 瑪琳地圖立牌，向右走 | 512×768 WebP，透明背景 | 14370 | `b17d572ca7a51c0e86973e745f667e66e994547ece4e4b3067f9d4e8315f1324` | ImageGen、ImageMagick，依 npc-marin 正面立牌繪製中古寫實奇幻全身人物，向右走，服裝與隨身物沿用角色設定，雙腳對齊原圖，無地面投影 |
| `map/npc-rowan-side.webp` | C14 羅文地圖立牌，向右走 | 512×768 WebP，透明背景 | 14814 | `5f95efc50d4c22444eb7f9bd8aed07fab2822c50f2b4d55380b6ae91944e4956` | ImageGen、ImageMagick，依 npc-rowan 正面立牌繪製中古寫實奇幻全身人物，向右走，服裝與隨身物沿用角色設定，雙腳對齊原圖，無地面投影 |
| `map/npc-innkeeper-side.webp` | C14 哈洛地圖立牌，向右走 | 512×768 WebP，透明背景 | 14418 | `283b2b2829bd1fd25ab9ebbf96e38159c726a9b5239598c46c597aa061f3838b` | ImageGen、ImageMagick，依 npc-innkeeper 正面立牌繪製中古寫實奇幻全身人物，向右走，服裝與隨身物沿用角色設定，雙腳對齊原圖，無地面投影 |
| `map/npc-pella-side.webp` | C14 佩拉地圖立牌，向右走 | 512×768 WebP，透明背景 | 14726 | `902ce6537c8305831767d882db3eae07c5a97e9012fa05b382f47ede302e7396` | ImageGen、ImageMagick，依 npc-pella 正面立牌繪製中古寫實奇幻全身人物，向右走，服裝與隨身物沿用角色設定，雙腳對齊原圖，無地面投影 |
| `map/npc-bram-back.webp` | C14 小布地圖立牌，背面站姿 | 512×768 WebP，透明背景 | 8432 | `dd9f7a5cf7105d3049d3730189d99e6fe9dd899e070a77f99e321079dedee79e` | ImageGen、ImageMagick，依 npc-bram 正面立牌繪製中古寫實奇幻全身人物，背面站姿，服裝與隨身物沿用角色設定，雙腳對齊原圖，無地面投影 |
| `map/npc-finn-back.webp` | C14 芬恩地圖立牌，背面站姿 | 512×768 WebP，透明背景 | 16014 | `2a167e72eb72faaaa7ab41976b2b07a095b724eac65fcf035403e77305030ff2` | ImageGen、ImageMagick，依 npc-finn 正面立牌繪製中古寫實奇幻全身人物，背面站姿，服裝與隨身物沿用角色設定，雙腳對齊原圖，無地面投影 |
| `map/npc-hunter-back.webp` | C14 沃恩地圖立牌，背面站姿 | 512×768 WebP，透明背景 | 12778 | `a8d7fabe866ed7edebcfedcb8de4d771bd5f4f6e7cb9fa71462e1ee96a19b8fe` | ImageGen、ImageMagick，依 npc-hunter 正面立牌繪製中古寫實奇幻全身人物，背面站姿，服裝與隨身物沿用角色設定，雙腳對齊原圖，無地面投影 |
| `map/npc-dugan-back.webp` | C14 杜根地圖立牌，背面站姿 | 512×768 WebP，透明背景 | 14466 | `134e1e00ee2e96f56de6ae0a04120800df1853909afa25f1dcc08eaac185fc36` | ImageGen、ImageMagick，依 npc-dugan 正面立牌繪製中古寫實奇幻全身人物，背面站姿，服裝與隨身物沿用角色設定，雙腳對齊原圖，無地面投影 |
| `map/npc-ada-back.webp` | C14 艾妲地圖立牌，背面站姿 | 512×768 WebP，透明背景 | 10874 | `f0905178ab11172f7e591afdd31c0a7b3675e53f1813b7733aabad07a8a0cbb4` | ImageGen、ImageMagick，依 npc-ada 正面立牌繪製中古寫實奇幻全身人物，背面站姿，服裝與隨身物沿用角色設定，雙腳對齊原圖，無地面投影 |
| `map/npc-dorn-back.webp` | C14 多恩地圖立牌，背面站姿 | 512×768 WebP，透明背景 | 13370 | `19e0d3d6af61c76baf2d131d77970c80ceddec15612d3759249936ca0d48908a` | ImageGen、ImageMagick，依 npc-dorn 正面立牌繪製中古寫實奇幻全身人物，背面站姿，服裝與隨身物沿用角色設定，雙腳對齊原圖，無地面投影 |
| `map/npc-marin-back.webp` | C14 瑪琳地圖立牌，背面站姿 | 512×768 WebP，透明背景 | 13022 | `41159b6614ef34b134acbbebf9f4518c246abe84de64fa91e78fbb820e36b40b` | ImageGen、ImageMagick，依 npc-marin 正面立牌繪製中古寫實奇幻全身人物，背面站姿，服裝與隨身物沿用角色設定，雙腳對齊原圖，無地面投影 |
| `map/npc-rowan-back.webp` | C14 羅文地圖立牌，背面站姿 | 512×768 WebP，透明背景 | 14548 | `1e535206089c0637fc121d47ed7b45172cc80f0a86a221efff8e23397c0af860` | ImageGen、ImageMagick，依 npc-rowan 正面立牌繪製中古寫實奇幻全身人物，背面站姿，服裝與隨身物沿用角色設定，雙腳對齊原圖，無地面投影 |
| `map/npc-innkeeper-back.webp` | C14 哈洛地圖立牌，背面站姿 | 512×768 WebP，透明背景 | 13992 | `fdc907f4d1b0c791945e6e6743a9903e39a331be9cebd37d39a3ced8c6130c53` | ImageGen、ImageMagick，依 npc-innkeeper 正面立牌繪製中古寫實奇幻全身人物，背面站姿，服裝與隨身物沿用角色設定，雙腳對齊原圖，無地面投影 |
| `map/npc-pella-back.webp` | C14 佩拉地圖立牌，背面站姿 | 512×768 WebP，透明背景 | 14076 | `951bfca4df8b332b56354a34d28352d872c2caef6a45ec4f41c11ff9d756b2e6` | ImageGen、ImageMagick，依 npc-pella 正面立牌繪製中古寫實奇幻全身人物，背面站姿，服裝與隨身物沿用角色設定，雙腳對齊原圖，無地面投影 |
| `map/npc-benno-side.webp` | C14 老客人地圖立牌，向右走 | 512×768 WebP，透明背景 | 12406 | `9cc49d218ceba29d2633180f20a52a12068641abb155278ab46adbc4840c6b76` | ImageGen、ImageMagick，依 npc-benno 正面立牌繪製中古寫實奇幻全身人物，向右走，服裝與隨身物沿用角色設定，雙腳對齊原圖，無地面投影 |
| `map/npc-old-courier-side.webp` | C14 老信使地圖立牌，向右走 | 512×768 WebP，透明背景 | 13718 | `e0e95589a8c0a1cd9837b7d2302f31525b693af904358aeb57cdc6c3eadaf028` | ImageGen、ImageMagick，依 npc-old-courier 正面立牌繪製中古寫實奇幻全身人物，向右走，服裝與隨身物沿用角色設定，雙腳對齊原圖，無地面投影 |
| `map/npc-jamie-side.webp` | C14 潔米地圖立牌，向右走 | 512×768 WebP，透明背景 | 10378 | `865c0dce202c16d1e46f8019061ccc304b54a40c41f1cb9db5c53060c6e1c337` | ImageGen、ImageMagick，依 npc-jamie 正面立牌繪製中古寫實奇幻全身人物，向右走，服裝與隨身物沿用角色設定，雙腳對齊原圖，無地面投影 |
| `map/npc-bart-side.webp` | C14 巴特地圖立牌，向右走 | 512×768 WebP，透明背景 | 13192 | `b95d3b90376a93650564fc89922494246b38ea3fa345d9caf9db94382a4ac382` | ImageGen、ImageMagick，依 npc-bart 正面立牌繪製中古寫實奇幻全身人物，向右走，服裝與隨身物沿用角色設定，雙腳對齊原圖，無地面投影 |
| `map/npc-glenn-side.webp` | C14 葛蘭地圖立牌，向右走 | 512×768 WebP，透明背景 | 14440 | `e779c782a23520d898b979e8b11893ca4586d99e9714f9ef225ad0994fe0a963` | ImageGen、ImageMagick，依 npc-glenn 正面立牌繪製中古寫實奇幻全身人物，向右走，服裝與隨身物沿用角色設定，雙腳對齊原圖，無地面投影 |
| `map/npc-mira-side.webp` | C14 米菈地圖立牌，向右走 | 512×768 WebP，透明背景 | 9906 | `de53d7f3d657f8d7adf69cdd81d1f8a2be7a1278aa72e0a36b6d1c1a68378847` | ImageGen、ImageMagick，依 npc-mira 正面立牌繪製中古寫實奇幻全身人物，向右走，服裝與隨身物沿用角色設定，雙腳對齊原圖，無地面投影 |
| `map/npc-torben-side.webp` | C14 揹籃子的男人地圖立牌，向右走 | 512×768 WebP，透明背景 | 13694 | `2141766eb70ff71b1fbb291176533d8175c03c754805e40a78e3e8e42534ab34` | ImageGen、ImageMagick，依 npc-torben 正面立牌繪製中古寫實奇幻全身人物，向右走，服裝與隨身物沿用角色設定，雙腳對齊原圖，無地面投影 |
| `map/npc-shepherd-side.webp` | C14 葛妲地圖立牌，向右走 | 512×768 WebP，透明背景 | 13410 | `fdc225c94645a59ea85f0f4c7e5d7a951b0fd7c8b3afa0bedf52c910bcd08610` | ImageGen、ImageMagick，依 npc-shepherd 正面立牌繪製中古寫實奇幻全身人物，向右走，服裝與隨身物沿用角色設定，雙腳對齊原圖，無地面投影 |
| `map/npc-nisha-side.webp` | C14 妮莎地圖立牌，向右走 | 512×768 WebP，透明背景 | 9418 | `9e46ec66f3f48eb0a99fa6e626e985fea9bd946a9484fbc257e2ade012102925` | ImageGen、ImageMagick，依 npc-nisha 正面立牌繪製中古寫實奇幻全身人物，向右走，服裝與隨身物沿用角色設定，雙腳對齊原圖，無地面投影 |
| `map/npc-cian-side.webp` | C14 席恩地圖立牌，向右走 | 512×768 WebP，透明背景 | 13614 | `0b53ff4b7ff2029506498ef002e9414966daafec2a7283ae00ed6a663448a03b` | ImageGen、ImageMagick，依 npc-cian 正面立牌繪製中古寫實奇幻全身人物，向右走，服裝與隨身物沿用角色設定，雙腳對齊原圖，無地面投影 |
| `map/npc-benno-back.webp` | C14 老客人地圖立牌，背面站姿 | 512×768 WebP，透明背景 | 12382 | `fb7d7fe97e07177001f22e30e4978275c38180531fe15517fadad4aca65b560d` | ImageGen、ImageMagick，依 npc-benno 正面立牌繪製中古寫實奇幻全身人物，背面站姿，服裝與隨身物沿用角色設定，雙腳對齊原圖，無地面投影 |
| `map/npc-old-courier-back.webp` | C14 老信使地圖立牌，背面站姿 | 512×768 WebP，透明背景 | 12922 | `8e9f56b6707daae0eff32f831887ea032b137ec05db0c96048edb9eeac96ba22` | ImageGen、ImageMagick，依 npc-old-courier 正面立牌繪製中古寫實奇幻全身人物，背面站姿，服裝與隨身物沿用角色設定，雙腳對齊原圖，無地面投影 |
| `map/npc-jamie-back.webp` | C14 潔米地圖立牌，背面站姿 | 512×768 WebP，透明背景 | 9444 | `b9eec3124e7b83287c474f32ee45d18549601047ae3e8821837064c5bf9c09a8` | ImageGen、ImageMagick，依 npc-jamie 正面立牌繪製中古寫實奇幻全身人物，背面站姿，服裝與隨身物沿用角色設定，雙腳對齊原圖，無地面投影 |
| `map/npc-bart-back.webp` | C14 巴特地圖立牌，背面站姿 | 512×768 WebP，透明背景 | 12920 | `a1334d15ebd1839188bff233d162117a61daecc2ffd325c044b40bd8dd30b4e3` | ImageGen、ImageMagick，依 npc-bart 正面立牌繪製中古寫實奇幻全身人物，背面站姿，服裝與隨身物沿用角色設定，雙腳對齊原圖，無地面投影 |
| `map/npc-glenn-back.webp` | C14 葛蘭地圖立牌，背面站姿 | 512×768 WebP，透明背景 | 13214 | `f1a95fa65be0e29feb42b713dc86c83aaff7dc5b55cfd783651b920080b784ab` | ImageGen、ImageMagick，依 npc-glenn 正面立牌繪製中古寫實奇幻全身人物，背面站姿，服裝與隨身物沿用角色設定，雙腳對齊原圖，無地面投影 |
| `map/npc-mira-back.webp` | C14 米菈地圖立牌，背面站姿 | 512×768 WebP，透明背景 | 9072 | `140555bebc52259a2644000b199ccc3cd41cf21b8f594cec1c92cb65e8b5ec1c` | ImageGen、ImageMagick，依 npc-mira 正面立牌繪製中古寫實奇幻全身人物，背面站姿，服裝與隨身物沿用角色設定，雙腳對齊原圖，無地面投影 |
| `map/npc-torben-back.webp` | C14 揹籃子的男人地圖立牌，背面站姿 | 512×768 WebP，透明背景 | 11650 | `106d12ab736d90d1c5e30408825bff5e605f4bdaae4946c5abfbb381374c7419` | ImageGen、ImageMagick，依 npc-torben 正面立牌繪製中古寫實奇幻全身人物，背面站姿，服裝與隨身物沿用角色設定，雙腳對齊原圖，無地面投影 |
| `map/npc-shepherd-back.webp` | C14 葛妲地圖立牌，背面站姿 | 512×768 WebP，透明背景 | 12094 | `7a21e811fc6bd086302f074e7b63bbde94d2f29ed02138e4c3b14b9def502768` | ImageGen、ImageMagick，依 npc-shepherd 正面立牌繪製中古寫實奇幻全身人物，背面站姿，服裝與隨身物沿用角色設定，雙腳對齊原圖，無地面投影 |
| `map/npc-nisha-back.webp` | C14 妮莎地圖立牌，背面站姿 | 512×768 WebP，透明背景 | 8574 | `05ea3af2aeb62d724f785410a925693c15bfc067b435b41bfa65a0942d5eeeed` | ImageGen、ImageMagick，依 npc-nisha 正面立牌繪製中古寫實奇幻全身人物，背面站姿，服裝與隨身物沿用角色設定，雙腳對齊原圖，無地面投影 |
| `map/npc-cian-back.webp` | C14 席恩地圖立牌，背面站姿 | 512×768 WebP，透明背景 | 11542 | `9f33b8e30e0b89f6e280e9536b4c80d9aee51b26eedd160f0a89b6d5addc8da1` | ImageGen、ImageMagick，依 npc-cian 正面立牌繪製中古寫實奇幻全身人物，背面站姿，服裝與隨身物沿用角色設定，雙腳對齊原圖，無地面投影 |
| `map/npc-ruben-side.webp` | C14 魯本地圖立牌，向右走 | 512×768 WebP，透明背景 | 12870 | `b6604801fb76a93132229c808869e2eb240afba769591a2340ba20b271028225` | ImageGen、ImageMagick，依 npc-ruben 正面立牌繪製中古寫實奇幻全身人物，向右走，服裝與隨身物沿用角色設定，雙腳對齊原圖，無地面投影 |
| `map/npc-ike-side.webp` | C14 艾克地圖立牌，向右走 | 512×768 WebP，透明背景 | 12432 | `220bf4c47b25854ae295566fdce7e7e209ad2bcfa4a01103b4d4932e6f3566f6` | ImageGen、ImageMagick，依 npc-ike 正面立牌繪製中古寫實奇幻全身人物，向右走，服裝與隨身物沿用角色設定，雙腳對齊原圖，無地面投影 |
| `map/npc-cairn-man-side.webp` | C14 阿石地圖立牌，向右走 | 512×768 WebP，透明背景 | 12356 | `6c50c43bffd060d89ba726d9207ada2a34940c5da966fec7edf9071a503089e6` | ImageGen、ImageMagick，依 npc-cairn-man 正面立牌繪製中古寫實奇幻全身人物，向右走，服裝與隨身物沿用角色設定，雙腳對齊原圖，無地面投影 |
| `map/npc-bess-side.webp` | C14 貝絲地圖立牌，向右走 | 512×768 WebP，透明背景 | 12688 | `d10f7bc9678321a28858a695a633897b6ac98160b208a336d0633453afeaac7f` | ImageGen、ImageMagick，依 npc-bess 正面立牌繪製中古寫實奇幻全身人物，向右走，服裝與隨身物沿用角色設定，雙腳對齊原圖，無地面投影 |
| `map/npc-cyrus-side.webp` | C14 賽勒斯地圖立牌，向右走 | 512×768 WebP，透明背景 | 13400 | `b1ab52e98eda3b47babe2817efef8aee492a1bc107780e961ead755b4dc791c6` | ImageGen、ImageMagick，依 npc-cyrus 正面立牌繪製中古寫實奇幻全身人物，向右走，服裝與隨身物沿用角色設定，雙腳對齊原圖，無地面投影 |
| `map/npc-becca-side.webp` | C14 蓓卡地圖立牌，向右走 | 512×768 WebP，透明背景 | 8952 | `709f5b530f2f583e2bad6d6df426fff254c73b300a1c2760c30ccaa07ab1e50c` | ImageGen、ImageMagick，依 npc-becca 正面立牌繪製中古寫實奇幻全身人物，向右走，服裝與隨身物沿用角色設定，雙腳對齊原圖，無地面投影 |
| `map/npc-apprentice-side.webp` | C14 諾拉地圖立牌，向右走 | 512×768 WebP，透明背景 | 9846 | `463a92761fbbae45b7a801ee38fd56cead91f2b9b0fffbe82aa0b66790bb6eb3` | ImageGen、ImageMagick，依 npc-apprentice 正面立牌繪製中古寫實奇幻全身人物，向右走，服裝與隨身物沿用角色設定，雙腳對齊原圖，無地面投影 |
| `map/npc-granny-ink-side.webp` | C14 墨婆婆地圖立牌，向右走 | 512×768 WebP，透明背景 | 9756 | `43f2b5ee4737c7843f15dac163848d444c56b3fa7038d99752f869c7e2abf956` | ImageGen、ImageMagick，依 npc-granny-ink 正面立牌繪製中古寫實奇幻全身人物，向右走，服裝與隨身物沿用角色設定，雙腳對齊原圖，無地面投影 |
| `map/npc-bern-side.webp` | C14 柏恩地圖立牌，向右走 | 512×768 WebP，透明背景 | 12148 | `a6437428ff44a83a116115f38fc03bacad533857c3cea26c07ba4fc0f6c64b79` | ImageGen、ImageMagick，依 npc-bern 正面立牌繪製中古寫實奇幻全身人物，向右走，服裝與隨身物沿用角色設定，雙腳對齊原圖，無地面投影 |
| `map/npc-otis-side.webp` | C14 奧提斯地圖立牌，向右走 | 512×768 WebP，透明背景 | 13886 | `d62d41cff5ab9725b20cfb98b241647ccc02e803212ef491a297d267700d8c19` | ImageGen、ImageMagick，依 npc-otis 正面立牌繪製中古寫實奇幻全身人物，向右走，服裝與隨身物沿用角色設定，雙腳對齊原圖，無地面投影 |
| `map/npc-ruben-back.webp` | C14 魯本地圖立牌，背面站姿 | 512×768 WebP，透明背景 | 11420 | `44ffd7af5e40c5f523dda7f7349269e56035fee5c00ce85c10785441fbfbb14c` | ImageGen、ImageMagick，依 npc-ruben 正面立牌繪製中古寫實奇幻全身人物，背面站姿，服裝與隨身物沿用角色設定，雙腳對齊原圖，無地面投影 |
| `map/npc-ike-back.webp` | C14 艾克地圖立牌，背面站姿 | 512×768 WebP，透明背景 | 10874 | `4a5bfd9d082b4c29f6d815aa651ca380a04353e9c7f11c7cdd4bb87bc3d2f90b` | ImageGen、ImageMagick，依 npc-ike 正面立牌繪製中古寫實奇幻全身人物，背面站姿，服裝與隨身物沿用角色設定，雙腳對齊原圖，無地面投影 |
| `map/npc-cairn-man-back.webp` | C14 阿石地圖立牌，背面站姿 | 512×768 WebP，透明背景 | 11328 | `d6b9c016cf335ad8c804a9941c9fd8f28ac0204cc6718881a7b42aaaf4cd8258` | ImageGen、ImageMagick，依 npc-cairn-man 正面立牌繪製中古寫實奇幻全身人物，背面站姿，服裝與隨身物沿用角色設定，雙腳對齊原圖，無地面投影 |
| `map/npc-bess-back.webp` | C14 貝絲地圖立牌，背面站姿 | 512×768 WebP，透明背景 | 11758 | `1ac86c38f8fd89d758747afceca7c5b9925967562fc7ffb988d0a68d97aa29a2` | ImageGen、ImageMagick，依 npc-bess 正面立牌繪製中古寫實奇幻全身人物，背面站姿，服裝與隨身物沿用角色設定，雙腳對齊原圖，無地面投影 |
| `map/npc-cyrus-back.webp` | C14 賽勒斯地圖立牌，背面站姿 | 512×768 WebP，透明背景 | 12356 | `7e12e7c807f33a6b858cdd65781d9b61b95ad8c8171010b8b4f7784a7119a930` | ImageGen、ImageMagick，依 npc-cyrus 正面立牌繪製中古寫實奇幻全身人物，背面站姿，服裝與隨身物沿用角色設定，雙腳對齊原圖，無地面投影 |
| `map/npc-becca-back.webp` | C14 蓓卡地圖立牌，背面站姿 | 512×768 WebP，透明背景 | 7874 | `40c12bcc73e0a62875281066402c35e6413f7f6976f1d4f0fb4be7eb6f581cfe` | ImageGen、ImageMagick，依 npc-becca 正面立牌繪製中古寫實奇幻全身人物，背面站姿，服裝與隨身物沿用角色設定，雙腳對齊原圖，無地面投影 |
| `map/npc-apprentice-back.webp` | C14 諾拉地圖立牌，背面站姿 | 512×768 WebP，透明背景 | 8402 | `d1ad08c69f8712722dfd907831d166e904e7d61465e58bdcf19946dcef39826d` | ImageGen、ImageMagick，依 npc-apprentice 正面立牌繪製中古寫實奇幻全身人物，背面站姿，服裝與隨身物沿用角色設定，雙腳對齊原圖，無地面投影 |
| `map/npc-granny-ink-back.webp` | C14 墨婆婆地圖立牌，背面站姿 | 512×768 WebP，透明背景 | 8954 | `861fe92110febd57f29fd44883a009e033041eca6945187725326dcd202b78ef` | ImageGen、ImageMagick，依 npc-granny-ink 正面立牌繪製中古寫實奇幻全身人物，背面站姿，服裝與隨身物沿用角色設定，雙腳對齊原圖，無地面投影 |
| `map/npc-bern-back.webp` | C14 柏恩地圖立牌，背面站姿 | 512×768 WebP，透明背景 | 10330 | `118782e25d366fc26ef4f0f8be9a150f6055bce45833e836da492ce5d9f90021` | ImageGen、ImageMagick，依 npc-bern 正面立牌繪製中古寫實奇幻全身人物，背面站姿，服裝與隨身物沿用角色設定，雙腳對齊原圖，無地面投影 |
| `map/npc-otis-back.webp` | C14 奧提斯地圖立牌，背面站姿 | 512×768 WebP，透明背景 | 13500 | `f0875ed9570279747428237249184548b7f77fe370f906ae3958e32b81ca7035` | ImageGen、ImageMagick，依 npc-otis 正面立牌繪製中古寫實奇幻全身人物，背面站姿，服裝與隨身物沿用角色設定，雙腳對齊原圖，無地面投影 |
| `map/npc-boton-side.webp` | C14 石磨鎮・波頓・右側面 | 512×768 WebP，透明背景 | 10686 | `832698abbde741675930a667e8aad5c0d8d0cbf505e0868d57bb7f9e9cbd554f` | ImageGen 原創，依正面與劇本設定繪製，中古寫實全身立牌，每公尺 128 像素 |
| `map/npc-garo-side.webp` | C14 石磨鎮・葛羅・右側面 | 512×768 WebP，透明背景 | 13084 | `270b08e46da505fbc9b009318257caed9d142054957e3c76cf3e25c13f6de0a2` | ImageGen 原創，依正面與劇本設定繪製，中古寫實全身立牌，每公尺 128 像素 |
| `map/npc-dayan-side.webp` | C14 石磨鎮・黛恩・右側面 | 512×768 WebP，透明背景 | 10576 | `a33a9034014e6062786cb2f2a944b8fc825ebefa56459b68228106a9d2f517b0` | ImageGen 原創，依正面與劇本設定繪製，中古寫實全身立牌，每公尺 128 像素 |
| `map/npc-cobbler-side.webp` | C14 石磨鎮・柯提・右側面 | 512×768 WebP，透明背景 | 10616 | `8f14b8d33ec9eb57488605952bb08063c8936d0f034eab41893df413b7254a28` | ImageGen 原創，依正面與劇本設定繪製，中古寫實坐姿補鞋與矮凳，每公尺 128 像素 |
| `map/npc-liv-side.webp` | C14 石磨鎮・莉芙・右側面 | 512×768 WebP，透明背景 | 11904 | `2659ce2d027bfc3d4dc58335bcc828a7cdbe506601e4b56b855a5c40ce7d9f01` | ImageGen 原創，依正面與劇本設定繪製，中古寫實全身立牌，每公尺 128 像素 |
| `map/npc-beth-side.webp` | C14 石磨鎮・貝嬸・右側面 | 512×768 WebP，透明背景 | 12068 | `ac7b503e3f436d6c0ee77d5f68f1bcbb7722ab3412f1184bc333a1d7f8a8711e` | ImageGen 原創，依正面與劇本設定繪製，中古寫實全身立牌，每公尺 128 像素 |
| `map/npc-greta-side.webp` | C14 石磨鎮・葛蕾塔・右側面 | 512×768 WebP，透明背景 | 10718 | `23ca167a4dcaef3a0347d695541cac8c51e7b8244348a0ece47ad28d9306f1bf` | ImageGen 原創，依正面與劇本設定繪製，中古寫實全身立牌，每公尺 128 像素 |
| `map/npc-hawk-side.webp` | C14 石磨鎮・霍克・右側面 | 512×768 WebP，透明背景 | 12758 | `f30548f6fcf2836ea615a868271534820b74f19c09d74a4e6f592ebb1ad3cf20` | ImageGen 原創，依正面與劇本設定繪製，中古寫實全身立牌，每公尺 128 像素 |
| `map/npc-ned-side.webp` | C14 石磨鎮・奈德・右側面 | 512×768 WebP，透明背景 | 12290 | `8690fff50f1edd91484358f5cf77a587c9a622b9d3ff6e98333bde28b898d67f` | ImageGen 原創，依正面與劇本設定繪製，中古寫實全身立牌，每公尺 128 像素 |
| `map/npc-boton-back.webp` | C14 石磨鎮・波頓・背面 | 512×768 WebP，透明背景 | 9942 | `36c04ca6f109183aea8d90afa20de2bf3b05f9e54af7aa7a6e5cba910682274c` | ImageGen 原創，依正面與劇本設定繪製，中古寫實全身立牌，每公尺 128 像素 |
| `map/npc-garo-back.webp` | C14 石磨鎮・葛羅・背面 | 512×768 WebP，透明背景 | 13190 | `b32edf30f8abd33d554e322dc5ab2345963af78336e1d28828db361c26ef95b4` | ImageGen 原創，依正面與劇本設定繪製，中古寫實全身立牌，每公尺 128 像素 |
| `map/npc-dayan-back.webp` | C14 石磨鎮・黛恩・背面 | 512×768 WebP，透明背景 | 10348 | `147a2687ecb8a6c83fb797234aead6cbe4190e3cea401cb201916bf5aa75a25d` | ImageGen 原創，依正面與劇本設定繪製，中古寫實全身立牌，每公尺 128 像素 |
| `map/npc-cobbler-back.webp` | C14 石磨鎮・柯提・背面 | 512×768 WebP，透明背景 | 9660 | `bfcb6c344ced948b22ec96150b80331e66e4ab476980ee6f4a3f1b17e4c9b7d7` | ImageGen 原創，依正面與劇本設定繪製，中古寫實坐姿補鞋與矮凳，每公尺 128 像素 |
| `map/npc-liv-back.webp` | C14 石磨鎮・莉芙・背面 | 512×768 WebP，透明背景 | 12202 | `0a0781e3afabfd7533e4ffc455110d3915ade63a83d08b14b88e1ff2adc8f74e` | ImageGen 原創，依正面與劇本設定繪製，中古寫實全身立牌，每公尺 128 像素 |
| `map/npc-beth-back.webp` | C14 石磨鎮・貝嬸・背面 | 512×768 WebP，透明背景 | 12596 | `78553da5b365114fc5821214c86bbc018fbc351f3a7781e257c4437c6f06fb33` | ImageGen 原創，依正面與劇本設定繪製，中古寫實全身立牌，每公尺 128 像素 |
| `map/npc-greta-back.webp` | C14 石磨鎮・葛蕾塔・背面 | 512×768 WebP，透明背景 | 10378 | `715fb8bd11ef2c0611121755fd37de27f2c14b2267a4479411fb8b57b4fa2323` | ImageGen 原創，依正面與劇本設定繪製，中古寫實全身立牌，每公尺 128 像素 |
| `map/npc-hawk-back.webp` | C14 石磨鎮・霍克・背面 | 512×768 WebP，透明背景 | 12736 | `0f7641a7a4af58a22d5f6d1fbf7e12c86a1fa6fd62b41dbc587c2dc5597cbdae` | ImageGen 原創，依正面與劇本設定繪製，中古寫實全身立牌，每公尺 128 像素 |
| `map/npc-ned-back.webp` | C14 石磨鎮・奈德・背面 | 512×768 WebP，透明背景 | 12856 | `90d289f0ca593bce8b0dd14b69334218df99f524a93d595703dfe52fa0a2b0ac` | ImageGen 原創，依正面與劇本設定繪製，中古寫實全身立牌，每公尺 128 像素 |
| `map/npc-goose-back.webp` | C14 石磨鎮・伯爵夫人・背面 | 512×768 WebP，透明背景 | 6968 | `9fa7586125f8127a9bbfef12fed2d7c45ef2a22155dbe709737ce3502461c2b5` | ImageGen 原創，依正面與劇本設定繪製，中古寫實白鵝坐在木盆裡，每公尺 128 像素 |
| `map/npc-dirk-side.webp` | C14 無聲穀窖・達克・右側面 | 512×768 WebP，透明背景 | 17934 | `36e0dd4b63bce895c9d59f5f57069be764edb73373c286aeb0c113990d1d4e7b` | ImageGen 原創，依正面與劇本設定繪製，中古寫實全身立牌，每公尺 128 像素 |
| `map/npc-quinn-side.webp` | C14 無聲穀窖・昆恩・右側面 | 512×768 WebP，透明背景 | 14178 | `f287d9f735b3aa12f12901eb666ea13b2146223bb541a731837f0c6590e92921` | ImageGen 原創，依正面與劇本設定繪製，中古寫實全身立牌，每公尺 128 像素 |
| `map/npc-mori-side.webp` | C14 無聲穀窖・莫里・右側面 | 512×768 WebP，透明背景 | 13532 | `9071ac1cd2d3a48cdba0fc3abb70a4b45469f332d77835444973318295f651f4` | ImageGen 原創，依正面與劇本設定繪製，中古寫實全身立牌，每公尺 128 像素 |
| `map/npc-ona-side.webp` | C14 無聲穀窖・奧娜・右側面 | 512×768 WebP，透明背景 | 12402 | `9df4d2663526f22ad4bd6cfa9d64189c7d05d9d9ee53a254a110ebd190c20675` | ImageGen 原創，依正面與劇本設定繪製，中古寫實全身立牌，每公尺 128 像素 |
| `map/npc-becky-side.webp` | C14 無聲穀窖・貝琪・右側面 | 512×768 WebP，透明背景 | 14246 | `3e260c8aba49ef9845cdebfa6e63ac07f938771afd4260fe7fe258fc3d8ef45c` | ImageGen 原創，依正面與劇本設定繪製，中古寫實全身立牌，每公尺 128 像素 |
| `map/npc-kole-side.webp` | C14 無聲穀窖・柯爾・右側面 | 512×768 WebP，透明背景 | 13954 | `0728c276daf3893ad9246dab1138c4dc796662ebd0f84fac2f8ee653a6c224de` | ImageGen 原創，依正面與劇本設定繪製，中古寫實全身立牌，每公尺 128 像素 |
| `map/npc-vera-side.webp` | C14 無聲穀窖・薇拉・右側面 | 512×768 WebP，透明背景 | 13914 | `1466e37c51a47d2d7b5b6b8a56f8e7ab9a518ac6dd5787c87992ca2b73a6bce3` | ImageGen 原創，依正面與劇本設定繪製，中古寫實全身立牌，每公尺 128 像素 |
| `map/npc-norm-side.webp` | C14 無聲穀窖・諾姆・右側面 | 512×768 WebP，透明背景 | 15000 | `029da6896db6e0d86eb5e69052410b858abc47549a6eb536fc0b2691719484a1` | ImageGen 原創，依正面與劇本設定繪製，中古寫實全身立牌，每公尺 128 像素 |
| `map/npc-granny-wa-side.webp` | C14 無聲穀窖・瓦奶奶・右側面 | 512×768 WebP，透明背景 | 10998 | `4da53a8133e97943ade031b1dc82328117fab75286b22afd1724af5e20b77b61` | ImageGen 原創，依正面與劇本設定繪製，中古寫實全身立牌，每公尺 128 像素 |
| `map/npc-sunny-side.webp` | C14 無聲穀窖・珊妮・右側面 | 512×768 WebP，透明背景 | 7216 | `1c71c628485f4f095e53a7d220a3a7c95aec67f20e9f75eecfe0b9d4cacc9e5f` | ImageGen 原創，依正面與劇本設定繪製，中古寫實全身立牌，每公尺 128 像素 |
| `map/npc-dirk-back.webp` | C14 無聲穀窖・達克・背面 | 512×768 WebP，透明背景 | 17128 | `86689bc8700c5dade1c2c11d4e0a88b913701b7a23f720a24a0174a8e7ba6a29` | ImageGen 原創，依正面與劇本設定繪製，中古寫實全身立牌，每公尺 128 像素 |
| `map/npc-quinn-back.webp` | C14 無聲穀窖・昆恩・背面 | 512×768 WebP，透明背景 | 14636 | `4a6f2e2a3467b74f81a064b5c5f6e65853dd42e0adbb8a42d320f3986de270e3` | ImageGen 原創，依正面與劇本設定繪製，中古寫實全身立牌，每公尺 128 像素 |
| `map/npc-mori-back.webp` | C14 無聲穀窖・莫里・背面 | 512×768 WebP，透明背景 | 13778 | `d85f68b342907abdf962098eaa9050cef617fad62c2f0567b0bedefb6c6f424b` | ImageGen 原創，依正面與劇本設定繪製，中古寫實全身立牌，每公尺 128 像素 |
| `map/npc-ona-back.webp` | C14 無聲穀窖・奧娜・背面 | 512×768 WebP，透明背景 | 13298 | `f6d470618f5de6bb72eb438ee2aba601fdd08b4311504ce670abdb1b05a6f465` | ImageGen 原創，依正面與劇本設定繪製，中古寫實全身立牌，每公尺 128 像素 |
| `map/npc-becky-back.webp` | C14 無聲穀窖・貝琪・背面 | 512×768 WebP，透明背景 | 13604 | `10e6b3b3b681cad74f313dea3e735e5419c5909fd8be714b987019af4f8864ad` | ImageGen 原創，依正面與劇本設定繪製，中古寫實全身立牌，每公尺 128 像素 |
| `map/npc-kole-back.webp` | C14 無聲穀窖・柯爾・背面 | 512×768 WebP，透明背景 | 14226 | `55fece1fd2885d025d5854e19ebfcb8019f3d1bd31c9b04574c3f83071ceeece` | ImageGen 原創，依正面與劇本設定繪製，中古寫實全身立牌，每公尺 128 像素 |
| `map/npc-vera-back.webp` | C14 無聲穀窖・薇拉・背面 | 512×768 WebP，透明背景 | 14348 | `dd3686598f616dae6159dc80064f23628d5eb2f91bd6bac6f7aa8b73ff71c9aa` | ImageGen 原創，依正面與劇本設定繪製，中古寫實全身立牌，每公尺 128 像素 |
| `map/npc-norm-back.webp` | C14 無聲穀窖・諾姆・背面 | 512×768 WebP，透明背景 | 13166 | `6d3074d52504bd3676b3ba6fdb09f31f58f5df95fc45375b4f8dfca719816957` | ImageGen 原創，依正面與劇本設定繪製，中古寫實全身立牌，每公尺 128 像素 |
| `map/npc-granny-wa-back.webp` | C14 無聲穀窖・瓦奶奶・背面 | 512×768 WebP，透明背景 | 10332 | `6a885df967f9b817c86098dd010073074056f43561fbc4b307c4be579e780eeb` | ImageGen 原創，依正面與劇本設定繪製，中古寫實全身立牌，每公尺 128 像素 |
| `map/npc-sunny-back.webp` | C14 無聲穀窖・珊妮・背面 | 512×768 WebP，透明背景 | 6580 | `de8a381610dea96814653f33475a8480b83277ef7ee726d28201afdd0ca23f42` | ImageGen 原創，依正面與劇本設定繪製，中古寫實全身立牌，每公尺 128 像素 |
| `map/npc-brie-side.webp` | C14 無聲穀窖・布莉・右側面 | 512×768 WebP，透明背景 | 11460 | `6e587cd78a7c044a90303c77ea6ced23d418c114192a4344150d997a5d6ec4f5` | ImageGen 原創，依正面與劇本設定繪製，中古寫實全身立牌，每公尺 128 像素 |
| `map/npc-dora-side.webp` | C14 無聲穀窖・朵拉・右側面 | 512×768 WebP，透明背景 | 10198 | `5773739923c86adc14e6fb1a6d77caa9b2a68c03709a0a5fba288805172e0784` | ImageGen 原創，依正面與劇本設定繪製，中古寫實全身立牌，每公尺 128 像素 |
| `map/npc-hunt-side.webp` | C14 無聲穀窖・杭特・右側面 | 512×768 WebP，透明背景 | 13612 | `4eb4a3ea0ed563d9edc0844109f5f37d6c9f4a133c0d5c5ad9bdf90cf07509a8` | ImageGen 原創，依正面與劇本設定繪製，中古寫實全身立牌，每公尺 128 像素 |
| `map/npc-tir-side.webp` | C14 無聲穀窖・提爾・右側面 | 512×768 WebP，透明背景 | 13980 | `56215b98bbff6279a990c83c0229c0d6c021ecce06d98bd29a80c7df7a6f8f6e` | ImageGen 原創，依正面與劇本設定繪製，中古寫實全身立牌，每公尺 128 像素 |
| `map/npc-gus-side.webp` | C14 無聲穀窖・古斯・右側面 | 512×768 WebP，透明背景 | 13084 | `52d18ebc4a773633078891e717d9882b3c859f72f70e79e5f059a9540c6ab9a3` | ImageGen 原創，依正面與劇本設定繪製，中古寫實全身立牌，每公尺 128 像素 |
| `map/npc-nina-side.webp` | C14 無聲穀窖・妮娜・右側面 | 512×768 WebP，透明背景 | 10748 | `af2bf286fc36d7986edf43e9b6363df8cea512692d19fc2aca4c82e5de894827` | ImageGen 原創，依正面與劇本設定繪製，中古寫實全身立牌，每公尺 128 像素 |
| `map/npc-tilda-side.webp` | C14 無聲穀窖・蒂爾達・右側面 | 512×768 WebP，透明背景 | 12378 | `1fa99e82aad95c88513f2125ca0594b569657c9b47bc59826bf72a7be19d259c` | ImageGen 原創，依正面與劇本設定繪製，中古寫實全身立牌，每公尺 128 像素 |
| `map/npc-peggy-side.webp` | C14 無聲穀窖・佩姬・右側面 | 512×768 WebP，透明背景 | 10692 | `cf9e243229a20f0e8e53ae4af50cd8eb0df47357daa703c69f771fd4a4a6fab6` | ImageGen 原創，依正面與劇本設定繪製，中古寫實全身立牌，每公尺 128 像素 |
| `map/npc-hugo-side.webp` | C14 無聲穀窖・胡戈・右側面 | 512×768 WebP，透明背景 | 13946 | `f5fa48f294ee65640f9f858155ecf1dee04e71fb71be80385fe33e40fab9f0ed` | ImageGen 原創，依正面與劇本設定繪製，中古寫實全身立牌，每公尺 128 像素 |
| `map/npc-brie-back.webp` | C14 無聲穀窖・布莉・背面 | 512×768 WebP，透明背景 | 9966 | `21894b054976fe4bad8e40c4134930266638dd598f4ea35963c97053c4fb2c07` | ImageGen 原創，依正面與劇本設定繪製，中古寫實全身立牌，每公尺 128 像素 |
| `map/npc-dora-back.webp` | C14 無聲穀窖・朵拉・背面 | 512×768 WebP，透明背景 | 9474 | `4cfa01eb24ecb088c703386ed6b7538cb8e45b52aee5c28f365a2978ad94e2ec` | ImageGen 原創，依正面與劇本設定繪製，中古寫實全身立牌，每公尺 128 像素 |
| `map/npc-hunt-back.webp` | C14 無聲穀窖・杭特・背面 | 512×768 WebP，透明背景 | 12944 | `b11fb4e699066e2dbad34f883f24d3f6013414ac1c52a334e4eb27c99960cd31` | ImageGen 原創，依正面與劇本設定繪製，中古寫實全身立牌，每公尺 128 像素 |
| `map/npc-tir-back.webp` | C14 無聲穀窖・提爾・背面 | 512×768 WebP，透明背景 | 13352 | `417c4cd6114a70d2e94804a3ad0d3c433e7c4101af7328e423d2d292b4b4306f` | ImageGen 原創，依正面與劇本設定繪製，中古寫實全身立牌，每公尺 128 像素 |
| `map/npc-gus-back.webp` | C14 無聲穀窖・古斯・背面 | 512×768 WebP，透明背景 | 12258 | `17e142dbfe09ca7fc36628b73154c5cdbd2f8f12fe51ff42fc7067bce3ce846c` | ImageGen 原創，依正面與劇本設定繪製，中古寫實全身立牌，每公尺 128 像素 |
| `map/npc-nina-back.webp` | C14 無聲穀窖・妮娜・背面 | 512×768 WebP，透明背景 | 9800 | `145a03845a306295ebdd0ded7bf588f69670b68d3e253bf17e72f10970ad24a4` | ImageGen 原創，依正面與劇本設定繪製，中古寫實全身立牌，每公尺 128 像素 |
| `map/npc-tilda-back.webp` | C14 無聲穀窖・蒂爾達・背面 | 512×768 WebP，透明背景 | 13462 | `f4bad0a67f6432ce0b12e37f2bc6ce4ecd050082ad33d2744e7d1910f69af806` | ImageGen 原創，依正面與劇本設定繪製，中古寫實全身立牌，每公尺 128 像素 |
| `map/npc-peggy-back.webp` | C14 無聲穀窖・佩姬・背面 | 512×768 WebP，透明背景 | 9912 | `be331c0c13bba25a0a307cd9fd717d3c4083bf50b231f84b9c4c34ab09a0b93d` | ImageGen 原創，依正面與劇本設定繪製，中古寫實全身立牌，每公尺 128 像素 |
| `map/npc-hugo-back.webp` | C14 無聲穀窖・胡戈・背面 | 512×768 WebP，透明背景 | 13468 | `4a6269f2bcf401b64a119cbf6fbfe05d04ea0fa106ac11532c6a907800622a08` | ImageGen 原創，依正面與劇本設定繪製，中古寫實全身立牌，每公尺 128 像素 |
| `portraits/garo-neutral.webp` | C6 石磨鎮・葛羅・平常 | 911x1024 WebP，透明背景 | 182276 | `714fe9a3d25402f6981ef36568d90d3017d0295687a8e303aa4649374a272c18` | ImageGen、ImageMagick，依本作人物設定、地圖立牌與劇本繪製半身立繪 |
| `portraits/dayan-neutral.webp` | C6 石磨鎮・黛恩・平常 | 883x1024 WebP，透明背景 | 137546 | `5c6309e955e96ec36911793af3f18ccf94f5e5ef91e3691babfa29794dbb76d6` | ImageGen、ImageMagick，依本作人物設定、地圖立牌與劇本繪製半身立繪 |
| `portraits/cobbler-neutral.webp` | C6 石磨鎮・柯提・平常 | 1001x1024 WebP，透明背景 | 172774 | `c2ee64380e402aaac95037a338d2f7bf7d9cba9413fcced0ab85b6ad5990700f` | ImageGen、ImageMagick，依本作人物設定、地圖立牌與劇本繪製半身立繪 |
| `portraits/boton-neutral.webp` | C6 石磨鎮・波頓・平常 | 923x1024 WebP，透明背景 | 137734 | `18f3ce716016d0c4d7d82347be43d5c7116fe3046fcc6fd6d118d55a423b5724` | ImageGen、ImageMagick，依本作人物設定、地圖立牌與劇本繪製半身立繪 |
| `portraits/liv-neutral.webp` | C6 石磨鎮・莉芙・平常 | 1017x1024 WebP，透明背景 | 171392 | `abd14e650048e5b705a6dd01c8daa673b6e74c254de00d8e776ff3b786922964` | ImageGen、ImageMagick，依本作人物設定、地圖立牌與劇本繪製半身立繪 |
| `portraits/beth-neutral.webp` | C6 石磨鎮・貝嬸・平常 | 1024x993 WebP，透明背景 | 179196 | `1f476b714fc46aee085a793709bf0bce848614fca1a388219235afa5d93c8829` | ImageGen、ImageMagick，依本作人物設定、地圖立牌與劇本繪製半身立繪 |
| `portraits/greta-neutral.webp` | C6 石磨鎮・葛蕾塔・平常 | 883x1024 WebP，透明背景 | 131104 | `30167158cecb15307105635f9cbe029835210867a25b981ebf1547e4a70731e6` | ImageGen、ImageMagick，依本作人物設定、地圖立牌與劇本繪製半身立繪 |
| `portraits/hawk-neutral.webp` | C6 石磨鎮・霍克・平常 | 1009x1024 WebP，透明背景 | 176654 | `35fc4636b26460c31934a55f7f3598a5106fc46971abaab452379161c518964f` | ImageGen、ImageMagick，依本作人物設定、地圖立牌與劇本繪製半身立繪 |
| `portraits/ned-neutral.webp` | C6 石磨鎮・奈德・平常 | 1007x1024 WebP，透明背景 | 184108 | `3004ac2087a1dafe098a36f670c398c288899b062771aa527a9f7863a48ffb26` | ImageGen、ImageMagick，依本作人物設定、地圖立牌與劇本繪製半身立繪 |
| `portraits/goose-neutral.webp` | C6 石磨鎮・伯爵夫人（鵝）・平常 | 1024x970 WebP，透明背景 | 125694 | `250cd5a25b3365a794caf6f729aefa9db1aed249eceedd7756669eca6adb8112` | ImageGen、ImageMagick，依本作人物設定、地圖立牌與劇本繪製半身立繪 |
| `portraits/mori-neutral.webp` | C6 無聲穀窖・莫里・平常 | 1024x1011 WebP，透明背景 | 169364 | `2731111da84d541a222ee1e6d273f5efefc71dfe86f60b9c529fe07235647cb9` | ImageGen、ImageMagick，依本作人物設定、地圖立牌與劇本繪製半身立繪 |
| `portraits/ona-neutral.webp` | C6 無聲穀窖・奧娜・平常 | 1024x1022 WebP，透明背景 | 177990 | `9ed4c185455469eafe2cd2b2ef66609d71e9236af80d3f095a9d287ccea4161a` | ImageGen、ImageMagick，依本作人物設定、地圖立牌與劇本繪製半身立繪 |
| `portraits/granny-wa-neutral.webp` | C6 無聲穀窖・瓦奶奶・平常 | 913x1024 WebP，透明背景 | 167242 | `ff4999b029fc8eacaace0a7513456c2d41551a43dce76bd989400d0812ea6317` | ImageGen、ImageMagick，依本作人物設定、地圖立牌與劇本繪製半身立繪 |
| `portraits/norm-neutral.webp` | C6 無聲穀窖・諾姆・平常 | 885x1024 WebP，透明背景 | 150166 | `06e0533881284d31c650b293aea1db48218f7719b0796c5b52359b0e8c4f35d7` | ImageGen、ImageMagick，依本作人物設定、地圖立牌與劇本繪製半身立繪 |
| `portraits/sunny-neutral.webp` | C6 無聲穀窖・珊妮・平常 | 883x1024 WebP，透明背景 | 156116 | `e94f15d1abb1230187a84fd056664f83ce41de574dc10deb40e6820deabe92d1` | ImageGen、ImageMagick，依本作人物設定、地圖立牌與劇本繪製半身立繪 |
| `portraits/quinn-neutral.webp` | C6 無聲穀窖・昆恩・平常 | 883x1024 WebP，透明背景 | 156692 | `4432f1bfa81e08b52c140051e7e5d194557a648b1e2757d813663414bcaaa660` | ImageGen、ImageMagick，依本作人物設定、地圖立牌與劇本繪製半身立繪 |
| `portraits/brie-neutral.webp` | C6 無聲穀窖・布莉・平常 | 883x1024 WebP，透明背景 | 153250 | `2cce4d5c86a8b77422445c1af3c73758a5a86ae1d8d4dc4bd2123282878dd6b8` | ImageGen、ImageMagick，依本作人物設定、地圖立牌與劇本繪製半身立繪 |
| `portraits/gunni-neutral.webp` | C6 無聲穀窖・古妮・平常 | 913x1024 WebP，透明背景 | 163614 | `da4c76fd719ee78878ed3d83df73b874241a17c73844bdacc6f67dbb478a76b4` | ImageGen、ImageMagick，依本作人物設定、地圖立牌與劇本繪製半身立繪 |
| `portraits/dirk-neutral.webp` | C6 無聲穀窖・達克・平常 | 1024x1017 WebP，透明背景 | 179272 | `635c9c0684ca7a5516a08d964022c278785546619b16a53183d993fdd58058c4` | ImageGen、ImageMagick，依本作人物設定、地圖立牌與劇本繪製半身立繪 |
| `portraits/evan-neutral.webp` | C6 無聲穀窖・艾文・平常 | 916x1024 WebP，透明背景 | 142132 | `e6219e2ee27993cca6b2c5665145ec07d7398e09ac7bc76870121989e79230ae` | ImageGen、ImageMagick，依本作人物設定、地圖立牌與劇本繪製半身立繪 |
| `portraits/becky-neutral.webp` | C6 無聲穀窖・貝琪・平常 | 981x1024 WebP，透明背景 | 181620 | `ba3d06e295be7b8f6194f052c5d9926c17873ace6a655b66861b9610981e9c06` | ImageGen、ImageMagick，依本作人物設定、地圖立牌與劇本繪製半身立繪 |
| `portraits/kole-neutral.webp` | C6 無聲穀窖・柯爾・平常 | 972x1024 WebP，透明背景 | 157394 | `8914b12b66f815cb993e44592068f75f20fa24bfab0e265448a1335bc5423f38` | ImageGen、ImageMagick，依本作人物設定、地圖立牌與劇本繪製半身立繪 |
| `portraits/vera-neutral.webp` | C6 無聲穀窖・薇拉・平常 | 986x1024 WebP，透明背景 | 172424 | `c4286b36336c3d9cb436500afa0ae06336cda27e382ac9f32be9009773ebab57` | ImageGen、ImageMagick，依本作人物設定、地圖立牌與劇本繪製半身立繪 |
| `portraits/hugo-neutral.webp` | C6 無聲穀窖・胡戈・平常 | 1024x1009 WebP，透明背景 | 164440 | `3a01ff23dd0fc2a501ee023b89f3b18891c2aa77b4035493326b8ba941d0fb11` | ImageGen、ImageMagick，依本作人物設定、地圖立牌與劇本繪製半身立繪 |
| `portraits/dora-neutral.webp` | C6 無聲穀窖・朵拉・平常 | 958x1024 WebP，透明背景 | 151420 | `cc150c65c45a9d558fe216b810250d6399773423822fe83963f718984e8da29f` | ImageGen、ImageMagick，依本作人物設定、地圖立牌與劇本繪製半身立繪 |
| `portraits/hunt-neutral.webp` | C6 無聲穀窖・杭特・平常 | 1024x993 WebP，透明背景 | 142114 | `11bb87cfab76c335c7abf9680ea70cf5eeca6cdb26df013f838a11368957ae9e` | ImageGen、ImageMagick，依本作人物設定、地圖立牌與劇本繪製半身立繪 |
| `portraits/tir-neutral.webp` | C6 無聲穀窖・提爾・平常 | 924x1024 WebP，透明背景 | 165094 | `bd92775694c0a1f433ab224f7aa30fefeb0d95a57321470bd5813cdf90293175` | ImageGen、ImageMagick，依本作人物設定、地圖立牌與劇本繪製半身立繪 |
| `portraits/ollie-neutral.webp` | C6 無聲穀窖・歐麗・平常 | 1024x982 WebP，透明背景 | 174566 | `fb5b1f0260748d03313e9110b23d13a5386cc5918a45015ba27d6c8f50e56388` | ImageGen、ImageMagick，依本作人物設定、地圖立牌與劇本繪製半身立繪 |
| `portraits/gus-neutral.webp` | C6 無聲穀窖・古斯・平常 | 883x1024 WebP，透明背景 | 126024 | `aad64b3fcc790fb7bc5c9b437db510bc4b52f05dae12e4fb79ff8bceece36ede` | ImageGen、ImageMagick，依本作人物設定、地圖立牌與劇本繪製半身立繪 |
| `portraits/tilda-neutral.webp` | C6 無聲穀窖・蒂爾達・平常 | 1024x995 WebP，透明背景 | 158110 | `fdc77f5d468f57a6221ff2864b404d8203dac2be390ad426ea0e689641435031` | ImageGen、ImageMagick，依本作人物設定、地圖立牌與劇本繪製半身立繪 |
| `portraits/nina-neutral.webp` | C6 無聲穀窖・妮娜・平常 | 883x1024 WebP，透明背景 | 153554 | `6d4dba3d078f6988fa33cba8f08729ef9f2ef6bb1b51047c50bf9523459bb191` | ImageGen、ImageMagick，依本作人物設定、地圖立牌與劇本繪製半身立繪 |
| `portraits/peggy-neutral.webp` | C6 無聲穀窖・佩姬・平常 | 900x1024 WebP，透明背景 | 131576 | `e46b1a4c1cd34aa1926bd2ad7c75bfb5b8ae6318adbe7d9f86d4a9f84f88fe8a` | ImageGen、ImageMagick，依本作人物設定、地圖立牌與劇本繪製半身立繪 |
| `portraits/innkeeper-neutral.webp` | C6 岔路旅店・哈洛・平常 | 942x1024 WebP，透明背景 | 160120 | `ba2269c8d5686798fbe77c2d9b85f66401f6ed699a14996b4e2df22be467acae` | ImageGen、ImageMagick，依本作原有頭像、地圖立牌與劇本繪製半身立繪 |
| `portraits/old-courier-neutral.webp` | C6 岔路旅店・老信使・平常 | 902x1024 WebP，透明背景 | 154414 | `01d3958d849f881c87c7b34261f58df985e1a729a184ff1b1b046045135c06fe` | ImageGen、ImageMagick，依本作原有頭像、地圖立牌與劇本繪製半身立繪 |
| `portraits/jamie-neutral.webp` | C6 岔路旅店・潔米・平常 | 883x1024 WebP，透明背景 | 152394 | `463ce7f624665bc913cdca43fed12c50cb7f0ccadca8e1b5fe389b458928aa8d` | ImageGen、ImageMagick，依本作原有頭像、地圖立牌與劇本繪製半身立繪 |
| `portraits/dorn-neutral.webp` | C6 岔路旅店・多恩・平常 | 980x1024 WebP，透明背景 | 158700 | `bacb07a0449300aaf6bfe541248708c63a4ad5c0e424e01938b71e7fee24de21` | ImageGen、ImageMagick，依本作原有頭像、地圖立牌與劇本繪製半身立繪 |
| `portraits/pella-neutral.webp` | C6 岔路旅店・佩拉・平常 | 939x1024 WebP，透明背景 | 166454 | `6e8cc402a6b8a2955bd4f85a08b2f58988e23c4b47c5cd7a246cc1bb6eabb44c` | ImageGen、ImageMagick，依本作原有頭像、地圖立牌與劇本繪製半身立繪 |
| `portraits/rowan-neutral.webp` | C6 岔路旅店・羅文・平常 | 931x1024 WebP，透明背景 | 149616 | `e39d759fe21cea562d6b0e88027fde6c8f19d2556d7ce58dcd16194b4e010eb3` | ImageGen、ImageMagick，依本作原有頭像、地圖立牌與劇本繪製半身立繪 |
| `portraits/benno-neutral.webp` | C6 岔路旅店・班諾・平常 | 883x1024 WebP，透明背景 | 145128 | `f42b20bdb1c8bac33e32481eb3a2b6425689f0ebecf4b4a06dfe9d89745295b6` | ImageGen、ImageMagick，依本作原有頭像、地圖立牌與劇本繪製半身立繪 |
| `portraits/marin-neutral.webp` | C6 岔路旅店・瑪琳・平常 | 917x1024 WebP，透明背景 | 173210 | `50de5c92213e9d2ccdb4a2e0f569e56daa426354e688f66510ec85744b9cf906` | ImageGen、ImageMagick，依本作原有頭像、地圖立牌與劇本繪製半身立繪 |
| `portraits/martha-neutral.webp` | C6 三燈港・瑪莎・平常 | 883x1024 WebP，透明背景 | 182986 | `8653df075766ebf7fa5da6941021d3702a2dcee4619549fe2b0afbe320088135` | ImageGen、ImageMagick，依本作原有頭像、地圖立牌與劇本繪製半身立繪 |
| `portraits/torben-neutral.webp` | C6 托本・平常 | 971×1024 WebP，透明背景 | 146138 | `3e21cd66d225c4482a5d3eee28d974832b70fe4c1ff8e8502cabbff10bbd4f21` | ImageGen 原創，依頭像、立牌與劇本設定繪製中古寫實半身立繪，礦工帽與額上的白印 |
| `portraits/shepherd-neutral.webp` | C6 葛妲・平常 | 941×1024 WebP，透明背景 | 157920 | `fc6799156f593b00dfb3fb30dcb3fb8e123f6f1cf95fdcc5006193022fd5ccc6` | ImageGen 原創，依頭像、立牌與劇本設定繪製中古寫實半身立繪，歪帽、彎頭牧杖與羊毛斗篷 |
| `portraits/cian-neutral.webp` | C6 席恩・平常 | 898×1024 WebP，透明背景 | 137172 | `bfbc9357398df0d0f34d5de57b3740dddd94dd83590abf79088f4920aa3ad19e` | ImageGen 原創，依頭像、立牌與劇本設定繪製中古寫實半身立繪，星芒扣與厚簿子 |
| `portraits/cairn-man-neutral.webp` | C6 阿石（洛伊）・平常 | 935×1024 WebP，透明背景 | 174002 | `5e6994d185a58392f301327a54d1059987fd096692a0c3217ca6083266e38b05` | ImageGen 原創，依頭像、立牌與劇本設定繪製中古寫實半身立繪，迎風長髮與掌中扁石 |
| `portraits/becca-neutral.webp` | C6 蓓卡・平常 | 883×1024 WebP，透明背景 | 130104 | `ccc5f04c951fc9fed32a0789e83c47a376b50c846d8d5088d266f7f706274d60` | ImageGen 原創，依頭像、立牌與劇本設定繪製中古寫實半身立繪，鬆辮與紫墨染指 |
| `portraits/bern-neutral.webp` | C6 柏恩・平常 | 883×1024 WebP，透明背景 | 125174 | `43b9ae4f80871167212e1c15b88ba5986ad672d100a5c2f0a0ed3ec561c2318d` | ImageGen 原創，依頭像、立牌與劇本設定繪製中古寫實半身立繪，緊扣的灰藍袍與破邊舊紙 |
| `portraits/bess-neutral.webp` | C6 貝絲・平常 | 916×1024 WebP，透明背景 | 145096 | `059f74d52b98ff42967c2c116c65b6c0d70e5c6fe79f59523ae52a2f21f9f0b1` | ImageGen 原創，依頭像、立牌與劇本設定繪製中古寫實半身立繪，腰間鐵鑰匙與乾毛巾 |
| `portraits/otis-neutral.webp` | C6 奧提斯・平常 | 883×1024 WebP，透明背景 | 146680 | `82cd49ab80dace46c35cbef5f88c31191dfd7ca01adc1ed6c9381d61d46b722b` | ImageGen 原創，依頭像、立牌與劇本設定繪製中古寫實半身立繪，皮圍裙、骨刀、粗針與空籃 |
| `portraits/anno-neutral.webp` | C6 安諾・平常 | 894×1024 WebP，透明背景 | 172476 | `c902dff8f3bd3ae5f10072d8d6e9fbcb4d3e210d38dfae6930b3595692793a85` | ImageGen 原創，依頭像、立牌與劇本設定繪製中古寫實半身立繪，木屑捲髮與皮套刻刀 |
| `portraits/shipwright-neutral.webp` | C6 歐文・平常 | 1024×1016 WebP，透明背景 | 179406 | `1ba582bd4520980393bb1cbe7c2f4a252a455c2994783fd920d723db10e83d87` | ImageGen 原創，依頭像、立牌與劇本設定繪製中古寫實半身立繪，白鬍子裡的刨花與手裡的鐵釘 |
| `portraits/clerk-neutral.webp` | C6 燭匠・平常半身立繪 | 883×1024 WebP，透明背景 | 127016 | `7cba4b54459db74b88ffc9b80e8357f4b50f1b572db78bb5983bf585613a2c38` | ImageGen、ImageMagick，依角色頭像與設定繪製中世紀寫實奇幻人物，灰金盤髮與燭芯鑷子、芥末黃圍裙、紅裙與燭光，左上暖光 |
| `portraits/bran-neutral.webp` | C6 布蘭・平常半身立繪 | 927×1024 WebP，透明背景 | 151810 | `1bfdd9590f3431fab85efcd0acba1b36cec2054812a0f0114ea566ab2394e5bb` | ImageGen、ImageMagick，依角色頭像與設定繪製中世紀寫實奇幻人物，灰白短鬚、舊披肩與盾牌，左上暖光 |
| `portraits/molly-neutral.webp` | C6 茉莉・平常半身立繪 | 883×1024 WebP，透明背景 | 151514 | `dc10ee0f0b0ece4672e4eeeeb48daecf00502983454ba72aa76d065017820c72` | ImageGen、ImageMagick，依角色頭像與設定繪製中世紀寫實奇幻人物，蜂蜜色捲髮、綠圍裙與藥草，左上暖光 |
| `portraits/teacher-neutral.webp` | C6 老師・平常半身立繪 | 954×1024 WebP，透明背景 | 140656 | `fcf54555392dd975979b8ee66fe71cf7577c6f65ea85021f4785351df9378182` | ImageGen、ImageMagick，依角色頭像與設定繪製中世紀寫實奇幻人物，灰髮、酒紅披肩與皮裝抄本，左上暖光 |
| `portraits/pip-neutral.webp` | C6 皮普・平常半身立繪 | 894×1024 WebP，透明背景 | 145984 | `04df8b24327072e6c18054a61f295bb29d50f818c5d2717c841294087c367f7e` | ImageGen、ImageMagick，依角色頭像與設定繪製中世紀寫實奇幻人物，紅色捲髮、雀斑與黃短斗篷，左上暖光 |
| `portraits/book-girl-neutral.webp` | C6 抱著書的女孩・平常半身立繪 | 883×1024 WebP，透明背景 | 126222 | `90be884854478a0576f171e94a3806250188b2268d59b7bceb3fea6a65c32f6c` | ImageGen、ImageMagick，依角色頭像與設定繪製中世紀寫實奇幻人物，棕色短髮、白花與綠皮書，左上暖光 |
| `portraits/window-boy-neutral.webp` | C6 坐窗邊的男孩・平常半身立繪 | 883×1024 WebP，透明背景 | 131380 | `4e8362a7ff5aeb8b8de5e042e44b18ea86c45228c3aefb627cb3b9f3302e839e` | ImageGen、ImageMagick，依角色頭像與設定繪製中世紀寫實奇幻人物，金色短髮與紅色罩衫，左上暖光 |
| `portraits/braid-girl-neutral.webp` | C6 綁辮子的女孩・平常半身立繪 | 883×1024 WebP，透明背景 | 147064 | `20a463c1a55efc40226ff90d7cf18adfc10b9b5ef04f643e13243b13d3101e09` | ImageGen、ImageMagick，依角色頭像與設定繪製中世紀寫實奇幻人物，兩條麻花辮、紅緞帶與深藍衣裙，左上暖光 |
| `portraits/ada-neutral.webp` | C6 艾妲・平常半身立繪 | 893×1024 WebP，透明背景 | 161318 | `7ff52a0c49273dbe2610f38d14c265152a719df16ae47c44b1e39b6787917ebd` | ImageGen、ImageMagick，依角色頭像與設定繪製中世紀寫實奇幻人物，淺棕鬆辮、灰藍披肩、紡錘與羊毛線，左上暖光 |
| `portraits/dugan-neutral.webp` | C6 杜根・平常半身立繪 | 958×1024 WebP，透明背景 | 143544 | `3e4b84c8df0f4147dc5fbf01beb17e7a543dd17486382e70fc6c9497302051c8` | ImageGen、ImageMagick，依角色頭像與設定繪製中世紀寫實奇幻人物，光頭黑鬚、皮圍裙與馬蹄鐵，左上暖光 |
| `portraits/finn-neutral.webp` | C6 芬恩・平常半身立繪 | 1024×1005 WebP，透明背景 | 181572 | `1f528b715d48b0eec68830bfde40e2c605bca9d452c61d238b04be87952338e7` | ImageGen、ImageMagick，依角色頭像與設定繪製中世紀寫實奇幻人物，橘紅頭巾、銅耳環、靛藍衣與木貨架，左上暖光 |
| `portraits/hunter-neutral.webp` | C6 沃恩・平常半身立繪 | 954×1024 WebP，透明背景 | 156172 | `43a37dcf7c5276ec3635d41d8b8efe8ace53beaa1ed7c6d76c8d00176108c50f` | ImageGen、ImageMagick，依角色頭像與設定繪製中世紀寫實奇幻人物，灰白短鬍、綠色斗篷與軟布寬帽，左上暖光 |
| `map/npc-tasha.webp` | C14 塔莎地圖立牌，正面 | 512×768 WebP，透明背景 | 11774 | `46d68701a85f685bf8fa942d8812266218764da54e195c67246b593101715b4f` | ImageGen、ImageMagick，中古歐洲寫實奇幻，藍白格頭巾、腰夾木夾、青綠裙角別起、赤足捧洗衣藤籃，正面，左上光、透明底、無地面陰影 |
| `map/npc-tasha-side.webp` | C14 塔莎地圖立牌，朝右側面 | 512×768 WebP，透明背景 | 10800 | `78252f76f150cf41b986de3315d7ac76c9fc25065e2b5437da2678695f98fb5a` | ImageGen、ImageMagick，中古歐洲寫實奇幻，藍白格頭巾、腰夾木夾、青綠裙角別起、赤足捧洗衣藤籃，朝右側面，左上光、透明底、無地面陰影 |
| `map/npc-tasha-back.webp` | C14 塔莎地圖立牌，背面 | 512×768 WebP，透明背景 | 11104 | `639fbb2c97afb665a43f7ec26bf8e4036a8a247cb8da29c3d6d4c7e7861e1854` | ImageGen、ImageMagick，中古歐洲寫實奇幻，藍白格頭巾、腰夾木夾、青綠裙角別起、赤足捧洗衣藤籃，背面，左上光、透明底、無地面陰影 |
| `map/npc-barty.webp` | C14 巴提地圖立牌，正面 | 512×768 WebP，透明背景 | 11768 | `295c061195cbf17f759d4636f350b4c9277ede81004099ae82124e0fbcd5e7c0` | ImageGen、ImageMagick，中古歐洲寫實奇幻，扶淺棕氈帽、磚紅短背心、白圍裙、深色長褲、腰側扁皮袋，正面，左上光、透明底、無地面陰影 |
| `map/npc-barty-side.webp` | C14 巴提地圖立牌，朝右側面 | 512×768 WebP，透明背景 | 9430 | `779c11b0645e3cf005cc77376718975bcc1cd9eac4f2565243213ef7f562547c` | ImageGen、ImageMagick，中古歐洲寫實奇幻，扶淺棕氈帽、磚紅短背心、白圍裙、深色長褲、腰側扁皮袋，朝右側面，左上光、透明底、無地面陰影 |
| `map/npc-barty-back.webp` | C14 巴提地圖立牌，背面 | 512×768 WebP，透明背景 | 11322 | `58570a18dd6a68d92e7b0fd684693352296983e20e5808b39bc4d1e2e3a44bcc` | ImageGen、ImageMagick，中古歐洲寫實奇幻，扶淺棕氈帽、磚紅短背心、白圍裙、深色長褲、腰側扁皮袋，背面，左上光、透明底、無地面陰影 |
| `map/npc-luyi.webp` | C14 露薏奶奶地圖立牌，正面 | 512×768 WebP，透明背景 | 7282 | `9ee0c9f9c599a7dfca30f1af05158bb1e8287878412fd446eb8813b7043f8c4d` | ImageGen、ImageMagick，中古歐洲寫實奇幻，小白髮髻、結扣灰披肩、莓紅裙、雙手疊膝坐矮凳，坐高一點一二公尺，正面，左上光、透明底、無地面陰影 |
| `map/npc-luyi-side.webp` | C14 露薏奶奶地圖立牌，朝右側面 | 512×768 WebP，透明背景 | 7628 | `25887a884796c561f14595cfb09e0b2e7bbff862e24c59ab8b1f277299c76f8c` | ImageGen、ImageMagick，中古歐洲寫實奇幻，小白髮髻、結扣灰披肩、莓紅裙、雙手疊膝坐矮凳，坐高一點一二公尺，朝右側面，左上光、透明底、無地面陰影 |
| `map/npc-luyi-back.webp` | C14 露薏奶奶地圖立牌，背面 | 512×768 WebP，透明背景 | 6578 | `894c3106d0810a8faf4ee87e73aaf3c3d46ac21c17ba22647bf2c9e0d794c858` | ImageGen、ImageMagick，中古歐洲寫實奇幻，小白髮髻、結扣灰披肩、莓紅裙、雙手疊膝坐矮凳，坐高一點一二公尺，背面，左上光、透明底、無地面陰影 |
| `map/npc-barney.webp` | C14 巴尼地圖立牌，正面 | 512×768 WebP，透明背景 | 12262 | `8e5143a110ef52d545c324bfe5bcd0fcc7ea7638c3dbbac03442f9b7c1374ef0` | ImageGen、ImageMagick，中古歐洲寫實奇幻，圓臉稀疏褐色短捲髮、磚紅背心、圍裙露紅漆刷、抱方木豆箱，正面，左上光、透明底、無地面陰影 |
| `map/npc-barney-side.webp` | C14 巴尼地圖立牌，朝右側面 | 512×768 WebP，透明背景 | 10136 | `ccc1643a35e67948285c30af22c25591ceb53b0599444c7004c9be210c58534a` | ImageGen、ImageMagick，中古歐洲寫實奇幻，圓臉稀疏褐色短捲髮、磚紅背心、圍裙露紅漆刷、抱方木豆箱，朝右側面，左上光、透明底、無地面陰影 |
| `map/npc-barney-back.webp` | C14 巴尼地圖立牌，背面 | 512×768 WebP，透明背景 | 11278 | `43b83f2436d2348c1eadf8ebdeb25c6d293df7e05e7a2c94057f34fa2b285b2f` | ImageGen、ImageMagick，中古歐洲寫實奇幻，圓臉稀疏褐色短捲髮、磚紅背心、圍裙露紅漆刷、抱方木豆箱，背面，左上光、透明底、無地面陰影 |
| `map/npc-maggie.webp` | C14 瑪姬地圖立牌，正面 | 512×768 WebP，透明背景 | 10382 | `c3083df5218a77c4f2e6d4f59a50e3a97207ac52f1a469df7833042a1ead5f4d` | ImageGen、ImageMagick，中古歐洲寫實奇幻，黑髮盤髻、布條纏腕、橄欖綠長袍與深褐皮圍裙、長嘴油壺，正面，左上光、透明底、無地面陰影 |
| `map/npc-maggie-side.webp` | C14 瑪姬地圖立牌，朝右側面 | 512×768 WebP，透明背景 | 8084 | `fbb5f3863e2e2c8480cffd9618da5839936b85cf8c63221727260e4c18dff1b2` | ImageGen、ImageMagick，中古歐洲寫實奇幻，黑髮盤髻、布條纏腕、橄欖綠長袍與深褐皮圍裙、長嘴油壺，朝右側面，左上光、透明底、無地面陰影 |
| `map/npc-maggie-back.webp` | C14 瑪姬地圖立牌，背面 | 512×768 WebP，透明背景 | 10286 | `d966e2281600bb9b15faba4872794c9e81fc00421707d744f837e21851133fba` | ImageGen、ImageMagick，中古歐洲寫實奇幻，黑髮盤髻、布條纏腕、橄欖綠長袍與深褐皮圍裙、長嘴油壺，背面，左上光、透明底、無地面陰影 |
| `map/npc-gunni.webp` | C14 古妮地圖立牌，正面 | 512×768 WebP，透明背景 | 11944 | `7199d70af7f4a8dc5ec68f42bb8fe54bf106b0ca4ad4b0cbe32a468dcf202956` | ImageGen、ImageMagick，中古歐洲寫實奇幻，依既有立繪，薑紅髮辮繞頭、深松綠背心與米白羊毛衣、粗纜繞肩、交臂，正面，左上光、透明底、無地面陰影 |
| `map/npc-gunni-side.webp` | C14 古妮地圖立牌，朝右側面 | 512×768 WebP，透明背景 | 9760 | `ad62fea00671a77a672bdc3d54b0b1ad526f6feffc60e3a8e49945b67afc4fb6` | ImageGen、ImageMagick，中古歐洲寫實奇幻，依既有立繪，薑紅髮辮繞頭、深松綠背心與米白羊毛衣、粗纜繞肩、交臂，朝右側面，左上光、透明底、無地面陰影 |
| `map/npc-gunni-back.webp` | C14 古妮地圖立牌，背面 | 512×768 WebP，透明背景 | 11090 | `294fa24d28b90cf74713d5ee0107d491144c6f0c14274cd1702b06756cb6682e` | ImageGen、ImageMagick，中古歐洲寫實奇幻，依既有立繪，薑紅髮辮繞頭、深松綠背心與米白羊毛衣、粗纜繞肩、交臂，背面，左上光、透明底、無地面陰影 |
| `portraits/noya-neutral.webp` | C6 支線・諾雅・平常 | 910x1024 WebP，透明背景 | 133562 | `fdd3533ab23a691880ee251df94ec10c200e4ee6ef3c936182f36ec45c416779` | ImageGen、ImageMagick，依本作人物設定與劇情製作半身立繪 |
| `portraits/niall-neutral.webp` | C6 支線・尼爾・平常 | 910x1024 WebP，透明背景 | 145458 | `0148b85fe214184cd90e9299d7464b014a344f0e49773b72a7ccd4771bc0e5f6` | ImageGen、ImageMagick，依本作人物設定與劇情製作半身立繪 |
| `portraits/trader-neutral.webp` | C6 支線・皮貨商人・平常 | 1024x1024 WebP，透明背景 | 172912 | `e1d5ae835532840b873d9f6517a5ae0c265bbbd2c76ddcbbacecd640bcb8c117` | ImageGen、ImageMagick，依本作人物設定與劇情製作半身立繪 |
| `portraits/ogg-neutral.webp` | C6 支線・歐格・平常 | 1024x1024 WebP，透明背景 | 150968 | `1cabbfeebac623a104aa09bcde10d3dbd40a71a8ecda7a3df49a9b59c1685e96` | ImageGen、ImageMagick，依本作人物設定與劇情製作半身立繪 |
| `portraits/tasha-neutral.webp` | C6 支線・塔莎・平常 | 910x1024 WebP，透明背景 | 163048 | `7ed429f3991d7a2f45a1ba25c98c720656206c2ab116009ab35382eedfd8c8cb` | ImageGen、ImageMagick，依本作人物設定與劇情製作半身立繪 |
| `portraits/barty-neutral.webp` | C6 支線・巴提・平常 | 981x1024 WebP，透明背景 | 157492 | `9e29ef62dbb27debe25893d7f224bc57b96f928589b6daf2bda6a2309fac9fff` | ImageGen、ImageMagick，依本作人物設定與劇情製作半身立繪 |
| `portraits/luyi-neutral.webp` | C6 支線・露薏奶奶・平常 | 910x1024 WebP，透明背景 | 152358 | `f1eda8dd7082543d2167a55af4743ff20b7d26961e38712d37cbfb8d37928820` | ImageGen、ImageMagick，依本作人物設定與劇情製作半身立繪 |
| `portraits/barty-surprised.webp` | C6 支線・巴提・吃驚 | 986x1024 WebP，透明背景 | 156566 | `f356438e23795509508303f97452809c3b5a0440dfd52d25fafbdb51cb2b6f9b` | ImageGen、ImageMagick，依本作人物設定與劇情製作半身立繪 |
| `portraits/barney-neutral.webp` | C6 支線・巴尼・平常 | 1011x1024 WebP，透明背景 | 163030 | `42c930dfd5c5baf129d701eb4851ca9c9c80e0cf9d0afb18b6e1f9966a4cee3c` | ImageGen、ImageMagick，依本作人物設定與劇情製作半身立繪 |
| `portraits/maggie-neutral.webp` | C6 支線・瑪姬・平常 | 910x1024 WebP，透明背景 | 124176 | `f28fc3ed8aab3657755ca39fc399ae1722b1f1839d92dc5c87b7a17dd2cadf1b` | ImageGen、ImageMagick，依本作人物設定與劇情製作半身立繪 |
| `portraits/barney-surprised.webp` | C6 支線・巴尼・吃驚 | 1016x1024 WebP，透明背景 | 160088 | `3785da15239229b00ee88b58d4069bbcc6cc5ae86a7bab1dcd7721a62139f0e1` | ImageGen、ImageMagick，依本作人物設定與劇情製作半身立繪 |
| `portraits/maggie-surprised.webp` | C6 支線・瑪姬・吃驚 | 910x1024 WebP，透明背景 | 127884 | `755080847119e1f699310d773a589224411667bf96201c3174161fedb009dc84` | ImageGen、ImageMagick，依本作人物設定與劇情製作半身立繪 |
| `map/in-vote-jar.webp` | 封著泥的陶罐 | 56×64 WebP，透明背景 | 1950 | `121aa4d3620447385cf740dcbaaa5d3e6866cc22d8974c4beaff55bbc82f1340` | ImageGen、ImageMagick，石磨鎮，中古奇幻寫實地圖，左上光、底部基準 0.97，封著泥的陶罐 |
| `map/prop-wheat-urn.webp` | 老樹人抱著的陶甕 | 120×120 WebP，透明背景 | 8100 | `1f1c7a968665e18f8ed517aa9033a18b324869b41660dbbd5feb33c4cb8d6097` | ImageGen、ImageMagick，石磨鎮，中古奇幻寫實地圖，左上光、底部基準 0.97，老樹人抱著的陶甕 |
| `map/prop-sprout-pot.webp` | 糧倉前的陶盆 | 88×80 WebP，透明背景 | 3690 | `1ac8b3bc4939bc4b82d2043091fb9b30edb7d1e858a51e525ae4bc86d81fc4d8` | ImageGen、ImageMagick，石磨鎮，中古奇幻寫實地圖，左上光、底部基準 0.97，糧倉前的陶盆 |
| `map/prop-letter-bag.webp` | 信使的信袋 | 80×64 WebP，透明背景 | 2704 | `06dd80a41eb470020eab00dbbdf98019f24ae9e253d08fb7f826311ac51c0bb7` | ImageGen、ImageMagick，石磨鎮，中古奇幻寫實地圖，左上光、底部基準 0.97，信使的信袋 |
| `map/in-door-bench.webp` | 靠門的長凳 | 192×104 WebP，透明背景 | 7494 | `2204ba79fc9e394336a4d9d0de052d6431321ca67728c1a4479bef8b3df9e024` | ImageGen、ImageMagick，石磨鎮，中古奇幻寫實地圖，左上光、底部基準 0.97，靠門的長凳 |
| `map/prop-sill-bench.webp` | 門檻長凳 | 240×112 WebP，透明背景 | 11320 | `853803879a3322aa0475c7d37b925f3bc2a53415eb0e3be01600da7d3a8e127c` | ImageGen、ImageMagick，石磨鎮，中古奇幻寫實地圖，左上光、底部基準 0.97，門檻長凳 |
| `map/in-mill-wheel-stone.webp` | 停住的大磨盤 | 168×152 WebP，透明背景 | 11568 | `dca124e603ab88ebe2009a2a2fb251a442592d3c2aac67901fac1b29c0e8ebda` | ImageGen、ImageMagick，石磨鎮，中古奇幻寫實地圖，左上光、底部基準 0.97，停住的大磨盤 |
| `map/prop-mill-door.webp` | 磨坊側門 | 200×264 WebP，透明背景 | 22520 | `b94fc7a9714b443b2c019449515331ede9d140209ca7cfeb4ba7b46b676e2f63` | ImageGen、ImageMagick，石磨鎮，中古奇幻寫實地圖，左上光、底部基準 0.97，磨坊側門 |
| `map/prop-yard-rack.webp` | 院子裡的果餅架 | 248×232 WebP，透明背景 | 21266 | `c61c5a0941cfcea3aa4cd1e402f936ffe1a2cfbcb4cab6cea30bf2e75b8a22d0` | ImageGen、ImageMagick，石磨鎮，中古奇幻寫實地圖，左上光、底部基準 0.97，院子裡的果餅架 |
| `map/prop-river-cloth.webp` | 河邊的布巾 | 176×184 WebP，透明背景 | 11594 | `e85058d649bf2fae587550d4ccc64a71b24d27a2c360b091c34ad20b2dda558d` | ImageGen、ImageMagick，石磨鎮，中古奇幻寫實地圖，左上光、底部基準 0.97，河邊的布巾 |
| `map/prop-wash-tub.webp` | 淺灘上的洗衣盆 | 112×96 WebP，透明背景 | 5432 | `2a4f2942ebd9c923ff365330a5ddc46e70760a78ba30a808e1b6bc9e8b4b46e9` | ImageGen、ImageMagick，石磨鎮，中古奇幻寫實地圖，左上光、底部基準 0.97，淺灘上的洗衣盆 |
| `map/prop-goose-cache.webp` | 老鵝的破籃子 | 104×100 WebP，透明背景 | 5518 | `5490ee3fdd695e761cef3fbae4695cd0d27745171b138083975d0bd70d668999` | ImageGen、ImageMagick，石磨鎮，中古奇幻寫實地圖，左上光、底部基準 0.97，老鵝的破籃子 |
| `map/in-first-loaf.webp` | 第一條麵包 | 72×56 WebP，透明背景 | 2156 | `8e39f7fa3988834619b9ebcd1ef239b797c3651015b5aef9ba4d6e08ece4d6c5` | ImageGen、ImageMagick，石磨鎮，中古奇幻寫實地圖，左上光、底部基準 0.97，第一條麵包 |
| `map/prop-water-stone.webp` | 水位石 | 96×184 WebP，透明背景 | 7636 | `521051e46b9b080787261740693a8338ed9eab4cd6fc40f0c769bd33dc7ee560` | ImageGen、ImageMagick，石磨鎮，中古奇幻寫實地圖，左上光、底部基準 0.97，水位石 |
| `map/in-bread-board.webp` | 奶奶的木板 | 80×104 WebP，透明背景 | 4146 | `0eb9d8b96ed8a7cd839fbf0d1f4bc57850766b904ee18c7ab09ad3cefbccc827` | ImageGen、ImageMagick，石磨鎮，中古奇幻寫實地圖，左上光、底部基準 0.97，奶奶的木板 |
| `map/in-window-pot.webp` | 窗臺上的花盆 | 80×112 WebP，透明背景 | 5632 | `c5cf487d60ec76a18e87786f5df2ea1d67c046f90a747dfdec2ea0bfc6656323` | ImageGen、ImageMagick，石磨鎮，中古奇幻寫實地圖，左上光、底部基準 0.97，窗臺上的花盆 |
| `map/prop-pass-rack.webp` | 山口的果餅架 | 264×208 WebP，透明背景 | 29732 | `a86ed8005cf4643934bfea844e24ec10584771d48684b75eaa4c039f3552cc15` | ImageGen、ImageMagick，石磨鎮，中古奇幻寫實地圖，左上光、底部基準 0.97，山口的果餅架 |
| `map/in-contract-box.webp` | 放舊契約的木匣 | 104×104 WebP，透明背景 | 5852 | `6b140521f1947935a395cb3bc7fa1969a8a60cc5b31a172f3ecaaca618e7c884` | ImageGen、ImageMagick，石磨鎮，中古奇幻寫實地圖，左上光、底部基準 0.97，放舊契約的木匣 |
| `map/prop-breathing-grass.webp` | 會呼吸的草堆 | 168×152 WebP，透明背景 | 15952 | `27f6bd8f999d7cd3570aa8d9e26ecb3645d8d229246bafe827a1a5775f2a7988` | ImageGen、ImageMagick，石磨鎮，中古奇幻寫實地圖，左上光、底部基準 0.97，會呼吸的草堆 |
| `map/prop-smith-cart.webp` | 鐵匠的手推車 | 248×224 WebP，透明背景 | 25566 | `f48d5da4c6c15b8a7d4108678abbad2d21c97e814f9eea7a3d410a8d5b94c4ee` | ImageGen、ImageMagick，石磨鎮，中古奇幻寫實地圖，左上光、底部基準 0.97，鐵匠的手推車 |
| `map/prop-big-scale.webp` | 磨坊的大秤 | 240×256 WebP，透明背景 | 24820 | `f0c0332829a9889a498d20e8823ca976e83c032fd21ce3b2ef95e6b39a5e99e5` | ImageGen、ImageMagick，石磨鎮，中古奇幻寫實地圖，左上光、底部基準 0.97，磨坊的大秤 |
| `map/in-rose-slate.webp` | 蘿絲的石板 | 128×112 WebP，透明背景 | 6214 | `565d06a394ff0374d00db6cf4090edb7d867e1d79857af6aff8be5a42db4f12a` | ImageGen、ImageMagick，石磨鎮，中古奇幻寫實地圖，左上光、底部基準 0.97，蘿絲的石板 |
| `map/prop-flour-quarry.webp` | 採石場的大石頭 | 352×232 WebP，透明背景 | 36402 | `36e1f1d4e68f41481265c0e8b6e158eec1eb46387925c527f84ea0a53e747afc` | ImageGen、ImageMagick，石磨鎮，中古奇幻寫實地圖，左上光、底部基準 0.97，採石場的大石頭 |
| `map/in-boots-broom.webp` | 門後的掃帚 | 104×184 WebP，透明背景 | 6136 | `e6090d41b40739a30d7b2d3d3eadb37b381f4fbde72f3be21b7e6efb6aaa2d07` | ImageGen、ImageMagick，石磨鎮，中古奇幻寫實地圖，左上光、底部基準 0.97，門後的掃帚 |
| `map/in-guest-book.webp` | 借住的名冊 | 88×104 WebP，透明背景 | 4296 | `d0377b7f433030c4df54dd09303229c28522986630838efc71c12adce783e125` | ImageGen、ImageMagick，石磨鎮，中古奇幻寫實地圖，左上光、底部基準 0.97，借住的名冊 |
| `map/in-sill-toolbox.webp` | 薇拉的工具箱 | 104×96 WebP，透明背景 | 5740 | `5e4fa78d5a7aff395b09b9d689f360088e0558b3e15551b46329de3ea391be22` | ImageGen、ImageMagick，無聲穀窖，中古奇幻寫實地圖，左上光、底部基準 0.97，薇拉的工具箱 |
| `map/prop-dou-bucket.webp` | 石斗的水桶 | 56×72 WebP，透明背景 | 2364 | `a68a3b02da878b08b57365e2db031da5b8edec38610aeaad6f058be378e8d5a0` | ImageGen、ImageMagick，無聲穀窖，中古奇幻寫實地圖，左上光、底部基準 0.97，石斗的水桶 |
| `map/in-dou-beans.webp` | 巴尼的豆箱 | 64×112 WebP，透明背景 | 4712 | `2dc357ca785997d547ae679541a141d419753e4b65a1b291cc6dc49fbdd2eee6` | ImageGen、ImageMagick，無聲穀窖，中古奇幻寫實地圖，左上光、底部基準 0.97，巴尼的豆箱 |
| `map/in-dou-oil.webp` | 瑪姬的油桶 | 136×152 WebP，透明背景 | 10026 | `42d4bcb1df0a7638ec2f371491dfd669c28a786b7215781a49761e1be3a63afa` | ImageGen、ImageMagick，無聲穀窖，中古奇幻寫實地圖，左上光、底部基準 0.97，瑪姬的油桶 |
| `map/in-dou-candles.webp` | 燭匠的蠟燭架 | 192×208 WebP，透明背景 | 22880 | `544dde165818fcb6f208a4ec162337994c068a37031e0a0f10eba236eda0e5d6` | ImageGen、ImageMagick，無聲穀窖，中古奇幻寫實地圖，左上光、底部基準 0.97，燭匠的蠟燭架 |
| `map/in-dou-mat.webp` | 市集口的草墊 | 112×120 WebP，透明背景 | 8020 | `a13c50a231a490ffd885422f21b4dc0300dacce47037cb97126382b4f6d52195` | ImageGen、ImageMagick，無聲穀窖，中古奇幻寫實地圖，左上光、底部基準 0.97，市集口的草墊 |
| `map/in-pot-beans.webp` | 一鍋老豆子 | 88×112 WebP，透明背景 | 4728 | `33b748b0c400236fce9f0761dc5736b43d8095e8000c3a04bfc4f62a0f04dd77` | ImageGen、ImageMagick，無聲穀窖，中古奇幻寫實地圖，左上光、底部基準 0.97，一鍋老豆子 |
| `map/in-dish-prize.webp` | 頒獎的小桌子 | 104×120 WebP，透明背景 | 5856 | `9ab62e12d3db522aff45a2dac9acbf680ba4fce076205df42011c52f3491ff07` | ImageGen、ImageMagick，無聲穀窖，中古奇幻寫實地圖，左上光、底部基準 0.97，頒獎的小桌子 |
| `map/in-bats-crack.webp` | 灌風的牆縫 | 128×128 WebP，透明背景 | 9616 | `b400afe0cf02d08144a32d49b1f93e30fcbd5faeb30b6a34c30161bd7d78ad67` | ImageGen、ImageMagick，無聲穀窖，中古奇幻寫實地圖，左上光、底部基準 0.97，灌風的牆縫 |
| `map/in-floor-sprout.webp` | 地板縫裡的麥子 | 96×96 WebP，透明背景 | 4886 | `a8d5a5d15d6eef671161d926ef2e467605bd2e9bb8f4d1a0d4a41a22bf42db60` | ImageGen、ImageMagick，無聲穀窖，中古奇幻寫實地圖，左上光、底部基準 0.97，地板縫裡的麥子 |
| `map/in-rope-ends.webp` | 三截繩頭 | 104×88 WebP，透明背景 | 5310 | `3f5e300a426fc5bb9f555334fcbfe6b389c7920e4ee96c772cf370eb1ab1ab86` | ImageGen、ImageMagick，無聲穀窖，中古奇幻寫實地圖，左上光、底部基準 0.97，三截繩頭 |
| `map/in-slot-rack.webp` | 芬恩的貨架 | 144×168 WebP，透明背景 | 11718 | `10e7a7a93d952aa990062883c17ccd0d5923aee84366a773407524b3ad592042` | ImageGen、ImageMagick，無聲穀窖，中古奇幻寫實地圖，左上光、底部基準 0.97，芬恩的貨架 |
| `map/in-first-word-letter.webp` | 烤在爐邊的信 | 104×104 WebP，透明背景 | 6352 | `aa55f501a35ea849c9eeff4d3b236e12f39b485024d09015f6fa887fd82f8c7f` | ImageGen、ImageMagick，無聲穀窖，中古奇幻寫實地圖，左上光、底部基準 0.97，烤在爐邊的信 |
| `map/prop-hanging-lamp.webp` | 米菈的燈 | 144×224 WebP，透明背景 | 14568 | `c339116c1d26e94ed78193dc6d8a8a48188948e5afe2922d0e0a7035db49bbe8` | ImageGen、ImageMagick，無聲穀窖，中古奇幻寫實地圖，左上光、底部基準 0.97，米菈的燈 |
| `map/prop-guard.webp` | 站崗的人影 | 192×248 WebP，透明背景 | 17614 | `27e7712cd737bc25002cc2ba42bb0ab94612fb09c37fc067880eb5e15d5088c8` | ImageGen、ImageMagick，無聲穀窖，中古奇幻寫實地圖，左上光、底部基準 0.97，站崗的人影 |
| `map/in-loft-winch.webp` | 絞盤架 | 184×184 WebP，透明背景 | 17846 | `eaa20cacd2f5e74937af12f3bca1f5612e57275dfba071c319f87739166c7b32` | ImageGen、ImageMagick，無聲穀窖，中古奇幻寫實地圖，左上光、底部基準 0.97，絞盤架 |
| `map/prop-lintel-oath.webp` | 門楣上的誓詞 | 192×152 WebP，透明背景 | 13904 | `5baccdd154636c0ab484e704b40469b93f47521c4a94f1cdc8cbaf178a9a7317` | ImageGen、ImageMagick，無聲穀窖，中古奇幻寫實地圖，左上光、底部基準 0.97，門楣上的誓詞 |
| `map/prop-scraped-letters.webp` | 刮過的羊皮紙 | 112×80 WebP，透明背景 | 4120 | `ff511cc749ab373dca9763bab9f3089d06d6e0fae7a4e0e8bfd3e765c2180ff6` | ImageGen、ImageMagick，無聲穀窖，中古奇幻寫實地圖，左上光、底部基準 0.97，刮過的羊皮紙 |
| `map/in-ladle-board.webp` | 廚房勺數板 | 136×144 WebP，透明背景 | 9938 | `d88154e79be775ced1a2d9e0d979ef0d779dbf8f7c81b04c7e5e08f92bb145e7` | ImageGen、ImageMagick，無聲穀窖，中古奇幻寫實地圖，左上光、底部基準 0.97，廚房勺數板 |
| `map/prop-door-book.webp` | 倉門簿 | 96×112 WebP，透明背景 | 5944 | `16693380d0963cadebf52caa34709966124267550264e91ced6205cb4e37ccfb` | ImageGen、ImageMagick，無聲穀窖，中古奇幻寫實地圖，左上光、底部基準 0.97，倉門簿 |
| `map/in-fair-notes.webp` | 平均大會紀錄 | 120×104 WebP，透明背景 | 6212 | `84fadaebf6848e744692fe9bc7cb694826ae7f08fabd33243691f5f45cb96ceb` | ImageGen、ImageMagick，無聲穀窖，中古奇幻寫實地圖，左上光、底部基準 0.97，平均大會紀錄 |
| `map/prop-new-report.webp` | 看得懂的報告 | 112×152 WebP，透明背景 | 7128 | `4fa90b8de72c02b4f1eee053dabf2f7d2e0e66e69c7e8f8c8c21facde802708b` | ImageGen、ImageMagick，無聲穀窖，中古奇幻寫實地圖，左上光、底部基準 0.97，看得懂的報告 |
| `map/in-look-book.webp` | 看糧簿 | 136×136 WebP，透明背景 | 7582 | `8f20b4ae45b725726be5262b3aa33e630eeb7974d7f25577f6e183353a9954cc` | ImageGen、ImageMagick，無聲穀窖，中古奇幻寫實地圖，左上光、底部基準 0.97，看糧簿 |
| `map/prop-night-book.webp` | 歐麗的守夜簿 | 128×104 WebP，透明背景 | 6362 | `bc92aa7ee7149d9f7344d97eef814ab253344c58783a09633994fe03b7488267` | ImageGen、ImageMagick，無聲穀窖，中古奇幻寫實地圖，左上光、底部基準 0.97，歐麗的守夜簿 |
| `map/prop-shift-board.webp` | 替班板 | 152×184 WebP，透明背景 | 8082 | `c51fb75078b4b8c8db9c767985a7ed24fe1a447755a5acc9b1bb469ae3af8199` | ImageGen、ImageMagick，無聲穀窖，中古奇幻寫實地圖，左上光、底部基準 0.97，替班板 |
| `map/prop-forecast-board.webp` | 路口的木板 | 184×184 WebP，透明背景 | 12634 | `5be158a42b0059dc83afba0457908dbade16b173088e64ef4b253dbd4ef284e2` | ImageGen、ImageMagick，雷痕崖，中古奇幻寫實地圖，左上光、底部基準 0.97，路口的木板 |
| `map/in-guest-board.webp` | 借宿板 | 152×168 WebP，透明背景 | 11822 | `822658914f5ef15638f9153e44449d96f418bba60f16018bfd6b7d85e06c6605` | ImageGen、ImageMagick，雷痕崖，中古奇幻寫實地圖，左上光、底部基準 0.97，借宿板 |
| `map/in-note-stack.webp` | 壓在石頭下的紙籤 | 88×56 WebP，透明背景 | 2816 | `796578fc1218a0a80f6cc4602c634fc7d4960ce5fcc8a0856a38b52252e6e38f` | ImageGen、ImageMagick，雷痕崖，中古奇幻寫實地圖，左上光、底部基準 0.97，壓在石頭下的紙籤 |
| `map/in-shelf-a.webp` | 地理與地圖 | 184×232 WebP，透明背景 | 19450 | `eac56ad8aa4c2764054d0892f2e3216b54c7c8c25de9720856a31ab94059c699` | ImageGen、ImageMagick，封印書庫，中古奇幻寫實地圖，左上光、底部基準 0.97，地理與地圖 |
| `map/in-shelf-b.webp` | 歌謠與食譜 | 184×232 WebP，透明背景 | 18740 | `0938f7fd491d363a62b2e4fa96352b347c0dcf201137d17e375a62f9b3bbb254` | ImageGen、ImageMagick，封印書庫，中古奇幻寫實地圖，左上光、底部基準 0.97，歌謠與食譜 |
| `map/in-shelf-c.webp` | 四百一十二年 | 184×232 WebP，透明背景 | 17250 | `8a77c93c14c9184c435270e19639b29cc5d79e542e11970e6a9c4314b68569a8` | ImageGen、ImageMagick，封印書庫，中古奇幻寫實地圖，左上光、底部基準 0.97，四百一十二年 |
| `map/in-visitor-book.webp` | 進門的簿子 | 144×144 WebP，透明背景 | 9192 | `8a67542b3057b84dadb348f3debd4af9e3e779bcc01791dcd32b81ea21db03dc` | ImageGen、ImageMagick，封印書庫，中古奇幻寫實地圖，左上光、底部基準 0.97，進門的簿子 |
| `map/in-paper-stacks.webp` | 一左一右兩疊紙 | 320×256 WebP，透明背景 | 14528 | `ae67442791bcef3e31a0c783e91e52f5ddd98e032bfce679dc09c886e68438c5` | ImageGen、ImageMagick，封印書庫，中古奇幻寫實地圖，左上光、底部基準 0.97，一左一右兩疊紙 |
| `map/in-waste-basket.webp` | 字紙簍 | 72×104 WebP，透明背景 | 3808 | `8df7207535d48efe47a36497ddec4e1e2a14ab59179619f67c40f6d828f7c892` | ImageGen、ImageMagick，封印書庫，中古奇幻寫實地圖，左上光、底部基準 0.97，字紙簍 |
| `map/in-book-press.webp` | 壓書的木架 | 320×320 WebP，透明背景 | 10724 | `f7b77f12a121b91d0ee2f44acc496cb71f6f43c6185e7ea7caac630c0da374e6` | ImageGen、ImageMagick，封印書庫，中古奇幻寫實地圖，左上光、底部基準 0.97，壓書的木架 |
| `map/in-thread-rack.webp` | 線軸與皮革 | 320×384 WebP，透明背景 | 11558 | `658322f591b0eac4eb4475eaa0c75a9dd1cfa7952539a718a84f6c9d46db405b` | ImageGen、ImageMagick，封印書庫，中古奇幻寫實地圖，左上光、底部基準 0.97，線軸與皮革 |
| `map/in-book-pile.webp` | 等著補背的書 | 152×136 WebP，透明背景 | 10064 | `3f369926dd4943201b90f0a675c4157b9458505390b2a1b651d825fbc2755661` | ImageGen、ImageMagick，封印書庫，中古奇幻寫實地圖，左上光、底部基準 0.97，等著補背的書 |
| `map/in-drying-rack.webp` | 晾紙架上的紙片 | 512×384 WebP，透明背景 | 13004 | `b73a2255018af836a7b8005e1c30c2e88c6fa5f14e375b21acae75a21ca522de` | ImageGen、ImageMagick，封印書庫，中古奇幻寫實地圖，左上光、底部基準 0.97，晾紙架上的紙片 |
| `map/in-name-list.webp` | 照街道排好的名冊 | 176×192 WebP，透明背景 | 15084 | `1e80496fce96dcb198637042994e10b00f7281051d0187aae51909ba067a5ecf` | ImageGen、ImageMagick，封印書庫，中古奇幻寫實地圖，左上光、底部基準 0.97，照街道排好的名冊 |
| `map/in-tome-shut.webp` | 鎖起來的詩冊 | 128×128 WebP，透明背景 | 7670 | `d4ce647a2d55d9670fdf3ed46d805e9ea34342e432a8122bdc95a7a327780b00` | ImageGen、ImageMagick，封印書庫，中古奇幻寫實地圖，左上光、底部基準 0.97，鎖起來的詩冊 |
| `map/in-tome-open.webp` | 攤開的學徒詩冊 | 144×120 WebP，透明背景 | 7634 | `863358fd8e3d1b237ce0677bfbe39da855d341302bdad32bfb68aea7fda3f7e8` | ImageGen、ImageMagick，封印書庫，中古奇幻寫實地圖，左上光、底部基準 0.97，攤開的學徒詩冊 |
| `map/prop-garden.webp` | 紫甘藍菜圃 | 512×256 WebP，透明背景 | 17750 | `003a559702f71edcf789978b4eb8fb15663dd0e7b7849dfd3c09ae3ba2808b5c` | ImageGen、ImageMagick，封印書庫，中古奇幻寫實地圖，左上光、底部基準 0.97，紫甘藍菜圃 |
| `map/prop-milestone.webp` | 少了數目的里程碑 | 120×176 WebP，透明背景 | 9206 | `01b7efbd4154c27f0002ec74afcf2170dd80d1675e1994d2203e44cc3262ff1e` | ImageGen、ImageMagick，封印書庫，中古奇幻寫實地圖，左上光、底部基準 0.97，少了數目的里程碑 |
| `map/prop-nameless-road.webp` | 岩縫口的石堆 | 120×184 WebP，透明背景 | 8356 | `8ca46ce58f41e29ea787138c3b1ceb89e8cf2452fb3ff770ee54d557cf561f5e` | ImageGen、ImageMagick，無聲穀窖，中古奇幻寫實地圖，左上光、底部基準 0.97，岩縫口的石堆 |
| `map/in-loft-pebbles.webp` | 一堆一堆的小石子 | 144×104 WebP，透明背景 | 6950 | `269e718856cf1dc85e4f551532826cf1dbd8a651827abfffd57cc34f87130e31` | ImageGen、ImageMagick，無聲穀窖，中古奇幻寫實地圖，左上光、底部基準 0.97，一堆一堆的小石子 |
| `map/prop-tiny-ox.webp` | 草叢裡的小石牛 | 72×64 WebP，透明背景 | 2640 | `abad634353480c9796a3ec254bf9c7b02010febb1c65ed3893e1efe6d3b4edb7` | ImageGen、ImageMagick，石磨鎮，中古奇幻寫實地圖，左上光、底部基準 0.97，草叢裡的小石牛 |
| `map/prop-tiny-ox-hat.webp` | 草叢裡的小石牛（橡實帽） | 72×64 WebP，透明背景 | 2660 | `4c61854bcfbd50346f6099d2605b5dc2c197c2a71b2f6be338d183066042c66c` | ImageGen、ImageMagick，石磨鎮，中古奇幻寫實地圖，左上光、底部基準 0.97，草叢裡的小石牛（橡實帽） |
| `map/prop-goose-cache-open.webp` | 老鵝的破籃子（已取物） | 104×100 WebP，透明背景 | 3846 | `5d13883298f1865ae4456b7c9cbff6c9a4a98d85375445d59f587a2607e66fbf` | ImageGen、ImageMagick，石磨鎮，中古奇幻寫實地圖，左上光、底部基準 0.97，老鵝的破籃子（已取物） |
| `map/in-wash-basin.webp` | 洗手的木盆 | 128×120 WebP，透明背景 | 8144 | `ffc7cc5a7c9e60657d8cbb0a4062eb7779db51907d3401031fb3fe4adeea2900` | ImageGen、ImageMagick，封印書庫，中古奇幻寫實地圖，左上光、底部基準 0.97，洗手的木盆 |
| `map/prop-old-millstone.webp` | 裂開的舊磨盤 | 160×160 WebP，透明背景 | 12776 | `d79ba767a6b758654e72703d636c6f5185a6f32cdfaa2e60556b9a82c48c1292` | ImageGen、ImageMagick，石磨鎮，中古奇幻寫實地圖，左上光、底部基準 0.97，裂開的舊磨盤 |
| `map/prop-old-millstone-cross.webp` | 裂開的舊磨盤（炭線） | 160×160 WebP，透明背景 | 12642 | `0e5858db308f021aa5da534798b13da945fac0a87713a50982b76fe099bc042d` | ImageGen、ImageMagick，石磨鎮，中古奇幻寫實地圖，左上光、底部基準 0.97，裂開的舊磨盤（炭線） |
| `map/bld-bakery.webp` | 麵包店 | 616×624 WebP，透明背景 | 148224 | `bc7471190a115052d7cffad90a607e8f7d3fd441ed9f249dc2f4ccc9ea08a087` | ImageGen、ImageMagick，長明城，中古奇幻寫實地圖，左上光、底部基準 0.97，麵包店 |
| `map/bld-lost-found.webp` | 招領處 | 624×640 WebP，透明背景 | 140116 | `c52937cc9f84b1d881388577d867f98f9d24392a53cac2f5bea5d544dd275dd1` | ImageGen、ImageMagick，三燈港，中古奇幻寫實地圖，左上光、底部基準 0.97，招領處 |
| `map/bld-stable.webp` | 馬廄 | 768×640 WebP，透明背景 | 132824 | `22c74ea012730cdbb9200a72a48b2e3da18ae0b59387f2893bd0c78c0aa4d3f2` | ImageGen、ImageMagick，岔路旅店，中古奇幻寫實地圖，左上光、底部基準 0.97，馬廄 |
| `map/bld-scribe-house.webp` | 抄寫室 | 632×632 WebP，透明背景 | 118678 | `9c59a9edceaa70e24ed3a985a209ea192d013dc01cdae2bf533511e7d2b46004` | ImageGen、ImageMagick，封印書庫，中古奇幻寫實地圖，左上光、底部基準 0.97，抄寫室 |
| `map/bld-library.webp` | 封印書庫 | 1152×1152 WebP，透明背景 | 118156 | `2e46b581c9047b59f6f7aeebd92cb617b20c4a906b2dd6822d3be95ed55a0794` | ImageGen、ImageMagick，封印書庫，中古奇幻寫實地圖，左上光、底部基準 0.97，封印書庫 |
| `map/prop-lamp-three.webp` | C3 三燈港・第三根燈柱的底座 | 144x136 WebP，透明背景 | 8226 | `2d73e98d6906a03e8af027f61855273b092915c1f2d0e15e22f1f172d67f7bc5` | ImageGen、ImageMagick，依三燈港場景與劇情製作地圖立牌 |
| `map/prop-harbor-sign.webp` | C3 三燈港・港口的規矩 | 168x200 WebP，透明背景 | 13754 | `852e156c00179f99a85da8209a528599ed27b562aadf9b90f2c401a650e2a3c3` | ImageGen、ImageMagick，依三燈港場景與劇情製作地圖立牌 |
| `map/prop-driftwood.webp` | C3 三燈港・漂流木 | 240x184 WebP，透明背景 | 19060 | `d2b486fa155a62566f81a09e5fa4e7881f3c389ca4120e126184e7242224ff83` | ImageGen、ImageMagick，依三燈港場景與劇情製作地圖立牌 |
| `map/prop-shell-cairn.webp` | C3 三燈港・貝殼堆 | 152x136 WebP，透明背景 | 9190 | `3d5d1583cf7cfb7cc7efb40b655d40f25e0707b64102f018fab7f41076913f0d` | ImageGen、ImageMagick，依三燈港場景與劇情製作地圖立牌 |
| `map/prop-bell-frame.webp` | C3 三燈港・空空的鐘架 | 352x368 WebP，透明背景 | 41756 | `1bbccea2bdfdf565d84d8c7a14a48e596b0d9293f997ccb52fcf2107862a85f9` | ImageGen、ImageMagick，依三燈港場景與劇情製作地圖立牌 |
| `map/in-boat-tag.webp` | C3 三燈港・門邊的木牌 | 64x152 WebP，透明背景 | 5100 | `6122110c3d0c8d0d440d33efa827ddbc18c92155bea7dd8789211a3a19151d20` | ImageGen、ImageMagick，依三燈港場景與劇情製作地圖立牌 |
| `map/in-shed-bench.webp` | C3 三燈港・工作檯 | 304x232 WebP，透明背景 | 33446 | `78b352a83a727b3215ad06bad9b728f4e4da8efef8cffb04c1eca17a2f5351ea` | ImageGen、ImageMagick，依三燈港場景與劇情製作地圖立牌 |
| `map/in-shed-ribs.webp` | C3 三燈港・彎木頭 | 256x232 WebP，透明背景 | 24558 | `c60e785ceb6a6ffdaf635e0e9a6b5140cfb29d7d1f81ecb88e266ef07faaea05` | ImageGen、ImageMagick，依三燈港場景與劇情製作地圖立牌 |
| `map/prop-soup-boat.webp` | C3 三燈港・熱湯號 | 472x376 WebP，透明背景 | 62558 | `486d2cd0a7d55a215b9d6ea12a7619579e4d5f79bff816d9f3a12a506dbc1624` | ImageGen、ImageMagick，依三燈港場景與劇情製作地圖立牌 |
| `map/prop-boat-cradle.webp` | C3 三燈港・空著的船架 | 360x208 WebP，透明背景 | 30262 | `d8afd2cfdb26d0257aa5c92e26b305236f1337168436f2f7eff10915ce7ef018` | ImageGen、ImageMagick，依三燈港場景與劇情製作地圖立牌 |
| `map/prop-cairn-north.webp` | C3 雷痕崖・北邊的石堆 | 224×292 WebP，透明背景 | 23418 | `9fb7933c59483ccebda2f605f9bf3a21b4b94c4922635abfea6a9bc8055738ac` | ImageGen、ImageMagick，中古歐洲寫實奇幻，斜疊板岩，頂石鑿朝北箭頭，正面略俯視，左上光，無地面陰影 |
| `map/prop-cairn-road.webp` | C3 雷痕崖・路旁的石堆 | 208×244 WebP，透明背景 | 23410 | `c802be8d7d2089f5bb114dd484245badca8e3fafed147a67bc07b01cc58a68c2` | ImageGen、ImageMagick，中古歐洲寫實奇幻，石縫嵌鈕扣、舊銅幣與半片硬餅，正面略俯視，左上光，無地面陰影 |
| `map/prop-last-cairn.webp` | C3 雷痕崖・最南邊的石堆 | 248×320 WebP，透明背景 | 29506 | `87f63985c7afb38fb25bb47603f9da9c829f34d07f5c1972282be224f6d15be3` | ImageGen、ImageMagick，中古歐洲寫實奇幻，高聳白石積雪、未點燃的舊提燈，正面略俯視，左上光，無地面陰影 |
| `map/prop-ice-basin.webp` | C3 雷痕崖・量冰的水盆 | 164×160 WebP，透明背景 | 11654 | `3bce40656289b43b748bde4c8b4af73ae2fb96f43a5e4cf9d04a6baf71dc482b` | ImageGen、ImageMagick，中古歐洲寫實奇幻，桶頂木盆刻痕與藍白平整冰面，正面略俯視，左上光，無地面陰影 |
| `map/prop-sheep-old.webp` | C3 雷痕崖・老母羊 | 168×156 WebP，透明背景 | 12712 | `75db1f3e003a08cafc8c3474fcf8878854e4cebb841f6bbfc3cbf133cfd1a53b` | ImageGen、ImageMagick，中古歐洲寫實奇幻，嚼草、風中同向揚起的米白色羊毛，正面略俯視，左上光，無地面陰影 |
| `map/prop-sheep-gray.webp` | C3 雷痕崖・小灰 | 104×120 WebP，透明背景 | 5440 | `3a510a35ccb9ccebced5400e787f4fad0b0f62ff832a43f1657007cd0962a249` | ImageGen、ImageMagick，中古歐洲寫實奇幻，灰毛小羊微抬頭嗅鹽，正面略俯視，左上光，無地面陰影 |
| `map/prop-salt-stone.webp` | C3 雷痕崖・舔鹽的木槽 | 192×112 WebP，透明背景 | 10720 | `36c2cd1a2b2859307751fe148a5205677f22725f4d1394229fa4f453dd9b7165` | ImageGen、ImageMagick，中古歐洲寫實奇幻，槽沿凹窩與粗鹽晶粒，正面略俯視，左上光，無地面陰影 |
| `map/in-home-shelf.webp` | C3 雷痕崖・鹽罐和木碗 | 168×184 WebP，透明背景 | 15464 | `3c66f3241ea55810c710b485b90e2add8bad22b085a9cffe79c85b942d1d0827` | ImageGen、ImageMagick，中古歐洲寫實奇幻，兩層木架、缺口鹽罐與木碗，正面略俯視，左上光，無地面陰影 |
| `map/in-sewing-basket.webp` | C3 雷痕崖・針線籃 | 116×92 WebP，透明背景 | 6310 | `d81958d177dfc348f3bdd43c3281e04511df87474357ffbd81bcb89fd9b035ee` | ImageGen、ImageMagick，中古歐洲寫實奇幻，藤編籃中紅線與布包焦黑樹皮，正面略俯視，左上光，無地面陰影 |
| `map/prop-wall-low.webp` | C3 雷痕崖・老是倒掉的那一段 | 384×104 WebP，透明背景 | 22598 | `efa8f4335e7671e958d6f3a0d9b13256c31154e85dce1558dc2519ddc9ac0a65` | ImageGen、ImageMagick，中古歐洲寫實奇幻，比照原石牆，低矮傾斜的石塊與殘草，正面略俯視，左上光，無地面陰影 |
| `map/prop-wall-gate.webp` | C3 雷痕崖・新的木門 | 384×176 WebP，透明背景 | 30484 | `7c5d30997afa82c458fc1404b18978d69fae30972dce146ba383e42ec139501d` | ImageGen、ImageMagick，中古歐洲寫實奇幻，雙向無閂木門、下方水溝與柱上空白拼貼紙條，正面略俯視，左上光，無地面陰影 |
| `map/prop-charcoal-marks.webp` | C3 雷痕崖・避風處的岩壁 | 228×168 WebP，透明背景 | 20696 | `b77a6fe5513ad609557471248452d61444a48910c8a30bc4facb9662c08c87cd` | ImageGen、ImageMagick，中古歐洲寫實奇幻，岩面一組五道炭痕與倒扣木碗、金黃芒草，正面略俯視，左上光，無地面陰影 |
| `map/in-spare-boots.webp` | C3 雷痕崖・門邊的鞋架 | 168×96 WebP，透明背景 | 9234 | `44864cd98bddc1bc3a5d7b307a174f3c99d80d5ee468d0ce5bf09d557ece01bc` | ImageGen、ImageMagick，中古歐洲寫實奇幻，大小兩雙冬靴和三處結繩的鞋墊，正面略俯視，左上光，無地面陰影 |
| `map/prop-mori-cart.webp` | 莫里的驢車 | 344×192 WebP，透明背景 | 33422 | `7408734844fff1748eae97ef6977c19c69b0db0ea5a9b30d9a2530297c22cfac` | ImageGen、ImageMagick，中古歐洲奇幻寫實地圖物件，正面略俯視、左上光、無地面投影，鹽袋、油燈與童鞋掛在兩輪車側，灰驢駕轅 |
| `map/prop-peggy-cart.webp` | 有門的篷車 | 272×304 WebP，透明背景 | 51636 | `20089b3315527eb25fb763566f7592a29ab31bb08e4f11ca4ce26cb49ca42e45` | ImageGen、ImageMagick，中古歐洲奇幻寫實地圖物件，正面略俯視、左上光、無地面投影，洗白的篷布、綠木半扇門、銅門環與擦鞋墊 |
| `map/prop-donkey-rail.webp` | 拴驢子的木欄 | 392×256 WebP，透明背景 | 72300 | `e0a5f017260a7ed526557ddeb163cdc5936def44beb9f580cf0d2e84d986aacc` | ImageGen、ImageMagick，中古歐洲奇幻寫實地圖物件，正面略俯視、左上光、無地面投影，驢群擠在木欄後，耳繫草繩，最右的耳平貼 |
| `map/prop-soup-table.webp` | 分湯的長桌 | 264×152 WebP，透明背景 | 19608 | `cf29af3c316091fd359535f162825aebacfa79bba8641fa74fb3f7194421ffd9` | ImageGen、ImageMagick，中古歐洲奇幻寫實地圖物件，正面略俯視、左上光、無地面投影，長桌上並排三支大小懸殊的木勺 |
| `map/in-sack-wall-left.webp` | 還沒塌的草袋 | 376×272 WebP，透明背景 | 62778 | `9f93c56440e5f436ebc0909d95907b9320c4d5e090cf8dd3d74aa85473e7c533` | ImageGen、ImageMagick，中古歐洲奇幻寫實地圖物件，正面略俯視、左上光、無地面投影，六層草袋疊齊，接縫露出稻草 |
| `map/in-sack-wall-right.webp` | 塌下來的草袋 | 368×152 WebP，透明背景 | 36342 | `795d9527e867c3cb680469a839752ba31330688f589e9811bae7251a4ee80cf3` | ImageGen、ImageMagick，中古歐洲奇幻寫實地圖物件，正面略俯視、左上光、無地面投影，低矮的草袋堆，裂口散出稻草 |
| `map/in-stable-planks.webp` | 馬廄的門板 | 264×264 WebP，透明背景 | 45114 | `aecd9902461ad15627ffab9d6da91f9ca0b9a2d89312402777289e48c9328e74` | ImageGen、ImageMagick，中古歐洲奇幻寫實地圖物件，正面略俯視、左上光、無地面投影，四塊直立舊木板，邊緣有馬齒咬痕與釘孔 |
| `map/in-lower-canvas.webp` | 舊帆布 | 320×272 WebP，透明背景 | 50264 | `b42a31e4c65f1ca1e38c691142b611c4b26e976b7779f7afdc5110c3c4006461` | ImageGen、ImageMagick，中古歐洲奇幻寫實地圖物件，正面略俯視、左上光、無地面投影，一角掀起的厚帆布，有塵灰、縫補與掛鉤 |
| `map/prop-vent.webp` | 通風井口 | 192×168 WebP，透明背景 | 18798 | `b46d192c02ec25044e611d17506be9474401645b779f9318a0bf8c5721d494b2` | ImageGen、ImageMagick，中古歐洲奇幻寫實地圖物件，正面略俯視、左上光、無地面投影，三級石階與石欄圍住方井，井口升起一縷白氣 |
| `map/in-floor-marks.webp` | 地上的壓痕 | 264×168 WebP，透明背景 | 22182 | `ec415d16ddff7754a92106e38918ccfd623abeb4d98b2fdc5251a24688f12898` | ImageGen、ImageMagick，中古歐洲奇幻寫實地圖物件，正面略俯視、左上光、無地面投影，平貼地面的矩形壓痕，中央留空透出地板 |
| `map/in-hen-cage.webp` | 雞籠 | 64×72 WebP，透明背景 | 4000 | `95c76a515e1c162d918310e1f5e98b719ed3d2d6b83d1bf0c221edd7f6fac881` | ImageGen、ImageMagick，中古歐洲奇幻寫實地圖物件，正面略俯視、左上光、無地面投影，藤籠中的棕色母雞與籠頂細繩 |
| `map/prop-basket.webp` | 吊籃 | 168×216 WebP，透明背景 | 22524 | `a945e3991864d504aeef9284dd3b4fec3ec36d4fd80891d75058da73f9d3ece2` | ImageGen、ImageMagick，中古歐洲奇幻寫實地圖物件，正面略俯視、左上光、無地面投影，四角包鐵的藤編大貨籃，吊索上收 |
| `map/prop-toll-sign.webp` | 過路站的站牌 | 160×224 WebP，透明背景 | 14490 | `8e79a2e76b690db9f615f231bf3f2570eef6b22c50f6acc92f890d55a83b90bd` | ImageGen、ImageMagick，中古歐洲奇幻寫實地圖物件，正面略俯視、左上光、無地面投影，四角釘住的木框，中央缺頁處鏤空 |
| `map/prop-mail-bag.webp` | 莫里的信袋 | 72×56 WebP，透明背景 | 3282 | `2b8487b0034234e052cde453fd6d889cc6cf8a3dea98d4f9589accdeffca65ac` | ImageGen、ImageMagick，中古歐洲奇幻寫實地圖物件，正面略俯視、左上光、無地面投影，舊皮翻蓋、黃銅扣環與肩帶，底部鼓起 |
| `map/prop-wind-slot.webp` | 牆腳的風口 | 88×72 WebP，透明背景 | 3992 | `6e9fa936cbce861c5d8fc30deff5b070e104d310c987f9c572b31800eb7300a0` | ImageGen、ImageMagick，中古歐洲奇幻寫實地圖物件，正面略俯視、左上光、無地面投影，暗色石洞懸著一枚生綠鏽的銅鈴，略放大供小螢幕辨識 |
| `map/prop-toll-sign-fixed.webp` | 過路站的站牌修補後 | 160×224 WebP，透明背景 | 17252 | `641e39c980d32336b5b78cecd939851f093259c74a5262b5f66242451496b32b` | ImageGen、ImageMagick，中古歐洲奇幻寫實地圖物件，正面略俯視、左上光、無地面投影，木板重新接合，以細鍊扣住空白羊皮紙 |
| `map/prop-dorn-cart.webp` | 多恩的車 | 280×272 WebP，透明背景 | 46430 | `073cf10edb69d063d83b4c1445684261d93e17468bdb39ed14946c49329837ae` | ImageGen、ImageMagick，中古歐洲奇幻寫實地圖物件，正面略俯視、左上光、無地面投影，乾淨的兩輪木車，疊放空木箱 |
| `map/prop-cairn.webp` | 小石堆 | 240×328 WebP，透明背景 | 48154 | `7e5d4990f9e3f606bfbc09933c4d3d543f284d11252119bf67d4567b91d568b5` | ImageGen、ImageMagick，中古歐洲奇幻寫實地圖物件，正面略俯視、左上光、無地面投影，層層石塊與苔蘚，頂端放一顆圓石 |
| `map/prop-old-wheel.webp` | 半埋的車輪 | 256×224 WebP，透明背景 | 13252 | `ec02efbef52e0ffd6cb547eef830ce07369532a10df8e5a871a23fd561ea5320` | ImageGen、ImageMagick，中古歐洲奇幻寫實地圖物件，正面略俯視、左上光、無地面投影，鐵圈與朽木輪輻，輪軸刻著三道水波 |
| `map/prop-goods.webp` | 等人來領的包裹 | 152×136 WebP，透明背景 | 15096 | `ac4c5138facf6f4aaaabdb40465da91e8e727d3d373bdad10252398e3c3ce9b2` | ImageGen、ImageMagick，中古歐洲奇幻寫實地圖物件，正面略俯視、左上光、無地面投影，三只布包用麻繩綁好，掛著火漆封籤 |
| `map/prop-ruts.webp` | 舊車轍 | 384×192 WebP，透明背景 | 18062 | `a4ed75cc887148240451a976131f128f3d0b3a3cd19277323f376a22eab1f244` | ImageGen、ImageMagick，中古歐洲奇幻寫實地圖物件，正面略俯視、左上光、無地面投影，兩道生苔的車轍朝東南延伸 |
| `map/in-hall-counter.webp` | 櫃檯 | 512×320 WebP，透明背景 | 45202 | `5ecea4967631dd36a806d240f14ec4f5d19412e9ee836a0b54950e54c24a2360` | ImageGen、ImageMagick，中古歐洲奇幻寫實地圖物件，正面略俯視、左上光、無地面投影，橡木櫃檯擺著名冊、墨水和鵝毛筆 |
| `map/in-hall-shelf.webp` | 旅人留下的書 | 160×264 WebP，透明背景 | 28636 | `085b5450aeb22afbc0250221787393a9c03a6ebd82ea4bd3b0b671020a0fdbd1` | ImageGen、ImageMagick，中古歐洲奇幻寫實地圖物件，正面略俯視、左上光、無地面投影，擺滿旅人舊書的高木架 |
| `map/in-notice.webp` | 布告欄 | 384×384 WebP，透明背景 | 19244 | `1a5443e802e85dbdab7e047c11af7367cf3d1cbd1c37e25a6fdb46cc0a8555ff` | ImageGen、ImageMagick，中古歐洲奇幻寫實地圖物件，正面略俯視、左上光、無地面投影，木板釘著多張舊紙條與紅蠟印，下留木盒空間 |
| `map/in-hall-bench.webp` | 爐邊的長椅 | 176×264 WebP，透明背景 | 25184 | `eba8bb5faa3e51a3a6d8c6ab03154b32692f9f8dc217fd20bfefd9ed7f807df5` | ImageGen、ImageMagick，中古歐洲奇幻寫實地圖物件，正面略俯視、左上光、無地面投影，長椅鋪紅毯，抄寫士蜷身以書覆面 |
| `map/in-nail-box.webp` | 路標的木盒 | 80×96 WebP，透明背景 | 5802 | `8df6fa06a094920be3d05233a8dd1affb41423bab5f7b1697c6e01a9109b1666` | ImageGen、ImageMagick，中古歐洲奇幻寫實地圖物件，正面略俯視、左上光、無地面投影，木盒打開，麻布上排著四根鐵釘 |
| `map/in-notice-new.webp` | 哈洛更換後的布告欄 | 384×384 WebP，透明背景 | 19748 | `ec2ad87932e2aba69ee2729521c766de7c3298d00a5e2421f44c1f1ec846b5dc` | ImageGen、ImageMagick，中古歐洲奇幻寫實地圖物件，正面略俯視、左上光、無地面投影，板上換過新紙條與藍蠟印，下留木盒空間 |
| `map/npc-kuno.webp` | C14 庫諾地圖立牌，正面 | 512×768 WebP，透明背景 | 12080 | `221227b0b4ed264697c92afa0288876c654f1655a7aa22b8971a6e233f7d47c2` | ImageGen、ImageMagick，中古歐洲寫實奇幻，白短鬍與光頭，暗綠背心、圍裙插木勺、捧金黃圓乳酪，正面，左上光、透明底、無地面陰影 |
| `map/npc-kuno-side.webp` | C14 庫諾地圖立牌，朝右側面 | 512×768 WebP，透明背景 | 10366 | `7264e1276804e8f911a04be821014ff0e1efce7a5422ac8bdf8032719b65621f` | ImageGen、ImageMagick，中古歐洲寫實奇幻，白短鬍與光頭，暗綠背心、圍裙插木勺、捧金黃圓乳酪，朝右側面，左上光、透明底、無地面陰影 |
| `map/npc-kuno-back.webp` | C14 庫諾地圖立牌，背面 | 512×768 WebP，透明背景 | 10598 | `d59f021d9dcbc3952004b9c5ce884da45d44150bcd7b6f49ccff4370cf9f11b2` | ImageGen、ImageMagick，中古歐洲寫實奇幻，白短鬍與光頭，暗綠背心、圍裙插木勺、捧金黃圓乳酪，背面，左上光、透明底、無地面陰影 |
| `map/npc-ivo.webp` | C14 伊沃地圖立牌，正面 | 512×768 WebP，透明背景 | 5922 | `425f252940706bd4b11c38d21eb578c9591b75feebc9761728c856ca7655628f` | ImageGen、ImageMagick，中古歐洲寫實奇幻，淺棕短髮、紅白條紋圍巾和灰藍厚外套，捧白羊毛，正面，左上光、透明底、無地面陰影 |
| `map/npc-ivo-side.webp` | C14 伊沃地圖立牌，朝右側面 | 512×768 WebP，透明背景 | 5412 | `db98b2e485f7f856d3cb2e367383c2c4e1faa646f49190379de6384940aaf51e` | ImageGen、ImageMagick，中古歐洲寫實奇幻，淺棕短髮、紅白條紋圍巾和灰藍厚外套，捧白羊毛，朝右側面，左上光、透明底、無地面陰影 |
| `map/npc-ivo-back.webp` | C14 伊沃地圖立牌，背面 | 512×768 WebP，透明背景 | 5346 | `1eebe21a9d5a1bf166c48640d5fc2d3af9ed9c62a050d0da33752c4137883d51` | ImageGen、ImageMagick，中古歐洲寫實奇幻，淺棕短髮、紅白條紋圍巾和灰藍厚外套，捧白羊毛，背面，左上光、透明底、無地面陰影 |
| `map/npc-locke.webp` | C14 洛克地圖立牌，正面 | 512×768 WebP，透明背景 | 8732 | `7fdb079faa966b764445bafc96c29481ba761423cb82670ada576bee7a1424ea` | ImageGen、ImageMagick，中古歐洲寫實奇幻，芥末黃毛線帽、灰藍罩袍、木哨和舊皮袋、抱蠟布小簿，正面，左上光、透明底、無地面陰影 |
| `map/npc-locke-side.webp` | C14 洛克地圖立牌，朝右側面 | 512×768 WebP，透明背景 | 7306 | `01a8faff2a5012f62f823bbf7d28e64cf2bc975f544c8fbb9aeb338cf60d8e25` | ImageGen、ImageMagick，中古歐洲寫實奇幻，芥末黃毛線帽、灰藍罩袍、木哨和舊皮袋、抱蠟布小簿，朝右側面，左上光、透明底、無地面陰影 |
| `map/npc-locke-back.webp` | C14 洛克地圖立牌，背面 | 512×768 WebP，透明背景 | 7752 | `655ad5b3141cd3a3f12c01824c411dde63bfe2e251eb3d37fb56bf7f13e16ab9` | ImageGen、ImageMagick，中古歐洲寫實奇幻，芥末黃毛線帽、灰藍罩袍、木哨和舊皮袋、抱蠟布小簿，背面，左上光、透明底、無地面陰影 |
| `map/npc-tovi.webp` | C14 托維地圖立牌，正面 | 512×768 WebP，透明背景 | 10580 | `289d43efe65c5ac048c6c1cc30ed9b6c4ba67e6a972950670260c5cee6a2fe68` | ImageGen、ImageMagick，中古歐洲寫實奇幻，亞麻色盤辮、磚紅上衣和麻繩腰帶，抱一捆乾草，正面，左上光、透明底、無地面陰影 |
| `map/npc-tovi-side.webp` | C14 托維地圖立牌，朝右側面 | 512×768 WebP，透明背景 | 8930 | `cb27882c059e30c89b071340f72f819677a7da40cca96b438a89f3511a4957ae` | ImageGen、ImageMagick，中古歐洲寫實奇幻，亞麻色盤辮、磚紅上衣和麻繩腰帶，抱一捆乾草，朝右側面，左上光、透明底、無地面陰影 |
| `map/npc-tovi-back.webp` | C14 托維地圖立牌，背面 | 512×768 WebP，透明背景 | 9366 | `0fe9ea63e72ce3adb5ba4d1ebe711318818f3bbf2057bda7ae5fd2f5a7f5c793` | ImageGen、ImageMagick，中古歐洲寫實奇幻，亞麻色盤辮、磚紅上衣和麻繩腰帶，抱一捆乾草，背面，左上光、透明底、無地面陰影 |
| `map/npc-aaron.webp` | C14 亞倫地圖立牌，正面 | 512×768 WebP，透明背景 | 10232 | `0df9e565518e006bfbe2869afe611f1f263caeb71719fb493905a50bde2582c3` | ImageGen、ImageMagick，中古歐洲寫實奇幻，苔綠短外套、斜背木匙布袋，腰間掛小沙漏，正面，左上光、透明底、無地面陰影 |
| `map/npc-aaron-side.webp` | C14 亞倫地圖立牌，朝右側面 | 512×768 WebP，透明背景 | 8718 | `e010295bee52b9eff99960fa1447a5b2a089f66ea169396df91223c96769b474` | ImageGen、ImageMagick，中古歐洲寫實奇幻，苔綠短外套、斜背木匙布袋，腰間掛小沙漏，朝右側面，左上光、透明底、無地面陰影 |
| `map/npc-aaron-back.webp` | C14 亞倫地圖立牌，背面 | 512×768 WebP，透明背景 | 9220 | `eefaad65c021b54194924c9abdeec5dd654006907a00751a6a007634f0029602` | ImageGen、ImageMagick，中古歐洲寫實奇幻，苔綠短外套、斜背木匙布袋，腰間掛小沙漏，背面，左上光、透明底、無地面陰影 |
| `map/npc-willy.webp` | C14 威利地圖立牌，正面 | 512×768 WebP，透明背景 | 5720 | `cf4141a515cb6d293d84b88f5fd162a2030544e5e1020a232f254e79d53cc9a4` | ImageGen、ImageMagick，中古歐洲寫實奇幻，亞麻色亂髮、灰藍大毛衣捲袖、厚毛襪一隻滑落，正面，左上光、透明底、無地面陰影 |
| `map/npc-willy-side.webp` | C14 威利地圖立牌，朝右側面 | 512×768 WebP，透明背景 | 4852 | `96f331dea01aa5134a12c82fae2045db3212fb56c82504815bf0a67291c5e4f5` | ImageGen、ImageMagick，中古歐洲寫實奇幻，亞麻色亂髮、灰藍大毛衣捲袖、厚毛襪一隻滑落，朝右側面，左上光、透明底、無地面陰影 |
| `map/npc-willy-back.webp` | C14 威利地圖立牌，背面 | 512×768 WebP，透明背景 | 5368 | `f457004f0bbf536a88e5c0b2c4e5f64899df6e838b447034bcfdac9a489c8678` | ImageGen、ImageMagick，中古歐洲寫實奇幻，亞麻色亂髮、灰藍大毛衣捲袖、厚毛襪一隻滑落，背面，左上光、透明底、無地面陰影 |
| `map/npc-daisy.webp` | C14 黛絲地圖立牌，正面 | 512×768 WebP，透明背景 | 11654 | `cdf98718400be90f9da92d8b560f7435ea06ab8e45844ce4781a7f5d87919dab` | ImageGen、ImageMagick，中古歐洲寫實奇幻，氈帽下棕紅髮辮、芥末黃長裙、深藍短披肩、挽羊繩，正面，左上光、透明底、無地面陰影 |
| `map/npc-daisy-side.webp` | C14 黛絲地圖立牌，朝右側面 | 512×768 WebP，透明背景 | 9716 | `e746e68d68cb5b066bf01fc982bc80631904d5e9962518a7bd77a7c6fcb72515` | ImageGen、ImageMagick，中古歐洲寫實奇幻，氈帽下棕紅髮辮、芥末黃長裙、深藍短披肩、挽羊繩，朝右側面，左上光、透明底、無地面陰影 |
| `map/npc-daisy-back.webp` | C14 黛絲地圖立牌，背面 | 512×768 WebP，透明背景 | 10412 | `6a44398e9ff16a50ab5d390c8daf40dd5362f52937915aa7c3783eec6c7b5a15` | ImageGen、ImageMagick，中古歐洲寫實奇幻，氈帽下棕紅髮辮、芥末黃長裙、深藍短披肩、挽羊繩，背面，左上光、透明底、無地面陰影 |
| `map/npc-barlow.webp` | C14 巴洛地圖立牌，正面 | 512×768 WebP，透明背景 | 15458 | `7b6731017010982cc568595fd219e6e8ca3c0c97116001e5df33010ed4b965ea` | ImageGen、ImageMagick，中古歐洲寫實奇幻，寬肩、磚紅圍巾、舊皮圍裙，背架掛滿鍋子，正面，左上光、透明底、無地面陰影 |
| `map/npc-barlow-side.webp` | C14 巴洛地圖立牌，朝右側面 | 512×768 WebP，透明背景 | 13274 | `f6840dbf131573a2981dadb397b42a61e5e364c48be62a385f276173bb68859e` | ImageGen、ImageMagick，中古歐洲寫實奇幻，寬肩、磚紅圍巾、舊皮圍裙，背架掛滿鍋子，朝右側面，左上光、透明底、無地面陰影 |
| `map/npc-barlow-back.webp` | C14 巴洛地圖立牌，背面 | 512×768 WebP，透明背景 | 15184 | `b3f2ff03c2091282d3c86cda45fce889641919b8003bc46f8992534fe807057a` | ImageGen、ImageMagick，中古歐洲寫實奇幻，寬肩、磚紅圍巾、舊皮圍裙，背架掛滿鍋子，背面，左上光、透明底、無地面陰影 |
| `map/npc-salt-peddler.webp` | C14 鹽販地圖立牌，正面 | 512×768 WebP，透明背景 | 12658 | `bce634b56c440ebd057f1dcde68fea9a91d129d0ece040922d0cdcbffef2c87b` | ImageGen、ImageMagick，中古歐洲寫實奇幻，依原設定圖，分岔鬍尖與寬邊帽，鹽漬大衣，捧一包粗鹽，正面，左上光、透明底、無地面陰影 |
| `map/npc-salt-peddler-side.webp` | C14 鹽販地圖立牌，朝右側面 | 512×768 WebP，透明背景 | 10972 | `58a02fbc936338688ac7f05842a75ad4a41d456e173681d6ff0e4679f750abb3` | ImageGen、ImageMagick，中古歐洲寫實奇幻，依原設定圖，分岔鬍尖與寬邊帽，鹽漬大衣，捧一包粗鹽，朝右側面，左上光、透明底、無地面陰影 |
| `map/npc-salt-peddler-back.webp` | C14 鹽販地圖立牌，背面 | 512×768 WebP，透明背景 | 11272 | `148e2044cf5b620fdcafd5ff986f71c3f9a51cea55a85dddb9e572f1f15de1a7` | ImageGen、ImageMagick，中古歐洲寫實奇幻，依原設定圖，分岔鬍尖與寬邊帽，鹽漬大衣，捧一包粗鹽，背面，左上光、透明底、無地面陰影 |
| `portraits/ted-neutral.webp` | C6 泰德・平常半身立繪 | 1000×1024 WebP，透明背景 | 180354 | `25f49941ac2783b26c0b8ee3c59b922465327bb85ba351f4a741c3e40f94072e` | ImageGen、ImageMagick，依人物設定與劇情繪製，寫實中古奇幻風格、左上暖光，對話小圖共用 |
| `portraits/ted-girl-neutral.webp` | C6 泰德的女兒・平常半身立繪 | 910×1024 WebP，透明背景 | 144332 | `3ea4b295a6a86034512eece63bc2c86a4321911da0e1253b740408c1ea3b1842` | ImageGen、ImageMagick，依人物設定與劇情繪製，寫實中古奇幻風格、左上暖光，對話小圖共用 |
| `portraits/lisa-neutral.webp` | C6 麗莎・平常半身立繪 | 910×1024 WebP，透明背景 | 161308 | `f594667dd1eb03cfb9f084bafed5c4f8876f51a0b367c5b670ce877780cab745` | ImageGen、ImageMagick，依人物設定與劇情繪製，寫實中古奇幻風格、左上暖光，對話小圖共用 |
| `portraits/leon-neutral.webp` | C6 里昂・平常半身立繪 | 910×1024 WebP，透明背景 | 144494 | `f78cc68d2ca20717a4c0393de885352ca08ea250829b6b4e61ed18df93361c22` | ImageGen、ImageMagick，依人物設定與劇情繪製，寫實中古奇幻風格、左上暖光，對話小圖共用 |
| `portraits/tully-neutral.webp` | C6 圖莉・平常半身立繪 | 995×1024 WebP，透明背景 | 143840 | `c47b94959074d694e4f607b038aa2beeb6d3ad2238d73426ec41c9842e95e587` | ImageGen、ImageMagick，依人物設定與劇情繪製，寫實中古奇幻風格、左上暖光，對話小圖共用 |
| `portraits/hailey-neutral.webp` | C6 海莉・平常半身立繪 | 1015×1024 WebP，透明背景 | 137932 | `32eee1681b64eceee5ab50fa5fee605860f3addf5cd25b38ae8ea212e0a65139` | ImageGen、ImageMagick，依人物設定與劇情繪製，寫實中古奇幻風格、左上暖光，對話小圖共用 |
| `portraits/perrin-neutral.webp` | C6 培林・平常半身立繪 | 1013×1024 WebP，透明背景 | 139686 | `3bced3273f4b30a535c3b25e9dfed3ef44f78c879971493b6822b61a557adb07` | ImageGen、ImageMagick，依人物設定與劇情繪製，寫實中古奇幻風格、左上暖光，對話小圖共用 |
| `portraits/meg-neutral.webp` | C6 梅格・平常半身立繪 | 972×1024 WebP，透明背景 | 148154 | `50112f134e50b755724517f3d3da8cb6a1259f02bea131f6247ee71a4bd6030c` | ImageGen、ImageMagick，依人物設定與劇情繪製，寫實中古奇幻風格、左上暖光，對話小圖共用 |
| `portraits/kuno-neutral.webp` | C6 庫諾・平常半身立繪 | 1024×1024 WebP，透明背景 | 148264 | `6d9349d30215514775dfcdc3c2c18d6128b40908d1090b754212b5fe9339c996` | ImageGen、ImageMagick，依人物設定與地圖立牌繪製，寫實中古奇幻風格、左上暖光，對話小圖共用 |
| `portraits/ivo-neutral.webp` | C6 伊沃・平常半身立繪 | 910×1024 WebP，透明背景 | 136128 | `e56667101f6a1ea4ea58f56b3b01b2fa36c3ab034067441e29e1196e1183dae7` | ImageGen、ImageMagick，依人物設定與地圖立牌繪製，寫實中古奇幻風格、左上暖光，對話小圖共用 |
| `portraits/locke-neutral.webp` | C6 洛克・平常半身立繪 | 955×1024 WebP，透明背景 | 129448 | `0b3233be0e5fea4e63ec304bb780d635646aab8c09eece210e2ac6a826007d97` | ImageGen、ImageMagick，依人物設定與地圖立牌繪製，寫實中古奇幻風格、左上暖光，對話小圖共用 |
| `portraits/tovi-neutral.webp` | C6 托維・平常半身立繪 | 951×1024 WebP，透明背景 | 130566 | `459f0150ebd557be376186eba272f6e41808bb4f0b544d5a746fc42f5cd3bcbb` | ImageGen、ImageMagick，依人物設定與地圖立牌繪製，寫實中古奇幻風格、左上暖光，對話小圖共用 |
| `portraits/ida-neutral.webp` | C6 伊妲・平常半身立繪 | 946×1024 WebP，透明背景 | 125738 | `4b773cfd62e11aca180909d07ef29be66e726236ee8bc1a6379508c701d387cf` | ImageGen、ImageMagick，依人物設定與地圖立牌繪製，寫實中古奇幻風格、左上暖光，對話小圖共用 |
| `portraits/old-fisher-neutral.webp` | C6 老漁夫・平常半身立繪 | 1024×1024 WebP，透明背景 | 163430 | `eeed11e4c2d410ad517b459a56a6fd3fe06297fbb5d5ef38eab3665442f41efc` | ImageGen、ImageMagick，依人物設定與地圖立牌繪製，寫實中古奇幻風格、左上暖光，對話小圖共用 |
| `portraits/bruno-neutral.webp` | C6 布魯諾・平常半身立繪 | 1024×1024 WebP，透明背景 | 148598 | `3e73a96b7349a8d2d50d6e9cb2dfa1fc8019b437f75b026c3fd8038fb1f67752` | ImageGen、ImageMagick，依人物設定與地圖立牌繪製，寫實中古奇幻風格、左上暖光，對話小圖共用 |
| `portraits/bigg-neutral.webp` | C6 畢格・平常半身立繪 | 1024×1024 WebP，透明背景 | 155014 | `0bc18439e083d884bbd7f6f80ac54053c3efd4e95cf09350ac5f3c52ab4fb5df` | ImageGen、ImageMagick，依人物設定與地圖立牌繪製，寫實中古奇幻風格、左上暖光，對話小圖共用 |
| `portraits/pearl-neutral.webp` | C6 珀兒・平常半身立繪 | 910×1024 WebP，透明背景 | 126390 | `d33403d51f3b8cfcca4635142ccca77e050d6e7947958c013a30ae2afe992ada` | ImageGen、ImageMagick，依人物設定與地圖立牌繪製，寫實中古奇幻風格、左上暖光，對話小圖共用 |
| `portraits/evan-carver-neutral.webp` | C6 埃文・平常半身立繪 | 981×1024 WebP，透明背景 | 138532 | `dabac9826a8a0ed18e05ce344a7fa271a8c481e75cbb493811fbe565068a97f6` | ImageGen、ImageMagick，依人物設定與地圖立牌繪製，寫實中古奇幻風格、左上暖光，對話小圖共用 |
| `portraits/aaron-neutral.webp` | C6 亞倫・平常半身立繪 | 910×1024 WebP，透明背景 | 135282 | `cf1fecd05f6255429a427944e4573733c508d916cdd6bf7ccc07b677b94deff1` | ImageGen、ImageMagick，依人物設定與地圖立牌繪製，寫實中古奇幻風格、左上暖光，對話小圖共用 |
| `portraits/willy-neutral.webp` | C6 威利・平常半身立繪 | 910×1024 WebP，透明背景 | 133760 | `2d54f9e6df12d034d0d4078aad3b258b20bdf614071d0a64bab5655b26611a31` | ImageGen、ImageMagick，依人物設定與地圖立牌繪製，寫實中古奇幻風格、左上暖光，對話小圖共用 |
| `portraits/daisy-neutral.webp` | C6 黛絲・平常半身立繪 | 935×1024 WebP，透明背景 | 161726 | `6c80e1faf618569a5b5ea5f9f08311968ad062ed3ed15fb798b3be4f774d5f6c` | ImageGen、ImageMagick，依人物設定與地圖立牌繪製，寫實中古奇幻風格、左上暖光，對話小圖共用 |
| `portraits/barlow-neutral.webp` | C6 巴洛・平常半身立繪 | 1024×1024 WebP，透明背景 | 215318 | `1a757c0a3f92d8738730a0bbb8d0bfa676a53dce79021c4097124ba2abc134dc` | ImageGen、ImageMagick，依人物設定與地圖立牌繪製，寫實中古奇幻風格、左上暖光，對話小圖共用 |
| `portraits/salt-peddler-neutral.webp` | C6 鹽販・平常半身立繪 | 975×1024 WebP，透明背景 | 166790 | `be2a1d49d9c5edd23313c4af3f312af4d1747214d1eda02e8ee55f1d7fc11826` | ImageGen、ImageMagick，依人物設定與地圖立牌繪製，寫實中古奇幻風格、左上暖光，對話小圖共用 |
| `map/npc-ida.webp` | C14 伊妲地圖立牌，正面 | 512×768 WebP，透明背景 | 7396 | `7aa9b9601d25cacd13a69d29402f52c7c7293a8461e2ccfbf0e523dac6d3939d` | ImageGen、ImageMagick，中古歐洲寫實奇幻，木柄別髮髻、灰綠裙皮圍裙，坐矮檯後手持木牌，坐高一點一二公尺，正面，左上光、透明底、無地面陰影 |
| `map/npc-ida-side.webp` | C14 伊妲地圖立牌，朝右側面 | 512×768 WebP，透明背景 | 8100 | `80bb6c59ec773c3a4d1b731a6e7b4eed117ae5312eca4f82e7320a72d02852ff` | ImageGen、ImageMagick，中古歐洲寫實奇幻，木柄別髮髻、灰綠裙皮圍裙，坐矮檯後手持木牌，坐高一點一二公尺，朝右側面，左上光、透明底、無地面陰影 |
| `map/npc-ida-back.webp` | C14 伊妲地圖立牌，背面 | 512×768 WebP，透明背景 | 6912 | `131111ed6e2984f145bec45eb966279287325ceb9a9822d15455848759f9069f` | ImageGen、ImageMagick，中古歐洲寫實奇幻，木柄別髮髻、灰綠裙皮圍裙，坐矮檯後手持木牌，坐高一點一二公尺，背面，左上光、透明底、無地面陰影 |
| `map/npc-old-fisher.webp` | C14 老漁夫地圖立牌，正面 | 512×768 WebP，透明背景 | 11534 | `71ef352cf610f2b09617b17fc2b424571b492ca1483fe53043c91cbe7cc3610a` | ImageGen、ImageMagick，中古歐洲寫實奇幻，寬邊草帽、灰白短鬍與補綴藍灰罩衫、魚簍和帶鐵片的舊靴，正面，左上光、透明底、無地面陰影 |
| `map/npc-old-fisher-side.webp` | C14 老漁夫地圖立牌，朝右側面 | 512×768 WebP，透明背景 | 9498 | `13eed8ddace961e4dbd74c08d819d54dd7687fae57081bea7f17896a152710ac` | ImageGen、ImageMagick，中古歐洲寫實奇幻，寬邊草帽、灰白短鬍與補綴藍灰罩衫、魚簍和帶鐵片的舊靴，朝右側面，左上光、透明底、無地面陰影 |
| `map/npc-old-fisher-back.webp` | C14 老漁夫地圖立牌，背面 | 512×768 WebP，透明背景 | 11018 | `2ba9c0670b5be5c0d603daa1dcc6837c1feb1c668924950bfc682d27b114a72c` | ImageGen、ImageMagick，中古歐洲寫實奇幻，寬邊草帽、灰白短鬍與補綴藍灰罩衫、魚簍和帶鐵片的舊靴，背面，左上光、透明底、無地面陰影 |
| `map/npc-bruno.webp` | C14 布魯諾地圖立牌，正面 | 512×768 WebP，透明背景 | 11856 | `b9f93a8b576e3f9dda676bc084c39accaeda0f62f3bcf0cf8f9d75dc9d609c1e` | ImageGen、ImageMagick，中古歐洲寫實奇幻，淺藍長衣、灰圍裙、木底鞋、舊木篙和腰側提燈，正面，左上光、透明底、無地面陰影 |
| `map/npc-bruno-side.webp` | C14 布魯諾地圖立牌，朝右側面 | 512×768 WebP，透明背景 | 9894 | `bd1c47a9d6adc6d00fdf01e9d990fb1b6aaad1a4f625e70f94c6fa87eb18e070` | ImageGen、ImageMagick，中古歐洲寫實奇幻，淺藍長衣、灰圍裙、木底鞋、舊木篙和腰側提燈，朝右側面，左上光、透明底、無地面陰影 |
| `map/npc-bruno-back.webp` | C14 布魯諾地圖立牌，背面 | 512×768 WebP，透明背景 | 12308 | `23484849095c9723404c500ac3f4d7a781475c9e93fa8bac44db30f0f7c2e111` | ImageGen、ImageMagick，中古歐洲寫實奇幻，淺藍長衣、灰圍裙、木底鞋、舊木篙和腰側提燈，背面，左上光、透明底、無地面陰影 |
| `map/npc-bigg.webp` | C14 畢格地圖立牌，正面 | 512×768 WebP，透明背景 | 12806 | `947c5ac7e0177b1fdb71a038f1d617d7e252ae0c8e104f01050ccfcf519e1301` | ImageGen、ImageMagick，中古歐洲寫實奇幻，黑捲鬍、芥黃衣深褐背心、肩繞騾繩、腰繫氈帽，正面，左上光、透明底、無地面陰影 |
| `map/npc-bigg-side.webp` | C14 畢格地圖立牌，朝右側面 | 512×768 WebP，透明背景 | 10380 | `39e79811925e8351de67d1f2b831e27a1a4627742e6b83316df739a25ea6b4f9` | ImageGen、ImageMagick，中古歐洲寫實奇幻，黑捲鬍、芥黃衣深褐背心、肩繞騾繩、腰繫氈帽，朝右側面，左上光、透明底、無地面陰影 |
| `map/npc-bigg-back.webp` | C14 畢格地圖立牌，背面 | 512×768 WebP，透明背景 | 12232 | `150304778b436dc9eef0244ade98ba128a9c2ff106069997cc3475c5321c466e` | ImageGen、ImageMagick，中古歐洲寫實奇幻，黑捲鬍、芥黃衣深褐背心、肩繞騾繩、腰繫氈帽，背面，左上光、透明底、無地面陰影 |
| `map/npc-pearl.webp` | C14 珀兒地圖立牌，正面 | 512×768 WebP，透明背景 | 10930 | `3ffd38fdae6e782252e4aa6b8f6c41e202d4ff24de90a829bcb472b086c960e0` | ImageGen、ImageMagick，中古歐洲寫實奇幻，沙色辮盤頭，藏青外衣、粗布圍裙、腰配湯勺手執簿冊，正面，左上光、透明底、無地面陰影 |
| `map/npc-pearl-side.webp` | C14 珀兒地圖立牌，朝右側面 | 512×768 WebP，透明背景 | 9416 | `509e44966fdbf59ca7395c93e024142a09589c2ab4576abaa6e953289a1c2d81` | ImageGen、ImageMagick，中古歐洲寫實奇幻，沙色辮盤頭，藏青外衣、粗布圍裙、腰配湯勺手執簿冊，朝右側面，左上光、透明底、無地面陰影 |
| `map/npc-pearl-back.webp` | C14 珀兒地圖立牌，背面 | 512×768 WebP，透明背景 | 9898 | `29dff7eccc0f7d0026a6fbce4c87ea5263f0068ec17612377a32830c0a2a249b` | ImageGen、ImageMagick，中古歐洲寫實奇幻，沙色辮盤頭，藏青外衣、粗布圍裙、腰配湯勺手執簿冊，背面，左上光、透明底、無地面陰影 |
| `map/npc-evan-carver.webp` | C14 埃文地圖立牌，正面 | 512×768 WebP，透明背景 | 10866 | `557fefbc4729d83c761c2aec96977a5c46a469ec75892a6ebe62f666bd11d2a3` | ImageGen、ImageMagick，中古歐洲寫實奇幻，淺褐束髮，橄欖綠多袋背心、抱木桶與雙頭小船，正面，左上光、透明底、無地面陰影 |
| `map/npc-evan-carver-side.webp` | C14 埃文地圖立牌，朝右側面 | 512×768 WebP，透明背景 | 8788 | `acbc3f5ea49e5a2488e98039b522ef41fca7f690873b29bd2837f882bf47ddda` | ImageGen、ImageMagick，中古歐洲寫實奇幻，淺褐束髮，橄欖綠多袋背心、抱木桶與雙頭小船，朝右側面，左上光、透明底、無地面陰影 |
| `map/npc-evan-carver-back.webp` | C14 埃文地圖立牌，背面 | 512×768 WebP，透明背景 | 10782 | `d404e6e298410008b77611a0925b71af06b427fe2bc6ae3a152b6101c1ed6efe` | ImageGen、ImageMagick，中古歐洲寫實奇幻，淺褐束髮，橄欖綠多袋背心、抱木桶與雙頭小船，背面，左上光、透明底、無地面陰影 |
| `map/prop-soup-stall.webp` | C3 三燈港・瑪莎的湯攤 | 392x240 WebP，透明背景 | 37380 | `f8d1187f240a65c5472af5083154d546dacabdd8688d4376ebf3f60a7ae54484` | ImageGen、ImageMagick，依三燈港場景與劇情製作地圖立牌 |
| `map/in-jar-notes.webp` | C3 三燈港・寬口的罐子 | 120x112 WebP，透明背景 | 5776 | `ff4eb2261fa16b16ead64ec2a67b30650b04ceee65b24c3a64aa35d7ca873ce8` | ImageGen、ImageMagick，依三燈港場景與劇情製作地圖立牌 |
| `map/prop-lastboat-stall.webp` | C3 三燈港・布魯諾的魚攤 | 216x264 WebP，透明背景 | 32086 | `0632cb61e746760d6fab2479401a0b5398663c2a83eeaa4d4535287e07a08fb4` | ImageGen、ImageMagick，依三燈港場景與劇情製作地圖立牌 |
| `map/prop-m3ship-sheep.webp` | C3 三燈港・綁藍布條的羊 | 160x128 WebP，透明背景 | 9412 | `b0b6ef97584e658ecf0ad07eb85fae84d31cf71af1b4aca3d2e07ccac478525a` | ImageGen、ImageMagick，依三燈港場景與劇情製作地圖立牌 |
| `map/in-m3blank-ledger.webp` | C3 三燈港・船牌底冊 | 104x120 WebP，透明背景 | 6402 | `49766a9a30d42713d7a96a41693b468b96c4c9ecb45e72b321dcdd03b0cef82a` | ImageGen、ImageMagick，依三燈港場景與劇情製作地圖立牌 |
| `map/prop-bows-crate.webp` | C3 三燈港・擺滿小船的木箱 | 144x128 WebP，透明背景 | 10312 | `86d840a0dcd6798a5605881e8d529cc2a7420c8d4f211d5b7d8ec1abd4383b60` | ImageGen、ImageMagick，依三燈港場景與劇情製作地圖立牌 |
| `map/bld-old-beacon.webp` | C3 雷痕崖・舊烽火台 | 612×524 WebP，透明背景 | 119468 | `5d0dc99ff00aa9573053f892a8c45bd717149bfda0a19c175fc8aa51701d1d40` | ImageGen、ImageMagick，中古歐洲寫實奇幻，風雪山巔的圓石屋與無扶手左階，橡木門旁懸鐵鈴，屋頂蓋起未燃柴堆，正面略俯視，左上光，無地面陰影 |
| `map/in-eb-receipts.webp` | C3 雷痕崖・八張借鈴字據 | 100×64 WebP，透明背景 | 4080 | `3e2072e78ef7ed373d60dca79dc5262ea4d2005a71606d77caaff579f3591e85` | ImageGen、ImageMagick，中古歐洲寫實奇幻，八張封蠟小紙依八方圍成空心圈，俯視無字，正面略俯視，左上光，無地面陰影 |
| `map/in-eb-hourglass.webp` | C3 雷痕崖・數鈴用的小沙漏 | 36×48 WebP，透明背景 | 1412 | `2c6829172117e09f8fe27b85c12f034012a4ec1a532ea231b514e50e92384421` | ImageGen、ImageMagick，中古歐洲寫實奇幻，小木架玻璃沙漏下壓無字紙條，正面略俯視，左上光，無地面陰影 |
| `map/in-uh-rule-wall.webp` | C3 雷痕崖・牆上的守火規約 | 208×244 WebP，透明背景 | 25454 | `d994be57863ef086ebdd845aff07074c917f9cf49191c084e4f37289fae8fe8a` | ImageGen、ImageMagick，中古歐洲寫實奇幻，灰色石板刻鑿短痕，下半留白，正面略俯視，左上光，無地面陰影 |
| `map/in-uh-letters.webp` | C3 雷痕崖・裝舊信的木箱 | 88×84 WebP，透明背景 | 4042 | `ecd445316b1d3dc6972cdf65c33ef6a90cc09b8529b0c4711faecaf5297f02e6` | ImageGen、ImageMagick，中古歐洲寫實奇幻，開蓋橡木箱，信件用麻繩分捆繫好，正面略俯視，左上光，無地面陰影 |
| `map/in-uh-fire-book.webp` | C3 雷痕崖・床頭的火簿 | 156×112 WebP，透明背景 | 8166 | `85fe1fc3e3da4eb02987f73221d1933c1ec41d039fdbec55a622a3e299da25d8` | ImageGen、ImageMagick，中古歐洲寫實奇幻，紅褐封皮舊簿並列，攤開其中一本，正面略俯視，左上光，無地面陰影 |
| `map/in-fire-straw.webp` | C3 雷痕崖・備用的乾草 | 136×128 WebP，透明背景 | 12448 | `72c2c41e9e018e934012080611056246e94036a59db2ca050a80cd950f3acd25` | ImageGen、ImageMagick，中古歐洲寫實奇幻，三捆直立的金黃乾草，最外捆只剩一半，正面略俯視，左上光，無地面陰影 |
| `map/prop-lamp-stand.webp` | C3 雷痕崖・朝北的防風燈 | 156×216 WebP，透明背景 | 13548 | `075bfcbdde1ec8ce1acfbd8a107b7e134c3e75e0911780080bdbd7647fd3491c` | ImageGen、ImageMagick，中古歐洲寫實奇幻，空木架和掛勾，圓罩老提燈置於架腳，透出暖燭光，正面略俯視，左上光，無地面陰影 |
| `map/prop-slip-cairn.webp` | C3 雷痕崖・不該在這裡的石堆 | 212×232 WebP，透明背景 | 17956 | `3b66033ee79e437797fed5b6dd6bc9eda7cbf2720f487fbc38228b8c5974cc86` | ImageGen、ImageMagick，中古歐洲寫實奇幻，板岩下露出鬆軟新雪、石縫卡餅屑，正面略俯視，左上光，無地面陰影 |
| `map/in-bday-boats.webp` | C3 雷痕崖・一排小木船 | 112×96 WebP，透明背景 | 5990 | `e14db8242363eea40cc4dfb90dcbe502a8e3141e77895859286cdfd1ad14ab94` | ImageGen、ImageMagick，中古歐洲寫實奇幻，木架俯視，十六只小木船尖端朝南，第一只艙內留有熄滅的短燭，正面略俯視，左上光，無地面陰影 |
