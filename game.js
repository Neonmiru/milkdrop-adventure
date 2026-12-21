/* ============================================================================
   《小乳滴大冒險》四方鮮乳｜鮮乳酪故事館 主題橫向跑酷遊戲（館內互動體驗升級版）
   Phaser 3 + Web Audio API 程式合成音效 + 純相對路徑（./assets/...）
   ============================================================================ */

'use strict';

/* 掃碼存戰績：專屬手機版分享卡片頁面基準網址
   本機（127.0.0.1 / localhost / file://）自動指向公開 GitHub Pages，確保實體手機隨時可掃碼！ */
const PUBLIC_SHARE_CARD_URL = 'https://neonmiru.github.io/milkdrop-adventure/share.html';
const SHARE_CARD_BASE_URL =
  /^https?:$/i.test(window.location.protocol) &&
  !/^(localhost|127\.0\.0\.1|0\.0\.0\.0)$/i.test(window.location.hostname)
    ? new URL('./share.html', window.location.href).href
    : PUBLIC_SHARE_CARD_URL;

/* ============================================================================
   集中設定區 CONFIG（所有數值、速度、配分、段位、道具、館內資訊、商品文案）
   ============================================================================ */
const CONFIG = {
  brand: {
    name: '四方鮮乳',
    subName: '鮮乳酪故事館',
    gameTitle: '小乳滴大冒險',
    tagline: '搶鮮動起來 收集四方濃醇香',
  },

  links: {
    storyHouseUrl: 'https://www.fourways.com.tw/',
    shareCardBaseUrl: SHARE_CARD_BASE_URL,
  },

  /* 依段位與關卡對應的小乳滴可愛評語（用於 QR 戰績卡 quote 參數與彈窗展示） */
  shareQuotes: {
    C: '牧場暖身好開心！再多收幾瓶四方鮮乳就能衝出更高分喔！',
    B: '渦輪全開超帥氣！牛奶加工產線的鮮乳美味都被你打包啦！',
    A: '爆走級牧場快腿！連熟成起司谷的雙車與堆疊牧草都難不倒你！',
    S: '太強啦！你已衝進牛奶樂園，成為全場認證的超級牛牛王者！',
    SS: '極速黃金傳說！小乳滴跟全牧場牛牛都為你熱烈拍手！',
    SSS: '神級牧場冠軍誕生！四方濃醇香最高殿堂就是你！',
  },

  /* 館內導流與現場資訊（可彈性修改顯示內容） */
  venue: {
    address: '地址：苗栗縣竹南鎮大厝里大厝 59 之 13 號',
    hours: '開放時間：每日 09:00–17:00（週三休館，一樓商品部照常營業）',
    promoHint: '門票可折抵館內消費・透明產線參觀・起司披薩 DIY',
  },

  /* 館內共享機台交接與音量策略 */
  kiosk: {
    idleResetSec: 90,        // 主畫面閒置 90 秒自動交接重置
    standbyMuted: true,      // 首頁待機預設靜音
    autoAudioOnPlay: true,   // 點擊「開始遊戲」自動溫和啟聲
    defaultVolume: 0.40,     // 館內溫和音量（約 40%）
  },

  storageKeys: {
    nickname: 'fourways_milkdrop_nickname_v2',
    skin: 'fourways_milkdrop_skin_v2',
    leaderboard: 'fourways_milkdrop_daily_lb_v2',
    personalBest: 'fourways_milkdrop_best_v2',
  },

  defaultNicknames: [
    '農場主人',
    '阿姆斯特朗旋風泡',
    '牛牛大師',
    '泡泡',
    '起司探險家',
    '鮮奶大隊長',
    '起司獵人',
    '哞哞探險家',
  ],

  /* 物理與跑酷手感（Juice） */
  physics: {
    gravity: 2180,
    jumpVelocity: -780,
    doubleJumpVelocity: -705,
    jumpBufferMs: 95,          // 跳躍預輸入 80~100ms
    coyoteTimeMs: 95,          // 離地寬容時間 80~100ms
    hitboxShrink: 0.18,        // 碰撞箱較圖檔縮小 18%
    glideMinTopOffset: 118,    // 阿拉滴最高飛行距離頂部安全邊界（不遮擋 HUD）
    glideMinGroundGap: 52,     // 阿拉滴最低飛行距離地面間距（不穿地）
    glideDragLerp: 14,         // 上下拖曳平滑追隨係數
    glideKeySpeed: 460,        // 鍵盤 ↑↓ 控制阿拉滴高度速度 (px/s)
    postGlideShieldSec: 0.8,   // 阿拉滴安全落地後 0.8 秒保護無敵
    germInvulnSec: 0.8,        // 碰到邪惡菌扣分後 0.8 秒短暫無敵防連扣
    deathSlowMoSec: 0.42,      // 死亡慢動作演出時間
    deathSlowMoScale: 0.22,    // 死亡慢動作倍率
  },

  /* 速度曲線與難度階梯（目標 60~90 秒達 A、90~120 秒以上達 S） */
  speed: {
    initial: 310,              // 起始速度 (px/s)
    max: 660,                  // 最高速度 (px/s)
    rampPerSecond: 3.35,       // 隨時間平緩加速
    cowRushMultiplier: 1.46,
    distancePixelsPerMeter: 44,
  },

  difficulty: {
    comboObstacleStartSec: 25,     // 25 秒後加入「地面障礙＋浮空邪惡菌」高低組合
    oscillatingGermStartSec: 0,    // 開局即可出現上下游移壞菌，隨時間提高出現率與幅度
    oscillatingGermAmp: 58,        // 上下浮動最大幅度 (px)
  },

  /* 生成節奏 */
  spawning: {
    productIntervalMinMs: 980,
    productIntervalMaxMs: 1480,
    obstacleIntervalStartMs: 2150,
    obstacleIntervalMinMs: 1080,
    powerupIntervalMinMs: 10000,
    powerupIntervalMaxMs: 14500,
    safeStartGraceMs: 2200,        // 開跑初期先讓新手穩吃 3 個商品
    glideWaveIntervalMs: 680,      // 阿拉滴飛行期間空中波浪陣列生成間隔
  },

  /* 純商品計分參數（無時間／距離自動跳分！） */
  scoring: {
    powerupBonus: 20,              // 吃到道具加分
    cowKnockBonus: 15,             // 無敵撞飛障礙／邪惡菌額外加分
    comboWindowSec: 3.2,           // 連續收集 Combo 判定視窗
    comboMinStreak: 3,             // 連吃 3 件起顯示 Combo 並給額外加分
    comboBonusPerTier: 2,          // 每段 Combo 額外加分基數（上限 +10）
    fallbackRecThreshold: 5,       // 收集少於 5 件時改推所選角色代表商品
  },

  /* 4 站場景設定（從第 1 站開始依距離遞增，調高各站達標距離對應四個場景） */
  stations: [
    {
      index: 1,
      id: 'pasture',
      name: '四方牧場',
      label: '第 1 站｜四方牧場',
      minDistance: 0,
      bgKey: 'bg_stage1',
      bgPath: './assets/bg/bg_stage1.jpg',
      skyColor: 0xBBE7FE,
      dirtColor: 0xB98756,
      grassColor: 0x5FB654,
      bodyClass: 'stage-1',
    },
    {
      index: 2,
      id: 'storyhouse',
      name: '牛奶加工產線',
      label: '第 2 站｜牛奶加工產線',
      minDistance: 450,
      bgKey: 'bg_stage2',
      bgPath: './assets/bg/bg_stage2.jpg',
      skyColor: 0xD5E8F7,
      dirtColor: 0xA6BCCD,
      grassColor: 0xA9C6DA,
      bodyClass: 'stage-2',
    },
    {
      index: 3,
      id: 'cheese_valley',
      name: '黃金起司熟成谷',
      label: '第 3 站｜黃金起司熟成谷',
      minDistance: 950,
      bgKey: 'bg_stage3',
      bgPath: './assets/bg/bg_stage3.jpg',
      skyColor: 0xE7D2DC,
      dirtColor: 0xC58F4B,
      grassColor: 0xDEA74C,
      bodyClass: 'stage-3',
    },
    {
      index: 4,
      id: 'milk_park',
      name: '四方牛奶樂園',
      label: '第 4 站｜四方牛奶樂園',
      minDistance: 1550,
      bgKey: 'bg_stage4',
      bgPath: './assets/bg/bg_stage4.jpg',
      skyColor: 0x65C8F5,
      dirtColor: 0xCBB187,
      grassColor: 0x6BC059,
      bodyClass: 'stage-4',
    },
  ],

  /* 雙角色免費自由切換（附微差異拖尾色、跳躍音色與代表推薦商品） */
  characters: [
    {
      id: 'normal',
      name: '經典小乳滴',
      previewPath: './assets/sprites/player_normal_wave.png',
      sleepPath: './assets/sprites/player_normal_sleep.png',
      avatarPath: './assets/sprites/player_normal_wave.png',
      isCowSleep: false,
      idleKey: 'player_normal_idle',
      runKey: 'player_normal_run',
      isSpritesheet: true,
      trailTint: 0xFFE680,
      jumpPitchMul: 1.0,
      signatureProductId: 'whey_sparkling',
      signatureQuote: '這次先熱熱身沒關係！下次來四方鮮乳酪故事館，記得一定要試試小乳滴私心最愛的「新鮮乳清氣泡飲」，冰涼細緻微氣泡、常溫好攜帶，交給小乳滴，沒問題滴！',
    },
    {
      id: 'cow',
      name: '乳牛裝小乳滴',
      previewPath: './assets/sprites/player_cow.png?v=20261213f',
      sleepPath: './assets/sprites/player_cow.png?v=20261213f',
      avatarPath: './assets/sprites/player_cow.png?v=20261213f',
      isCowSleep: true,
      idleKey: 'player_cow',
      runKey: 'player_cow_run',
      isSpritesheet: true,
      trailTint: 0xB8E6FF,
      jumpPitchMul: 0.88,
      signatureProductId: 'whole_milk',
      signatureQuote: '換上超萌乳牛裝暖身成功！四方自有牧場直送的「全脂鮮乳」100% 生乳成分無調整、採 HTST 溫和殺菌保留自然乳香，來故事館逛產線一定要先喝一瓶！',
    },
  ],

  /* 三大特殊道具（優等生優格同時計入商品收集，+30 分並啟動 5 秒磁吸） */
  powerups: {
    magnet: {
      id: 'magnet',
      productId: 'yogurt_magnet',
      name: '優等生優格（磁鐵）',
      hudLabel: '優等生吸鐵',
      durationSec: 5.0,
      bonusPoints: 30,
      warningSec: 1.5,
      pullRadius: 360,
      textureKey: 'powerup_yogurt',
      imgPath: './assets/sprites/powerup_yogurt.png',
      barClass: 'fill-magnet',
    },
    glide: {
      id: 'glide',
      name: '高達起司・阿拉滴飛行',
      hudLabel: '阿拉滴起司飛行',
      durationSec: 6.0,
      warningSec: 1.5,
      textureKey: 'powerup_gouda',
      imgPath: './assets/sprites/powerup_gouda.png',
      barClass: 'fill-glide',
    },
    cowRush: {
      id: 'cowRush',
      name: '哞哞衝刺',
      hudLabel: '騎哞哞衝刺 ×2',
      durationSec: 6.5,
      warningSec: 1.5,
      scoreMultiplier: 2,
      textureKey: 'powerup_cow',
      imgPath: './assets/sprites/powerup_cow.png',
      barClass: 'fill-cow',
    },
  },

  /* 障礙物設定（邪惡菌改扣分；地面障礙維持 Game Over） */
  obstacles: {
    germ: {
      id: 'germ',
      name: '邪惡菌',
      scorePenalty: 80, // 扣分設定（最低至 0，不變負數）
      textureNormal: 'germ_normal',
      textureAngry: 'germ_angry',
      textureScared: 'germ_scared',
    },
    hay: {
      id: 'hay',
      name: '稻草堆',
      deathReason: '哎呀！被軟綿綿稻草堆絆了一下！',
      textureKey: 'obstacle_hay',
    },
    tractor: {
      id: 'tractor',
      name: '曳引機',
      deathReason: '哎呀！不小心碰到牧場曳引機囉！',
      textureKey: 'obstacle_tractor',
    },
  },

  /* 6 段位牛牛稱號（C / B / A / S / SS / SSS，分數級距與 4 個場景對應：停在牧場必為懶惰牛牛） */
  ranks: [
    {
      id: 'C',
      code: 'C',
      title: '懶惰牛牛',
      minScore: 0,
      minStation: 1,
      stationTag: '第1站',
      stampClass: 'rank-c',
      gifPath: './assets/ranks/rank_c.gif',
      pngPath: './assets/ranks/rank_c.png',
      desc: '先枕著軟綿綿枕頭在牧場暖個身，衝過牧場進入牛奶加工產線就能晉升喔！',
    },
    {
      id: 'B',
      code: 'B',
      title: '渦輪牛牛',
      minScore: 1200,
      minStation: 2,
      stationTag: '第2站',
      stampClass: 'rank-b',
      gifPath: './assets/ranks/rank_b.gif',
      pngPath: './assets/ranks/rank_b.png',
      desc: '起司噴射渦輪全開！你已成功闖進「牛奶加工產線」，掌握跑酷節奏了！',
    },
    {
      id: 'A',
      code: 'A',
      title: '爆走牛牛',
      minScore: 2400,
      minStation: 3,
      stationTag: '第3站',
      stampClass: 'rank-a',
      gifPath: './assets/ranks/rank_a.gif',
      pngPath: './assets/ranks/rank_a.png',
      desc: '熱血全開的牧場快腿！一路狂飆抵達「黃金起司熟成谷」，高低壞菌都難不倒你！',
    },
    {
      id: 'S',
      code: 'S',
      title: '超級牛牛',
      minScore: 3800,
      minStation: 4,
      stationTag: '第4站',
      stampClass: 'rank-s',
      gifPath: './assets/ranks/rank_s.gif',
      pngPath: './assets/ranks/rank_s.png',
      desc: '成功征服第 4 站「四方牛奶樂園」！傳說級牧場守護王者，全館鮮乳都在為你喝采！',
    },
    {
      id: 'SS',
      code: 'SS',
      title: '極速超級牛牛',
      minScore: 5200,
      minStation: 4,
      stationTag: '第4站',
      stampClass: 'rank-ss',
      gifPath: './assets/ranks/rank_s.gif',
      pngPath: './assets/ranks/rank_s.png',
      desc: '超越極限的黃金傳說！在四方牛奶樂園狂掃高分，鮮乳與起司脆球都乖乖入袋！',
    },
    {
      id: 'SSS',
      code: 'SSS',
      title: '神級超級牛牛',
      minScore: 7000,
      minStation: 4,
      stationTag: '第4站',
      stampClass: 'rank-sss',
      gifPath: './assets/ranks/rank_s.gif',
      pngPath: './assets/ranks/rank_s.png',
      desc: '四方鮮乳最高殿堂的牧場神話！全場遊客都為你的神級操作起立鼓掌！',
    },
  ],

  /* 18 款四方鮮乳收集商品（含優等生優格磁鐵 +30 分；依分數分級調整出現權重與高度，高分商品更稀有或位於高處！） */
  products: [
    {
      id: 'yogurt_magnet',
      name: '優等生優格',
      category: '牧場發酵優格（磁吸道具）',
      points: 30,
      weight: 0, // 由稀有道具波次於高處生成，不走一般隨機池
      spawnTier: 'high',
      displayHeight: 74,
      textureKey: 'powerup_yogurt',
      imgPath: './assets/sprites/powerup_yogurt.png',
      priceText: '參考價：大罐 250 元 / 小罐 160 元',
      description: '四方鮮乳無加糖優等生優格，以自家牧場鮮乳發酵製成，綿密微酸清爽順口；在遊戲中同時啟動 5 秒鮮乳磁場並直接獲得 30 分！',
      tip: '看到空中發光的優等生優格一定要跳起來抓，一口氣拿 30 分再磁吸 5 秒把商品全掃光！',
      recTag: '神級磁吸商品',
      recHeadline: '你抓到了超稀有的「優等生優格」！',
      recQuote: '優等生無加糖優格不只在遊戲裡幫你磁吸商品 5 秒還狂加 30 分，在四方鮮乳酪故事館門市也是人氣必買的清爽原味優格喔！',
    },
    {
      id: 'whole_milk',
      name: '全脂鮮乳',
      category: '牧場直送鮮乳',
      points: 15,
      weight: 8,
      spawnTier: 'high',
      displayHeight: 74,
      textureKey: 'prod_whole_milk',
      imgPath: './assets/products/prod_whole_milk.png',
      priceText: '參考價：大瓶 107 元 / 小瓶 35 元',
      description: '100% 四方自有牧場生乳、成分無調整且不稀釋，採 HTST 溫和殺菌留住自然乳香，乳脂肪達 3.7% 以上，香醇順口。',
      tip: '單喝品嚐最純粹的牧場乳香，早餐拿來搭配咖啡拿鐵或麥片都超對味！',
      recTag: '招牌鮮乳控必看',
      recHeadline: '你超愛「四方全脂鮮乳」！',
      recQuote: '這局收了好多全脂鮮乳耶！四方全脂鮮乳是 100% 自有牧場生乳、HTST 溫和殺菌不調整，來到鮮乳酪故事館一定要喝這瓶招牌原味乳香，交給小乳滴，沒問題滴！',
    },
    {
      id: 'lowfat_milk',
      name: '低脂鮮乳',
      category: '牧場直送鮮乳',
      points: 15,
      weight: 7,
      spawnTier: 'high',
      displayHeight: 74,
      textureKey: 'prod_lowfat_milk',
      imgPath: './assets/products/prod_lowfat_milk.png',
      priceText: '參考價：大瓶 105 元 / 小瓶 35 元',
      description: '以 100% 自家生乳離心脫脂而成，絕不加水稀釋，同樣採 HTST 殺菌，乳脂肪降至 0.5～1.5%，呈現輕盈清爽的鮮乳風味。',
      tip: '喜歡清爽無負擔奶香的朋友，冰冰涼涼直接喝或配輕食早餐嘟嘟好！',
      recTag: '清爽奶香派推薦',
      recHeadline: '你收集了滿滿「低脂鮮乳」！',
      recQuote: '想喝 100% 生乳鮮奶又喜歡輕盈口感，選四方低脂鮮乳就對了！離心脫脂絕不加水稀釋，逛故事館順手帶一瓶，清爽又順口喔！',
    },
    {
      id: 'choco_milk',
      name: '巧克力牛奶',
      category: '香濃調味乳',
      points: 12,
      weight: 9,
      spawnTier: 'mid',
      displayHeight: 74,
      textureKey: 'prod_choco_milk',
      imgPath: './assets/products/prod_choco_milk.png',
      priceText: '參考價：大瓶 105 元 / 小瓶 35 元',
      description: '生乳含量高達 60% 以上，嚴選義大利進口 70% 黑巧克力原豆製作，不添加人工色素與香料，喝得出真實可可微苦與厚實奶香。',
      tip: '巧克力控午後點心首選，順口不死甜，大人小孩都會一喝愛上！',
      recTag: '巧克力控必喝',
      recHeadline: '你根本是「巧克力牛奶」大粉絲！',
      recQuote: '眼尖抓到這麼多瓶巧克力牛奶！我們嚴選義大利 70% 黑巧克力原豆加上超過 60% 生乳，濃醇微苦完全不死甜，來故事館現場一定要喝一瓶！',
    },
    {
      id: 'malt_milk',
      name: '麥芽牛奶',
      category: '香濃調味乳',
      points: 12,
      weight: 8,
      spawnTier: 'mid',
      displayHeight: 74,
      textureKey: 'prod_malt_milk',
      imgPath: './assets/products/prod_malt_milk.png',
      priceText: '參考價：大瓶 105 元 / 小瓶 35 元',
      description: '生乳含量高達 60% 以上，以自家鮮乳搭配麥芽精粉、自產鮮奶油與微鹽調和，無色素與防腐劑，充滿懷舊穀物麥芽香氣。',
      tip: '早餐或下午茶配烤吐司一起享用，濃郁滑順的復古麥芽奶香超療癒！',
      recTag: '懷舊麥香推薦',
      recHeadline: '你超偏愛「懷舊麥芽牛奶」！',
      recQuote: '看來你很懂懷舊穀物麥香的魅力喔！四方麥芽牛奶生乳含量超過 60%，搭配自產鮮奶油調和出滑順濃香，來故事館帶大瓶全家一起分享吧！',
    },
    {
      id: 'whey_sparkling',
      name: '乳清氣泡飲',
      category: '常溫特色飲品',
      points: 20,
      weight: 5,
      spawnTier: 'high',
      displayHeight: 78,
      textureKey: 'prod_whey_sparkling',
      imgPath: './assets/products/prod_whey_sparkling.png',
      priceText: '參考價：一瓶 60 元',
      description: '台灣本土研發自製的乳清特色飲品，將製起司的新鮮乳清升級再利用，乳清含量達 80% 以上，透過活性酵母菌自然發酵出細緻微氣泡。',
      tip: '冰過喝起來酸甜清爽、免冷藏超適合當伴手禮！瓶底沉澱為自然現象，搖勻靜置再喝喔！',
      recTag: '小乳滴私心最愛',
      recHeadline: '同好認證！這瓶「乳清氣泡飲」也是小乳滴的最愛！',
      recQuote: '哇！你收集了超多瓶新鮮乳清氣泡飲！這瓶可是小乳滴的最愛，乳清含量超過 80%、自然微氣泡冰過喝超清爽、夯爆了！常溫好攜帶，快到故事館帶幾手回家！',
    },
    {
      id: 'gouda_balls',
      name: '高達脆球',
      category: '常溫天然起司零食',
      points: 5,
      weight: 15,
      spawnTier: 'low',
      displayHeight: 68,
      textureKey: 'prod_gouda_balls',
      imgPath: './assets/products/prod_gouda_balls.png',
      priceText: '參考價：單包 50 元 / 十包組合特價 465 元',
      description: '榮獲 2025 年新味食潮獎！以 100% 天然熟成高達起司採非油炸真空乾燥技術製成，原汁原味保留濃郁熟成奶香與酥脆口感。',
      tip: '常溫保存 12 個月超方便，辦公室解饞、追劇點心或送禮都超涮嘴！',
      recTag: '新味食潮獎熱銷伴手禮',
      recHeadline: '你把「高達脆球」掃光啦！',
      recQuote: '懂吃喔！高達脆球榮獲 2025 年新味食潮獎，100% 天然起司非油炸真空乾燥，咬下去喀滋酥脆、濃郁起司香在館內真的夯爆了，免冷藏伴手禮首選！',
    },
    {
      id: 'mozza_balls',
      name: '莫札脆球',
      category: '常溫天然起司零食',
      points: 5,
      weight: 15,
      spawnTier: 'low',
      displayHeight: 68,
      textureKey: 'prod_mozza_balls',
      imgPath: './assets/products/prod_mozza_balls.png',
      priceText: '參考價：單包 50 元 / 十包組合特價 465 元',
      description: '榮獲 2025 年新味食潮獎！選用四方自製天然莫札瑞拉起司非油炸真空乾燥製成，帶有淡雅清新鹹香，每一口都酥脆卡滋。',
      tip: '單吃越嚼越香，也可以跟高達脆球湊十包組合，兩種天然起司一次滿足！',
      recTag: '涮嘴起司零嘴推薦',
      recHeadline: '你是「莫札脆球」頭號粉絲！',
      recQuote: '莫札脆球淡雅鹹香又卡滋酥脆，100% 天然起司非油炸製成，小乳滴最推跟高達脆球一起帶回家，金價喔依西！免冷藏送禮超方便！',
    },
    {
      id: 'milk_crackers',
      name: '牛奶餅乾',
      category: '常溫伴手禮零食',
      points: 8,
      weight: 12,
      spawnTier: 'low_mid',
      displayHeight: 56,
      textureKey: 'prod_milk_crackers',
      imgPath: './assets/products/prod_milk_crackers.png',
      priceText: '參考價：一盒 90 元（內含 8 包獨立小包裝）',
      description: '以四方鮮乳、自產天然鮮奶油與優質小麥烘焙而成，口感酥脆溫和奶香四溢，獨立八小包裝不怕受潮，隨時隨地好分享。',
      tip: '除了單吃品嚐溫潤奶香，拿來搭配四方起司或季節果醬簡直是頂配下午茶！',
      recTag: '經典常溫伴手禮',
      recHeadline: '你收穫了滿滿「四方牛奶餅乾」！',
      recQuote: '常溫熱銷伴手禮首推牛奶餅乾！用四方鮮乳和自產天然鮮奶油烘焙，1 盒 8 包獨立包裝不怕受潮，來故事館搭配天然起司或果醬一起逛最對味！',
    },
    {
      id: 'milk_popsicle',
      name: '鮮奶冰棒',
      category: '牧場清爽冰品',
      points: 5,
      weight: 15,
      spawnTier: 'low',
      displayHeight: 74,
      textureKey: 'prod_milk_popsicle',
      imgPath: './assets/products/prod_milk_popsicle.png',
      priceText: '參考價：單支 30 元 / 20 入家庭盒 600 元',
      description: '成分單純、以四方自有牧場鮮乳製成的原味鮮奶冰棒，不加繁複人工香料，咬下去滿口清涼自然乳香。',
      tip: '逛完鮮乳酪故事館來一支原味鮮奶冰棒，清甜消暑、大人小孩都愛！',
      recTag: '清涼奶香冰品',
      recHeadline: '你超愛冰涼「四方鮮奶冰棒」！',
      recQuote: '太陽大大的牧場最適合來一支四方鮮奶冰棒啦！成分單純、自然乳香不甜膩，來故事館門市馬上就能清涼開吃！',
    },
    {
      id: 'milk_pudding_orig',
      name: '原味奶酪',
      category: '手作鮮乳甜點',
      points: 5,
      weight: 14,
      spawnTier: 'low',
      displayHeight: 56,
      textureKey: 'prod_milk_pudding_orig',
      imgPath: './assets/products/prod_milk_pudding_orig.png',
      priceText: '參考價：單個 45 元 / 3 入組 120 元',
      description: '以 100% 四方鮮乳細火慢凝製成的原味奶酪，口感細緻滑嫩、入口即化，散發溫潤醇厚的純粹鮮奶香氣。',
      tip: '冰冰涼涼直接挖著吃最能感受滑嫩奶香，也能搭一點果醬變身午茶甜點！',
      recTag: '人氣滑嫩甜點',
      recHeadline: '你收集了滿滿「原味奶酪」！',
      recQuote: '100% 四方鮮乳做成的原味奶酪滑嫩到入口即化！來故事館逛一圈順手帶一組 3 入回家，當飯後點心超幸福！',
    },
    {
      id: 'milk_pudding_choco',
      name: '巧克力奶酪',
      category: '手作鮮乳甜點',
      points: 5,
      weight: 14,
      spawnTier: 'low',
      displayHeight: 56,
      textureKey: 'prod_milk_pudding_choco',
      imgPath: './assets/products/prod_milk_pudding_choco.png',
      priceText: '參考價：單個 45 元 / 3 入組 120 元',
      description: '嚴選四方鮮乳融合香濃可可粉製成，滑順綿密的奶酪中帶出迷人可可韻味，香甜順口不膩人。',
      tip: '推薦和原味奶酪一起帶，一口純粹奶香、一口濃郁可可雙重滿足！',
      recTag: '可可控必吃甜點',
      recHeadline: '你是「巧克力奶酪」甜點達人！',
      recQuote: '濃郁可可配上滑嫩奶酪真的超犯規！來故事館點心櫃記得挑幾杯巧克力奶酪，下午茶直接升級！',
    },
    {
      id: 'milk_toast',
      name: '鮮奶吐司',
      category: '牧場手作烘焙',
      points: 10,
      weight: 10,
      spawnTier: 'mid',
      displayHeight: 72,
      textureKey: 'prod_milk_toast',
      imgPath: './assets/products/prod_milk_toast.png',
      priceText: '參考價：切片 95 元 / 未切 100 元',
      description: '100% 以四方鮮乳取代水，嚴選日本麵粉、自產鮮奶油與天然酵母發酵烘焙，無添加色素香精，口感綿密濕潤 Q 彈。',
      tip: '急速冷凍鎖住剛出爐的鮮奶風味，退冰即食或微烤抹奶油都超香！',
      recTag: '早餐人氣王',
      recHeadline: '你把香噴噴「鮮奶吐司」抱回家啦！',
      recQuote: '這條鮮奶吐司 100% 用鮮奶取代水、搭自產鮮奶油烘焙，退冰吃就濕潤 Q 彈，配四方鮮乳當早餐根本絕配！',
    },
    {
      id: 'icecream_honey',
      name: '原味冰淇淋',
      category: '無添加鮮乳冰淇淋',
      points: 10,
      weight: 10,
      spawnTier: 'mid',
      displayHeight: 58,
      textureKey: 'prod_icecream_honey',
      imgPath: './assets/products/prod_icecream_honey.png',
      priceText: '參考價：小盒 60 元 / 大盒 300 元',
      description: '以四方鮮乳搭配自然蜂蜜調和而成的經典原味牛奶冰淇淋，無香料、無色素、無防腐劑，呈現溫柔淡雅的蜜奶清香。',
      tip: '稍微回溫 2 分鐘再挖，綿密香滑的鮮乳與蜂蜜香氣會在口中慢慢化開！',
      recTag: '經典人氣冰品',
      recHeadline: '你超懂吃「原味冰淇淋」！',
      recQuote: '無香料、無色素、無防腐劑的四方原味冰淇淋，吃得到真實鮮奶與淡雅花蜜香，逛完故事館一定要來一小杯！',
    },
    {
      id: 'icecream_choco',
      name: '巧克力冰淇淋',
      category: '無添加鮮乳冰淇淋',
      points: 10,
      weight: 10,
      spawnTier: 'mid',
      displayHeight: 58,
      textureKey: 'prod_icecream_choco',
      imgPath: './assets/products/prod_icecream_choco.png',
      priceText: '參考價：小盒 60 元 / 大盒 300 元',
      description: '融合香醇四方鮮乳與濃郁可可製作，堅持無香料、無色素、無防腐劑，每一口都是紮實濃滑的大人系巧克力乳香。',
      tip: '配上一片四方牛奶餅乾一起沾著吃，瞬間變身故事館隱藏版聖代！',
      recTag: '濃郁可可冰品',
      recHeadline: '你把「巧克力冰淇淋」通通收藏啦！',
      recQuote: '濃醇巧克力加上四方鮮乳的綿密口感真的超療癒，無添加配方吃起來更安心，來門市冰櫃千萬別錯過！',
    },
    {
      id: 'icecream_strawberry',
      name: '草莓冰淇淋',
      category: '無添加鮮乳冰淇淋',
      points: 10,
      weight: 9,
      spawnTier: 'mid',
      displayHeight: 58,
      textureKey: 'prod_icecream_strawberry',
      imgPath: './assets/products/prod_icecream_strawberry.png',
      priceText: '參考價：小盒 80 元 / 大盒 480 元',
      description: '四方鮮乳「鮮採日記」系列草莓冰淇淋，將香甜草莓果韻拌入自家牧場鮮乳，酸甜果香與濃醇奶香完美交織。',
      tip: '粉嫩酸甜的滋味最受大小朋友歡迎，是故事館打卡必吃人氣口味！',
      recTag: '鮮採果香必吃',
      recHeadline: '你收集了滿滿「草莓冰淇淋」！',
      recQuote: '酸酸甜甜的鮮採日記草莓冰淇淋配上四方濃郁鮮奶，吃一口就有滿滿幸福感，逛故事館一定要犒賞自己一杯！',
    },
    {
      id: 'icecream_saltkoji',
      name: '鹽麴冰淇淋',
      category: '無添加鮮乳冰淇淋',
      points: 10,
      weight: 9,
      spawnTier: 'mid',
      displayHeight: 58,
      textureKey: 'prod_icecream_saltkoji',
      imgPath: './assets/products/prod_icecream_saltkoji.png',
      priceText: '參考價：小盒 60 元',
      description: '特別選用台鹽生技鹽麴融合四方鮮乳製成，無香料、無色素、無防腐劑，微鹹回甘宛如海鹽焦糖般提出多層次濃郁奶香。',
      tip: '吃過一次就會驚豔的特色口味，微鹹不膩、尾韻乳香特別迷人！',
      recTag: '行家限定口味',
      recHeadline: '內行喔！你超愛「鹽麴冰淇淋」！',
      recQuote: '鹽麴與四方鮮乳激盪出微鹹回甘的層次奶香，就像大人系海鹽焦糖一樣迷人，來故事館一定要嚐嚐看這款招牌特色冰！',
    },
    {
      id: 'whey_kefir',
      name: '乳清優酪乳',
      category: '牧場發酵乳品',
      points: 12,
      weight: 9,
      spawnTier: 'mid',
      displayHeight: 76,
      textureKey: 'prod_whey_kefir',
      imgPath: './assets/products/prod_whey_kefir.png',
      priceText: '參考價：大瓶 120 元 / 小瓶 40 元',
      description: '四方鮮乳 Kefir 乳清優酪乳，結合新鮮鮮乳與起司乳清自然發酵而成，口感輕盈微酸、順口好喝，散發清新的發酵乳香。',
      tip: '冰涼搖勻後直接飲用，清爽微酸的風味很適合早餐或餐後搭配享用！',
      recTag: '清爽發酵乳首選',
      recHeadline: '你收穫了超多瓶「乳清優酪乳」！',
      recQuote: '清爽順口的 Kefir 乳清優酪乳喝起來微酸完全不厚重，來到四方鮮乳酪故事館記得順手帶一瓶回家細細品嚐！',
    },
  ],

  /* 4 個特殊成就徽章（鮮乳收藏家集滿 500 件自動晉升為「鮮乳大富翁」） */
  achievements: [
    {
      id: 'collector',
      name: '鮮乳收藏家',
      conditionText: '單局收集 300 件以上商品',
      target: 300,
      upgradeTarget: 500,
      upgradeName: '鮮乳大富翁',
      upgradeConditionText: '單局收集 500 件以上商品',
      unit: '件',
      evaluate: (s) => s.itemsCount,
    },
    {
      id: 'combo_master',
      name: '連擊神手',
      conditionText: '單局最高達成 30 連擊以上',
      target: 30,
      unit: '連擊',
      evaluate: (s) => s.maxCombo || 0,
    },
    {
      id: 'station_tour',
      name: '牧場巡禮達人',
      conditionText: '抵達第 3 站（黃金起司熟成谷）',
      target: 3,
      unit: '站',
      evaluate: (s) => s.maxStation,
    },
    {
      id: 'whey_fan',
      name: '乳清氣泡鐵粉',
      conditionText: '單局收集 30 瓶以上乳清氣泡飲',
      target: 30,
      unit: '瓶',
      evaluate: (s) => (s.collectedMap.whey_sparkling || 0),
    },
  ],

  /* QA 測試模式範例數據（?qa=gameover） */
  qaSample: {
    playerName: '鮮奶大隊長',
    skinId: 'cow',
    score: 5420,
    itemsCount: 168,
    survivalSec: 152,
    distanceM: 1760,
    deathReason: '哎呀！不小心碰到牧場曳引機囉！',
    maxStation: 4,
    maxCombo: 18,
    cowKnockCount: 9,
    collectedMap: {
      whey_sparkling: 6,
      whole_milk: 5,
      gouda_balls: 4,
      mozza_balls: 4,
      choco_milk: 3,
      milk_crackers: 2,
    },
  },
};

/* ============================================================================
   無障礙動態偏好與裝置偵測
   ============================================================================ */
const REDUCED_MOTION_MQ = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
function prefersReducedMotion() {
  return !!(REDUCED_MOTION_MQ && REDUCED_MOTION_MQ.matches);
}

function isTouchDevice() {
  return (
    (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) ||
    'ontouchstart' in window ||
    navigator.maxTouchPoints > 0
  );
}

/* 商品主題粒子配色表（純視覺特效用，不影響任何計分數值） */
const PRODUCT_FX_COLORS = {
  whole_milk: 0xFFFDF2,      // 濃醇乳白
  lowfat_milk: 0xD8F1FF,     // 清爽奶藍
  choco_milk: 0xC68B59,      // 可可金棕
  malt_milk: 0xE8B96A,       // 麥芽暖金
  whey_sparkling: 0x8EF0D8,  // 氣泡薄荷青
  gouda_balls: 0xFFD24C,     // 熟成起司金
  mozza_balls: 0xFFF2B2,     // 莫札奶黃
  milk_crackers: 0xF5C26B,   // 餅乾奶油金
  milk_popsicle: 0x8ED4F6,   // 冰棒晴空藍
  milk_pudding_orig: 0xA8E6F0, // 奶酪清新藍
  milk_pudding_choco: 0xB87A4B, // 奶酪可可棕
  milk_toast: 0xF4C57A,      // 吐司金黃
  icecream_honey: 0xFFE699,  // 蜂蜜奶油黃
  icecream_choco: 0xA3683E,  // 巧克力可可
  icecream_strawberry: 0xF58A9B, // 草莓粉紅
  icecream_saltkoji: 0x5BAAD6,   // 鹽麴海藍
  whey_kefir: 0x9CD6F5,      // 優酪乳清爽藍
};

/* ============================================================================
   WEB AUDIO API 輕量級動態合成音效引擎
   - 全域首次觸控／按鍵同步解鎖（相容凱比機器人 Android WebView / iOS）
   - 溫潤低通濾波 + 動態壓限防破音（DynamicsCompressor）
   - C 大調五聲音階 Combo 漸升、三道具辨識音、4 段位專屬稱號揭曉尾奏
   ============================================================================ */
class SoundEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.fxBus = null;
    this.compressor = null;
    this.unlocked = false;
    this.volume = CONFIG.kiosk.defaultVolume; // 0.40
    this.muted = CONFIG.kiosk.standbyMuted;   // 首頁待機預設靜音
    this.userLockedMute = false;              // 使用者是否手動按下靜音
    this._lastScoreTickMs = 0;

    // C 大調五聲音階（連吃商品時音高自然漸升且清脆不刺耳）
    this.pentatonicNotes = [
      523.25, // C5
      587.33, // D5
      659.25, // E5
      783.99, // G5
      880.00, // A5
      1046.50, // C6
      1174.66, // D6
      1318.51, // E6
      1567.98, // G6
      1760.00, // A6
      2093.00, // C7
    ];
  }

  /* 建立 AudioContext 與柔和防破音混音鏈（不因 muted 跳過，確保首次手勢就能解鎖） */
  initContextIfNeeded() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      try {
        this.ctx = new AudioCtx();
      } catch (e) {
        return null;
      }

      // 柔和低通濾波：濾除小喇叭刺耳尖頻，保留清脆亮度
      const warmFilter = this.ctx.createBiquadFilter();
      warmFilter.type = 'lowpass';
      warmFilter.frequency.value = 5800;
      warmFilter.Q.value = 0.65;

      // 動態壓限器：高 Combo / 連吃大量商品時防止音量暴衝削波
      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.value = -14;
      this.compressor.knee.value = 18;
      this.compressor.ratio.value = 4.5;
      this.compressor.attack.value = 0.004;
      this.compressor.release.value = 0.12;

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0.0001 : this.volume;

      warmFilter.connect(this.compressor);
      this.compressor.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
      this.fxBus = warmFilter;
    }
    return this.ctx;
  }

  /* 在第一次觸控／點擊／按鍵手勢內同步解鎖瀏覽器音效限制 */
  unlockFromGesture() {
    const ctx = this.initContextIfNeeded();
    if (!ctx) return;

    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    if (!this.unlocked) {
      try {
        // 播放 1 sample 靜音緩衝，徹底喚醒 Android WebView / iOS AudioContext
        const silentBuf = ctx.createBuffer(1, 1, 22050);
        const src = ctx.createBufferSource();
        src.buffer = silentBuf;
        src.connect(ctx.destination);
        src.start(0);
        this.unlocked = true;
      } catch (e) {
        // ignore unlock edge cases
      }
    }
  }

  /* 註冊全域首次手勢解鎖與頁面隱藏靜音保護 */
  installGlobalUnlock() {
    const onGesture = () => {
      this.unlockFromGesture();
      if (this.unlocked && this.ctx && this.ctx.state === 'running') {
        window.removeEventListener('pointerdown', onGesture, true);
        window.removeEventListener('touchstart', onGesture, true);
        window.removeEventListener('keydown', onGesture, true);
      }
    };
    window.addEventListener('pointerdown', onGesture, { capture: true, passive: true });
    window.addEventListener('touchstart', onGesture, { capture: true, passive: true });
    window.addEventListener('keydown', onGesture, { capture: true, passive: true });

    document.addEventListener('visibilitychange', () => {
      if (!this.ctx) return;
      if (document.hidden) {
        this.ctx.suspend().catch(() => {});
      } else if (!this.muted) {
        this.ctx.resume().catch(() => {});
      }
    });
  }

  syncMasterGain() {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const target = this.muted ? 0.0001 : this.volume;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(target, now, 0.015);
  }

  ensureCtx() {
    if (this.muted) return null;
    const ctx = this.initContextIfNeeded();
    if (!ctx) return null;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    this.syncMasterGain();
    return ctx;
  }

  /* 館內待機回復靜音（若使用者沒有手動要求開聲，或交接重置時） */
  setStandbyMuted() {
    this.muted = true;
    this.userLockedMute = false;
    this.syncMasterGain();
  }

  /* 點擊「開始遊戲」時自動以溫和 40% 音量啟聲（除非使用者明確手動靜音） */
  enableGentleOnPlay() {
    this.unlockFromGesture();
    if (!CONFIG.kiosk.autoAudioOnPlay || this.userLockedMute) return;
    this.muted = false;
    this.ensureCtx();
  }

  toggleMute() {
    this.unlockFromGesture();
    this.muted = !this.muted;
    this.userLockedMute = this.muted;
    this.syncMasterGain();
    if (!this.muted) {
      this.ensureCtx();
      this.click();
    }
    return this.muted;
  }

  jitter(ratio = 0.018) {
    return 1 + (Math.random() * 2 - 1) * ratio;
  }

  tone(freqStart, freqEnd, duration, type = 'sine', volume = 0.28, delay = 0, attackSec = 0.01) {
    const ctx = this.ensureCtx();
    if (!ctx || !this.fxBus) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, freqStart), now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
    }
    const atk = Math.min(attackSec, duration * 0.25);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + Math.max(0.003, atk));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(this.fxBus);
    osc.start(now);
    osc.stop(now + duration + 0.025);
  }

  click() {
    const j = this.jitter(0.02);
    this.tone(560 * j, 780 * j, 0.055, 'triangle', 0.22, 0, 0.005);
  }

  jump(pitchMul = 1.0) {
    const j = this.jitter(0.022) * pitchMul;
    this.tone(320 * j, 640 * j, 0.135, 'triangle', 0.26, 0, 0.006);
    this.tone(480 * j, 820 * j, 0.08, 'sine', 0.12, 0.018, 0.006);
  }

  doubleJump(pitchMul = 1.0) {
    const j = this.jitter(0.02) * pitchMul;
    this.tone(480 * j, 780 * j, 0.10, 'sine', 0.24, 0, 0.005);
    this.tone(720 * j, 1120 * j, 0.13, 'triangle', 0.24, 0.048, 0.006);
    this.tone(1080 * j, 1420 * j, 0.09, 'sine', 0.11, 0.075, 0.006);
  }

  land() {
    const j = this.jitter(0.04);
    this.tone(165 * j, 82 * j, 0.055, 'triangle', 0.12, 0, 0.004);
  }

  collect(isDouble = false, combo = 1) {
    // 依 Combo 沿 C 大調五聲音階清脆漸升
    const stepIdx = Math.min(this.pentatonicNotes.length - 1, Math.max(0, combo - 1));
    const baseFreq = this.pentatonicNotes[stepIdx] * this.jitter(0.008);
    // 主音（清脆圓潤鈴聲感）
    this.tone(baseFreq, baseFreq * 1.025, 0.105, 'sine', 0.24, 0, 0.004);
    // 亮麗五度／八度泛音層
    this.tone(baseFreq * 1.5, baseFreq * 1.52, 0.115, 'triangle', 0.16, 0.036, 0.005);

    if (isDouble) {
      this.tone(baseFreq * 2.0, baseFreq * 2.04, 0.12, 'sine', 0.15, 0.07, 0.005);
    }

    // 每達 5 連擊里程碑追加清脆和弦甜味層（Sweetener）
    if (combo >= 5 && combo % 5 === 0) {
      const root = Math.min(1046.5, baseFreq);
      this.tone(root * 1.25, root * 1.26, 0.16, 'sine', 0.15, 0.055, 0.008);
      this.tone(root * 1.5, root * 1.52, 0.19, 'triangle', 0.14, 0.095, 0.008);
    }
  }

  countdownTick(isGo = false) {
    if (isGo) {
      this.tone(523.25, 523.25, 0.13, 'triangle', 0.26, 0, 0.006);
      this.tone(659.25, 659.25, 0.14, 'sine', 0.22, 0.05, 0.006);
      this.tone(783.99, 1046.5, 0.24, 'triangle', 0.28, 0.09, 0.008);
    } else {
      this.tone(440, 446, 0.10, 'triangle', 0.24, 0, 0.006);
    }
  }

  powerup(type = 'magnet') {
    if (type === 'glide') {
      // 阿拉滴起司飛行：夢幻飛毯快速上行豎琴琶音
      const notes = [587.33, 739.99, 880.0, 1174.66, 1479.98];
      notes.forEach((n, i) => {
        this.tone(n, n * 1.02, 0.15, i % 2 === 0 ? 'triangle' : 'sine', 0.22, i * 0.048, 0.006);
      });
      return;
    }
    if (type === 'cowRush') {
      this.cowRush();
      return;
    }
    // 優等生磁鐵：清澈水滴上行和弦 + 柔光磁場尾韻
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => this.tone(n, n * 1.03, 0.14, 'sine', 0.24, i * 0.052, 0.006));
    this.tone(392, 523.25, 0.22, 'triangle', 0.16, 0.04, 0.015);
  }

  cowRush() {
    // 活力黑白乳牛：熱血但不刺耳的雙層衝刺號角
    const notes = [392.0, 523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      this.tone(n, n * 1.02, 0.16, 'triangle', 0.24, i * 0.048, 0.006);
      this.tone(n * 0.5, n * 0.51, 0.15, 'sawtooth', 0.09, i * 0.048, 0.01);
    });
  }

  knockback() {
    const j = this.jitter(0.04);
    this.tone(190 * j, 86 * j, 0.09, 'triangle', 0.28, 0, 0.004);
    this.tone(320 * j, 860 * j, 0.15, 'sine', 0.24, 0.025, 0.006);
    this.tone(760 * j, 1080 * j, 0.10, 'triangle', 0.14, 0.07, 0.006);
  }

  germPenalty() {
    // 滑稽彈簧下行雙音（明確提示扣 30 分，但不像致命撞擊那麼重）
    this.tone(340, 175, 0.15, 'triangle', 0.24, 0, 0.006);
    this.tone(265, 130, 0.18, 'sawtooth', 0.12, 0.055, 0.008);
  }

  warningTick(urgency01 = 0.5) {
    // 溫潤木琴／鐘琴雙音提示（取代原本刺耳 square 波）
    const base = 660 + Math.max(0, Math.min(1, urgency01)) * 180;
    this.tone(base, base * 0.98, 0.055, 'triangle', 0.16, 0, 0.004);
    this.tone(base * 1.25, base * 1.23, 0.045, 'sine', 0.10, 0.032, 0.004);
  }

  stationUp() {
    const notes = [587.33, 739.99, 880.0, 1174.66, 1479.98];
    notes.forEach((n, i) => {
      this.tone(n, n * 1.01, 0.19, i === notes.length - 1 ? 'triangle' : 'sine', 0.23, i * 0.068, 0.008);
    });
  }

  hit() {
    this.tone(210, 62, 0.28, 'sawtooth', 0.18, 0, 0.005);
    this.tone(150, 50, 0.34, 'triangle', 0.30, 0.02, 0.006);
  }

  scoreTick(progress01 = 0) {
    const nowMs = performance.now();
    if (nowMs - this._lastScoreTickMs < 55) return;
    this._lastScoreTickMs = nowMs;
    const freq = 520 + progress01 * 420;
    this.tone(freq, freq * 1.03, 0.04, 'sine', 0.09, 0, 0.004);
  }

  stamp() {
    this.tone(185, 88, 0.11, 'triangle', 0.30, 0, 0.004);
    this.tone(523.25, 783.99, 0.14, 'sine', 0.20, 0.055, 0.006);
  }

  /* 結算稱號揭曉：依 C / B / A / S / SS / SSS 六段位與是否創新紀錄演奏層次漸升的專屬音效 */
  rankReveal(rankId = 'C', isNewRecord = false) {
    // 蓋章落印低頻咚聲
    this.tone(190, 86, 0.11, 'triangle', 0.30, 0, 0.004);

    if (rankId === 'SSS') {
      const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98, 2093.0];
      notes.forEach((n, i) => {
        this.tone(n, n * 1.015, 0.28, 'triangle', 0.24, 0.05 + i * 0.055, 0.006);
      });
      this.tone(783.99, 783.99, 0.42, 'sine', 0.18, 0.36, 0.015);
      this.tone(1046.5, 1046.5, 0.44, 'sine', 0.20, 0.36, 0.015);
      this.tone(1567.98, 1567.98, 0.46, 'triangle', 0.16, 0.42, 0.015);
    } else if (rankId === 'SS') {
      const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98];
      notes.forEach((n, i) => {
        this.tone(n, n * 1.012, 0.26, 'triangle', 0.24, 0.055 + i * 0.06, 0.008);
      });
      this.tone(783.99, 783.99, 0.38, 'sine', 0.16, 0.34, 0.015);
      this.tone(1318.51, 1318.51, 0.38, 'sine', 0.18, 0.36, 0.015);
    } else if (rankId === 'S') {
      const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
      notes.forEach((n, i) => {
        this.tone(n, n * 1.01, 0.26, 'triangle', 0.24, 0.06 + i * 0.065, 0.008);
      });
      this.tone(783.99, 783.99, 0.34, 'sine', 0.16, 0.32, 0.015);
      this.tone(1046.5, 1046.5, 0.36, 'sine', 0.18, 0.32, 0.015);
    } else if (rankId === 'A') {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, i) => {
        this.tone(n, n * 1.01, 0.22, 'triangle', 0.23, 0.06 + i * 0.07, 0.008);
      });
    } else if (rankId === 'B') {
      const notes = [523.25, 659.25, 783.99];
      notes.forEach((n, i) => {
        this.tone(n, n * 1.01, 0.18, 'sine', 0.22, 0.06 + i * 0.075, 0.008);
      });
    } else {
      // Rank C（懶惰牛牛）：俏皮溫暖鼓勵雙音
      this.tone(440.0, 446.0, 0.14, 'triangle', 0.20, 0.06, 0.008);
      this.tone(523.25, 534.0, 0.20, 'sine', 0.22, 0.15, 0.008);
    }

    if (isNewRecord) {
      this.tone(1046.5, 1060, 0.14, 'sine', 0.18, 0.45, 0.006);
      this.tone(1318.51, 1340, 0.16, 'sine', 0.18, 0.53, 0.006);
      this.tone(1567.98, 1600, 0.24, 'triangle', 0.20, 0.61, 0.008);
    }
  }

  gameOver() {
    const notes = [523.25, 466.16, 392.0, 329.63];
    notes.forEach((n, i) => this.tone(n, n * 0.97, 0.22, 'triangle', 0.22, i * 0.11, 0.01));
  }
}

const SFX = new SoundEngine();

/* ============================================================================
   資料工具與本日高分榜（LocalStorage・每日午夜重置・含角色頭像）
   ============================================================================ */
function getTodayKey() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatNowReadable() {
  const now = new Date();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return `${m}/${d} ${hh}:${mm}`;
}

function getCharacterById(id) {
  return CONFIG.characters.find((c) => c.id === id) || CONFIG.characters[0];
}

function getRankForScore(score, maxStation = null) {
  let chosen = CONFIG.ranks[0];
  for (const r of CONFIG.ranks) {
    const stationOk = maxStation === null || maxStation >= (r.minStation || 1);
    if (score >= r.minScore && stationOk) {
      chosen = r;
    }
  }
  return chosen;
}

function getNextRank(rank) {
  const idx = CONFIG.ranks.findIndex((r) => r.id === rank.id);
  return idx >= 0 && idx < CONFIG.ranks.length - 1 ? CONFIG.ranks[idx + 1] : null;
}

function getDailyLeaderboard() {
  const today = getTodayKey();
  try {
    const raw = JSON.parse(localStorage.getItem(CONFIG.storageKeys.leaderboard) || 'null');
    if (raw && raw.date === today && Array.isArray(raw.entries)) {
      return raw.entries;
    }
  } catch (e) {
    // ignore storage corruption
  }
  return [];
}

function saveDailyScore(entry) {
  if (!entry || entry.score <= 0) {
    return { entries: getDailyLeaderboard(), rankPosition: -1, entryId: null };
  }
  const today = getTodayKey();
  const entries = getDailyLeaderboard().slice();
  const record = {
    id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    name: entry.name,
    skinId: entry.skinId || 'normal',
    score: entry.score,
    rankTitle: entry.rankTitle,
    rankCode: entry.rankCode,
    timeStr: formatNowReadable(),
  };
  entries.push(record);
  entries.sort((a, b) => b.score - a.score);
  const top5 = entries.slice(0, 5);
  try {
    localStorage.setItem(CONFIG.storageKeys.leaderboard, JSON.stringify({ date: today, entries: top5 }));
  } catch (e) {
    // ignore quota errors
  }
  const pos = top5.findIndex((item) => item.id === record.id);
  return { entries: top5, rankPosition: pos >= 0 ? pos + 1 : -1, entryId: record.id };
}

function checkAndUpdatePersonalBest(score, isQa = false) {
  if (score <= 0 || isQa) return false;
  try {
    const prev = parseInt(localStorage.getItem(CONFIG.storageKeys.personalBest) || '0', 10) || 0;
    if (score > prev) {
      localStorage.setItem(CONFIG.storageKeys.personalBest, String(score));
      return true;
    }
  } catch (e) {
    return false;
  }
  return false;
}

function getSavedSkin() {
  const saved = localStorage.getItem(CONFIG.storageKeys.skin);
  if (CONFIG.characters.some((c) => c.id === saved)) return saved;
  return CONFIG.characters[0].id;
}

function getSavedNickname() {
  return (localStorage.getItem(CONFIG.storageKeys.nickname) || '').trim();
}

function pickRandomNickname() {
  const list = CONFIG.defaultNicknames;
  return list[Math.floor(Math.random() * list.length)];
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/* 全域共享上下文 */
const APP = {
  scene: null,
  selectedSkin: getSavedSkin(),
  playerName: getSavedNickname() || pickRandomNickname(),
  lastReport: null,
  idleTimerId: null,
  loaderDone: false,
};

/* ============================================================================
   UI 控制器（載入頁、首頁一鍵開玩＋左右選角、90s 交接、倒數、HUD、結算）
   ============================================================================ */
const UI = {
  els: {},

  init() {
    this.els = {
      screenLoader: document.getElementById('screen-loader'),
      loaderBarFill: document.getElementById('loader-bar-fill'),
      loaderPct: document.getElementById('loader-pct'),
      loaderStatusText: document.getElementById('loader-status-text'),

      screenTitle: document.getElementById('screen-title'),
      titleBestText: document.getElementById('title-best-text'),
      homeCharCarousel: document.getElementById('home-char-carousel'),
      homeCharImg: document.getElementById('home-char-img'),
      homeCharName: document.getElementById('home-char-name'),
      homeCharTrait: document.getElementById('home-char-trait'),
      homeCharDots: document.getElementById('home-char-dots'),
      inputHomeName: document.getElementById('input-home-name'),
      ctaDeviceIcon: document.getElementById('cta-device-icon'),
      titleDeviceHint: document.getElementById('title-device-hint'),

      screenCountdown: document.getElementById('screen-countdown'),
      countdownStageTag: document.getElementById('countdown-stage-tag'),
      countdownNum: document.getElementById('countdown-num'),
      countdownSub: document.getElementById('countdown-sub'),

      screenHud: document.getElementById('screen-hud'),
      hudScoreCard: document.querySelector('.hud-score-card'),
      hudScore: document.getElementById('hud-score'),
      hudStationText: document.getElementById('hud-station-text'),
      hudItemsPill: document.querySelector('.hud-items-pill'),
      hudItemsCount: document.getElementById('hud-items-count'),
      hudDistance: document.getElementById('hud-distance'),
      hudTime: document.getElementById('hud-time'),
      hudPowerups: document.getElementById('hud-powerups'),
      hudFxVignette: document.getElementById('hud-fx-vignette'),
      hudPowerupBanner: document.getElementById('hud-powerup-banner'),
      hudPowerupBannerText: document.getElementById('hud-powerup-banner-text'),
      hudComboPill: document.getElementById('hud-combo-pill'),
      hudComboText: document.getElementById('hud-combo-text'),
      hudComboTier: document.getElementById('hud-combo-tier'),
      hudComboBar: document.getElementById('hud-combo-bar'),
      hudGermHint: document.getElementById('hud-germ-hint'),
      hudStationBanner: document.getElementById('hud-station-banner'),
      stationBannerTitle: document.getElementById('station-banner-title'),

      modalTips: document.getElementById('modal-tips'),
      modalBoard: document.getElementById('modal-board'),
      titleLeaderboardList: document.getElementById('title-leaderboard-list'),

      modalPause: document.getElementById('modal-pause'),
      pauseActionsMain: document.getElementById('pause-actions-main'),
      pauseConfirmBox: document.getElementById('pause-confirm-box'),

      modalGameover: document.getElementById('modal-gameover'),
      reportQaBadge: document.getElementById('report-qa-badge'),
      reportDeathReason: document.getElementById('report-death-reason'),
      reportPlayerName: document.getElementById('report-player-name'),
      reportScore: document.getElementById('report-score'),
      reportNewRecord: document.getElementById('report-new-record'),
      reportRankStamp: document.getElementById('report-rank-stamp'),
      reportItems: document.getElementById('report-items'),
      reportTime: document.getElementById('report-time'),
      reportDistance: document.getElementById('report-distance'),
      reportRankImg: document.getElementById('report-rank-img'),
      reportRankTitle: document.getElementById('report-rank-title'),
      reportRankDesc: document.getElementById('report-rank-desc'),
      reportNextRankText: document.getElementById('report-next-rank-text'),
      reportRankBar: document.getElementById('report-rank-bar'),
      btnToggleTiers: document.getElementById('btn-toggle-tiers'),
      rankCowView: document.getElementById('rank-cow-view'),
      rankTiersPanel: document.getElementById('rank-tiers-panel'),
      reportAchSummary: document.getElementById('report-ach-summary'),
      reportAchGrid: document.getElementById('report-achievements-grid'),
      reportLootGrid: document.getElementById('report-loot-grid'),
      reportStoryCard: document.getElementById('report-story-card'),
      storyRecAvatar: document.getElementById('story-rec-avatar'),
      storyRecTag: document.getElementById('story-rec-tag'),
      storyRecHeadline: document.getElementById('story-rec-headline'),
      storyRecBody: document.getElementById('story-rec-body'),
      storyRecPromo: document.getElementById('story-rec-promo'),
      reportZeroNotice: document.getElementById('report-zero-notice'),
      reportLbList: document.getElementById('report-leaderboard-list'),

      modalProduct: document.getElementById('modal-product'),
      prodModalImg: document.getElementById('prod-modal-img'),
      prodModalCat: document.getElementById('prod-modal-cat'),
      prodModalName: document.getElementById('prod-modal-name'),
      prodModalPrice: document.getElementById('prod-modal-price'),
      prodModalDesc: document.getElementById('prod-modal-desc'),
      prodModalTip: document.getElementById('prod-modal-tip'),

      modalQr: document.getElementById('modal-qr'),
      qrCanvas: document.getElementById('qr-canvas'),
      qrPlayerNick: document.getElementById('qr-player-nick'),
      qrRankBadge: document.getElementById('qr-rank-badge'),
      qrScoreVal: document.getElementById('qr-score-val'),
      qrRankTitle: document.getElementById('qr-rank-title'),
      qrMetaLine: document.getElementById('qr-meta-line'),
      qrQuoteText: document.getElementById('qr-quote-text'),
      qrQuoteMascot: document.getElementById('qr-quote-mascot'),

      toastBox: document.getElementById('toast-box'),
    };

    this.els.storyRecPromo.textContent = '牧場直送鮮乳・天然熟成起司';

    this.renderDeviceSpecificCta();
    this.syncSoundIcons();
    this.syncHomeCharacterCarousel();
    this.els.inputHomeName.value = getSavedNickname();
    this.refreshTitleBestBanner();
    SFX.installGlobalUnlock();
    this.bindEvents();
  },

  /* 純觸控友善首頁 CTA 圖示與操作引導（凱比機器人 1024×600 純觸控螢幕） */
  renderDeviceSpecificCta() {
    this.els.ctaDeviceIcon.innerHTML = `
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M9 11V5.5a1.5 1.5 0 013 0V11m0-1.5a1.5 1.5 0 013 0V12m0-1a1.5 1.5 0 013 0v3.2c0 3.2-2.2 5.8-5.5 5.8h-1.8c-2.2 0-4-1.3-4.9-3.3L5.2 13a1.5 1.5 0 012.5-1.6L9 13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>`;
    this.els.titleDeviceHint.textContent =
      '輕點螢幕跳躍（空中再點二段跳）｜起司飛行時按住上下拖曳控制高度';
  },

  /* 載入進度條更新 */
  updateLoaderProgress(progress01, label) {
    const pct = Math.max(6, Math.min(100, Math.round(progress01 * 100)));
    this.els.loaderBarFill.style.width = `${pct}%`;
    this.els.loaderPct.textContent = `${pct}%`;
    if (label) this.els.loaderStatusText.textContent = label;
  },

  hideLoader() {
    if (APP.loaderDone) return;
    APP.loaderDone = true;
    this.updateLoaderProgress(1, '牧場鮮乳準備就緒！');
    setTimeout(() => {
      this.els.screenLoader.classList.add('fade-out');
      setTimeout(() => this.els.screenLoader.classList.add('hidden'), 420);
    }, 180);
  },

  /* 90 秒閒置共享裝置自動交接 */
  armIdleReset() {
    this.clearIdleReset();
    if (!APP.scene || APP.scene.state !== 'title') return;
    APP.idleTimerId = setTimeout(() => {
      if (APP.scene && APP.scene.state === 'title') {
        this.performKioskHandoverReset();
      }
    }, CONFIG.kiosk.idleResetSec * 1000);
  },

  clearIdleReset() {
    if (APP.idleTimerId) {
      clearTimeout(APP.idleTimerId);
      APP.idleTimerId = null;
    }
  },

  performKioskHandoverReset() {
    this.closeAllModals();
    APP.selectedSkin = CONFIG.characters[0].id;
    APP.playerName = pickRandomNickname();
    APP.lastReport = null;
    try {
      localStorage.removeItem(CONFIG.storageKeys.nickname);
      localStorage.setItem(CONFIG.storageKeys.skin, APP.selectedSkin);
    } catch (e) {
      // ignore
    }
    this.els.inputHomeName.value = '';
    this.syncHomeCharacterCarousel();
    SFX.setStandbyMuted();
    this.syncSoundIcons();
    if (APP.scene) {
      APP.scene.applyPlayerSkin(APP.selectedSkin);
      APP.scene.playTitleEntrance();
    }
    this.showToast('已自動重置為新訪客預設狀態，歡迎隨時體驗！');
    this.armIdleReset();
  },

  /* 更新首頁「本日最高分與段位」 */
  refreshTitleBestBanner() {
    const entries = getDailyLeaderboard();
    if (entries.length > 0) {
      const top = entries[0];
      this.els.titleBestText.textContent = `本日最高 ${top.score.toLocaleString()} 分・${top.rankTitle}`;
    } else {
      this.els.titleBestText.textContent = '本日尚無紀錄・快來當第一位冠軍！';
    }
  },

  /* 首頁 6 秒無操作進入打瞌睡微互動（滑鼠移動、點擊、鍵盤或切換角色立刻醒來） */
  TITLE_DOZE_DELAY_MS: 6000,
  titleDozeTimerId: null,
  isTitleDozing: false,
  lastPointerMoveWakeMs: 0,

  armTitleDoze() {
    this.clearTitleDoze();
    if (!APP.scene || APP.scene.state !== 'title') return;
    this.titleDozeTimerId = setTimeout(() => {
      if (!APP.scene || APP.scene.state !== 'title') return;
      // Don't doze while a modal (Tips / High Score Board) is open
      const modalOpen =
        !this.els.modalTips.classList.contains('hidden') ||
        !this.els.modalBoard.classList.contains('hidden');
      if (modalOpen) {
        this.armTitleDoze();
        return;
      }
      this.enterTitleDoze();
    }, this.TITLE_DOZE_DELAY_MS);
  },

  clearTitleDoze() {
    if (this.titleDozeTimerId) {
      clearTimeout(this.titleDozeTimerId);
      this.titleDozeTimerId = null;
    }
  },

  enterTitleDoze() {
    if (this.isTitleDozing) return;
    this.isTitleDozing = true;
    const ch = getCharacterById(APP.selectedSkin);
    if (this.els.homeCharCarousel) {
      this.els.homeCharCarousel.classList.add('is-dozing');
      this.els.homeCharCarousel.classList.toggle('is-cow-dozing', !!ch.isCowSleep);
    }
    if (this.els.homeCharImg) {
      this.els.homeCharImg.src = ch.sleepPath || ch.previewPath;
    }
  },

  wakeTitleMascot(rearm = true) {
    if (this.isTitleDozing) {
      this.isTitleDozing = false;
      const ch = getCharacterById(APP.selectedSkin);
      if (this.els.homeCharCarousel) {
        this.els.homeCharCarousel.classList.remove('is-dozing', 'is-cow-dozing');
      }
      if (this.els.homeCharImg) {
        this.els.homeCharImg.src = ch.previewPath;
      }
    }
    if (rearm && APP.scene && APP.scene.state === 'title') {
      this.armTitleDoze();
    } else if (!rearm) {
      this.clearTitleDoze();
    }
  },

  /* 首頁左右選角同步 */
  syncHomeCharacterCarousel(animateSwitch = false) {
    const ch = getCharacterById(APP.selectedSkin);
    if (this.els.homeCharCarousel) {
      this.els.homeCharCarousel.classList.remove('is-dozing', 'is-cow-dozing');
    }
    this.isTitleDozing = false;
    this.els.homeCharImg.src = ch.previewPath;
    this.els.homeCharImg.alt = ch.name;
    this.els.homeCharName.textContent = ch.name;
    if (this.els.homeCharTrait) {
      this.els.homeCharTrait.textContent = '';
    }

    if (animateSwitch && this.els.homeCharImg) {
      this.els.homeCharImg.classList.remove('is-switching');
      void this.els.homeCharImg.offsetWidth;
      this.els.homeCharImg.classList.add('is-switching');
      setTimeout(() => {
        if (this.els.homeCharImg) this.els.homeCharImg.classList.remove('is-switching');
      }, 360);
    }

    this.els.homeCharDots.innerHTML = CONFIG.characters
      .map((c) => `<span class="carousel-dot${c.id === ch.id ? ' active' : ''}"></span>`)
      .join('');
  },

  stepCharacter(dir) {
    const idx = CONFIG.characters.findIndex((c) => c.id === APP.selectedSkin);
    const nextIdx = (idx + dir + CONFIG.characters.length) % CONFIG.characters.length;
    const nextChar = CONFIG.characters[nextIdx];
    APP.selectedSkin = nextChar.id;
    try {
      localStorage.setItem(CONFIG.storageKeys.skin, APP.selectedSkin);
    } catch (e) {
      // ignore
    }
    this.syncHomeCharacterCarousel(true);
    this.armTitleDoze();
    SFX.click();
    if (APP.scene) {
      APP.scene.applyPlayerSkin(APP.selectedSkin);
    }
  },

  bindEvents() {
    // Any interaction on Title resets the 90s shared-device handover timer & wakes the 6s idle mascot
    ['pointerdown', 'keydown', 'input'].forEach((ev) => {
      window.addEventListener(ev, () => {
        if (APP.scene && APP.scene.state === 'title') {
          this.armIdleReset();
          this.wakeTitleMascot(true);
        }
      }, { passive: true });
    });

    window.addEventListener('pointermove', () => {
      if (!APP.scene || APP.scene.state !== 'title') return;
      const now = performance.now();
      if (now - this.lastPointerMoveWakeMs < 150) return;
      this.lastPointerMoveWakeMs = now;
      this.wakeTitleMascot(true);
    }, { passive: true });

    // Sound toggle buttons across Title, HUD, and Report
    document.querySelectorAll('.js-sound-toggle').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        SFX.toggleMute();
        this.syncSoundIcons();
      });
    });

    // Kiosk / Kebbi touch screen protection: block context menu, text drag & double-tap zoom
    const shell = document.getElementById('game-shell');
    if (shell) {
      shell.addEventListener('contextmenu', (e) => e.preventDefault());
      shell.addEventListener('dragstart', (e) => e.preventDefault());
      shell.addEventListener('dblclick', (e) => {
        if (e.target && e.target.tagName !== 'INPUT') e.preventDefault();
      });
    }

    // Home-screen left/right/click/swipe character switching (prevent swipe + click double-step!)
    let swipeStartX = null;
    let suppressCarouselClickUntil = 0;

    document.getElementById('btn-char-prev').addEventListener('click', (e) => {
      e.stopPropagation();
      this.stepCharacter(-1);
    });
    document.getElementById('btn-char-next').addEventListener('click', (e) => {
      e.stopPropagation();
      this.stepCharacter(1);
    });
    document.getElementById('home-char-touchzone').addEventListener('click', () => {
      if (performance.now() < suppressCarouselClickUntil) return;
      this.stepCharacter(1);
    });
    document.getElementById('home-char-touchzone').addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        this.stepCharacter(1);
      }
    });

    this.els.homeCharCarousel.addEventListener('pointerdown', (e) => {
      swipeStartX = e.clientX;
    });
    this.els.homeCharCarousel.addEventListener('pointerup', (e) => {
      if (swipeStartX === null) return;
      const dx = e.clientX - swipeStartX;
      swipeStartX = null;
      if (Math.abs(dx) >= 34) {
        suppressCarouselClickUntil = performance.now() + 320;
        this.stepCharacter(dx > 0 ? -1 : 1);
      }
    });
    this.els.homeCharCarousel.addEventListener('pointercancel', () => {
      swipeStartX = null;
    });

    // Optional inline nickname controls
    document.getElementById('btn-home-random-name').addEventListener('click', () => {
      SFX.click();
      this.els.inputHomeName.value = pickRandomNickname();
    });

    this.els.inputHomeName.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        this.launchOneTapAdventure();
      }
    });

    // Single One-Tap Start Game button!
    document.getElementById('btn-start-adventure').addEventListener('click', () => {
      this.launchOneTapAdventure();
    });

    // Tips & Daily Board buttons on Title
    document.getElementById('btn-open-tips').addEventListener('click', () => {
      SFX.click();
      this.openModal('modal-tips');
    });

    document.getElementById('btn-open-board').addEventListener('click', () => {
      SFX.click();
      this.renderLeaderboard(this.els.titleLeaderboardList, getDailyLeaderboard(), null);
      this.openModal('modal-board');
    });

    // HUD Pause button
    document.getElementById('btn-hud-pause').addEventListener('click', (e) => {
      e.stopPropagation();
      SFX.click();
      if (APP.scene) APP.scene.togglePause();
    });

    // Pause Modal with anti-misclick 2-step restart confirmation
    document.getElementById('btn-resume-game').addEventListener('click', () => {
      SFX.click();
      this.resetPauseConfirmUI();
      if (APP.scene) APP.scene.togglePause(false);
    });

    document.getElementById('btn-pause-restart').addEventListener('click', () => {
      SFX.click();
      this.els.pauseActionsMain.classList.add('hidden');
      this.els.pauseConfirmBox.classList.remove('hidden');
    });

    document.getElementById('btn-pause-restart-cancel').addEventListener('click', () => {
      SFX.click();
      this.resetPauseConfirmUI();
    });

    document.getElementById('btn-pause-restart-confirm').addEventListener('click', () => {
      SFX.click();
      this.resetPauseConfirmUI();
      this.closeAllModals();
      if (APP.scene) APP.scene.startCountdownAndRun();
    });

    document.getElementById('btn-pause-home').addEventListener('click', () => {
      SFX.click();
      this.resetPauseConfirmUI();
      this.closeAllModals();
      if (APP.scene) APP.scene.returnToTitle();
    });

    // Game-Over Report: Inline Swap for Rank Tiers + Right-Column Tabs + QR Share Modal
    this.els.btnToggleTiers.addEventListener('click', () => {
      SFX.click();
      const showingTiers = !this.els.rankTiersPanel.classList.contains('hidden');
      this.els.rankTiersPanel.classList.toggle('hidden', showingTiers);
      if (this.els.rankCowView) {
        this.els.rankCowView.classList.toggle('hidden', !showingTiers);
      }
      this.els.btnToggleTiers.textContent = showingTiers ? '查看門檻' : '返回稱號';
    });

    document.querySelectorAll('[data-report-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        SFX.click();
        this.switchReportTab(btn.getAttribute('data-report-tab'));
      });
    });

    document.getElementById('btn-report-replay').addEventListener('click', () => {
      SFX.enableGentleOnPlay();
      this.syncSoundIcons();
      SFX.click();
      this.closeAllModals();
      if (APP.scene) APP.scene.startCountdownAndRun();
    });

    document.getElementById('btn-report-home').addEventListener('click', () => {
      SFX.click();
      this.closeAllModals();
      if (APP.scene) APP.scene.returnToTitle();
    });

    document.getElementById('btn-report-share').addEventListener('click', () => {
      SFX.click();
      this.openQrShareModal();
    });

    // Generic modal close triggers
    document.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', () => {
        SFX.click();
        this.closeModal(btn.getAttribute('data-close-modal'));
      });
    });

    ['modal-tips', 'modal-board', 'modal-product', 'modal-qr'].forEach((id) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener('click', (e) => {
        if (e.target === el) {
          SFX.click();
          this.closeModal(id);
        }
      });
    });

    // Global keyboard shortcuts (P / Esc / Enter / Left-Right on Title)
    window.addEventListener('keydown', (e) => {
      const activeTag = document.activeElement ? document.activeElement.tagName : '';
      if (activeTag === 'INPUT' || activeTag === 'TEXTAREA') return;

      if (!this.els.modalQr.classList.contains('hidden')) {
        if (e.key === 'Escape') {
          e.preventDefault();
          SFX.click();
          this.closeModal('modal-qr');
        }
        return;
      }

      if (!this.els.modalProduct.classList.contains('hidden')) {
        if (e.key === 'Escape') {
          e.preventDefault();
          SFX.click();
          this.closeModal('modal-product');
        }
        return;
      }

      if (!this.els.modalGameover.classList.contains('hidden')) {
        if (e.key === 'Enter') {
          e.preventDefault();
          SFX.enableGentleOnPlay();
          this.syncSoundIcons();
          SFX.click();
          this.closeAllModals();
          if (APP.scene) APP.scene.startCountdownAndRun();
        } else if (e.key === 'Escape') {
          e.preventDefault();
          SFX.click();
          this.closeAllModals();
          if (APP.scene) APP.scene.returnToTitle();
        }
        return;
      }

      if (
        !this.els.modalTips.classList.contains('hidden') ||
        !this.els.modalBoard.classList.contains('hidden')
      ) {
        if (e.key === 'Escape') {
          e.preventDefault();
          SFX.click();
          this.closeAllModals();
        }
        return;
      }

      if (APP.scene && APP.scene.state === 'title') {
        if (e.key === 'ArrowLeft') {
          e.preventDefault();
          this.stepCharacter(-1);
        } else if (e.key === 'ArrowRight') {
          e.preventDefault();
          this.stepCharacter(1);
        } else if (e.key === 'Enter') {
          e.preventDefault();
          this.launchOneTapAdventure();
        }
        return;
      }

      if (APP.scene && (APP.scene.state === 'playing' || APP.scene.state === 'paused')) {
        if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') {
          e.preventDefault();
          SFX.click();
          this.resetPauseConfirmUI();
          APP.scene.togglePause();
        }
      }
    });
  },

  launchOneTapAdventure() {
    this.clearIdleReset();
    const typed = this.els.inputHomeName.value.trim();
    if (typed) {
      APP.playerName = typed.slice(0, 12);
      try {
        localStorage.setItem(CONFIG.storageKeys.nickname, APP.playerName);
      } catch (e) {
        // ignore
      }
    } else {
      APP.playerName = getSavedNickname() || pickRandomNickname();
    }

    // Museum audio policy: gently auto-unmute at 40% on game start!
    SFX.enableGentleOnPlay();
    this.syncSoundIcons();
    SFX.click();

    if (APP.scene) APP.scene.startCountdownAndRun();
  },

  resetPauseConfirmUI() {
    this.els.pauseActionsMain.classList.remove('hidden');
    this.els.pauseConfirmBox.classList.add('hidden');
  },

  syncSoundIcons() {
    const src = SFX.muted ? './assets/icons/icon_sound_off.png' : './assets/icons/icon_sound_on.png';
    document.querySelectorAll('.js-sound-icon').forEach((img) => {
      img.src = src;
    });
    document.querySelectorAll('.js-sound-label').forEach((lbl) => {
      lbl.textContent = SFX.muted ? '待機靜音' : '音效開啟';
    });
    const titleSoundBtn = document.getElementById('btn-title-sound');
    if (titleSoundBtn) {
      titleSoundBtn.classList.toggle('sound-on', !SFX.muted);
    }
  },

  openModal(id) {
    const el = document.getElementById(id);
    if (el) el.classList.remove('hidden');
  },

  closeModal(id) {
    const el = document.getElementById(id);
    if (el) el.classList.add('hidden');
  },

  closeAllModals() {
    ['modal-tips', 'modal-board', 'modal-pause', 'modal-gameover', 'modal-product', 'modal-qr'].forEach((id) => {
      this.closeModal(id);
    });
    this.resetPauseConfirmUI();
  },

  switchReportTab(tabKey) {
    document.querySelectorAll('[data-report-tab]').forEach((btn) => {
      const isMatch = btn.getAttribute('data-report-tab') === tabKey;
      btn.classList.toggle('active', isMatch);
      btn.setAttribute('aria-selected', isMatch ? 'true' : 'false');
    });
    ['loot', 'rec', 'ach', 'board'].forEach((k) => {
      const panel = document.getElementById(`tab-panel-${k}`);
      if (panel) panel.classList.toggle('active', k === tabKey);
    });
  },

  showTitleScreen() {
    this.closeAllModals();
    this.els.screenCountdown.classList.add('hidden');
    this.els.screenHud.classList.add('hidden');
    this.els.screenTitle.classList.remove('hidden');
    this.refreshTitleBestBanner();
    this.syncHomeCharacterCarousel();
    this.syncSoundIcons();
    this.armIdleReset();
    this.wakeTitleMascot(true);
  },

  showHud() {
    this.clearIdleReset();
    this.wakeTitleMascot(false);
    this.closeAllModals();
    this.els.screenTitle.classList.add('hidden');
    this.els.screenHud.classList.remove('hidden');
  },

  showCountdownStep(text, subText, stageLabel, isGo = false) {
    this.els.screenTitle.classList.add('hidden');
    this.els.screenCountdown.classList.remove('hidden');
    this.els.countdownStageTag.textContent = stageLabel;
    this.els.countdownSub.textContent = subText;
    const numEl = this.els.countdownNum;
    numEl.textContent = text;
    numEl.classList.toggle('is-go', isGo);
    // Retrigger pop animation
    numEl.style.animation = 'none';
    void numEl.offsetWidth;
    numEl.style.animation = '';
  },

  hideCountdown() {
    this.els.screenCountdown.classList.add('hidden');
  },

  updateHud({ score, stationLabel, itemsCount, distanceM, elapsedSec, activePowerups, isGlideActive, isGlideWarning }) {
    this.els.hudScore.textContent = String(score);
    this.els.hudStationText.textContent = stationLabel;
    this.els.hudItemsCount.textContent = String(itemsCount);
    this.els.hudDistance.textContent = `${distanceM}m`;
    this.els.hudTime.textContent = `${elapsedSec}s`;

    const wrap = this.els.hudPowerups;
    if (!activePowerups || activePowerups.length === 0) {
      if (wrap.childElementCount > 0) wrap.innerHTML = '';
      return;
    }

    const dragHintText = isGlideWarning
      ? '即將降落・準備銜接跑道護盾！'
      : '按住螢幕上下拖曳控制高度！';
    const dragHintHtml = isGlideActive
      ? `<div class="glide-drag-chip${isGlideWarning ? ' landing-soon' : ''}">${dragHintText}</div>`
      : '';

    wrap.innerHTML =
      activePowerups
        .map((p) => {
          const pct = Math.max(0, Math.min(100, (p.remaining / p.duration) * 100));
          const warn = p.remaining <= p.warningSec ? ' warning' : '';
          return `
            <div class="powerup-hud-pill${warn}">
              <img src="${p.imgPath}" alt="${p.hudLabel}" class="powerup-hud-icon" />
              <div class="powerup-hud-body">
                <div class="powerup-hud-row">
                  <span>${p.hudLabel}</span>
                  <span class="powerup-hud-time">${p.remaining.toFixed(1)}s</span>
                </div>
                <div class="powerup-bar-track">
                  <div class="powerup-bar-fill ${p.barClass}" style="width:${pct.toFixed(1)}%"></div>
                </div>
              </div>
            </div>
          `;
        })
        .join('') + dragHintHtml;
  },

  popHudScore(isHurt = false) {
    if (prefersReducedMotion()) return;
    if (isHurt) {
      const card = this.els.hudScoreCard;
      if (!card) return;
      card.classList.remove('score-hurt');
      void card.offsetWidth;
      card.classList.add('score-hurt');
      clearTimeout(this._scoreHurtTimer);
      this._scoreHurtTimer = setTimeout(() => card.classList.remove('score-hurt'), 340);
      return;
    }
    const valEl = this.els.hudScore;
    if (valEl) {
      valEl.classList.remove('score-pop');
      void valEl.offsetWidth;
      valEl.classList.add('score-pop');
      clearTimeout(this._scorePopTimer);
      this._scorePopTimer = setTimeout(() => valEl.classList.remove('score-pop'), 250);
    }
    const itemsEl = this.els.hudItemsPill;
    if (itemsEl) {
      itemsEl.classList.remove('items-pop');
      void itemsEl.offsetWidth;
      itemsEl.classList.add('items-pop');
    }
  },

  showPowerupBanner(text, themeClass = 'theme-glide') {
    const el = this.els.hudPowerupBanner;
    if (!el || !this.els.hudPowerupBannerText) return;
    this.els.hudPowerupBannerText.textContent = text;
    el.className = `powerup-flash-banner ${themeClass}`;
    el.style.animation = 'none';
    void el.offsetWidth;
    el.style.animation = '';
    clearTimeout(this._puBannerTimer);
    this._puBannerTimer = setTimeout(() => {
      el.classList.add('hidden');
    }, 980);
  },

  updateScreenFx(mode, isWarning = false) {
    const el = this.els.hudFxVignette;
    if (!el || this._hitVignetteActive) return;
    el.classList.remove('fx-mode-cow', 'fx-mode-glide', 'fx-mode-magnet', 'fx-mode-warning');
    if (isWarning && !prefersReducedMotion()) {
      el.classList.add('fx-mode-warning');
    } else if (mode === 'cowRush') {
      el.classList.add('fx-mode-cow');
    } else if (mode === 'glide') {
      el.classList.add('fx-mode-glide');
    } else if (mode === 'magnet') {
      el.classList.add('fx-mode-magnet');
    }
  },

  flashGermHit() {
    const el = this.els.hudFxVignette;
    if (!el || prefersReducedMotion()) return;
    this._hitVignetteActive = true;
    el.className = 'hud-fx-vignette fx-hit-germ';
    clearTimeout(this._hitVignetteTimer);
    this._hitVignetteTimer = setTimeout(() => {
      this._hitVignetteActive = false;
      el.classList.remove('fx-hit-germ');
    }, 340);
  },

  clearScreenFx() {
    this._hitVignetteActive = false;
    clearTimeout(this._hitVignetteTimer);
    clearTimeout(this._puBannerTimer);
    if (this.els.hudFxVignette) this.els.hudFxVignette.className = 'hud-fx-vignette';
    if (this.els.hudPowerupBanner) this.els.hudPowerupBanner.classList.add('hidden');
  },

  showCombo(streak) {
    if (streak < CONFIG.scoring.comboMinStreak) {
      this.els.hudComboPill.classList.add('hidden');
      return;
    }
    this.els.hudComboText.textContent = `Combo ×${streak}!`;
    const pill = this.els.hudComboPill;
    pill.classList.remove('hidden', 'tier-fire', 'tier-max');
    if (streak >= 10) {
      pill.classList.add('tier-max');
      if (this.els.hudComboTier) this.els.hudComboTier.textContent = 'MAX!';
    } else if (streak >= 6) {
      pill.classList.add('tier-fire');
      if (this.els.hudComboTier) this.els.hudComboTier.textContent = 'FEVER';
    } else {
      if (this.els.hudComboTier) this.els.hudComboTier.textContent = 'HOT';
    }
    if (this.els.hudComboBar) {
      this.els.hudComboBar.style.width = '100%';
    }
    pill.style.animation = 'none';
    void pill.offsetWidth;
    pill.style.animation = '';
    clearTimeout(this._comboTimer);
    this._comboTimer = setTimeout(() => {
      pill.classList.add('hidden');
    }, CONFIG.scoring.comboWindowSec * 1000 + 80);
  },

  updateComboBar(remainingSec, maxSec) {
    if (!this.els.hudComboBar || this.els.hudComboPill.classList.contains('hidden')) return;
    const pct = Math.max(0, Math.min(100, (remainingSec / Math.max(0.1, maxSec)) * 100));
    this.els.hudComboBar.style.width = `${pct.toFixed(1)}%`;
  },

  hideCombo() {
    clearTimeout(this._comboTimer);
    this.els.hudComboPill.classList.add('hidden');
  },

  showFirstGermHint() {
    this.els.hudGermHint.classList.remove('hidden');
    clearTimeout(this._germHintTimer);
    this._germHintTimer = setTimeout(() => {
      this.els.hudGermHint.classList.add('hidden');
    }, 3600);
  },

  showStationBanner(label) {
    this.els.stationBannerTitle.textContent = label;
    this.els.hudStationBanner.classList.remove('hidden');
    clearTimeout(this._bannerTimer);
    this._bannerTimer = setTimeout(() => {
      this.els.hudStationBanner.classList.add('hidden');
    }, 2500);
  },

  showToast(message) {
    const box = this.els.toastBox;
    box.textContent = message;
    box.classList.remove('hidden');
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => {
      box.classList.add('hidden');
    }, 2600);
  },

  renderLeaderboard(container, entries, highlightId) {
    if (!entries || entries.length === 0) {
      container.innerHTML = '<div class="lb-empty">今日還沒有冒險紀錄，快來成為第一位牧場冠軍！</div>';
      return;
    }
    container.innerHTML = entries
      .map((item, idx) => {
        const isMe = highlightId && item.id === highlightId;
        const ch = getCharacterById(item.skinId);
        return `
          <div class="lb-row${isMe ? ' is-current' : ''}">
            <div class="lb-rank-num">${idx + 1}</div>
            <div class="lb-avatar-wrap" title="${escapeHtml(ch.name)}">
              <img src="${ch.avatarPath}" alt="${escapeHtml(ch.name)}" />
            </div>
            <div class="lb-player-col">
              <div class="lb-name-line">
                <span class="lb-name-text">${escapeHtml(item.name)}</span>
                ${isMe ? '<span class="lb-you-tag">你</span>' : ''}
              </div>
              <div class="lb-meta-line">${escapeHtml(item.rankTitle)}（${escapeHtml(String(item.rankCode || '').replace(/^RANK\s+/i, ''))}）• ${escapeHtml(item.timeStr)}</div>
            </div>
            <div class="lb-score-col">${item.score.toLocaleString()} 分</div>
          </div>
        `;
      })
      .join('');
  },

  /* 結算分數滾動動畫 */
  animateScoreRollup(targetScore) {
    cancelAnimationFrame(this._scoreRaf);
    if (prefersReducedMotion() || targetScore <= 0) {
      this.els.reportScore.textContent = targetScore.toLocaleString();
      return;
    }
    const start = performance.now();
    const duration = 680;
    const step = (now) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      const val = Math.round(targetScore * eased);
      this.els.reportScore.textContent = val.toLocaleString();
      if (t < 0.96) {
        SFX.scoreTick(t);
      }
      if (t < 1) {
        this._scoreRaf = requestAnimationFrame(step);
      } else {
        this.els.reportScore.textContent = targetScore.toLocaleString();
      }
    };
    this._scoreRaf = requestAnimationFrame(step);
  },

  showGameOverReport(summary, isQa = false) {
    const maxStation = summary.maxStation || 1;
    const rank = getRankForScore(summary.score, maxStation);
    const nextRank = getNextRank(rank);
    const isNewRecord = checkAndUpdatePersonalBest(summary.score, isQa);
    const skinId = summary.skinId || APP.selectedSkin;

    let lbResult;
    if (isQa) {
      const existing = getDailyLeaderboard();
      const qaEntry = {
        id: 'qa_preview_entry',
        name: summary.playerName,
        skinId,
        score: summary.score,
        rankTitle: rank.title,
        rankCode: rank.code,
        timeStr: formatNowReadable(),
      };
      const merged = existing.concat([qaEntry]).sort((a, b) => b.score - a.score).slice(0, 5);
      const pos = merged.findIndex((x) => x.id === qaEntry.id);
      lbResult = { entries: merged, rankPosition: pos >= 0 ? pos + 1 : -1, entryId: qaEntry.id };
    } else {
      lbResult = saveDailyScore({
        name: summary.playerName,
        skinId,
        score: summary.score,
        rankTitle: rank.title,
        rankCode: rank.code,
      });
    }

    APP.lastReport = {
      ...summary,
      skinId,
      rank,
      rankPosition: lbResult.rankPosition,
    };

    this.els.reportQaBadge.classList.toggle('hidden', !isQa);
    this.els.reportDeathReason.textContent = summary.deathReason || '冒險結束！';
    this.els.reportPlayerName.textContent = summary.playerName;
    this.els.reportNewRecord.classList.toggle('hidden', !isNewRecord);

    // Score roll-up animation
    this.animateScoreRollup(summary.score);

    // Rank Stamp drop animation + Tier-specific Reveal Audio Stinger!
    const stampEl = this.els.reportRankStamp;
    stampEl.textContent = rank.code;
    stampEl.className = `rank-stamp ${rank.stampClass}`;
    if (!prefersReducedMotion()) {
      void stampEl.offsetWidth;
      stampEl.classList.add('stamp-drop');
    }
    setTimeout(() => SFX.rankReveal(rank.id, isNewRecord), prefersReducedMotion() ? 60 : 180);

    this.els.reportItems.textContent = String(summary.itemsCount);
    this.els.reportTime.textContent = String(summary.survivalSec);
    this.els.reportDistance.textContent = String(summary.distanceM);

    // Animated Rank Cow
    this.els.reportRankImg.src = rank.gifPath;
    this.els.reportRankImg.alt = rank.title;
    this.els.reportRankImg.onerror = () => {
      this.els.reportRankImg.onerror = null;
      this.els.reportRankImg.src = rank.pngPath;
    };
    this.els.reportRankTitle.textContent = `${rank.title}（${rank.code}）`;
    this.els.reportRankDesc.textContent = rank.desc;

    // Progress bar to next rank (accounts for both score & station milestone!)
    if (nextRank) {
      const diff = Math.max(0, nextRank.minScore - summary.score);
      const span = Math.max(1, nextRank.minScore - rank.minScore);
      const needsStation = nextRank.minStation && maxStation < nextRank.minStation;
      const targetStationObj = CONFIG.stations.find((s) => s.index === nextRank.minStation);
      const pct = needsStation && diff === 0
        ? 92
        : Math.max(4, Math.min(100, ((summary.score - rank.minScore) / span) * 100));

      if (needsStation && diff === 0 && targetStationObj) {
        this.els.reportNextRankText.textContent = `分數達標！前進「${targetStationObj.name}」即可晉升「${nextRank.title}」`;
      } else if (needsStation && targetStationObj) {
        this.els.reportNextRankText.textContent = `距「${nextRank.title}」還差 ${diff.toLocaleString()} 分（並抵達${targetStationObj.name}）`;
      } else {
        this.els.reportNextRankText.textContent = `距離下一段位「${nextRank.title}」還差 ${diff.toLocaleString()} 分`;
      }
      this.els.reportRankBar.style.width = `${pct.toFixed(1)}%`;
    } else {
      this.els.reportNextRankText.textContent = `已達最高榮譽段位「${rank.title}」！`;
      this.els.reportRankBar.style.width = '100%';
    }

    // Tiers breakdown table (reset cleanly to cow view on open)
    this.els.rankTiersPanel.classList.add('hidden');
    if (this.els.rankCowView) this.els.rankCowView.classList.remove('hidden');
    this.els.btnToggleTiers.textContent = '查看門檻';
    this.switchReportTab('loot');
    this.els.rankTiersPanel.innerHTML = CONFIG.ranks
      .map((r) => {
        const reqText = `${r.minScore.toLocaleString()} 分`;
        return `
          <div class="tier-row${r.id === rank.id ? ' active' : ''}">
            <span>${r.code} ${r.title}</span>
            <span>${reqText}</span>
          </div>
        `;
      })
      .join('');

    // Achievements (4 slots always visible; 鮮乳收藏家 300+ upgrades to 鮮乳大富翁 at 500+!)
    let unlockedCount = 0;
    this.els.reportAchGrid.innerHTML = CONFIG.achievements
      .map((ach) => {
        const val = ach.evaluate(summary);
        const unlocked = val >= ach.target;
        const isUpgraded = !!(ach.upgradeTarget && val >= ach.upgradeTarget);
        if (unlocked) unlockedCount++;
        const displayName = isUpgraded ? ach.upgradeName : ach.name;
        const displayCond = isUpgraded ? ach.upgradeConditionText : ach.conditionText;
        const lockSvg = unlocked
          ? ''
          : `<svg class="ach-lock-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 11V7a5 5 0 0110 0v4M6 11h12a2 2 0 012 2v7a2 2 0 01-2 2H6a2 2 0 01-2-2v-7a2 2 0 012-2z" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
        let progressLabel;
        if (isUpgraded) {
          progressLabel = `已晉升「${ach.upgradeName}」！(${val} ${ach.unit})`;
        } else if (unlocked && ach.upgradeTarget) {
          progressLabel = `已解鎖！${val} / ${ach.upgradeTarget} ${ach.unit} 晉升${ach.upgradeName}`;
        } else if (unlocked) {
          progressLabel = '已解鎖達成！';
        } else {
          progressLabel = `進度 ${Math.min(val, ach.target)} / ${ach.target} ${ach.unit}`;
        }
        return `
          <div class="ach-slot ${unlocked ? 'unlocked' : 'locked'}${isUpgraded ? ' upgraded' : ''}">
            <div class="ach-badge-icon">
              <img src="./assets/icons/icon_medal.png" alt="" />
              ${lockSvg}
            </div>
            <div class="ach-info">
              <div class="ach-name">${displayName}</div>
              <div class="ach-cond">${displayCond}</div>
              <div class="ach-prog">${progressLabel}</div>
            </div>
          </div>
        `;
      })
      .join('');
    this.els.reportAchSummary.textContent = `${unlockedCount}/${CONFIG.achievements.length}`;

    // Collected Loot
    const collectedEntries = Object.entries(summary.collectedMap || {})
      .filter(([, count]) => count > 0)
      .map(([id, count]) => ({
        product: CONFIG.products.find((p) => p.id === id),
        count,
      }))
      .filter((x) => x.product)
      .sort((a, b) => b.count - a.count);

    if (collectedEntries.length === 0) {
      this.els.reportLootGrid.innerHTML =
        '<div class="loot-empty">這局還沒收集到商品，下次看到閃亮鮮乳跟起司脆球別客氣，通通帶走！</div>';
    } else {
      this.els.reportLootGrid.innerHTML = '';
      collectedEntries.forEach(({ product, count }) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'loot-item-btn';
        btn.innerHTML = `
          <span class="loot-qty-badge">×${count}</span>
          <img src="${product.imgPath}" alt="${product.name}" />
          <span class="loot-item-name">${product.name}</span>
        `;
        btn.addEventListener('click', () => {
          SFX.click();
          this.openProductModal(product);
        });
        this.els.reportLootGrid.appendChild(btn);
      });
    }

    // Dynamic Story House Recommendation (most-collected OR character signature when <5 items!)
    this.renderStoryRecommendation(collectedEntries, summary.itemsCount, skinId);

    // Daily Top 5 Leaderboard
    this.els.reportZeroNotice.classList.toggle('hidden', summary.score > 0);
    this.renderLeaderboard(this.els.reportLbList, lbResult.entries, lbResult.entryId);

    this.els.screenTitle.classList.add('hidden');
    this.els.screenHud.classList.add('hidden');
    this.els.screenCountdown.classList.add('hidden');
    this.openModal('modal-gameover');
  },

  renderStoryRecommendation(collectedEntries, totalItems, skinId) {
    const ch = getCharacterById(skinId);
    this.els.storyRecAvatar.src = ch.avatarPath;
    this.els.storyRecAvatar.alt = ch.name;

    // Concise, warm in-venue copy (no external link exit)
    if (totalItems < CONFIG.scoring.fallbackRecThreshold || collectedEntries.length === 0) {
      const sigProd =
        CONFIG.products.find((p) => p.id === ch.signatureProductId) || CONFIG.products[0];
      this.els.storyRecTag.textContent = `${ch.name}私心推薦`;
      this.els.storyRecHeadline.textContent = `必嚐四方「${sigProd.name}」`;
      this.els.storyRecBody.textContent = `${sigProd.description} ${sigProd.tip}`;
      return;
    }

    const top = collectedEntries[0].product;
    const second = collectedEntries[1] ? collectedEntries[1].product : null;
    this.els.storyRecTag.textContent = `小乳滴推薦・${top.recTag}`;
    this.els.storyRecHeadline.textContent = top.recHeadline;

    let body = `${top.description}`;
    if (second) {
      body += ` 搭配你也很愛的「${second.name}」一起帶回家最對味！`;
    }
    this.els.storyRecBody.textContent = body;
  },

  openProductModal(product) {
    this.els.prodModalImg.src = product.imgPath;
    this.els.prodModalImg.alt = product.name;
    this.els.prodModalCat.textContent = product.category;
    this.els.prodModalName.textContent = product.name;
    this.els.prodModalPrice.textContent = product.priceText;
    this.els.prodModalDesc.textContent = product.description;
    this.els.prodModalTip.textContent = product.tip;
    this.openModal('modal-product');
  },

  buildShareCardUrl(report) {
    const base = CONFIG.links.shareCardBaseUrl || SHARE_CARD_BASE_URL;
    const sortedItems = Object.entries(report.collectedMap || {})
      .filter(([, count]) => count > 0)
      .sort((a, b) => b[1] - a[1]);
    // Keep top 4 items in URL so QR Code stays low-density & ultra-fast to scan on mobile cameras!
    const top4 = sortedItems.slice(0, 4);
    const itemPairs = top4.map(([id, count]) => `${id}:${count}`).join(',');
    const totalCount = report.itemsCount || sortedItems.reduce((sum, [, c]) => sum + c, 0);
    const quote =
      (CONFIG.shareQuotes && CONFIG.shareQuotes[report.rank.id]) ||
      '搶鮮動起來，收集四方濃醇香！';

    const nickVal = report.playerName || '鮮奶大隊長';
    const scoreVal = String(report.score || 0);
    const distVal = String(report.distanceM || 0);
    const rankVal = report.rank.code;
    const cntVal = totalCount > top4.reduce((sum, [, c]) => sum + c, 0) ? String(totalCount) : '';
    const skinVal = report.skinId === 'cow' ? 'cow' : '';
    const qVal = Math.random() < 0.5 ? '1' : '2';

    // Compact params: share.html automatically maps rank code -> title, EN subtitle, stage quote & sticker!
    const params = new URLSearchParams({
      nick: nickVal,
      score: scoreVal,
      dist: distVal,
      rank: rankVal,
      items: itemPairs,
    });
    if (cntVal) params.set('cnt', cntVal);
    if (skinVal) params.set('skin', skinVal);
    params.set('q', qVal);

    if (typeof window.makeShareSig === 'function') {
      const sig = window.makeShareSig({
        nick: nickVal,
        score: scoreVal,
        dist: distVal,
        rank: rankVal,
        items: itemPairs,
        cnt: cntVal,
        skin: skinVal,
        q: qVal,
      });
      params.set('sig', sig);
    }

    const sep = base.includes('?') ? '&' : '?';
    return { url: `${base}${sep}${params.toString()}`, quote };
  },

  openQrShareModal() {
    const r = APP.lastReport;
    if (!r) return;

    const { url, quote } = this.buildShareCardUrl(r);
    const ch = getCharacterById(r.skinId);
    this.els.qrPlayerNick.textContent = r.playerName;
    this.els.qrRankBadge.textContent = r.rank.code;
    this.els.qrRankBadge.className = `rank-stamp ${r.rank.stampClass} qr-rank-mini`;
    this.els.qrScoreVal.textContent = Number(r.score || 0).toLocaleString();
    this.els.qrRankTitle.textContent = r.rank.title;
    this.els.qrMetaLine.textContent = `跑動 ${r.distanceM}m • 收集 ${r.itemsCount} 件美味商品`;
    this.els.qrQuoteText.textContent = quote;
    if (this.els.qrQuoteMascot && ch) {
      this.els.qrQuoteMascot.src = ch.avatarPath;
      this.els.qrQuoteMascot.alt = ch.name;
    }

    if (window.MilkdropQR && this.els.qrCanvas) {
      window.MilkdropQR.drawToCanvas(this.els.qrCanvas, url, {
        size: 260,
        quietZone: 4,
        dark: '#000000',
        light: '#FFFFFF',
        ecLevel: 'L',
      });
    }
    this.openModal('modal-qr');
  },

  fallbackCopy(text, cb) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      cb();
    } catch (e) {
      this.showToast('請手動複製分享成績');
    }
    document.body.removeChild(ta);
  },
};

/* ============================================================================
   PHASER 3 主遊戲場景（動態首頁背景、阿拉滴上下拖曳、邪惡菌扣分、3-2-1 倒數）
   ============================================================================ */
class MilkdropGameScene extends Phaser.Scene {
  constructor() {
    super('MilkdropGameScene');
    this.state = 'title'; // 'title' | 'countdown' | 'playing' | 'paused' | 'dying' | 'gameover'
  }

  preload() {
    // Wire real preload progress into Brand Loader Bar
    this.load.on('progress', (val) => {
      const label =
        val < 0.45
          ? '正在準備牧場與故事館場景...'
          : val < 0.85
            ? '正在擺放四方鮮乳與起司脆球...'
            : '小乳滴正在換裝暖身中...';
      UI.updateLoaderProgress(val, label);
    });

    // 4 Station seamless backgrounds
    CONFIG.stations.forEach((st) => {
      this.load.image(st.bgKey, st.bgPath);
    });

    // Player sprites (including sleeping standby + cow-costume run/ride/glide sprites!)
    this.load.spritesheet('player_normal_run', './assets/sprites/player_normal_run.png', {
      frameWidth: 200,
      frameHeight: 200,
    });
    this.load.image('player_normal_idle', './assets/sprites/player_normal_idle.png');
    this.load.image('player_normal_sleep', './assets/sprites/player_normal_sleep.png');
    this.load.image('player_cow', './assets/sprites/player_cow.png?v=20261213f');
    this.load.spritesheet('player_cow_run', './assets/sprites/player_cow_run_sheet.png?v=20261216a', {
      frameWidth: 220,
      frameHeight: 240,
    });
    this.load.image('player_ride_cow', './assets/sprites/player_ride_cow.png');
    this.load.image('player_glide_cheese', './assets/sprites/player_glide_cheese.png');
    this.load.image('player_cow_ride_cow', './assets/sprites/player_cow_ride_cow.png?v=20261213f');
    this.load.image('player_cow_glide_cheese', './assets/sprites/player_cow_glide_cheese.png?v=20261213f');

    // Obstacles & Powerups
    this.load.image('obstacle_hay', './assets/sprites/obstacle_hay.png');
    this.load.image('germ_normal', './assets/sprites/germ_normal.png');
    this.load.image('germ_angry', './assets/sprites/germ_angry.png');
    this.load.image('germ_scared', './assets/sprites/germ_scared.png');
    this.load.image('powerup_yogurt', './assets/sprites/powerup_yogurt.png');
    this.load.image('powerup_gouda', './assets/sprites/powerup_gouda.png');
    this.load.image('powerup_cow', './assets/sprites/powerup_cow.png');

    // 18 Collectible products (skip yogurt_magnet which shares textureKey powerup_yogurt)
    CONFIG.products.forEach((p) => {
      if (p.textureKey === 'powerup_yogurt') return;
      this.load.image(p.textureKey, p.imgPath);
    });
  }

  create() {
    APP.scene = this;
    this.createProceduralTextures();

    if (this.textures.exists('player_normal_run') && this.textures.get('player_normal_run').frameTotal > 1) {
      if (!this.anims.exists('anim_milkdrop_run')) {
        this.anims.create({
          key: 'anim_milkdrop_run',
          frames: this.anims.generateFrameNumbers('player_normal_run', { start: 0, end: 9 }),
          frameRate: 16,
          repeat: -1,
        });
      }
    }
    if (this.textures.exists('player_cow_run') && this.textures.get('player_cow_run').frameTotal > 1) {
      if (!this.anims.exists('anim_cow_run')) {
        this.anims.create({
          key: 'anim_cow_run',
          frames: this.anims.generateFrameNumbers('player_cow_run', { start: 0, end: 7 }),
          frameRate: 15,
          repeat: -1,
        });
      }
    }

    // 1. Backdrop Layers (Sky + Dirt + TileSprites)
    this.skyRect = this.add.rectangle(0, 0, 100, 100, CONFIG.stations[0].skyColor).setOrigin(0, 0).setDepth(0);
    this.dirtRect = this.add.rectangle(0, 0, 100, 100, CONFIG.stations[0].dirtColor).setOrigin(0, 0).setDepth(1);
    this.dirtStripe = this.add.rectangle(0, 0, 100, 12, 0x9F6E3F, 0.45).setOrigin(0, 0).setDepth(2);

    this.bgCurrent = this.add.tileSprite(0, 0, 1280, 800, CONFIG.stations[0].bgKey).setOrigin(0, 0).setDepth(3);
    this.bgNext = this.add.tileSprite(0, 0, 1280, 800, CONFIG.stations[1].bgKey).setOrigin(0, 0).setDepth(4).setAlpha(0);

    // Near-Foreground 3rd Parallax Layer (fast-passing pasture fence & grass strip during run!)
    this.fgParallax = this.add
      .tileSprite(0, 620, 1280, 66, 'fx_fg_parallax')
      .setOrigin(0, 1)
      .setDepth(25)
      .setVisible(false);

    // 2. Ambient Living Pasture Layers (Parallax Clouds, Soft Sunbeams, Floating Dust, Swaying Foreground Grass)
    this.ambientClouds = [];
    this.ambientSunbeams = [];
    this.ambientDust = [];
    this.ambientGrass = [];
    this.createAmbientAtmosphere();

    // 3. Player Shadow, Protective Shield Ring, Magnet Aura, Diegetic FX, Speed Lines, Player Sprite
    this.playerShadow = this.add.ellipse(200, 600, 68, 16, 0x4A321F, 0.25).setDepth(18);
    this.magnetAuraOuter = this.add.circle(200, 540, 102, 0x62B6F5, 0.06).setDepth(18).setVisible(false);
    this.magnetAuraOuter.setStrokeStyle(2.5, 0x8ED4F6, 0.55);
    this.magnetAura = this.add.circle(200, 540, 74, 0x62B6F5, 0.14).setDepth(19).setVisible(false);
    this.magnetAura.setStrokeStyle(3, 0x62B6F5, 0.72);
    this.shieldRing = this.add.circle(200, 540, 64, 0xFFE680, 0.16).setDepth(19).setVisible(false);
    this.shieldRing.setStrokeStyle(3, 0xFFE680, 0.85);

    // Diegetic powerup radial timer arc, glide altitude guide & magnet pull trails
    this.powerupRingGfx = this.add.graphics().setDepth(22);

    // Cow Rush ×2 anime speed lines (pooled)
    this.speedLines = [];
    for (let i = 0; i < 8; i++) {
      const line = this.add.image(-300, 120 + i * 68, 'fx_speedline').setDepth(24).setVisible(false);
      this.speedLines.push({
        sprite: line,
        speed: 1350 + (i % 4) * 260,
        yRatio: 0.12 + (i / 8) * 0.76,
        alpha: 0.26 + (i % 3) * 0.12,
      });
    }

    this.player = this.add.sprite(200, 600, 'player_normal_idle').setOrigin(0.5, 1).setDepth(20);

    // Floating Zzz bubbles for Title sleeping standby screen
    this.sleepZzzList = [];
    const zLabels = ['z', 'Z', 'Z'];
    for (let i = 0; i < zLabels.length; i++) {
      const zt = this.add
        .text(200, 520, zLabels[i], {
          fontFamily: 'Fredoka, Noto Sans TC, sans-serif',
          fontSize: `${20 + i * 7}px`,
          fontStyle: 'bold',
          color: '#FFFDF5',
          stroke: '#52341D',
          strokeThickness: 5,
        })
        .setOrigin(0.5)
        .setDepth(24)
        .setVisible(false);
      this.sleepZzzList.push({ obj: zt, phase: i * (1 / 3) });
    }

    // Friendly Obstacle Telegraphing Badge (right-edge gentle warning before hay/tractor arrives)
    this.warnBadge = this.add.image(960, 560, 'fx_warn_badge').setDepth(29).setVisible(false);
    this.warnPulsePhase = 0;

    // 3 Orbiting Dizzy Stars for the 0.72s Comedy Collision Reaction
    this.dizzyStars = [];
    for (let i = 0; i < 3; i++) {
      const star = this.add.image(200, 480, 'fx_dizzy_star').setDepth(28).setVisible(false);
      this.dizzyStars.push({ sprite: star, offset: (i * Math.PI * 2) / 3 });
    }

    // Entity containers & GC-friendly FX pools
    this.items = [];
    this.obstacles = [];
    this.powerups = [];
    this.knockedList = [];
    this.particles = [];
    this.particlePool = [];
    this.rings = [];
    this.ringPool = [];
    this.afterimages = [];
    this.afterimagePool = [];
    this.flyItems = [];

    this.resetRunVariables();
    this.updateViewportLayout();
    this.scale.on('resize', () => this.updateViewportLayout());

    // Keep Phaser canvas buffer 1:1 with real mobile viewport (prevents aspect squash on URL-bar/orientation changes)
    const syncCanvasToShell = () => {
      const root = document.getElementById('phaser-root');
      if (!root || !this.scale) return;
      const rect = root.getBoundingClientRect();
      const rw = Math.max(320, Math.round(rect.width));
      const rh = Math.max(320, Math.round(rect.height));
      if (Math.abs(this.scale.width - rw) > 1 || Math.abs(this.scale.height - rh) > 1) {
        this.scale.resize(rw, rh);
      }
      this.updateViewportLayout();
    };
    this._onMobileViewportResize = () => {
      syncCanvasToShell();
      setTimeout(syncCanvasToShell, 160);
    };
    window.addEventListener('orientationchange', this._onMobileViewportResize, { passive: true });
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', this._onMobileViewportResize, { passive: true });
    }

    // Auto-pause when browser tab hides or robot screen sleeps (web-games lifecycle safety)
    this._onVisibilityChange = () => {
      if (document.hidden && this.state === 'playing') {
        this.togglePause(true);
      }
    };
    document.addEventListener('visibilitychange', this._onVisibilityChange);

    // Keyboard controls (Jump + Aladdin ↑/↓ altitude!)
    this.keyUp = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.UP);
    this.keyDown = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.DOWN);
    this.input.keyboard.on('keydown-SPACE', (ev) => {
      if (this.state === 'playing') {
        ev.preventDefault();
        this.requestJump();
      }
    });
    this.input.keyboard.on('keydown-UP', (ev) => {
      if (this.state === 'playing') {
        ev.preventDefault();
        if (this.powerupTimers.glide <= 0) {
          this.requestJump();
        }
      }
    });

    // Pointer / Touch controls hardened for Kebbi 1024x600 touchscreen:
    // - Anti-bounce debounce (55ms) stops accidental double-jump drain from capacitive jitter
    // - Single-pointer lock on Aladdin Glide prevents multi-touch fighting
    // - pointerupoutside / pointercancel cleanup guarantees zero stuck drag state
    this.isDraggingGlide = false;
    this.activeGlidePointerId = null;
    this.lastJumpTouchMs = 0;

    const isCanvasTouch = (pointer) => {
      const target = pointer && pointer.event ? pointer.event.target : null;
      if (!target) return true;
      if (target.tagName !== 'CANVAS') return false;
      if (target.closest && target.closest('button, a, input, .modal-backdrop, .hud-right')) return false;
      return true;
    };

    const releaseGlidePointer = (pointer) => {
      if (this.activeGlidePointerId === null || !pointer || pointer.id === this.activeGlidePointerId) {
        this.isDraggingGlide = false;
        this.activeGlidePointerId = null;
      }
    };

    this.input.on('pointerdown', (pointer) => {
      SFX.unlockFromGesture();
      if (this.state !== 'playing') return;
      if (!isCanvasTouch(pointer)) return;

      const worldPt = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
      if (this.powerupTimers.glide > 0) {
        if (this.activeGlidePointerId === null) {
          this.activeGlidePointerId = pointer.id;
          this.isDraggingGlide = true;
          this.setGlideTargetFromPointer(pointer);
          this.spawnRing(worldPt.x, worldPt.y, 0xFFE07D, 0.18, 0.72, 0.22, 0.45);
        }
      } else {
        const now = performance.now();
        if (now - this.lastJumpTouchMs < 55) return;
        this.lastJumpTouchMs = now;
        this.requestJump();
        this.spawnRing(worldPt.x, worldPt.y, 0xFFFDF5, 0.16, 0.65, 0.22, 0.42);
      }
    });
    this.input.on('pointermove', (pointer) => {
      if (this.state !== 'playing') return;
      if (
        this.powerupTimers.glide > 0 &&
        this.isDraggingGlide &&
        (this.activeGlidePointerId === null || pointer.id === this.activeGlidePointerId)
      ) {
        this.setGlideTargetFromPointer(pointer);
      }
    });
    this.input.on('pointerup', releaseGlidePointer);
    this.input.on('pointerupoutside', releaseGlidePointer);
    this.input.on('gameout', () => {
      this.isDraggingGlide = false;
      this.activeGlidePointerId = null;
    });

    // Apply initial character skin
    this.applyPlayerSkin(APP.selectedSkin);

    // Hide brand loader now that all assets are ready!
    UI.hideLoader();

    // Check QA query param (?qa=gameover)
    const params = new URLSearchParams(window.location.search);
    if (params.get('qa') === 'gameover') {
      this.state = 'gameover';
      this.setStationBackdropImmediate(0);
      this.updateViewportLayout();
      UI.showGameOverReport({ ...CONFIG.qaSample }, true);
    } else {
      this.enterTitleMode();
    }
  }

  /* --------------------------------------------------------------------------
     首頁動態牧場氛圍（視差雲層、陽光光斑、漂浮塵埃、前景搖曳草叢）
     -------------------------------------------------------------------------- */
  createAmbientAtmosphere() {
    // 1. Soft diagonal sunbeams
    for (let i = 0; i < 3; i++) {
      const beam = this.add
        .rectangle(260 + i * 380, -40, 120, 760, 0xFFF9D8, 0.14)
        .setOrigin(0.5, 0)
        .setAngle(-18)
        .setDepth(5);
      this.ambientSunbeams.push({ obj: beam, baseAlpha: 0.11 + i * 0.03, phase: i * 1.9 });
    }

    // 2. Parallax drifting clouds
    for (let i = 0; i < 5; i++) {
      const cl = this.add.image(120 + i * 290, 90 + (i % 3) * 52, 'fx_cloud').setDepth(6);
      const sc = 0.58 + (i % 3) * 0.22;
      cl.setScale(sc).setAlpha(0.76 - (i % 2) * 0.12);
      this.ambientClouds.push({ obj: cl, speed: 12 + (i % 3) * 8, baseY: cl.y, yRatio: 0.12 + (i % 3) * 0.08 });
    }

    // 3. Floating golden dust motes
    for (let i = 0; i < 16; i++) {
      const dot = this.add.image(Math.random() * 1400, Math.random() * 620, 'fx_dust').setDepth(8);
      const sc = 0.35 + Math.random() * 0.6;
      dot.setScale(sc).setAlpha(0.25 + Math.random() * 0.45);
      this.ambientDust.push({
        obj: dot,
        vx: 8 + Math.random() * 16,
        vy: -5 - Math.random() * 10,
        phase: Math.random() * Math.PI * 2,
      });
    }

    // 4. Swaying foreground grass tufts near the bottom edge (behind sleeping Milkdrop!)
    for (let i = 0; i < 14; i++) {
      const g = this.add.image(i * 118 + 30, 660, 'fx_grass').setOrigin(0.5, 1).setDepth(17);
      const sc = 0.65 + (i % 3) * 0.18;
      g.setScale(sc);
      this.ambientGrass.push({ obj: g, phase: i * 0.75, baseScale: sc, xSlot: i / 14 });
    }
  }

  updateAmbientAtmosphere(dt) {
    const reduced = prefersReducedMotion();
    const isTitle = this.state === 'title';

    // Show rich foreground grass & sunbeams prominently on Title (subtle during gameplay)
    this.ambientSunbeams.forEach((b) => {
      b.obj.setVisible(isTitle && !reduced);
      if (isTitle && !reduced) {
        b.phase += dt * 0.85;
        b.obj.setAlpha(b.baseAlpha + Math.sin(b.phase) * 0.045);
      }
    });

    this.ambientClouds.forEach((c) => {
      c.obj.setVisible(this.currentStationIndex !== 1); // Hide sky clouds indoors in factory Stage 2
      if (!reduced) {
        const extra = this.state === 'playing' ? this.scrollSpeed * 0.08 : 0;
        c.obj.x -= (c.speed + extra) * dt;
        if (c.obj.x < -160) c.obj.x = this.worldW + 160;
      }
    });

    this.ambientDust.forEach((d) => {
      d.obj.setVisible(!reduced);
      if (!reduced) {
        d.phase += dt * 1.8;
        d.obj.x += d.vx * dt;
        d.obj.y += (d.vy + Math.sin(d.phase) * 8) * dt;
        if (d.obj.x > this.worldW + 40) d.obj.x = -30;
        if (d.obj.y < this.bgTop - 20) d.obj.y = this.groundY - 20;
      }
    });

    this.ambientGrass.forEach((g) => {
      g.obj.setVisible(isTitle);
      if (isTitle) {
        g.obj.y = this.groundY + 26;
        if (!reduced) {
          g.phase += dt * 2.4;
          g.obj.setAngle(Math.sin(g.phase) * 6.5);
        } else {
          g.obj.setAngle(0);
        }
      }
    });
  }

  /* --------------------------------------------------------------------------
     程式化貼圖（曳引機、柔光、雲朵、草叢、塵埃、防呆備援）
     -------------------------------------------------------------------------- */
  createProceduralTextures() {
    // 1. Soft creamy-white radial halo for all collectible products
    if (!this.textures.exists('fx_halo')) {
      const c = this.textures.createCanvas('fx_halo', 140, 140);
      const ctx = c.getContext();
      const grad = ctx.createRadialGradient(70, 70, 14, 70, 70, 68);
      grad.addColorStop(0, 'rgba(255, 255, 245, 0.94)');
      grad.addColorStop(0.52, 'rgba(255, 249, 224, 0.58)');
      grad.addColorStop(1, 'rgba(255, 249, 224, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 140, 140);
      c.refresh();
    }

    // 2. Sparkle particle
    if (!this.textures.exists('fx_spark')) {
      const c = this.textures.createCanvas('fx_spark', 28, 28);
      const ctx = c.getContext();
      ctx.fillStyle = '#FFFDF5';
      ctx.beginPath();
      ctx.moveTo(14, 2);
      ctx.quadraticCurveTo(15, 13, 26, 14);
      ctx.quadraticCurveTo(15, 15, 14, 26);
      ctx.quadraticCurveTo(13, 15, 2, 14);
      ctx.quadraticCurveTo(13, 13, 14, 2);
      ctx.fill();
      c.refresh();
    }

    // 2c. Crisp shockwave ring (for double-jump air ring, touch ripple, impacts)
    if (!this.textures.exists('fx_ring')) {
      const c = this.textures.createCanvas('fx_ring', 128, 128);
      const ctx = c.getContext();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.95)';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.arc(64, 64, 52, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.lineWidth = 13;
      ctx.beginPath();
      ctx.arc(64, 64, 52, 0, Math.PI * 2);
      ctx.stroke();
      c.refresh();
    }

    // 2d. Tapered anime speed streak (for high-speed & Cow Rush ×2 tension)
    if (!this.textures.exists('fx_speedline')) {
      const c = this.textures.createCanvas('fx_speedline', 180, 10);
      const ctx = c.getContext();
      const grad = ctx.createLinearGradient(0, 5, 180, 5);
      grad.addColorStop(0, 'rgba(255, 250, 220, 0)');
      grad.addColorStop(0.45, 'rgba(255, 245, 200, 0.92)');
      grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(90, 5, 88, 3.2, 0, 0, Math.PI * 2);
      ctx.fill();
      c.refresh();
    }

    // 2e. Soft pasture ground dust puff (for running heels & landing dust)
    if (!this.textures.exists('fx_dust_puff')) {
      const c = this.textures.createCanvas('fx_dust_puff', 34, 24);
      const ctx = c.getContext();
      ctx.fillStyle = 'rgba(255, 246, 222, 0.88)';
      ctx.beginPath();
      ctx.arc(11, 14, 7, 0, Math.PI * 2);
      ctx.arc(18, 11, 8.5, 0, Math.PI * 2);
      ctx.arc(24, 15, 6, 0, Math.PI * 2);
      ctx.fill();
      c.refresh();
    }

    // 2f. Near-foreground 3rd parallax layer (storybook grass tufts + subtle wooden fence silhouette)
    if (!this.textures.exists('fx_fg_parallax')) {
      const c = this.textures.createCanvas('fx_fg_parallax', 360, 66);
      const ctx = c.getContext();
      // Subtle low wooden pasture rail along bottom edge
      ctx.fillStyle = 'rgba(130, 88, 46, 0.42)';
      ctx.fillRect(0, 44, 360, 6);
      for (let x = 22; x < 360; x += 120) {
        ctx.fillStyle = 'rgba(122, 78, 38, 0.54)';
        ctx.beginPath();
        ctx.roundRect(x, 30, 12, 36, 4);
        ctx.fill();
      }
      // Lush foreground grass clusters at varied heights
      const tufts = [
        [36, 0.9], [92, 0.72], [164, 1.0], [228, 0.78], [302, 0.92],
      ];
      tufts.forEach(([tx, sc]) => {
        ctx.save();
        ctx.translate(tx, 66);
        ctx.scale(sc, sc);
        ctx.fillStyle = 'rgba(72, 156, 64, 0.78)';
        ctx.beginPath();
        ctx.moveTo(-16, 0);
        ctx.quadraticCurveTo(-22, -22, -26, -34);
        ctx.quadraticCurveTo(-10, -20, -4, 0);
        ctx.fill();
        ctx.fillStyle = 'rgba(94, 182, 80, 0.84)';
        ctx.beginPath();
        ctx.moveTo(-6, 0);
        ctx.quadraticCurveTo(-2, -28, 2, -42);
        ctx.quadraticCurveTo(10, -24, 8, 0);
        ctx.fill();
        ctx.fillStyle = 'rgba(64, 142, 58, 0.78)';
        ctx.beginPath();
        ctx.moveTo(4, 0);
        ctx.quadraticCurveTo(14, -22, 24, -30);
        ctx.quadraticCurveTo(16, -12, 16, 0);
        ctx.fill();
        ctx.restore();
      });
      c.refresh();
    }

    // 2g. Gentle parent-child obstacle warning badge (warm cream + caramel border + friendly '!')
    if (!this.textures.exists('fx_warn_badge')) {
      const c = this.textures.createCanvas('fx_warn_badge', 68, 68);
      const ctx = c.getContext();
      // Soft cream halo
      ctx.fillStyle = 'rgba(255, 224, 125, 0.45)';
      ctx.beginPath();
      ctx.arc(34, 34, 31, 0, Math.PI * 2);
      ctx.fill();
      // Warm cream badge
      ctx.fillStyle = '#FFFDF5';
      ctx.strokeStyle = '#EE8324';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.arc(34, 34, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Cocoa '!' mark
      ctx.fillStyle = '#C4590C';
      ctx.beginPath();
      ctx.roundRect(30.5, 20, 7, 17, 3.5);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(34, 44, 4, 0, Math.PI * 2);
      ctx.fill();
      c.refresh();
    }

    // 2j. Cute golden dizzy star for comedy collision reaction
    if (!this.textures.exists('fx_dizzy_star')) {
      const c = this.textures.createCanvas('fx_dizzy_star', 32, 32);
      const ctx = c.getContext();
      ctx.fillStyle = '#FFE066';
      ctx.strokeStyle = '#52341D';
      ctx.lineWidth = 2.4;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const rad = i % 2 === 0 ? 13 : 6;
        const ang = (i * Math.PI) / 5 - Math.PI / 2;
        const px = 16 + Math.cos(ang) * rad;
        const py = 16 + Math.sin(ang) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      c.refresh();
    }

    // 3. Soft storybook cloud
    if (!this.textures.exists('fx_cloud')) {
      const c = this.textures.createCanvas('fx_cloud', 180, 74);
      const ctx = c.getContext();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
      ctx.beginPath();
      ctx.arc(46, 46, 22, 0, Math.PI * 2);
      ctx.arc(78, 34, 28, 0, Math.PI * 2);
      ctx.arc(114, 38, 24, 0, Math.PI * 2);
      ctx.arc(138, 48, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(44, 44, 96, 22);
      c.refresh();
    }

    // 4. Warm golden dust mote
    if (!this.textures.exists('fx_dust')) {
      const c = this.textures.createCanvas('fx_dust', 20, 20);
      const ctx = c.getContext();
      const g = ctx.createRadialGradient(10, 10, 1, 10, 10, 9);
      g.addColorStop(0, 'rgba(255, 250, 210, 0.95)');
      g.addColorStop(1, 'rgba(255, 250, 210, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 20, 20);
      c.refresh();
    }

    // 5. Swaying foreground grass tuft
    if (!this.textures.exists('fx_grass')) {
      const c = this.textures.createCanvas('fx_grass', 76, 56);
      const ctx = c.getContext();
      ctx.strokeStyle = '#3B6F2C';
      ctx.lineWidth = 3;
      ctx.lineJoin = 'round';
      const drawBlade = (x0, cx, cy, tx, ty, fill) => {
        ctx.fillStyle = fill;
        ctx.beginPath();
        ctx.moveTo(x0 - 6, 54);
        ctx.quadraticCurveTo(cx, cy, tx, ty);
        ctx.quadraticCurveTo(cx + 8, cy + 6, x0 + 6, 54);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      };
      drawBlade(26, 14, 30, 10, 14, '#59B04C');
      drawBlade(50, 62, 28, 66, 12, '#4E9E43');
      drawBlade(38, 36, 22, 38, 6, '#71C760');
      c.refresh();
    }

    // 6. Storybook vector Tractor (曳引機)
    if (!this.textures.exists('obstacle_tractor')) {
      const c = this.textures.createCanvas('obstacle_tractor', 240, 176);
      const ctx = c.getContext();
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      const ink = '#4A321F';

      ctx.fillStyle = '#7D8790';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.roundRect(48, 30, 14, 46, 6);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.beginPath();
      ctx.arc(54, 18, 10, 0, Math.PI * 2);
      ctx.arc(66, 14, 8, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FFF4D2';
      ctx.beginPath();
      ctx.roundRect(122, 26, 86, 64, 14);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#BEE7FA';
      ctx.beginPath();
      ctx.roundRect(134, 38, 60, 38, 8);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#E55A4A';
      ctx.beginPath();
      ctx.roundRect(114, 18, 102, 16, 8);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#EE6A4B';
      ctx.beginPath();
      ctx.roundRect(22, 68, 114, 54, 16);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#FFD966';
      ctx.fillRect(28, 92, 96, 12);

      ctx.strokeStyle = ink;
      ctx.lineWidth = 4;
      for (let gy = 78; gy <= 108; gy += 10) {
        ctx.beginPath();
        ctx.moveTo(28, gy);
        ctx.lineTo(42, gy);
        ctx.stroke();
      }

      ctx.fillStyle = '#FFF6B8';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(24, 86, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#D94B38';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(166, 124, 50, Math.PI * 1.05, Math.PI * 1.95);
      ctx.stroke();

      ctx.fillStyle = '#5E4B3C';
      ctx.beginPath();
      ctx.roundRect(38, 116, 142, 18, 6);
      ctx.fill();
      ctx.stroke();

      this.drawWheel(ctx, 56, 142, 29, 14, ink);
      this.drawWheel(ctx, 166, 126, 45, 22, ink);
      c.refresh();
    }

    // 7. Fallbacks for safety
    const ensureFallbackCircle = (key, fill, label) => {
      if (this.textures.exists(key)) return;
      const c = this.textures.createCanvas(key, 120, 120);
      const ctx = c.getContext();
      ctx.fillStyle = fill;
      ctx.strokeStyle = '#4A321F';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(60, 60, 48, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#4A321F';
      ctx.font = 'bold 20px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, 60, 60);
      c.refresh();
    };

    ensureFallbackCircle('player_normal_idle', '#FFF5CC', '乳滴');
    ensureFallbackCircle('player_normal_sleep', '#FFF5CC', '睡覺');
    ensureFallbackCircle('player_cow', '#FFFFFF', '牛裝');
    ensureFallbackCircle('player_cow_run', '#FFFFFF', '牛跑');
    ensureFallbackCircle('player_ride_cow', '#FFE08A', '騎牛');
    ensureFallbackCircle('player_glide_cheese', '#FFD257', '阿拉滴');
    ensureFallbackCircle('player_cow_ride_cow', '#FFE08A', '牛騎牛');
    ensureFallbackCircle('player_cow_glide_cheese', '#FFD257', '牛飛行');
    ensureFallbackCircle('germ_normal', '#9B65D8', '邪惡菌');
    ensureFallbackCircle('germ_angry', '#834AC4', '邪惡菌');
    ensureFallbackCircle('germ_scared', '#B589E8', '驚恐');
    ensureFallbackCircle('obstacle_hay', '#E7B44A', '牧草');
    ensureFallbackCircle('powerup_yogurt', '#69B4F2', '優等生');
    ensureFallbackCircle('powerup_gouda', '#F2B830', '起司');
    ensureFallbackCircle('powerup_cow', '#FFFFFF', '乳牛');
    CONFIG.products.forEach((p) => ensureFallbackCircle(p.textureKey, '#FFF8E0', p.name.slice(0, 2)));
  }

  drawWheel(ctx, cx, cy, rOuter, rInner, ink) {
    ctx.fillStyle = '#3B3430';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(cx, cy, rOuter, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FFD257';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, rInner, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#4A321F';
    ctx.beginPath();
    ctx.arc(cx, cy, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  /* --------------------------------------------------------------------------
     響應式無黑邊滿版佈局（1024×600 凱比機台與手機直／橫屏皆保持正確比例不壓縮）
     -------------------------------------------------------------------------- */
  updateViewportLayout() {
    const viewW = Math.max(320, this.scale.width);
    const viewH = Math.max(320, this.scale.height);
    const isPortrait = viewH > viewW;

    // Portrait phones get a wider horizontal sightline (~760 world px) so gameplay never feels squished!
    const zoom = isPortrait
      ? Math.min(viewW / 760, viewH / 980)
      : Math.min(viewH / 720, viewW / 900);
    this.baseCameraZoom = zoom;

    const cam = this.cameras.main;
    cam.setZoom(zoom);
    const worldW = viewW / zoom;
    const worldH = viewH / zoom;
    cam.centerOn(worldW / 2, worldH / 2);

    this.worldW = worldW;
    this.worldH = worldH;

    const bgDisplayH = isPortrait ? Math.min(worldH * 0.66, 860) : worldH;
    const bgTop = isPortrait ? (worldH - bgDisplayH) * 0.44 : 0;
    const bgTileScale = bgDisplayH / 800;

    this.bgTop = bgTop;
    this.bgDisplayH = bgDisplayH;
    this.groundY = bgTop + bgDisplayH * 0.94;
    this.playerX = isPortrait ? worldW * 0.22 : Math.min(260, worldW * 0.20);
    // Grounded pasture position on bottom-left lawn, harmoniously framing the centered bottom dock
    this.titlePlayerX = isPortrait ? worldW * 0.22 : worldW * 0.125;
    this.titleSleepY = this.groundY - 8;

    this.skyRect.setPosition(0, 0).setSize(worldW, bgTop + bgDisplayH * 0.65);
    this.dirtRect
      .setPosition(0, bgTop + bgDisplayH * 0.86)
      .setSize(worldW, Math.max(40, worldH - (bgTop + bgDisplayH * 0.86)));
    this.dirtStripe.setPosition(0, this.groundY - 4).setSize(worldW, 10);

    [this.bgCurrent, this.bgNext].forEach((bg) => {
      bg.setPosition(0, bgTop);
      bg.setSize(worldW, bgDisplayH);
      bg.setTileScale(bgTileScale, bgTileScale);
    });

    if (this.fgParallax) {
      this.fgParallax.setPosition(0, worldH + 4);
      this.fgParallax.setSize(worldW, 66);
    }

    // Reposition ambient clouds & grass proportionally
    this.ambientClouds.forEach((c) => {
      c.obj.y = bgTop + bgDisplayH * c.yRatio;
    });
    this.ambientGrass.forEach((g) => {
      g.obj.x = g.xSlot * worldW + 24;
      g.obj.y = this.groundY + 26;
    });

    if (this.state === 'title' && !this.titleEntranceActive) {
      this.player.x = this.titlePlayerX;
      this.player.y = this.titleSleepY;
      this.playerShadow.setPosition(this.player.x, this.titleSleepY - 6);
    } else if (this.player && this.state !== 'title') {
      this.player.x = this.playerX;
      if (this.isGrounded) this.player.y = this.groundY;
      this.playerShadow.setPosition(this.player.x, this.groundY - 3);
    }
  }

  /* --------------------------------------------------------------------------
     角色外觀與動畫切換（含新牛牛裝跑步精靈）
     -------------------------------------------------------------------------- */
  applyPlayerSkin(skinId) {
    this.skinId = skinId || 'normal';
    this.updatePlayerVisualState(true);
  }

  hopPlayerCelebration() {
    if (this.state !== 'title' || this.titleEntranceActive || prefersReducedMotion()) return;
    // Gentle cozy wiggle while sleeping on title standby
    this.tweens.killTweensOf(this.player);
    this.tweens.add({
      targets: this.player,
      scaleX: this.player.baseScaleX * 1.07,
      scaleY: this.player.baseScaleY * 0.94,
      duration: 150,
      yoyo: true,
      ease: 'Sine.easeInOut',
    });
  }

  updatePlayerVisualState(force = false) {
    // Title standby screen: cozy sleeping Milkdrop grounded naturally on the left lawn!
    if (this.state === 'title') {
      const stateKey = 'title_sleep';
      if (!force && this.currentVisualMode === stateKey) return;
      this.currentVisualMode = stateKey;
      this.player.anims.stop();
      this.player.setAngle(0);
      this.player.setTexture(
        this.textures.exists('player_normal_sleep') ? 'player_normal_sleep' : 'player_normal_idle'
      );
      this.scaleSpriteToHeight(this.player, 134);
      return;
    }

    const mode = this.getVisualMode();
    const isRunning = this.state === 'playing' || this.titleEntranceActive;
    const stateKey = `${this.skinId}_${mode}_${isRunning ? 'run' : 'idle'}`;
    if (!force && this.currentVisualMode === stateKey) return;
    this.currentVisualMode = stateKey;

    this.player.anims.stop();
    this.player.setAngle(0);

    if (mode === 'cowRush') {
      const rideKey =
        this.skinId === 'cow' && this.textures.exists('player_cow_ride_cow')
          ? 'player_cow_ride_cow'
          : 'player_ride_cow';
      this.player.setTexture(rideKey);
      this.scaleSpriteToHeight(this.player, 144);
    } else if (mode === 'glide') {
      const glideKey =
        this.skinId === 'cow' && this.textures.exists('player_cow_glide_cheese')
          ? 'player_cow_glide_cheese'
          : 'player_glide_cheese';
      this.player.setTexture(glideKey);
      this.scaleSpriteToHeight(this.player, 138);
    } else if (this.skinId === 'cow') {
      if (isRunning && this.anims.exists('anim_cow_run')) {
        this.player.setTexture('player_cow_run', 0);
        this.scaleSpriteToHeight(this.player, 128);
        this.player.play('anim_cow_run');
      } else if (isRunning && this.textures.exists('player_cow_run')) {
        this.player.setTexture('player_cow_run');
        this.scaleSpriteToHeight(this.player, 124);
      } else {
        this.player.setTexture('player_cow');
        this.scaleSpriteToHeight(this.player, 114);
      }
    } else {
      if (isRunning && this.anims.exists('anim_milkdrop_run')) {
        this.player.setTexture('player_normal_run', 0);
        this.scaleSpriteToHeight(this.player, 116);
        this.player.play('anim_milkdrop_run');
      } else {
        this.player.setTexture('player_normal_idle');
        this.scaleSpriteToHeight(this.player, 112);
      }
    }
  }

  getVisualMode() {
    if (this.powerupTimers && this.powerupTimers.cowRush > 0) return 'cowRush';
    if (this.powerupTimers && this.powerupTimers.glide > 0) return 'glide';
    return this.skinId === 'cow' ? 'cow' : 'normal';
  }

  scaleSpriteToHeight(sprite, targetH) {
    const texH = sprite.height || 100;
    const s = targetH / texH;
    sprite.setScale(s);
    sprite.baseScaleX = s;
    sprite.baseScaleY = s;
  }

  /* --------------------------------------------------------------------------
     狀態切換：首頁跑進場 / 3-2-1-GO 倒數 / 遊戲 / 暫停 / 0.4s 慢動作死亡
     -------------------------------------------------------------------------- */
  resetRunVariables() {
    this.score = 0;
    this.distancePx = 0;
    this.distanceM = 0;
    this.elapsedSec = 0;
    this.itemsCount = 0;
    this.collectedMap = {};
    this.cowKnockCount = 0;
    this.currentStationIndex = 0;
    this.maxStationReached = 1;

    this.comboCount = 0;
    this.maxCombo = 0;
    this.comboTimerSec = 0;

    this.scrollSpeed = CONFIG.speed.initial;
    this.vy = 0;
    this.isGrounded = true;
    this.jumpsUsed = 0;
    this.coyoteTimerMs = 0;
    this.jumpBufferTimerMs = 0;
    this.idlePhase = 0;
    this.titleEntranceActive = false;

    this.powerupTimers = { magnet: 0, glide: 0, cowRush: 0 };
    this.postGlideShieldSec = 0;
    this.germInvulnSec = 0;
    this.germFlashTimer = 0;
    this.hitStopTimer = 0;
    this.warningBeepCooldown = 0;
    this.glideTargetY = 380;
    this.isDraggingGlide = false;
    this.activeGlidePointerId = null;
    this.hasShownGermHint = false;

    this.nextProductMs = 1500;
    this.nextObstacleMs = CONFIG.spawning.safeStartGraceMs;
    this.nextPowerupMs = Phaser.Math.Between(8000, 11500);
    this.nextGlideWaveMs = 300;
    this.glideWavePhase = 0;
    this.hudSyncTimer = 0;
    this.trailCooldown = 0;
    this.runDustCooldown = 0;
    this.afterimageCooldown = 0;
    this.cameraTrauma = 0;
    this.cameraShakeTime = 0;
    this.deathHitStopTimer = 0;
    this.deathSlowTimer = 0;
    this.deathElapsed = 0;
    this.pendingDeathReason = '';
    this.activeCameraZoomMul = 1;
  }

  clearDynamicEntities() {
    const destroyAll = (arr) => {
      arr.forEach((o) => {
        if (o.halo) o.halo.destroy();
        if (o.shadow) o.shadow.destroy();
        if (o.sprite) o.sprite.destroy();
      });
      arr.length = 0;
    };
    destroyAll(this.items);
    destroyAll(this.obstacles);
    destroyAll(this.powerups);
    destroyAll(this.knockedList);

    // Return active pooled particles, rings & afterimages cleanly
    this.particles.forEach((p) => {
      if (p.sprite) {
        p.sprite.setVisible(false);
        this.particlePool.push(p.sprite);
      }
    });
    this.particles.length = 0;

    if (this.rings) {
      this.rings.forEach((r) => {
        if (r.sprite) {
          r.sprite.setVisible(false);
          this.ringPool.push(r.sprite);
        }
      });
      this.rings.length = 0;
    }

    if (this.afterimages) {
      this.afterimages.forEach((a) => {
        if (a.sprite) {
          a.sprite.setVisible(false);
          this.afterimagePool.push(a.sprite);
        }
      });
      this.afterimages.length = 0;
    }

    if (this.flyItems) {
      this.flyItems.forEach((f) => f.sprite && f.sprite.destroy());
      this.flyItems.length = 0;
    }

    if (this.dizzyStars) this.dizzyStars.forEach((d) => d.sprite.setVisible(false));
    if (this.warnBadge) this.warnBadge.setVisible(false);
    if (this.fgParallax) this.fgParallax.setVisible(false);
    if (this.powerupRingGfx) this.powerupRingGfx.clear();
    if (this.magnetAuraOuter) this.magnetAuraOuter.setVisible(false);
    if (this.speedLines) this.speedLines.forEach((l) => l.sprite.setVisible(false));
    UI.clearScreenFx();
  }

  enterTitleMode() {
    this.state = 'title';
    this.clearDynamicEntities();
    this.resetRunVariables();
    this.setStationBackdropImmediate(0);
    this.magnetAura.setVisible(false);
    this.magnetAuraOuter.setVisible(false);
    this.shieldRing.setVisible(false);
    this.player.clearTint();
    this.player.setAlpha(1);
    this.cameras.main.setZoom(this.baseCameraZoom || 1);
    this.updateViewportLayout();
    UI.showTitleScreen();
    this.playTitleEntrance();
  }

  /* 首頁待機畫面：主角移至正中央 Hero 舞台（Phaser 畫布隱藏左下角重複角色，專注呈現清爽動態牧場背景） */
  playTitleEntrance() {
    this.tweens.killTweensOf(this.player);
    this.titleEntranceActive = false;
    this.player.setVisible(false);
    this.playerShadow.setVisible(false);
    if (this.sleepZzzList) {
      this.sleepZzzList.forEach((z) => z.obj.setVisible(false));
    }
  }

  returnToTitle() {
    this.cancelCountdownTimers();
    this.enterTitleMode();
  }

  cancelCountdownTimers() {
    if (this._countdownEvents) {
      this._countdownEvents.forEach((ev) => ev && ev.remove(false));
      this._countdownEvents = [];
    }
    UI.hideCountdown();
  }

  /* 3-2-1-GO 開場倒數與起跑鏡頭 */
  startCountdownAndRun() {
    this.cancelCountdownTimers();
    this.clearDynamicEntities();
    this.resetRunVariables();
    this.state = 'countdown';

    this.setStationBackdropImmediate(0);
    this.updateViewportLayout();
    this.player.setVisible(true);
    this.playerShadow.setVisible(true);
    this.player.setPosition(this.playerX, this.groundY);
    this.player.clearTint();
    this.player.setAlpha(1);
    this.magnetAura.setVisible(false);
    this.magnetAuraOuter.setVisible(false);
    this.shieldRing.setVisible(false);
    if (this.sleepZzzList) this.sleepZzzList.forEach((z) => z.obj.setVisible(false));
    this.updatePlayerVisualState(true);

    UI.showHud();
    UI.hideCombo();
    this.syncHudNow();

    // Gentle start camera zoom-in -> ease back on GO
    const cam = this.cameras.main;
    if (!prefersReducedMotion()) {
      cam.setZoom(this.baseCameraZoom * 1.07);
      this.tweens.add({
        targets: cam,
        zoom: this.baseCameraZoom,
        duration: 1850,
        ease: 'Sine.easeOut',
      });
    }

    const stageLabel = CONFIG.stations[0].label;
    this._countdownEvents = [];

    const steps = [
      { delay: 0, text: '3', sub: '搶鮮暖身，準備起跑！', go: false },
      { delay: 560, text: '2', sub: '收集商品才有分數喔！', go: false },
      { delay: 1120, text: '1', sub: '小心稻草堆與曳引機！', go: false },
      { delay: 1680, text: 'GO!', sub: '衝呀！收集四方濃醇香！', go: true },
    ];

    steps.forEach((s) => {
      const ev = this.time.delayedCall(s.delay, () => {
        if (this.state !== 'countdown') return;
        UI.showCountdownStep(s.text, s.sub, stageLabel, s.go);
        SFX.countdownTick(s.go);
        if (s.go) {
          this.beginActiveRun();
        }
      });
      this._countdownEvents.push(ev);
    });

    const hideEv = this.time.delayedCall(2220, () => {
      UI.hideCountdown();
    });
    this._countdownEvents.push(hideEv);
  }

  beginActiveRun() {
    this.state = 'playing';
    this.updatePlayerVisualState(true);
    // Guarantee 3 easy-to-grab starter products in the first 2~3 seconds (never 0 pts!)
    this.spawnStarterGuaranteeProducts();
  }

  spawnStarterGuaranteeProducts() {
    const starterIds = ['whole_milk', 'gouda_balls', 'whey_sparkling'];
    const baseX = this.worldW + 70;
    starterIds.forEach((id, i) => {
      const prod = CONFIG.products.find((p) => p.id === id) || CONFIG.products[i];
      const x = baseX + i * 135;
      const y = this.groundY - 56; // Right along running height so newcomers scoop effortlessly!
      this.createProductEntity(prod, x, y);
    });
  }

  togglePause(forceState) {
    if (this.state !== 'playing' && this.state !== 'paused') return;
    const nextPaused = typeof forceState === 'boolean' ? forceState : this.state === 'playing';
    if (nextPaused) {
      this.state = 'paused';
      this.isDraggingGlide = false;
      this.activeGlidePointerId = null;
      if (this.player.anims) this.player.anims.pause();
      UI.resetPauseConfirmUI();
      UI.openModal('modal-pause');
    } else {
      this.state = 'playing';
      if (this.player.anims) this.player.anims.resume();
      UI.closeModal('modal-pause');
    }
  }

  /* 撞到地面障礙 -> 80ms Hit-Stop 頓幀 + 0.72 秒喜劇跌坐＋頭冒星星＋柔和震動 -> 平順淡入結算報告 */
  triggerGroundObstacleDeath(deathReason) {
    if (this.state !== 'playing') return;
    this.state = 'dying';
    this.isDraggingGlide = false;
    this.activeGlidePointerId = null;
    this.pendingDeathReason = deathReason;
    this.deathHitStopTimer = 0.08;
    this.deathSlowTimer = 0.72;
    this.deathElapsed = 0;
    this.deathSeated = false;

    SFX.hit();
    UI.clearScreenFx();
    if (this.warnBadge) this.warnBadge.setVisible(false);
    if (!prefersReducedMotion()) {
      this.addCameraTrauma(0.58);
      this.cameras.main.flash(140, 255, 245, 226, false);
    }
    this.player.anims.stop();
    this.tweens.killTweensOf(this.player);
    this.vy = -250;
    this.isGrounded = false;
    this.spawnRing(this.player.x, this.player.y - 46, 0xFFE07D, 0.25, 1.55, 0.36, 0.85);
    this.spawnBurst(this.player.x, this.player.y - 45, 0xFFB84D, 14, true);
  }

  finishDeathToReport() {
    this.state = 'gameover';
    this.player.clearTint();
    this.player.setAlpha(1);
    this.player.setAngle(0);
    if (this.dizzyStars) this.dizzyStars.forEach((d) => d.sprite.setVisible(false));
    if (this.warnBadge) this.warnBadge.setVisible(false);
    if (this.fgParallax) this.fgParallax.setVisible(false);
    if (this.powerupRingGfx) this.powerupRingGfx.clear();
    if (this.speedLines) this.speedLines.forEach((l) => l.sprite.setVisible(false));
    this.cameraTrauma = 0;
    const cam = this.cameras.main;
    cam.setZoom(this.baseCameraZoom || 1);
    cam.centerOn((this.worldW || 1024) / 2, (this.worldH || 600) / 2);
    UI.clearScreenFx();
    SFX.gameOver();

    const summary = {
      playerName: APP.playerName,
      skinId: this.skinId,
      score: Math.floor(this.score),
      itemsCount: this.itemsCount,
      survivalSec: Math.max(1, Math.round(this.elapsedSec)),
      distanceM: Math.floor(this.distanceM),
      deathReason: this.pendingDeathReason || '冒險結束！',
      maxStation: this.maxStationReached,
      maxCombo: this.maxCombo,
      cowKnockCount: this.cowKnockCount,
      collectedMap: { ...this.collectedMap },
    };

    UI.showGameOverReport(summary, false);
  }

  /* --------------------------------------------------------------------------
     站次推進與背景跨站轉場
     -------------------------------------------------------------------------- */
  setStationBackdropImmediate(idx) {
    const st = CONFIG.stations[idx] || CONFIG.stations[0];
    this.currentStationIndex = idx;
    this.bgCurrent.setTexture(st.bgKey);
    this.bgNext.setAlpha(0);
    this.skyRect.setFillStyle(st.skyColor);
    this.dirtRect.setFillStyle(st.dirtColor);
    document.body.className = st.bodyClass;
  }

  checkStationAdvance() {
    const nextIdx = this.currentStationIndex + 1;
    if (nextIdx >= CONFIG.stations.length) return;
    const nextStation = CONFIG.stations[nextIdx];
    if (this.distanceM >= nextStation.minDistance) {
      this.currentStationIndex = nextIdx;
      this.maxStationReached = Math.max(this.maxStationReached, nextStation.index);
      this.transitionToStation(nextStation);
    }
  }

  transitionToStation(station) {
    SFX.stationUp();
    UI.showStationBanner(station.label);
    document.body.className = station.bodyClass;
    this.skyRect.setFillStyle(station.skyColor);
    this.dirtRect.setFillStyle(station.dirtColor);

    if (!prefersReducedMotion()) {
      this.cameras.main.flash(260, 255, 248, 220, false);
    }

    this.bgNext.setTexture(station.bgKey);
    this.bgNext.tilePositionX = this.bgCurrent.tilePositionX;
    this.bgNext.setAlpha(0);

    this.tweens.killTweensOf(this.bgNext);
    this.tweens.add({
      targets: this.bgNext,
      alpha: 1,
      duration: 900,
      ease: 'Sine.easeInOut',
      onComplete: () => {
        this.bgCurrent.setTexture(station.bgKey);
        this.bgCurrent.tilePositionX = this.bgNext.tilePositionX;
        this.bgNext.setAlpha(0);
      },
    });
  }

  /* --------------------------------------------------------------------------
     阿拉滴上下拖曳高度計算 & 跳躍控制
     -------------------------------------------------------------------------- */
  getGlideBounds() {
    const minY = this.bgTop + CONFIG.physics.glideMinTopOffset + 96; // keeps top of Aladdin below HUD
    const maxY = this.groundY - CONFIG.physics.glideMinGroundGap;
    return { minY: Math.min(minY, maxY - 30), maxY };
  }

  setGlideTargetFromPointer(pointer) {
    const worldPt = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
    const { minY, maxY } = this.getGlideBounds();
    // Offset slightly so finger doesn't cover Aladdin
    this.glideTargetY = Phaser.Math.Clamp(worldPt.y + 38, minY, maxY);
  }

  requestJump() {
    if (this.powerupTimers.glide > 0) return;

    if (this.isGrounded || this.coyoteTimerMs > 0) {
      this.executeJump(false);
      return;
    }

    if (this.jumpsUsed < 2) {
      this.executeJump(true);
      return;
    }

    this.jumpBufferTimerMs = CONFIG.physics.jumpBufferMs;
  }

  executeJump(isDouble) {
    const ch = getCharacterById(this.skinId);
    this.isGrounded = false;
    this.coyoteTimerMs = 0;
    this.jumpBufferTimerMs = 0;
    this.jumpsUsed = isDouble ? 2 : 1;
    this.vy = isDouble ? CONFIG.physics.doubleJumpVelocity : CONFIG.physics.jumpVelocity;

    if (isDouble) {
      SFX.doubleJump(ch.jumpPitchMul);
      this.spawnRing(this.player.x, this.player.y - 8, ch.trailTint, 0.22, 1.05, 0.28, 0.72);
      this.spawnBurst(this.player.x, this.player.y - 12, ch.trailTint, 9, true);
    } else {
      SFX.jump(ch.jumpPitchMul);
      this.spawnDustPuff(this.player.x - 10, this.groundY - 6, 3);
      this.spawnBurst(this.player.x, this.player.y - 4, ch.trailTint, 5, true);
    }

    // Immediate jump afterimage + area-preserving stretch (game-feel squash & stretch)
    this.spawnAfterimage(0.34);

    if (!prefersReducedMotion()) {
      this.tweens.killTweensOf(this.player);
      this.player.setScale(this.player.baseScaleX * 0.84, this.player.baseScaleY * 1.18);
      this.tweens.add({
        targets: this.player,
        scaleX: this.player.baseScaleX,
        scaleY: this.player.baseScaleY,
        duration: 185,
        ease: 'Back.easeOut',
      });
    }
  }

  /* --------------------------------------------------------------------------
     主迴圈 Update
     -------------------------------------------------------------------------- */
  update(time, deltaMs) {
    const rawDt = Math.min(deltaMs, 40) / 1000;

    // Ambient atmosphere updates across Title & Gameplay
    if (this.state === 'title' || this.state === 'countdown' || this.state === 'playing') {
      this.updateAmbientAtmosphere(rawDt);
    }

    // Title screen sleeping standby motion (center-stage gentle belly breathing + floating Zzz!)
    if (this.state === 'title') {
      if (!prefersReducedMotion()) {
        this.bgCurrent.tilePositionX += 18 * rawDt;
      }
      if (this.player.visible) this.player.setVisible(false);
      if (this.playerShadow.visible) this.playerShadow.setVisible(false);
      if (this.sleepZzzList) {
        this.sleepZzzList.forEach((z) => {
          if (z.obj.visible) z.obj.setVisible(false);
        });
      }
      return;
    }

    if (this.sleepZzzList) {
      this.sleepZzzList.forEach((z) => {
        if (z.obj.visible) z.obj.setVisible(false);
      });
    }

    // 0.72s Comedy Collision Reaction (80ms Hit-Stop -> Bouncy Sit-Down + 3 Orbiting Stars -> Game Over)
    if (this.state === 'dying') {
      this.updateCameraShake(rawDt);
      this.updateRings(rawDt);

      if (this.deathHitStopTimer > 0) {
        this.deathHitStopTimer = Math.max(0, this.deathHitStopTimer - rawDt);
        if (!prefersReducedMotion()) {
          this.player.setTintFill(0xFFFFFF);
        }
        return;
      }

      this.player.clearTint();
      this.deathElapsed += rawDt;
      this.deathSlowTimer -= rawDt;

      // Gentle deceleration & comedic bounce onto ground into a cute sit-down pose
      const decel = Math.max(0, 1 - this.deathElapsed * 2.2);
      const bgStep = (this.scrollSpeed * 0.25 * decel * rawDt) / (this.bgCurrent.tileScaleX || 1);
      this.bgCurrent.tilePositionX += bgStep;
      if (this.fgParallax && this.fgParallax.visible) {
        this.fgParallax.tilePositionX += this.scrollSpeed * 0.34 * decel * rawDt;
      }

      if (!this.deathSeated) {
        this.player.y += this.vy * rawDt;
        this.vy += CONFIG.physics.gravity * 0.72 * rawDt;
        this.player.x = Math.max(84, this.player.x - 52 * rawDt);
        this.player.angle = Phaser.Math.Clamp(this.player.angle - 130 * rawDt, -18, 0);
        if (this.player.y >= this.groundY) {
          this.player.y = this.groundY;
          this.vy = 0;
          this.deathSeated = true;
          this.spawnDustPuff(this.player.x, this.groundY - 4, 5);
          if (!prefersReducedMotion()) {
            this.player.setScale(this.player.baseScaleX * 1.18, this.player.baseScaleY * 0.82);
            this.tweens.add({
              targets: this.player,
              scaleX: this.player.baseScaleX * 1.06,
              scaleY: this.player.baseScaleY * 0.92,
              duration: 180,
              ease: 'Back.easeOut',
            });
          }
        }
      } else {
        // Seated dizzy wobble
        if (!prefersReducedMotion()) {
          this.player.setAngle(-12 + Math.sin(this.deathElapsed * 18) * 5.5);
        }
      }

      // Ground contact shadow stays glued beneath the sitting player
      const lift = Math.max(0, this.groundY - this.player.y);
      this.playerShadow.setPosition(this.player.x, this.groundY - 3);
      this.playerShadow.setScale(Phaser.Math.Clamp(1.18 - lift / 280, 0.4, 1.25), 1);

      // 3 Cute Spinning Dizzy Stars orbiting overhead!
      if (this.dizzyStars) {
        const headY = this.player.y - (this.player.displayHeight || 110) - 8;
        this.dizzyStars.forEach((d) => {
          d.sprite.setVisible(true);
          const ang = this.deathElapsed * 7.5 + d.offset;
          const sx = this.player.x + Math.cos(ang) * 34;
          const sy = headY + Math.sin(ang) * 11;
          const depthScale = 0.68 + (Math.sin(ang) + 1) * 0.24;
          d.sprite.setPosition(sx, sy);
          d.sprite.setScale(depthScale);
          d.sprite.setAngle(this.deathElapsed * 240);
          d.sprite.setAlpha(Phaser.Math.Clamp(this.deathElapsed * 6, 0, 1));
        });
      }

      this.updateParticles(rawDt);
      this.updateAfterimages(rawDt);
      this.updateFlyItems(rawDt);

      if (this.deathSlowTimer <= 0) {
        this.finishDeathToReport();
      }
      return;
    }

    if (this.state !== 'playing') return;

    // Smooth real-time trauma camera shake decay (runs even during hit-stop per game-feel)
    this.updateCameraShake(rawDt);

    // Brief tactile Hit-Stop freeze on heavy impacts / invincible knockbacks (35-40ms)
    if (this.hitStopTimer > 0) {
      this.hitStopTimer = Math.max(0, this.hitStopTimer - rawDt);
      this.updateRings(rawDt);
      return;
    }

    const dt = rawDt;
    this.elapsedSec += dt;

    // Combo timeout check + live progress bar sync
    if (this.comboCount > 0) {
      this.comboTimerSec -= dt;
      if (this.comboTimerSec <= 0) {
        this.comboCount = 0;
        UI.hideCombo();
      } else if (this.comboCount >= CONFIG.scoring.comboMinStreak) {
        UI.updateComboBar(this.comboTimerSec, CONFIG.scoring.comboWindowSec);
      }
    }

    // Power-up countdowns + post-glide landing shield + germ penalty invuln
    this.updatePowerupsAndShields(dt);

    // Smooth speed ramp (longer progressive difficulty curve)
    const baseSpeed = Math.min(
      CONFIG.speed.max,
      CONFIG.speed.initial + this.elapsedSec * CONFIG.speed.rampPerSecond
    );
    const isCowRush = this.powerupTimers.cowRush > 0;
    this.scrollSpeed = isCowRush ? baseSpeed * CONFIG.speed.cowRushMultiplier : baseSpeed;

    // Subtle dynamic FOV zoom-out during Cow Rush ×2 (3.5% wider sightline for rush feel)
    const targetZoomMul = isCowRush && !prefersReducedMotion() ? 0.965 : 1.0;
    const prevZoomMul = this.activeCameraZoomMul || 1.0;
    this.activeCameraZoomMul = Phaser.Math.Linear(
      prevZoomMul,
      targetZoomMul,
      Math.min(1, dt * 6)
    );
    if (Math.abs(this.activeCameraZoomMul - 1.0) < 0.0005 && !isCowRush) {
      this.activeCameraZoomMul = 1.0;
    }
    if (this.baseCameraZoom && (isCowRush || prevZoomMul !== 1.0)) {
      this.cameras.main.setZoom(this.baseCameraZoom * this.activeCameraZoomMul);
    }

    // Scroll 3-Layer Parallax:
    // Layer 1 (Far): ambientClouds (updated in updateAmbientAtmosphere at ~0.16x)
    // Layer 2 (Mid): bgCurrent / bgNext at 1.0x
    const bgScrollDelta = (this.scrollSpeed * dt) / (this.bgCurrent.tileScaleX || 1);
    this.bgCurrent.tilePositionX += bgScrollDelta;
    if (this.bgNext.alpha > 0) {
      this.bgNext.tilePositionX += bgScrollDelta;
    }
    // Layer 3 (Near Foreground): fast-passing grass & fence strip at 1.38x (hidden indoors Stage 2)
    if (this.fgParallax) {
      const showFg = !prefersReducedMotion() && this.currentStationIndex !== 1;
      this.fgParallax.setVisible(showFg);
      if (showFg) {
        this.fgParallax.tilePositionX += this.scrollSpeed * 1.38 * dt;
      }
    }

    // Distance tracked independently (NO auto-score from distance!)
    this.distancePx += this.scrollSpeed * dt;
    this.distanceM = this.distancePx / CONFIG.speed.distancePixelsPerMeter;

    // Check station advance (Station 1 -> 2 -> 3 -> 4)
    this.checkStationAdvance();

    // Player physics & character-tinted subtle trail
    this.updatePlayerPhysics(dt, deltaMs);

    // Spawners (Products, Glide sky waves, Obstacles, 25s+ High/Low Combos, Powerups)
    this.updateSpawners(deltaMs);

    // Entity updates
    this.updateItems(dt);
    this.updatePowerupPickups(dt);
    this.updateObstacles(dt);
    this.updateObstacleWarning(dt);
    this.updateKnockedEntities(dt);
    this.updateParticles(dt);
    this.updateRings(dt);
    this.updateAfterimages(dt);
    this.updateFlyItems(dt);
    this.updateSpeedLines(dt, isCowRush);
    this.drawDiegeticPowerupVisuals();

    // Throttled HUD sync
    this.hudSyncTimer += deltaMs;
    if (this.hudSyncTimer >= 66) {
      this.hudSyncTimer = 0;
      this.syncHudNow();
    }
  }

  updatePlayerPhysics(dt, deltaMs) {
    const isGlide = this.powerupTimers.glide > 0;
    const isCowRush = this.powerupTimers.cowRush > 0;
    const ch = getCharacterById(this.skinId);

    if (isGlide) {
      // Aladdin Gouda Glide: supports touch drag, mouse drag, AND keyboard ↑ / ↓!
      const { minY, maxY } = this.getGlideBounds();
      if (this.keyUp && this.keyUp.isDown) {
        this.glideTargetY -= CONFIG.physics.glideKeySpeed * dt;
      }
      if (this.keyDown && this.keyDown.isDown) {
        this.glideTargetY += CONFIG.physics.glideKeySpeed * dt;
      }
      this.glideTargetY = Phaser.Math.Clamp(this.glideTargetY, minY, maxY);

      const prevY = this.player.y;
      const lerpAlpha = Math.min(1, dt * CONFIG.physics.glideDragLerp);
      this.player.y = Phaser.Math.Linear(this.player.y, this.glideTargetY, lerpAlpha);
      const dy = this.player.y - prevY;
      this.vy = 0;
      this.isGrounded = false;
      this.jumpsUsed = 1;
      this.player.setAngle(Phaser.Math.Clamp(dy * 1.4, -14, 14));

      if (!prefersReducedMotion() && Math.random() < 0.42) {
        this.spawnBurst(this.player.x - 28, this.player.y - 14, 0xFFE07D, 1);
      }
    } else {
      if (this.isGrounded) {
        this.coyoteTimerMs = CONFIG.physics.coyoteTimeMs;
      } else {
        this.coyoteTimerMs = Math.max(0, this.coyoteTimerMs - deltaMs);
      }

      if (this.jumpBufferTimerMs > 0) {
        this.jumpBufferTimerMs = Math.max(0, this.jumpBufferTimerMs - deltaMs);
      }

      if (!this.isGrounded) {
        this.vy += CONFIG.physics.gravity * dt;
        this.player.y += this.vy * dt;

        if (this.player.y >= this.groundY) {
          this.player.y = this.groundY;
          this.vy = 0;
          this.isGrounded = true;
          this.jumpsUsed = 0;
          SFX.land();

          if (!prefersReducedMotion()) {
            this.spawnDustPuff(this.player.x, this.groundY - 4, 4);
            this.tweens.killTweensOf(this.player);
            this.player.setScale(this.player.baseScaleX * 1.18, this.player.baseScaleY * 0.84);
            this.tweens.add({
              targets: this.player,
              scaleX: this.player.baseScaleX,
              scaleY: this.player.baseScaleY,
              duration: 155,
              ease: 'Back.easeOut',
            });
          }

          if (this.jumpBufferTimerMs > 0) {
            this.executeJump(false);
          }
        }
      }

      // Playful lively gallop bounce during Cow Rush (cow-costume now uses true 8-frame anim_cow_run!)
      if (this.isGrounded && isCowRush) {
        const stride = Math.sin(this.elapsedSec * 16);
        const bounce = Math.abs(stride) * 7;
        this.player.y = this.groundY - bounce;
        this.player.setAngle(stride * 5);
        if (!prefersReducedMotion() && !this.tweens.isTweening(this.player)) {
          const sq = Math.abs(stride) * 0.055;
          this.player.setScale(this.player.baseScaleX * (1 - sq * 0.6), this.player.baseScaleY * (1 + sq));
        }
      } else if (!this.isGrounded) {
        this.player.setAngle(Phaser.Math.Clamp(this.vy * 0.014, -10, 10));
      } else {
        this.player.y = this.groundY;
        this.player.setAngle(0);
      }
    }

    // Running ground heel dust puffs (grounded feedback)
    this.runDustCooldown -= dt;
    if (this.isGrounded && !isGlide && !prefersReducedMotion() && this.runDustCooldown <= 0) {
      this.runDustCooldown = isCowRush ? 0.048 : 0.115;
      this.spawnDustPuff(this.player.x - 26, this.groundY - 3, isCowRush ? 2 : 1);
    }

    // Subtle jump afterimages while airborne (jump / double-jump momentum feel)
    this.afterimageCooldown -= dt;
    if (!this.isGrounded && !isGlide && !prefersReducedMotion() && this.afterimageCooldown <= 0) {
      this.afterimageCooldown = 0.055;
      this.spawnAfterimage(0.30);
    }

    // Character-specific subtle trail sparkles while running/jumping
    this.trailCooldown -= dt;
    if (!prefersReducedMotion() && this.trailCooldown <= 0) {
      this.trailCooldown = isCowRush ? 0.05 : 0.14;
      this.spawnBurst(this.player.x - 34, this.player.y - 16, isCowRush ? 0xFFB84D : ch.trailTint, 1);
    }

    // Grounded contact shadow dynamically scales BOTH size and alpha with jump height
    const lift = Math.max(0, this.groundY - this.player.y);
    const shScale = Phaser.Math.Clamp(1 - lift / 280, 0.32, 1.12);
    const shAlpha = Phaser.Math.Clamp(0.34 - (lift / 280) * 0.24, 0.08, 0.34);
    this.playerShadow.setPosition(this.player.x, this.groundY - 3);
    this.playerShadow.setScale(shScale * (isCowRush ? 1.42 : 1), shScale);
    this.playerShadow.setAlpha(shAlpha);

    // Magnet aura (dual-layer pulsing dairy magnet field)
    if (this.powerupTimers.magnet > 0) {
      this.magnetAura.setVisible(true);
      this.magnetAura.setPosition(this.player.x, this.player.y - 52);
      this.magnetAura.setScale(1 + Math.sin(this.elapsedSec * 9) * 0.09);
      this.magnetAuraOuter.setVisible(true);
      this.magnetAuraOuter.setPosition(this.player.x, this.player.y - 52);
      this.magnetAuraOuter.setScale(1 + Math.sin(this.elapsedSec * 9 + 1.8) * 0.12);
    } else {
      this.magnetAura.setVisible(false);
      this.magnetAuraOuter.setVisible(false);
    }

    // Post-glide safe landing shield ring
    if (this.postGlideShieldSec > 0) {
      this.shieldRing.setVisible(true);
      this.shieldRing.setPosition(this.player.x, this.player.y - 52);
      this.shieldRing.setScale(1 + Math.sin(this.elapsedSec * 14) * 0.07);
    } else {
      this.shieldRing.setVisible(false);
    }
  }

  updatePowerupsAndShields(dt) {
    let anyWarning = false;
    let maxUrgency = 0;
    let stateChanged = false;

    const wasGliding = this.powerupTimers.glide > 0;

    ['magnet', 'glide', 'cowRush'].forEach((key) => {
      if (this.powerupTimers[key] > 0) {
        const prev = this.powerupTimers[key];
        this.powerupTimers[key] = Math.max(0, prev - dt);
        const warnSec = CONFIG.powerups[key].warningSec;
        if (this.powerupTimers[key] > 0 && this.powerupTimers[key] <= warnSec) {
          anyWarning = true;
          const urgency = 1 - this.powerupTimers[key] / warnSec;
          if (urgency > maxUrgency) maxUrgency = urgency;
        }
        if (this.powerupTimers[key] === 0 && prev > 0) {
          stateChanged = true;
        }
      }
    });

    // When Aladdin Glide ends: grant safe landing protection shield (0.8s)!
    if (wasGliding && this.powerupTimers.glide === 0) {
      this.isDraggingGlide = false;
      this.activeGlidePointerId = null;
      this.postGlideShieldSec = CONFIG.physics.postGlideShieldSec;
      this.vy = 120; // Gentle descent onto runway
      this.spawnRing(this.player.x, this.player.y - 46, 0xFFE680, 0.25, 1.3, 0.34, 0.8);
      this.spawnFloatingText(this.player.x, this.player.y - 78, '安全降落保護!', '#2B7230');
    }

    if (this.postGlideShieldSec > 0) {
      this.postGlideShieldSec = Math.max(0, this.postGlideShieldSec - dt);
    }
    if (this.germInvulnSec > 0) {
      this.germInvulnSec = Math.max(0, this.germInvulnSec - dt);
    }
    if (this.germFlashTimer > 0) {
      this.germFlashTimer = Math.max(0, this.germFlashTimer - dt);
    }

    if (stateChanged) {
      this.updatePlayerVisualState(true);
      this.player.setAlpha(1);
    }

    // Update screen edge tension glow
    const primaryMode =
      this.powerupTimers.cowRush > 0
        ? 'cowRush'
        : this.powerupTimers.glide > 0
          ? 'glide'
          : this.powerupTimers.magnet > 0
            ? 'magnet'
            : null;
    UI.updateScreenFx(primaryMode, anyWarning);

    // Hit flash tint (red/white blink right after touching Evil Germ)
    if (this.germFlashTimer > 0 && !prefersReducedMotion()) {
      if (Math.floor(this.germFlashTimer * 28) % 2 === 0) {
        this.player.setTint(0xFF6B6B);
      } else {
        this.player.setTintFill(0xFFFFFF);
      }
    } else if (this.state === 'playing') {
      this.player.clearTint();
    }

    // Visual blink & escalating warning heartbeat feedback (respecting prefers-reduced-motion)
    if (this.germInvulnSec > 0) {
      this.player.setAlpha(prefersReducedMotion() ? 0.75 : Math.floor(this.elapsedSec * 18) % 2 === 0 ? 1 : 0.42);
    } else if (anyWarning) {
      this.player.setAlpha(prefersReducedMotion() ? 0.82 : Math.floor(this.elapsedSec * 14) % 2 === 0 ? 1 : 0.48);
      this.warningBeepCooldown -= dt;
      if (this.warningBeepCooldown <= 0) {
        SFX.warningTick(maxUrgency);
        // Accelerate gentle tick cadence from 0.36s -> 0.21s as timer nears 0
        this.warningBeepCooldown = Phaser.Math.Linear(0.36, 0.21, maxUrgency);
      }
    } else {
      this.player.setAlpha(1);
      this.warningBeepCooldown = 0;
    }
  }

  /* --------------------------------------------------------------------------
     商品、空中波浪陣列、高低障礙組合與道具生成
     -------------------------------------------------------------------------- */
  updateSpawners(deltaMs) {
    // Special wavy sky product ribbons during Aladdin Gouda Glide!
    if (this.powerupTimers.glide > 0) {
      this.nextGlideWaveMs -= deltaMs;
      if (this.nextGlideWaveMs <= 0) {
        this.spawnGlideSkyWave();
        this.nextGlideWaveMs = CONFIG.spawning.glideWaveIntervalMs;
      }
    } else {
      this.nextProductMs -= deltaMs;
      if (this.nextProductMs <= 0) {
        this.spawnProductPattern();
        const speedFactor = CONFIG.speed.initial / this.scrollSpeed;
        this.nextProductMs =
          Phaser.Math.Between(CONFIG.spawning.productIntervalMinMs, CONFIG.spawning.productIntervalMaxMs) *
          Math.max(0.72, speedFactor);
      }
    }

    // Obstacles (progressive cadence + Stage 3 & 4 escalated waves: Double Tractor Convoy & Stacked Hay Bales!)
    this.nextObstacleMs -= deltaMs;
    if (this.nextObstacleMs <= 0) {
      const extraCooldownMs = this.spawnObstaclePattern() || 0;
      const progress = Math.min(1, this.elapsedSec / 100);
      const baseGap = Phaser.Math.Linear(
        CONFIG.spawning.obstacleIntervalStartMs,
        CONFIG.spawning.obstacleIntervalMinMs,
        progress
      );
      // Stage 3 & Stage 4 accelerate wave frequency cleanly while keeping double-jump recovery fair
      const stagePaceMul = this.currentStationIndex >= 3 ? 0.78 : this.currentStationIndex === 2 ? 0.86 : 1.0;
      this.nextObstacleMs = Math.max(880, baseGap * stagePaceMul * Phaser.Math.FloatBetween(0.86, 1.14)) + extraCooldownMs;
    }

    // Special Power-ups
    this.nextPowerupMs -= deltaMs;
    if (this.nextPowerupMs <= 0) {
      this.spawnPowerup();
      this.nextPowerupMs = Phaser.Math.Between(
        CONFIG.spawning.powerupIntervalMinMs,
        CONFIG.spawning.powerupIntervalMaxMs
      );
    }
  }

  pickWeightedProduct() {
    const pool = CONFIG.products.filter((p) => (p.weight || 0) > 0);
    const totalW = pool.reduce((acc, p) => acc + p.weight, 0);
    let r = Math.random() * totalW;
    for (const p of pool) {
      r -= p.weight;
      if (r <= 0) return p;
    }
    return pool[0] || CONFIG.products[0];
  }

  createProductEntity(prod, x, y) {
    const shadow = this.add.ellipse(x, this.groundY - 2, 46, 11, 0x4A321F, 0.22).setDepth(12);
    const halo = this.add.image(x, y, 'fx_halo').setDepth(13).setScale(0.76);
    const sp = this.add.image(x, y, prod.textureKey).setDepth(14);
    const scale = prod.displayHeight / (sp.height || 100);
    sp.setScale(scale);

    this.items.push({
      product: prod,
      sprite: sp,
      halo,
      shadow,
      baseY: y,
      phase: Math.random() * Math.PI * 2,
    });
  }

  /* 依商品分數與高度分級生成：高分商品（15~20分）出現率較低且優先放高處（跳躍／二段跳獎勵）！ */
  spawnProductPattern() {
    const spawnX = this.worldW + 90;
    const roll = Math.random();
    const count = roll < 0.36 ? 1 : roll < 0.78 ? 2 : 3;
    const patternType = Math.random();

    for (let i = 0; i < count; i++) {
      const prod = this.pickWeightedProduct();
      const x = spawnX + i * 108;
      const tier = prod.spawnTier || 'mid';
      let y;

      if (tier === 'high') {
        // 高分稀有商品（乳清氣泡飲 20 分、全脂/低脂鮮乳 15 分）：主要位於高空（二段跳／起司飛行獎勵）
        const highBand = Math.random() < 0.82
          ? Phaser.Math.Between(186, 236)
          : Phaser.Math.Between(142, 174);
        y = this.groundY - highBand;
      } else if (tier === 'mid') {
        // 中高分商品（10~12 分）：跳躍弧線中層至中高層
        const arc = count === 3 ? (i === 1 ? 38 : 0) : i * 22;
        y = this.groundY - (patternType < 0.25 ? 88 : 132) - arc;
      } else if (tier === 'low_mid') {
        // 輕量點心（牛奶餅乾 8 分）：低至中層
        y = patternType < 0.5 ? this.groundY - 62 : this.groundY - 122;
      } else {
        // 基礎 5 分人氣點心：地面奔跑與低跳即可輕鬆連擊收集
        if (patternType < 0.56) {
          y = this.groundY - 56;
        } else {
          const arc = count === 3 ? (i === 1 ? 34 : 0) : i * 18;
          y = this.groundY - 102 - arc;
        }
      }
      this.createProductEntity(prod, x, y);
    }
  }

  /* 阿拉滴飛行期間生成波浪形／多層高空商品陣列，鼓勵玩家上下拖曳！ */
  spawnGlideSkyWave() {
    const { minY, maxY } = this.getGlideBounds();
    const midY = (minY + maxY) * 0.5 - 32;
    const amp = Math.max(40, (maxY - minY) * 0.34);
    const spawnX = this.worldW + 90;
    const count = 4;

    for (let i = 0; i < count; i++) {
      const prod = this.pickWeightedProduct();
      const x = spawnX + i * 96;
      const y = Phaser.Math.Clamp(
        midY + Math.sin(this.glideWavePhase + i * 0.72) * amp,
        minY - 24,
        maxY - 24
      );
      this.createProductEntity(prod, x, y);
    }
    this.glideWavePhase += 1.7;
  }

  spawnPowerup() {
    const keys = ['magnet', 'glide', 'cowRush'];
    const chosenKey = keys[Math.floor(Math.random() * keys.length)];
    const def = CONFIG.powerups[chosenKey];
    const x = this.worldW + 120;
    const y = chosenKey === 'cowRush'
      ? this.groundY - Phaser.Math.Between(96, 136)
      : chosenKey === 'magnet'
        ? this.groundY - Phaser.Math.Between(155, 215)
        : this.groundY - Phaser.Math.Between(125, 195);

    const shadow = this.add.ellipse(x, this.groundY - 2, 58, 13, 0x4A321F, 0.26).setDepth(13);
    const halo = this.add.image(x, y, 'fx_halo').setDepth(14).setScale(1.06).setTint(0xFFF3B0);
    const sp = this.add.image(x, y, def.textureKey).setDepth(15);
    const targetH = chosenKey === 'cowRush' ? 70 : 74;
    sp.setScale(targetH / (sp.height || 100));

    this.powerups.push({
      key: chosenKey,
      def,
      sprite: sp,
      halo,
      shadow,
      baseY: y,
      phase: Math.random() * Math.PI * 2,
    });
  }

  spawnObstaclePattern() {
    // Spawn slightly beyond right edge so gentle obstacle warning gives kids 0.45-0.60s notice!
    const spawnX = this.worldW + 220;
    for (const ob of this.obstacles) {
      if (Math.abs(ob.sprite.x - spawnX) < 350) return 0;
    }

    const stIdx = this.currentStationIndex || 0;

    // Stage 3 (黃金起司熟成谷, stIdx === 2) & Stage 4 (四方牛奶樂園, stIdx >= 3):
    // Escalated fair challenges — Double Tractor Convoy (連續兩台車) & Stacked Double Hay Bales (兩個堆疊牧草)!
    if (stIdx >= 2) {
      const hardRoll = Math.random();
      const doubleTractorChance = stIdx >= 3 ? 0.24 : 0.16;
      const stackedHayChance = stIdx >= 3 ? 0.24 : 0.18;
      const doubleHayWideChance = stIdx >= 3 ? 0.14 : 0.08;

      if (hardRoll < doubleTractorChance) {
        // 連續兩台曳引機編隊（間距 152px、等速前進，一段+二段跳可流暢飛越！）
        this.spawnDoubleTractorConvoy(spawnX);
        if (stIdx >= 3 && Math.random() < 0.35) {
          this.spawnFloatingGerm(spawnX + 355, Phaser.Math.Between(175, 232), true);
        }
        return 420;
      }

      if (hardRoll < doubleTractorChance + stackedHayChance) {
        // 兩層堆疊牧草（高聳牧草塔，需要完整跳躍／二段跳越過！）
        this.spawnStackedHayObstacle(spawnX);
        if (Math.random() < (stIdx >= 3 ? 0.48 : 0.30)) {
          this.spawnFloatingGerm(spawnX + 240, Phaser.Math.Between(195, 245), true);
        }
        return 340;
      }

      if (hardRoll < doubleTractorChance + stackedHayChance + doubleHayWideChance) {
        // 雙排連環稻草堆（連續兩堆牧草）
        this.spawnGroundObstacle(spawnX, 'hay');
        this.spawnGroundObstacle(spawnX + 142, 'hay');
        return 360;
      }
    }

    // After 25 seconds: chance to spawn a fair Ground Obstacle + Floating Evil Germ combo!
    if (this.elapsedSec >= CONFIG.difficulty.comboObstacleStartSec && Math.random() < 0.34) {
      const isTractor = Math.random() < 0.48;
      this.spawnGroundObstacle(spawnX, isTractor ? 'tractor' : 'hay');
      // Place floating Evil Germ at varied elevated altitude with up/down motion
      this.spawnFloatingGerm(spawnX + 215, Phaser.Math.Between(168, 228), true);
      return 160;
    }

    // After 45 seconds: chance to spawn staggered High + Low floating Evil Germ pair!
    if (this.elapsedSec >= 45 && Math.random() < 0.22) {
      const lowFirst = Math.random() < 0.5;
      this.spawnFloatingGerm(spawnX, lowFirst ? Phaser.Math.Between(96, 118) : Phaser.Math.Between(210, 242), true);
      this.spawnFloatingGerm(spawnX + 245, lowFirst ? Phaser.Math.Between(210, 242) : Phaser.Math.Between(96, 118), true);
      return 180;
    }

    const r = Math.random();
    if (r < 0.44) {
      // Multi-tier altitude bands (低空 / 中空 / 高空) so germs never stay on a single flat lane!
      const tierRoll = Math.random();
      let altitude;
      if (tierRoll < 0.34) {
        altitude = Phaser.Math.Between(96, 118);   // 低空
      } else if (tierRoll < 0.70) {
        altitude = Phaser.Math.Between(156, 184);  // 中空
      } else {
        altitude = Phaser.Math.Between(216, 248);  // 高空
      }
      this.spawnFloatingGerm(spawnX, altitude);
    } else if (r < 0.72) {
      this.spawnGroundObstacle(spawnX, 'hay');
    } else {
      this.spawnGroundObstacle(spawnX, 'tractor');
    }
    return 0;
  }

  /* 第 3、4 站高難度障礙：連續兩台曳引機編隊 */
  spawnDoubleTractorConvoy(x) {
    this.spawnGroundObstacle(x, 'tractor');
    this.spawnGroundObstacle(x + 152, 'tractor');
  }

  /* 第 3、4 站高難度障礙：兩層堆疊牧草塔（高聳障礙，需善用二段跳越過） */
  spawnStackedHayObstacle(x) {
    const def = CONFIG.obstacles.hay;
    // Bottom hay bale on ground
    this.spawnGroundObstacle(x, 'hay');

    // Second hay bale stacked snugly on top (slightly smaller & playfully tilted)
    const topY = this.groundY - 64;
    const spTop = this.add.image(x + 2, topY, def.textureKey).setOrigin(0.5, 1).setDepth(17);
    spTop.setScale(78 / (spTop.height || 100));
    spTop.setAngle(Math.random() < 0.5 ? -3.5 : 3.5);

    this.obstacles.push({
      type: 'hay',
      isFatal: true,
      deathReason: '哎呀！被高高的雙層堆疊牧草擋住去路囉！',
      sprite: spTop,
      shadow: null,
      baseY: topY,
      phase: Math.random() * Math.PI * 2,
      speedExtra: 0,
      oscillates: false,
    });
  }

  spawnFloatingGerm(x, altitude, forceOscillate = false) {
    const isAngry = Math.random() < 0.42;
    const tex = isAngry ? CONFIG.obstacles.germ.textureAngry : CONFIG.obstacles.germ.textureNormal;
    const baseY = this.groundY - altitude;
    const shadow = this.add.ellipse(x, this.groundY - 2, 54, 12, 0x6A3A9E, 0.28).setDepth(15);
    const sp = this.add.image(x, baseY, tex).setOrigin(0.5, 0.5).setDepth(17);
    sp.setScale(80 / (sp.height || 100));

    // Active up-and-down vertical patrol right from the start, ramping up in rate & amplitude!
    const prog = Math.min(1, this.elapsedSec / 65);
    const oscChance = Phaser.Math.Linear(0.65, 0.92, prog);
    const oscillates =
      forceOscillate ||
      (this.elapsedSec >= CONFIG.difficulty.oscillatingGermStartSec && Math.random() < oscChance);
    const dynamicAmp = Phaser.Math.Linear(40, CONFIG.difficulty.oscillatingGermAmp, prog) + Phaser.Math.Between(-6, 10);

    this.obstacles.push({
      type: 'germ',
      isFatal: false,
      sprite: sp,
      shadow,
      baseY,
      phase: Math.random() * Math.PI * 2,
      speedExtra: isAngry ? 46 : 18,
      oscillates,
      oscAmp: oscillates ? dynamicAmp : 22,
      oscFreq: oscillates ? Phaser.Math.FloatBetween(2.3, 3.3) : 3.6,
    });
  }

  spawnGroundObstacle(x, type) {
    const def = type === 'tractor' ? CONFIG.obstacles.tractor : CONFIG.obstacles.hay;
    const shadow = this.add.ellipse(x, this.groundY + 1, type === 'tractor' ? 118 : 96, 16, 0x3D2716, 0.34).setDepth(15);
    const sp = this.add.image(x, this.groundY + 2, def.textureKey).setOrigin(0.5, 1).setDepth(16);
    sp.setScale((type === 'tractor' ? 96 : 90) / (sp.height || 100));

    this.obstacles.push({
      type,
      isFatal: true,
      deathReason: def.deathReason,
      sprite: sp,
      shadow,
      baseY: this.groundY + 2,
      phase: Math.random() * Math.PI * 2,
      speedExtra: type === 'tractor' ? 34 : 0,
      oscillates: false,
    });
  }

  /* --------------------------------------------------------------------------
     碰撞與實體更新
     -------------------------------------------------------------------------- */
  getShrunkRect(sprite, shrink = CONFIG.physics.hitboxShrink) {
    const b = sprite.getBounds();
    const dx = b.width * shrink;
    const dy = b.height * shrink;
    return new Phaser.Geom.Rectangle(
      b.x + dx,
      b.y + dy,
      Math.max(8, b.width - dx * 2),
      Math.max(8, b.height - dy * 2)
    );
  }

  updateItems(dt) {
    const playerBox = this.getShrunkRect(this.player, 0.06);
    const magnetOn = this.powerupTimers.magnet > 0;
    const pullR = CONFIG.powerups.magnet.pullRadius;
    const px = this.player.x;
    const py = this.player.y - 52;

    for (let i = this.items.length - 1; i >= 0; i--) {
      const it = this.items[i];
      it.phase += dt * 4.4;

      it.isPulled = false;
      if (magnetOn) {
        const dist = Phaser.Math.Distance.Between(it.sprite.x, it.sprite.y, px, py);
        if (dist < pullR) {
          it.isPulled = true;
          const pullSpeed = 780;
          const angle = Phaser.Math.Angle.Between(it.sprite.x, it.sprite.y, px, py);
          it.sprite.x += Math.cos(angle) * pullSpeed * dt;
          it.sprite.y += Math.sin(angle) * pullSpeed * dt;
        } else {
          it.sprite.x -= this.scrollSpeed * dt;
          it.sprite.y = it.baseY + Math.sin(it.phase) * 7;
        }
      } else {
        it.sprite.x -= this.scrollSpeed * dt;
        it.sprite.y = it.baseY + Math.sin(it.phase) * 7;
      }

      it.halo.setPosition(it.sprite.x, it.sprite.y);
      it.halo.setScale(0.74 + Math.sin(it.phase) * 0.06);
      it.sprite.setAngle(Math.sin(it.phase * 0.78) * 4.5);
      if (it.shadow) {
        const hLift = Math.max(0, this.groundY - it.sprite.y);
        const sScale = Phaser.Math.Clamp(1.05 - hLift / 280, 0.32, 1.0);
        const sAlpha = Phaser.Math.Clamp(0.24 - (hLift / 280) * 0.17, 0.06, 0.24);
        it.shadow.setPosition(it.sprite.x, this.groundY - 2);
        it.shadow.setScale(sScale, sScale);
        it.shadow.setAlpha(sAlpha);
      }

      if (Phaser.Geom.Intersects.RectangleToRectangle(playerBox, it.sprite.getBounds())) {
        // Combo calculation! (Core scoring & Combo math strictly preserved)
        this.comboCount += 1;
        this.maxCombo = Math.max(this.maxCombo, this.comboCount);
        this.comboTimerSec = CONFIG.scoring.comboWindowSec;
        const comboBonus =
          this.comboCount >= CONFIG.scoring.comboMinStreak
            ? Math.min(10, Math.floor((this.comboCount - 1) / 2) * CONFIG.scoring.comboBonusPerTier)
            : 0;

        const mult = this.powerupTimers.cowRush > 0 ? CONFIG.powerups.cowRush.scoreMultiplier : 1;
        const pts = (it.product.points + comboBonus) * mult;
        this.score += pts;
        this.itemsCount += 1;
        this.collectedMap[it.product.id] = (this.collectedMap[it.product.id] || 0) + 1;

        SFX.collect(mult > 1, this.comboCount);
        UI.showCombo(this.comboCount);
        UI.popHudScore(false);

        const fxColor = mult > 1 ? 0xFFB84D : (PRODUCT_FX_COLORS[it.product.id] || 0xFFF2A6);
        let popLabel = mult > 1 ? `+${pts} ×2!` : `+${pts}`;
        if (this.comboCount >= CONFIG.scoring.comboMinStreak && this.comboCount % 2 === 1) {
          popLabel += ` Combo ×${this.comboCount}`;
        }
        const popFontSize = this.comboCount >= 8 ? 30 : this.comboCount >= 3 ? 28 : 26;
        this.spawnFloatingText(
          it.sprite.x,
          it.sprite.y - 18,
          popLabel,
          mult > 1 ? '#D9483B' : comboBonus > 0 ? '#C4590C' : '#3D2716',
          popFontSize
        );

        // Product thumbnail arcs smoothly toward HUD score capsule (clean visual without noisy sparkle burst)
        this.spawnFlyToHud(it.product.textureKey, it.sprite.x, it.sprite.y, it.sprite.scaleX);

        // Combo Game Juice: subtle player Q-bounce & gentle trauma micro-shake on milestones
        if (!prefersReducedMotion() && this.comboCount >= CONFIG.scoring.comboMinStreak) {
          if (this.isGrounded || this.powerupTimers.glide > 0) {
            this.tweens.killTweensOf(this.player);
            this.player.setScale(this.player.baseScaleX * 1.08, this.player.baseScaleY * 0.93);
            this.tweens.add({
              targets: this.player,
              scaleX: this.player.baseScaleX,
              scaleY: this.player.baseScaleY,
              duration: 140,
              ease: 'Back.easeOut',
            });
          }
          const isMilestone = this.comboCount === 3 || this.comboCount === 5 || this.comboCount === 8 || (this.comboCount >= 10 && this.comboCount % 5 === 0);
          if (isMilestone) {
            this.addCameraTrauma(Math.min(0.32, 0.16 + this.comboCount * 0.012));
          }
        }

        if (it.shadow) it.shadow.destroy();
        it.halo.destroy();
        it.sprite.destroy();
        this.items.splice(i, 1);
        continue;
      }

      if (it.sprite.x < -120) {
        if (it.shadow) it.shadow.destroy();
        it.halo.destroy();
        it.sprite.destroy();
        this.items.splice(i, 1);
      }
    }
  }

  updatePowerupPickups(dt) {
    const playerBox = this.getShrunkRect(this.player, 0.06);

    for (let i = this.powerups.length - 1; i >= 0; i--) {
      const pu = this.powerups[i];
      pu.phase += dt * 5.2;
      pu.sprite.x -= this.scrollSpeed * dt;
      if (pu.key === 'cowRush') {
        // Bouncy hopping cow pickup with dynamic contact shadow!
        const hop = Math.abs(Math.sin(pu.phase * 0.92)) * 28;
        pu.sprite.y = pu.baseY - hop;
        pu.sprite.setAngle(Math.cos(pu.phase * 0.92) * 8);
      } else {
        pu.sprite.y = pu.baseY + Math.sin(pu.phase) * 9;
        pu.sprite.setAngle(Math.sin(pu.phase * 0.7) * 5);
      }
      pu.halo.setPosition(pu.sprite.x, pu.sprite.y);
      pu.halo.setScale(1.0 + Math.sin(pu.phase * 1.3) * 0.12);

      if (pu.shadow) {
        const pLift = Math.max(0, this.groundY - pu.sprite.y);
        const sScale = Phaser.Math.Clamp(1.08 - pLift / 260, 0.34, 1.05);
        const sAlpha = Phaser.Math.Clamp(0.28 - (pLift / 260) * 0.19, 0.07, 0.28);
        pu.shadow.setPosition(pu.sprite.x, this.groundY - 2);
        pu.shadow.setScale(sScale, sScale);
        pu.shadow.setAlpha(sAlpha);
      }

      if (Phaser.Geom.Intersects.RectangleToRectangle(playerBox, pu.sprite.getBounds())) {
        this.activatePowerup(pu.key, pu.sprite.x, pu.sprite.y);
        if (pu.shadow) pu.shadow.destroy();
        pu.halo.destroy();
        pu.sprite.destroy();
        this.powerups.splice(i, 1);
        continue;
      }

      if (pu.sprite.x < -130) {
        if (pu.shadow) pu.shadow.destroy();
        pu.halo.destroy();
        pu.sprite.destroy();
        this.powerups.splice(i, 1);
      }
    }
  }

  activatePowerup(key, x, y) {
    const def = CONFIG.powerups[key];
    this.powerupTimers[key] = def.durationSec;
    if (key !== 'magnet') {
      this.score += CONFIG.scoring.powerupBonus;
    }
    UI.popHudScore(false);

    let ringColor = 0x7BC3FA;
    if (key === 'cowRush') {
      ringColor = 0xFF9447;
      SFX.powerup('cowRush');
      UI.showPowerupBanner('騎著哞哞無敵衝刺 ×2！障礙通通一撞飛天！', 'theme-cow');
      this.spawnFloatingText(x, y - 24, '騎哞哞衝刺 ×2!', '#D9483B', 30);
      this.spawnBurst(x, y, 0xFF9447, 16, true);
    } else if (key === 'glide') {
      ringColor = 0xFFE07D;
      SFX.powerup('glide');
      const { minY, maxY } = this.getGlideBounds();
      this.glideTargetY = Phaser.Math.Clamp(this.player.y - 80, minY, maxY);
      this.nextGlideWaveMs = 260;
      UI.showPowerupBanner('變身阿拉滴！上下拖曳掃光空中美味！', 'theme-glide');
      this.spawnFloatingText(x, y - 24, '變身阿拉滴・上下拖曳!', '#C4590C', 30);
      this.spawnBurst(x, y, 0xFFE07D, 16, true);
    } else {
      // 優等生優格磁鐵：同時算作高價值商品（+30 分，計入戰利品與收集件數）＋ 磁吸 5 秒！
      ringColor = 0x7BC3FA;
      const mult = this.powerupTimers.cowRush > 0 ? CONFIG.powerups.cowRush.scoreMultiplier : 1;
      const yogurtPts = (def.bonusPoints || 30) * mult;
      this.score += yogurtPts;
      this.itemsCount += 1;
      const prodId = def.productId || 'yogurt_magnet';
      this.collectedMap[prodId] = (this.collectedMap[prodId] || 0) + 1;
      this.spawnFlyToHud(def.textureKey, x, y, 0.56);

      SFX.powerup('magnet');
      UI.showPowerupBanner(`優等生優格 +${yogurtPts} 分！磁吸 5 秒全開！`, 'theme-magnet');
      this.spawnFloatingText(x, y - 26, `+${yogurtPts} 磁吸 5 秒!`, '#1E63A6', 30);
      this.spawnBurst(x, y, 0x7BC3FA, 16, true);
    }

    // Activation punch: double concentric rings + brief micro-shake + transform pop
    this.spawnRing(x, y, ringColor, 0.25, 1.55, 0.36, 0.85);
    this.spawnRing(x, y, 0xFFFDF5, 0.18, 1.05, 0.26, 0.72);
    if (!prefersReducedMotion()) {
      this.cameras.main.shake(90, 0.0038);
    }

    this.updatePlayerVisualState(true);
    if (!prefersReducedMotion()) {
      this.tweens.killTweensOf(this.player);
      this.player.setScale(this.player.baseScaleX * 1.18, this.player.baseScaleY * 1.18);
      this.tweens.add({
        targets: this.player,
        scaleX: this.player.baseScaleX,
        scaleY: this.player.baseScaleY,
        duration: 210,
        ease: 'Back.easeOut',
      });
    }
    this.syncHudNow();
  }

  updateObstacles(dt) {
    const playerBox = this.getShrunkRect(this.player, CONFIG.physics.hitboxShrink);
    const isCowRush = this.powerupTimers.cowRush > 0;
    const isGlide = this.powerupTimers.glide > 0;
    const hasPostGlideShield = this.postGlideShieldSec > 0;

    for (let i = this.obstacles.length - 1; i >= 0; i--) {
      const ob = this.obstacles[i];
      ob.sprite.x -= (this.scrollSpeed + ob.speedExtra) * dt;

      if (ob.type === 'germ') {
        ob.phase += dt * ob.oscFreq;
        const { minY, maxY } = this.getGlideBounds();
        ob.sprite.y = Phaser.Math.Clamp(
          ob.baseY + Math.sin(ob.phase) * ob.oscAmp,
          minY - 24,
          this.groundY - 56
        );
        if (ob.shadow) {
          ob.shadow.setPosition(ob.sprite.x, this.groundY - 2);
          const hNorm = Phaser.Math.Clamp((this.groundY - ob.sprite.y) / 240, 0.2, 1);
          ob.shadow.setScale(1.15 - hNorm * 0.45, 1);
        }

        // First-time encounter alert for floating Evil Germ!
        if (!this.hasShownGermHint && ob.sprite.x < this.worldW - 40) {
          this.hasShownGermHint = true;
          UI.showFirstGermHint();
        }
      } else {
        if (ob.type === 'tractor') {
          ob.phase += dt * 16;
          ob.sprite.y = ob.baseY + Math.sin(ob.phase) * 1.5;
        }
        if (ob.shadow) ob.shadow.setPosition(ob.sprite.x, this.groundY + 1);
      }

      const obBox = this.getShrunkRect(ob.sprite, CONFIG.physics.hitboxShrink);
      if (Phaser.Geom.Intersects.RectangleToRectangle(playerBox, obBox)) {
        if (ob.type === 'germ') {
          // Floating Evil Germ collision rules:
          if (isCowRush || isGlide) {
            // Invincible: knock germ flying with bonus points!
            this.knockObstacleAway(ob, true);
            this.obstacles.splice(i, 1);
            continue;
          } else if (this.germInvulnSec <= 0 && !hasPostGlideShield) {
            // Normal state: deduct score (never negative), 0.8s invuln, bounce germ away!
            this.handleGermScorePenalty(ob);
            this.obstacles.splice(i, 1);
            continue;
          }
        } else {
          // Ground Obstacle (Hay / Tractor) collision rules:
          if (isCowRush) {
            this.knockObstacleAway(ob, true);
            this.obstacles.splice(i, 1);
            continue;
          } else if (isGlide || hasPostGlideShield) {
            // Protected during Aladdin glide or 0.8s post-landing shield!
            this.knockObstacleAway(ob, false);
            this.obstacles.splice(i, 1);
            continue;
          } else {
            this.triggerGroundObstacleDeath(ob.deathReason);
            return;
          }
        }
      }

      if (ob.sprite.x < -180) {
        if (ob.shadow) ob.shadow.destroy();
        ob.sprite.destroy();
        this.obstacles.splice(i, 1);
      }
    }
  }

  /* 邪惡菌扣分處理（不結束遊戲、最低扣至 0、0.8s 無敵防連扣、受擊閃爍＋短頓幀＋表情彈開） */
  handleGermScorePenalty(ob) {
    const penalty = CONFIG.obstacles.germ.scorePenalty;
    this.score = Math.max(0, this.score - penalty);
    this.germInvulnSec = CONFIG.physics.germInvulnSec;
    this.germFlashTimer = 0.28;
    this.comboCount = 0;
    UI.hideCombo();
    UI.popHudScore(true);
    UI.flashGermHit();

    SFX.germPenalty();
    if (!prefersReducedMotion()) {
      this.hitStopTimer = 0.035;
      this.cameras.main.shake(160, 0.0068);
      this.tweens.killTweensOf(this.player);
      this.player.setScale(this.player.baseScaleX * 1.14, this.player.baseScaleY * 0.86);
      this.tweens.add({
        targets: this.player,
        scaleX: this.player.baseScaleX,
        scaleY: this.player.baseScaleY,
        duration: 180,
        ease: 'Back.easeOut',
      });
    }

    this.spawnFloatingText(ob.sprite.x, ob.sprite.y - 26, `-${penalty}`, '#E02424', 34);
    this.spawnRing(ob.sprite.x, ob.sprite.y, 0xC68CFF, 0.24, 1.32, 0.30, 0.85);
    this.spawnBurst(ob.sprite.x, ob.sprite.y, 0xB37FEB, 12, true);

    if (ob.shadow) ob.shadow.destroy();
    ob.sprite.setTexture(CONFIG.obstacles.germ.textureScared);
    ob.sprite.setDepth(26);

    this.knockedList.push({
      sprite: ob.sprite,
      vx: 380,
      vy: -340,
      rotSpeed: 480,
      fadeOut: true,
      life: 0.55,
      maxLife: 0.55,
    });
    this.syncHudNow();
  }

  knockObstacleAway(ob, awardBonus = true) {
    SFX.knockback();
    if (ob.shadow) ob.shadow.destroy();

    if (awardBonus) {
      this.cowKnockCount += 1;
      const mult = this.powerupTimers.cowRush > 0 ? CONFIG.powerups.cowRush.scoreMultiplier : 1;
      const bonus = CONFIG.scoring.cowKnockBonus * mult;
      this.score += bonus;
      UI.popHudScore(false);
      this.spawnFloatingText(ob.sprite.x, ob.sprite.y - 36, `撞飛! +${bonus}`, '#D9483B', 30);
    }

    if (!prefersReducedMotion()) {
      this.hitStopTimer = 0.04;
      this.cameras.main.shake(95, 0.0055);
    }

    if (ob.type === 'germ') {
      ob.sprite.setTexture(CONFIG.obstacles.germ.textureScared);
    }
    ob.sprite.setDepth(26);
    ob.sprite.setAlpha(1);
    this.spawnRing(ob.sprite.x, ob.sprite.y - 18, 0xFFB84D, 0.25, 1.48, 0.30, 0.9);
    this.spawnRing(ob.sprite.x, ob.sprite.y - 18, 0xFFFDF5, 0.16, 0.98, 0.22, 0.72);
    this.spawnBurst(ob.sprite.x, ob.sprite.y - 20, 0xFFB84D, 14, true);

    this.knockedList.push({
      sprite: ob.sprite,
      vx: 640 + Math.random() * 240,
      vy: -680 - Math.random() * 180,
      rotSpeed: 640 * (Math.random() < 0.5 ? 1 : -1),
      fadeOut: false,
    });
  }

  updateKnockedEntities(dt) {
    for (let i = this.knockedList.length - 1; i >= 0; i--) {
      const k = this.knockedList[i];
      k.vy += 1500 * dt;
      k.sprite.x += k.vx * dt;
      k.sprite.y += k.vy * dt;
      k.sprite.angle += k.rotSpeed * dt;

      if (k.fadeOut) {
        k.life -= dt;
        k.sprite.setAlpha(Math.max(0, k.life / k.maxLife));
        if (k.life <= 0) {
          k.sprite.destroy();
          this.knockedList.splice(i, 1);
          continue;
        }
      }

      if (
        k.sprite.x > this.worldW + 200 ||
        k.sprite.x < -200 ||
        k.sprite.y < -220 ||
        k.sprite.y > this.worldH + 220
      ) {
        k.sprite.destroy();
        this.knockedList.splice(i, 1);
      }
    }
  }

  /* --------------------------------------------------------------------------
     浮動文字與粒子特效
     -------------------------------------------------------------------------- */
  spawnFloatingText(x, y, text, color = '#3D2716', fontSize = 26) {
    const label = this.add
      .text(x, y, text, {
        fontFamily: 'Fredoka, Noto Sans TC, sans-serif',
        fontSize: `${fontSize}px`,
        fontStyle: 'bold',
        color,
        stroke: '#FFFDF7',
        strokeThickness: 6,
      })
      .setOrigin(0.5)
      .setDepth(32);

    this.tweens.add({
      targets: label,
      y: y - 56,
      alpha: 0,
      scale: 1.15,
      duration: 700,
      ease: 'Cubic.easeOut',
      onComplete: () => label.destroy(),
    });
  }

  spawnBurst(x, y, tint, count = 6) {
    if (prefersReducedMotion()) return;
    for (let i = 0; i < count; i++) {
      let sp = this.particlePool.pop();
      if (sp) {
        sp.setTexture('fx_spark').setPosition(x, y).setVisible(true).setAlpha(1);
      } else {
        sp = this.add.image(x, y, 'fx_spark').setDepth(28);
      }
      sp.setTint(tint);
      const ang = Math.random() * Math.PI * 2;
      const spd = 75 + Math.random() * 185;
      const baseScale = 0.36 + Math.random() * 0.54;
      sp.setScale(baseScale);
      sp.setAngle(Math.random() * 360);
      const life = 0.32 + Math.random() * 0.24;
      this.particles.push({
        sprite: sp,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 52,
        rotSpeed: (Math.random() - 0.5) * 320,
        baseScale,
        life,
        maxLife: life,
      });
    }
  }

  updateParticles(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        p.sprite.setVisible(false);
        this.particlePool.push(p.sprite);
        this.particles.splice(i, 1);
        continue;
      }
      p.sprite.x += p.vx * dt;
      p.sprite.y += p.vy * dt;
      if (p.isDust) {
        p.vy *= 0.94;
        const ratio = Math.max(0, p.life / p.maxLife);
        p.sprite.setAlpha(ratio * 0.72);
        p.sprite.setScale((p.baseScale || 0.5) * (1.35 - ratio * 0.45));
      } else {
        p.vy += 340 * dt;
        const ratio = Math.max(0, p.life / p.maxLife);
        p.sprite.setAlpha(ratio);
        p.sprite.setScale((p.baseScale || 0.5) * (0.45 + ratio * 0.55));
      }
      p.sprite.angle += (p.rotSpeed || 0) * dt;
    }
  }

  /* 物件池化擴散衝擊光環（吃商品、二段跳踏氣、觸控波紋、道具／撞擊衝擊波） */
  spawnRing(x, y, tint = 0xFFFDF5, startScale = 0.2, endScale = 1.0, duration = 0.28, startAlpha = 0.72) {
    if (prefersReducedMotion()) return;
    let sp = this.ringPool.pop();
    if (sp) {
      sp.setPosition(x, y).setVisible(true);
    } else {
      sp = this.add.image(x, y, 'fx_ring').setDepth(27);
    }
    sp.setTint(tint).setScale(startScale).setAlpha(startAlpha);
    this.rings.push({
      sprite: sp,
      startScale,
      endScale,
      startAlpha,
      life: duration,
      maxLife: duration,
    });
  }

  updateRings(dt) {
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.life -= dt;
      if (r.life <= 0) {
        r.sprite.setVisible(false);
        this.ringPool.push(r.sprite);
        this.rings.splice(i, 1);
        continue;
      }
      const t = 1 - r.life / r.maxLife;
      const eased = 1 - Math.pow(1 - t, 2.2);
      r.sprite.setScale(Phaser.Math.Linear(r.startScale, r.endScale, eased));
      r.sprite.setAlpha(r.startAlpha * (1 - t));
    }
  }

  /* --------------------------------------------------------------------------
     Trauma 平滑鏡頭微震、跑動塵土、跳躍殘影、商品飛向 HUD、障礙預警、慶祝粒子
     -------------------------------------------------------------------------- */
  addCameraTrauma(amount = 0.25) {
    if (prefersReducedMotion()) return;
    this.cameraTrauma = Phaser.Math.Clamp((this.cameraTrauma || 0) + amount, 0, 1);
  }

  updateCameraShake(realDt) {
    const cam = this.cameras.main;
    const cx = (this.worldW || 1024) / 2;
    const cy = (this.worldH || 600) / 2;
    if (prefersReducedMotion() || !this.cameraTrauma || this.cameraTrauma <= 0.001) {
      this.cameraTrauma = 0;
      cam.centerOn(cx, cy);
      return;
    }
    this.cameraTrauma = Math.max(0, this.cameraTrauma - 1.85 * realDt);
    const shake = this.cameraTrauma * this.cameraTrauma;
    this.cameraShakeTime = (this.cameraShakeTime || 0) + realDt * 34;
    const ox = Math.sin(this.cameraShakeTime * 1.7) * 11 * shake;
    const oy = Math.sin(this.cameraShakeTime * 2.3) * 7 * shake;
    cam.centerOn(cx + ox, cy + oy);
  }

  spawnDustPuff(x, y, count = 2) {
    if (prefersReducedMotion()) return;
    for (let i = 0; i < count; i++) {
      let sp = this.particlePool.pop();
      if (sp) {
        sp.setTexture('fx_dust_puff').setPosition(x + Phaser.Math.Between(-8, 8), y).setVisible(true).setAlpha(0.75);
      } else {
        sp = this.add.image(x + Phaser.Math.Between(-8, 8), y, 'fx_dust_puff').setDepth(21);
      }
      sp.clearTint();
      const baseScale = 0.42 + Math.random() * 0.34;
      sp.setScale(baseScale).setAngle(Phaser.Math.Between(-18, 18));
      const life = 0.26 + Math.random() * 0.16;
      this.particles.push({
        sprite: sp,
        vx: -(70 + Math.random() * 90),
        vy: -(24 + Math.random() * 42),
        rotSpeed: (Math.random() - 0.5) * 60,
        baseScale,
        isDust: true,
        life,
        maxLife: life,
      });
    }
  }

  spawnAfterimage(startAlpha = 0.32) {
    if (prefersReducedMotion() || !this.player || !this.player.texture) return;
    const ch = getCharacterById(this.skinId);
    let sp = this.afterimagePool.pop();
    const texKey = this.player.texture.key;
    const frameName = this.player.frame ? this.player.frame.name : 0;
    if (sp) {
      sp.setTexture(texKey, frameName).setPosition(this.player.x, this.player.y).setVisible(true);
    } else {
      sp = this.add.image(this.player.x, this.player.y, texKey, frameName).setOrigin(0.5, 1).setDepth(19);
    }
    sp.setScale(this.player.scaleX, this.player.scaleY)
      .setAngle(this.player.angle)
      .setTint(ch.trailTint)
      .setAlpha(startAlpha);
    this.afterimages.push({
      sprite: sp,
      startAlpha,
      life: 0.20,
      maxLife: 0.20,
    });
  }

  updateAfterimages(dt) {
    for (let i = this.afterimages.length - 1; i >= 0; i--) {
      const a = this.afterimages[i];
      a.life -= dt;
      if (a.life <= 0) {
        a.sprite.setVisible(false);
        this.afterimagePool.push(a.sprite);
        this.afterimages.splice(i, 1);
        continue;
      }
      a.sprite.x -= this.scrollSpeed * 0.35 * dt;
      a.sprite.setAlpha(a.startAlpha * (a.life / a.maxLife));
    }
  }

  /* 商品縮圖弧線飛向左上角 HUD 分數區 */
  spawnFlyToHud(textureKey, x, y, startScale = 0.5) {
    if (prefersReducedMotion()) return;
    const sp = this.add.image(x, y, textureKey).setDepth(30).setScale(startScale * 0.85);
    const tx = 148;
    const ty = this.bgTop + 44;
    const cx = (x + tx) * 0.5 - 30;
    const cy = Math.min(y, ty) - 70;
    this.flyItems.push({
      sprite: sp,
      x0: x,
      y0: y,
      cx,
      cy,
      tx,
      ty,
      startScale: startScale * 0.85,
      t: 0,
      duration: 0.42,
    });
  }

  updateFlyItems(dt) {
    for (let i = this.flyItems.length - 1; i >= 0; i--) {
      const f = this.flyItems[i];
      f.t += dt / f.duration;
      if (f.t >= 1) {
        f.sprite.destroy();
        this.flyItems.splice(i, 1);
        UI.popHudScore(false);
        continue;
      }
      const u = 1 - Math.pow(1 - f.t, 2.2);
      const inv = 1 - u;
      const bx = inv * inv * f.x0 + 2 * inv * u * f.cx + u * u * f.tx;
      const by = inv * inv * f.y0 + 2 * inv * u * f.cy + u * u * f.ty;
      f.sprite.setPosition(bx, by);
      f.sprite.setScale(Phaser.Math.Linear(f.startScale, f.startScale * 0.36, u));
      f.sprite.setAlpha(1 - Math.max(0, (u - 0.72) / 0.28));
    }
  }

  /* 地面障礙（稻草堆／曳引機）進場前右側親子柔和預警標牌 */
  updateObstacleWarning(dt) {
    if (!this.warnBadge) return;
    let approaching = false;
    for (let i = 0; i < this.obstacles.length; i++) {
      const ob = this.obstacles[i];
      if (ob.isFatal && ob.sprite.x >= this.worldW - 14 && ob.sprite.x <= this.worldW + 240) {
        approaching = true;
        break;
      }
    }
    if (!approaching || this.powerupTimers.cowRush > 0 || this.powerupTimers.glide > 0) {
      this.warnBadge.setVisible(false);
      return;
    }
    this.warnPulsePhase = (this.warnPulsePhase || 0) + dt * 11;
    const pulse = 1 + Math.sin(this.warnPulsePhase) * 0.14;
    this.warnBadge
      .setVisible(true)
      .setPosition(this.worldW - 52, this.groundY - 52)
      .setScale(prefersReducedMotion() ? 0.92 : pulse * 0.92)
      .setAlpha(0.92);
  }

  /* 隨速度漸進淡入速度線（高速奔跑微淡入，騎牛衝刺 ×2 全開＋極輕微震動節奏） */
  updateSpeedLines(dt, isCowRush) {
    if (prefersReducedMotion()) {
      for (let i = 0; i < this.speedLines.length; i++) this.speedLines[i].sprite.setVisible(false);
      return;
    }
    const speedRatio = Phaser.Math.Clamp((this.scrollSpeed - 440) / 220, 0, 1);
    const activeCount = isCowRush ? this.speedLines.length : Math.round(speedRatio * 5);
    if (isCowRush && Math.random() < dt * 8) {
      this.addCameraTrauma(0.06);
    }

    for (let i = 0; i < this.speedLines.length; i++) {
      const line = this.speedLines[i];
      const show = i < activeCount;
      if (!show) {
        line.sprite.setVisible(false);
        continue;
      }
      const targetAlpha = isCowRush ? line.alpha : line.alpha * (0.28 + speedRatio * 0.5);
      if (!line.sprite.visible) {
        line.sprite.setVisible(true);
        line.sprite.setPosition(Math.random() * this.worldW, this.bgTop + this.bgDisplayH * line.yRatio);
      }
      line.sprite.setAlpha(targetAlpha);
      line.sprite.x -= line.speed * (isCowRush ? 1.15 : 0.85) * dt;
      if (line.sprite.x < -200) {
        line.sprite.x = this.worldW + 120 + Math.random() * 240;
        line.sprite.y = this.bgTop + this.bgDisplayH * (0.1 + Math.random() * 0.78);
      }
    }
  }

  /* 角色貼身道具倒數光弧（Diegetic Arc）、阿拉滴高度引導標記、磁鐵牽引奶光 */
  drawDiegeticPowerupVisuals() {
    const g = this.powerupRingGfx;
    if (!g) return;
    g.clear();

    const px = this.player.x;
    const py = this.player.y - 54;

    // 1. Magnet pull trails from attracted products to player
    if (this.powerupTimers.magnet > 0) {
      g.lineStyle(3, 0x8ED4F6, 0.42);
      for (let i = 0; i < this.items.length; i++) {
        const it = this.items[i];
        if (it.isPulled) {
          g.beginPath();
          g.moveTo(it.sprite.x, it.sprite.y);
          g.lineTo(px, py);
          g.strokePath();
        }
      }
    }

    // 2. Aladdin Glide altitude guide marker (shows target drag altitude clearly for kids!)
    if (this.powerupTimers.glide > 0) {
      const gy = this.glideTargetY - 54;
      const guideAlpha = this.isDraggingGlide ? 0.65 : 0.34;
      g.lineStyle(2.5, 0xFFE07D, guideAlpha);
      g.beginPath();
      g.moveTo(px + 54, gy);
      g.lineTo(px + 94, gy);
      g.strokePath();
      g.fillStyle(0xFFF6C2, guideAlpha + 0.15);
      g.fillCircle(px + 54, gy, 5);
    }

    // 3. Diegetic radial countdown arc around player for primary active powerup
    const primaryKey =
      this.powerupTimers.cowRush > 0
        ? 'cowRush'
        : this.powerupTimers.glide > 0
          ? 'glide'
          : this.powerupTimers.magnet > 0
            ? 'magnet'
            : null;

    if (!primaryKey) return;

    const rem = this.powerupTimers[primaryKey];
    const def = CONFIG.powerups[primaryKey];
    const ratio = Phaser.Math.Clamp(rem / def.durationSec, 0, 1);
    const isWarn = rem <= def.warningSec;
    const radius = primaryKey === 'cowRush' ? 76 : 70;
    const color = isWarn
      ? 0xFF5A4E
      : primaryKey === 'cowRush'
        ? 0xFF9447
        : primaryKey === 'glide'
          ? 0xFFE07D
          : 0x62B6F5;

    // Subtle track arc
    g.lineStyle(4, 0xFFFDF5, 0.22);
    g.beginPath();
    g.arc(px, py, radius, 0, Math.PI * 2, false);
    g.strokePath();

    // Remaining duration progress arc (starts at top -90 deg, sweeps clockwise)
    const startAng = -Math.PI / 2;
    const endAng = startAng + Math.PI * 2 * ratio;
    const pulseAlpha = isWarn && !prefersReducedMotion()
      ? 0.65 + Math.sin(this.elapsedSec * 22) * 0.32
      : 0.85;
    g.lineStyle(isWarn ? 6 : 4.5, color, pulseAlpha);
    g.beginPath();
    g.arc(px, py, radius, startAng, endAng, false);
    g.strokePath();
  }

  syncHudNow() {
    const st = CONFIG.stations[this.currentStationIndex] || CONFIG.stations[0];
    const activePowerups = [];
    ['cowRush', 'glide', 'magnet'].forEach((k) => {
      if (this.powerupTimers[k] > 0) {
        const def = CONFIG.powerups[k];
        activePowerups.push({
          hudLabel: def.hudLabel,
          imgPath: def.imgPath,
          barClass: def.barClass,
          remaining: this.powerupTimers[k],
          duration: def.durationSec,
          warningSec: def.warningSec,
        });
      }
    });

    UI.updateHud({
      score: Math.floor(this.score),
      stationLabel: st.label,
      itemsCount: this.itemsCount,
      distanceM: Math.floor(this.distanceM),
      elapsedSec: Math.floor(this.elapsedSec),
      activePowerups,
      isGlideActive: this.powerupTimers.glide > 0,
      isGlideWarning:
        this.powerupTimers.glide > 0 &&
        this.powerupTimers.glide <= CONFIG.powerups.glide.warningSec,
    });
  }
}

/* ============================================================================
   啟動 Phaser 3 應用程式
   ============================================================================ */
window.addEventListener('DOMContentLoaded', () => {
  UI.init();

  const gameConfig = {
    type: Phaser.AUTO,
    parent: 'phaser-root',
    width: window.innerWidth,
    height: window.innerHeight,
    transparent: true,
    antialias: true,
    roundPixels: false,
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.NO_CENTER,
    },
    scene: [MilkdropGameScene],
  };

  window.MILKDROP_GAME = new Phaser.Game(gameConfig);
  window.MILKDROP_CONFIG = CONFIG;
  // Expose kiosk helpers cleanly for QA verification
  window.MILKDROP_UI = UI;
  window.MILKDROP_APP = APP;
  window.MILKDROP_SFX = SFX;
});
