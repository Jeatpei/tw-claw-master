export const MACHINES = [
  {
    id: 'plush',
    name: '萌萌絨毛巨無霸台',
    shortName: '絨毛布偶台',
    badge: '入門必夾',
    cost: 10,
    guarantee: 100, // NT$100 保夾 (10夾)
    baseGrip: 0.58,
    accent: '#ff4f8b',
    accent2: '#46f0d2',
    cabinetBg: ['#23123a', '#160d2a'],
    marqueeText: '★ 台灣夜市萌萌娃娃機 ★ 保夾必出 ★',
    desc: '手感軟Q彈跳，好抓好甩爪！集滿 NT$100 啟動黃金鎖爪保夾。',
    prizes: [
      { id: 'blackbear', name: '台灣黑熊布偶', emoji: '🐻', shape: 'round', r: 27, weight: 0.45, value: 45, rarity: 'SR', color: '#2b2d3c', trim: '#f8fafc', belly: '#ffffff', tag: '招牌必夾', quote: '「胸口白色大 V 字！喝珍奶最配我～」' },
      { id: 'leopardcat', name: '石虎麻吉抱枕', emoji: '🐆', shape: 'round', r: 26, weight: 0.42, value: 50, rarity: 'SR', color: '#e5a94c', trim: '#5c3a17', belly: '#fef3c7', tag: '保育萌王', quote: '「額頭兩條白線超好認，快帶我回家！」' },
      { id: 'boba', name: '黑糖珍奶娃娃', emoji: '🧋', shape: 'cup', r: 25, weight: 0.38, value: 35, rarity: 'R', color: '#d8a46f', trim: '#3f220e', belly: '#fef0d5', tag: '微糖少冰', quote: '「Q彈珍珠都在肚子裡，捏一下會啾啾叫！」' },
      { id: 'shiba', name: '柴犬麻糬枕', emoji: '🐕', shape: 'round', r: 26, weight: 0.44, value: 40, rarity: 'R', color: '#e89643', trim: '#fff7ed', belly: '#fffbeb', tag: '超軟Q', quote: '「汪！快把我放在展示牆最顯眼的地方！」' },
      { id: 'dino', name: '夜市恐龍小綠', emoji: '🦖', shape: 'round', r: 25, weight: 0.40, value: 35, rarity: 'R', color: '#38b778', trim: '#facc15', belly: '#d9f99d', tag: '人氣款', quote: '「吼～人家其實很溫柔，只怕被戳肚子！」' },
      { id: 'orangecat', name: '招財胖橘貓', emoji: '🐱', shape: 'round', r: 28, weight: 0.50, value: 55, rarity: 'SSR', color: '#f58426', trim: '#fff3e0', belly: '#ffedd5', tag: '重磅胖橘', quote: '「十隻橘貓九隻胖，剩下一隻正在夾娃娃機裡！」' }
    ]
  },
  {
    id: 'snacks',
    name: '零食山崩巨無霸場',
    shortName: '零食山崩場',
    badge: '超爽推倒',
    cost: 10,
    guarantee: 80, // NT$80 保夾
    baseGrip: 0.62,
    accent: '#ff9626',
    accent2: '#ffe14d',
    cabinetBg: ['#2c180f', '#1a0e0a'],
    marqueeText: '★ 夜市零食山崩場 ★ 槍位一拖就出 ★',
    desc: '超人氣台灣零食場！善用「頓點勾邊」跟「山崩推倒」，一次出兩包不是夢！',
    prizes: [
      { id: 'kuaikuai', name: '綠色乖乖大包', emoji: '🟢', shape: 'box', r: 26, weight: 0.36, value: 45, rarity: 'SSR', color: '#16a34a', trim: '#fef08a', belly: '#dcfce7', tag: '機台守護神', quote: '「放在電腦或展示櫃上，保證一整年乖乖不當機！」' },
      { id: 'oysterchips', name: '蚵仔煎洋芋片', emoji: '🍟', shape: 'box', r: 26, weight: 0.34, value: 30, rarity: 'R', color: '#e11d48', trim: '#fde047', belly: '#ffe4e6', tag: '經典古早味', quote: '「打開就是滿滿夜市鐵板香，越吃越涮嘴！」' },
      { id: 'puff', name: '小泡芙牛奶盒', emoji: '🧁', shape: 'box', r: 25, weight: 0.40, value: 35, rarity: 'R', color: '#2563eb', trim: '#bfdbfe', belly: '#eff6ff', tag: '好拖好翻', quote: '「酥脆外殼包滿滿牛奶餡，盒裝最愛翻滾出洞！」' },
      { id: 'noodle', name: '科學麵大禮包', emoji: '🍜', shape: 'box', r: 26, weight: 0.35, value: 32, rarity: 'R', color: '#dc2626', trim: '#ffffff', belly: '#fef2f2', tag: '捏碎撒粉', quote: '「小時候福利社必買！捏碎加胡椒粉才是靈魂！」' },
      { id: 'sarsaparilla', name: '黑松沙士巨無霸', emoji: '🥫', shape: 'cup', r: 24, weight: 0.48, value: 38, rarity: 'SR', color: '#991b1b', trim: '#fbbf24', belly: '#fef3c7', tag: '冰涼暢快', quote: '「喀嗤拉開！運動完喝一口最過癮～」' },
      { id: 'pineapplecake', name: '金鑽鳳梨酥盒', emoji: '🍍', shape: 'box', r: 27, weight: 0.46, value: 55, rarity: 'SR', color: '#d97706', trim: '#fef08a', belly: '#fffbeb', tag: '伴手禮王', quote: '「旺來旺來！夾到這盒今天手氣一路旺！」' }
    ]
  },
  {
    id: 'figures',
    name: '地下街一番賞公仔台',
    shortName: '公仔盒玩台',
    badge: '技術甩爪',
    cost: 10,
    guarantee: 140, // NT$140 保夾
    baseGrip: 0.50,
    accent: '#9b5cff',
    accent2: '#22d3ee',
    cabinetBg: ['#141236', '#0b0a22'],
    marqueeText: '★ 台北地下街公仔限定台 ★ 頓點高手場 ★',
    desc: '重磅盒玩公仔台！考驗「左右甩爪拋物線」與「二段頓點收爪」的真功夫！',
    prizes: [
      { id: 'mecha', name: '機甲大魔神盒', emoji: '🤖', shape: 'box', r: 28, weight: 0.58, value: 75, rarity: 'SSR', color: '#3b82f6', trim: '#f43f5e', belly: '#dbeafe', tag: 'A賞大盒', quote: '「超合金重量感！用甩爪把它甩過擋板超帥！」' },
      { id: 'beastbox', name: '台灣神獸盲盒', emoji: '🐉', shape: 'box', r: 25, weight: 0.46, value: 60, rarity: 'SR', color: '#7c3aed', trim: '#fde047', belly: '#ede9fe', tag: '隱藏版機率', quote: '「會開出石虎劍客還是黑熊武士呢？」' },
      { id: 'handheld', name: '復古像素掌機', emoji: '🎮', shape: 'box', r: 25, weight: 0.44, value: 65, rarity: 'SR', color: '#475569', trim: '#38bdf8', belly: '#e2e8f0', tag: '懷舊魂', quote: '「B-A-Start！放假就是要打懷舊神作！」' },
      { id: 'skatefig', name: '霓虹滑板公仔', emoji: '🛹', shape: 'box', r: 26, weight: 0.48, value: 58, rarity: 'R', color: '#06b6d4', trim: '#f472b6', belly: '#cffafe', tag: '潮玩限定', quote: '「酷炫夜光塗裝，擺在桌上回頭率 100%！」' },
      { id: 'maneki', name: '黃金招財貓盒', emoji: '🐾', shape: 'box', r: 26, weight: 0.52, value: 80, rarity: 'SSR', color: '#eab308', trim: '#dc2626', belly: '#fef9c3', tag: '開運必收', quote: '「左手招福右手招財，放操盤室旁邊超合適！」' },
      { id: 'daruma', name: '大吉必勝達摩', emoji: '🏮', shape: 'round', r: 25, weight: 0.50, value: 62, rarity: 'SR', color: '#dc2626', trim: '#facc15', belly: '#fee2e2', tag: '圓滾好翻', quote: '「不倒翁造型超愛往洞口滾，抓準角度一發入魂！」' }
    ]
  },
  {
    id: 'legend',
    name: '黃金藍眼淚傳說台',
    shortName: '傳說黃金台',
    badge: '頂級藏品',
    cost: 20,
    guarantee: 160, // NT$160 保夾 (8夾)
    baseGrip: 0.54,
    accent: '#fbbf24',
    accent2: '#38bdf8',
    cabinetBg: ['#0b1930', '#060d1b'],
    marqueeText: '★ VIP 黃金藍眼淚傳說台 ★ 稀有閃亮藏品 ★',
    desc: '雙倍代幣挑戰台灣限定夢幻閃亮藏品！每隻都是展示牆鎮店之寶！',
    prizes: [
      { id: 'goldbear', name: '黃金台灣黑熊', emoji: '👑', shape: 'round', r: 28, weight: 0.56, value: 140, rarity: 'UR', color: '#eab308', trim: '#fef08a', belly: '#fffbeb', tag: '鎮店之寶', quote: '「純金光澤台灣黑熊！全場只有高手才夾得到！」' },
      { id: 'whaleshark', name: '藍眼淚星光鯨鯊', emoji: '🐋', shape: 'round', r: 29, weight: 0.54, value: 150, rarity: 'UR', color: '#0284c7', trim: '#7dd3fc', belly: '#e0f2fe', tag: '馬祖限定', quote: '「身上閃著馬祖藍眼淚微光，夜晚放在展示牆超美！」' },
      { id: 'snow101', name: '101 霓虹水晶球', emoji: '🗼', shape: 'cup', r: 26, weight: 0.52, value: 120, rarity: 'SSR', color: '#0ea5e9', trim: '#fde047', belly: '#f0f9ff', tag: '跨年煙火', quote: '「搖一下就會飄起台北 101 跨年金色煙火！」' },
      { id: 'goldglove', name: '操場冠軍金手套', emoji: '🏆', shape: 'round', r: 26, weight: 0.48, value: 110, rarity: 'SSR', color: '#f59e0b', trim: '#fef3c7', belly: '#fffbeb', tag: '體育榮譽', quote: '「體育老師專屬榮譽紀念！全班羨慕到尖叫！」' },
      { id: 'ingot', name: '發財金元寶抱枕', emoji: '🪙', shape: 'box', r: 27, weight: 0.55, value: 130, rarity: 'SSR', color: '#d97706', trim: '#fef08a', belly: '#fef9c3', tag: '財源滾滾', quote: '「抱著它看台股，天天紅燈漲停板！」' },
      { id: 'stardragon', name: '星光夜市神龍', emoji: '🐲', shape: 'round', r: 28, weight: 0.58, value: 160, rarity: 'UR', color: '#6366f1', trim: '#facc15', belly: '#e0e7ff', tag: '夢幻傳說', quote: '「集齊傳說星光龍，你就是名符其實的台灣夾神！」' }
    ]
  }
];

export const PRIZE_BY_ID = {};
for (const m of MACHINES) {
  for (const p of m.prizes) {
    PRIZE_BY_ID[p.id] = { ...p, machineId: m.id, machineName: m.shortName };
  }
}

export const TOTAL_UNIQUE_PRIZES = Object.keys(PRIZE_BY_ID).length;

export const RARITY_META = {
  R: { label: 'R 經典', color: '#38bdf8', bg: 'rgba(56,189,248,0.18)' },
  SR: { label: 'SR 稀有', color: '#c084fc', bg: 'rgba(192,132,252,0.22)' },
  SSR: { label: 'SSR 超稀有', color: '#fbbf24', bg: 'rgba(251,191,36,0.22)' },
  UR: { label: 'UR 傳說', color: '#fb7185', bg: 'rgba(251,113,133,0.26)' }
};

export const SKILL_TIPS = [
  '💡 甩爪神技：快速交替按「← / →」讓爪子擺盪超過 15°，趁向左甩動時按下爪，能把娃娃直接甩進洞口！',
  '⚡ 二段頓點收爪：爪子下降途中「再按一次抓！」，能精準在半空停住並收爪，抓頭或勾箱角超好用！',
  '🎯 槍位撿尾刀：沒一次夾起來別氣餒，娃娃滑到擋板旁邊就是「槍位」，下一夾輕鬆翻過擋板！',
  '🌟 保夾必出：每投幣一次就會累積保夾金額，滿額後爪子會發金光 100% 鎖死出洞！'
];
