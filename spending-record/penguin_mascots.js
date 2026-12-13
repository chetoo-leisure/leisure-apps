// 8 Adorable Multi-Costume Healing Baby Emperor Penguin Mascots (Koupen-chan / 正能量企鵝 inspired)
// Pure inline SVG with soft pastel watercolor gradients & gentle CSS micro-animations — zero external CDN needed.

const PENGUIN_COSTUMES = [
  {
    id: "hanamaru",
    name: "👑 花丸皇冠企鵝",
    badge: "預算獎勵官",
    quote: "今日打開帳單睇數已經超叻叻！（えらい！）蓋個大花丸俾你 💮",
  },
  {
    id: "pilot",
    name: "✈️ 里數機師企鵝",
    badge: "飛行里數隊長",
    quote: "簽賬又儲多咗獎賞錢同 Asia Miles 喇～離下次飛去旅行又近一步！",
  },
  {
    id: "chef",
    name: "🍔 美食小廚師企鵝",
    badge: "餐飲能量官",
    quote: "教書返工咁辛苦，食餐好西補充能量係滿分表現！（まんてん！）",
  },
  {
    id: "conductor",
    name: "🚇 鐵道車長企鵝",
    badge: "八達通＆出行長",
    quote: "朝早準時搭車返學超偉大！出發平安，嘟一聲順順利利～",
  },
  {
    id: "strawberry",
    name: "🍓 士多啤梨奶企鵝",
    badge: "訂閱＆小確幸",
    quote: "飲啖士多啤梨奶睇套戲放鬆下～適當娛樂令每日更有動力！",
  },
  {
    id: "futon",
    name: "🛌 棉被懶洋洋企鵝",
    badge: "慳錢守護神",
    quote: "匿喺軟綿綿被窩無亂洗錢，今日最努力最乖嗰個就係你～♪",
  },
  {
    id: "shopper",
    name: "🛍️ 暖頸巾買物企鵝",
    badge: "精明採購員",
    quote: "買齊日常所需照顧屋企同自己，精明又貼心，好叻叻呀！",
  },
  {
    id: "wizard",
    name: "🪄 魔法算盤企鵝",
    badge: "自動對數魔法師",
    quote: "いいことがあるおまじない～✨ Apple Pay 同月結單全部自動對齊晒！",
  }
];

function renderPenguinSVG(pose = "hanamaru", size = 128) {
  const uid = pose + "_" + Math.random().toString(36).slice(2, 7);

  // Special horizontal cozy futon posture
  if (pose === "futon") {
    return `<svg viewBox="0 0 180 150" width="${size}" height="${Math.round(size * 0.84)}" class="penguin-svg pose-futon" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="hood_${uid}" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#9BB0C1"/>
          <stop offset="100%" stop-color="#7E94A6"/>
        </linearGradient>
        <linearGradient id="quilt_${uid}" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#A7F3D0"/>
          <stop offset="100%" stop-color="#6EE7B7"/>
        </linearGradient>
      </defs>
      <!-- Soft shadow -->
      <ellipse cx="92" cy="134" rx="72" ry="10" fill="#CBD5E1" opacity="0.45"/>
      <!-- Soft cream pillow -->
      <rect x="16" y="92" width="66" height="34" rx="17" fill="#FEF3C7" stroke="#5C5356" stroke-width="2.6"/>
      <path d="M26 102 Q48 96 70 102" stroke="#FDE68A" stroke-width="3" fill="none" stroke-linecap="round"/>
      <!-- Penguin round head peeking from quilt -->
      <g class="pg-breathe">
        <ellipse cx="56" cy="86" rx="36" ry="32" fill="url(#hood_${uid})" stroke="#5C5356" stroke-width="2.8"/>
        <!-- White baby emperor cheek/face mask -->
        <path d="M27 89 C27 72, 43 70, 56 79 C69 70, 85 72, 85 89 C85 107, 71 114, 56 114 C41 114, 27 107, 27 89 Z" fill="#FFFDF9"/>
        <!-- Rosy cheeks -->
        <ellipse cx="36" cy="94" rx="7" ry="4.5" fill="#FDA4AF" opacity="0.78"/>
        <ellipse cx="76" cy="94" rx="7" ry="4.5" fill="#FDA4AF" opacity="0.78"/>
        <!-- Happy sleeping/blissful curved eyes (^ ^) -->
        <path d="M39 86 Q44 80 49 86" stroke="#3E3538" stroke-width="2.8" fill="none" stroke-linecap="round"/>
        <path d="M63 86 Q68 80 73 86" stroke="#3E3538" stroke-width="2.8" fill="none" stroke-linecap="round"/>
        <!-- Tiny golden beak -->
        <ellipse cx="56" cy="90" rx="5.2" ry="3.8" fill="#FBBF24" stroke="#5C5356" stroke-width="2"/>
        <!-- Tiny front flipper resting on pillow -->
        <path d="M38 110 Q28 118 36 123 Q47 124 52 114" fill="#8CA1B3" stroke="#5C5356" stroke-width="2.5" stroke-linecap="round"/>
        <!-- Fluffy mint quilt blanket over body -->
        <path d="M64 72 C76 54, 134 52, 156 80 C168 96, 166 124, 146 127 L64 127 C56 127, 56 88, 64 72 Z" fill="url(#quilt_${uid})" stroke="#5C5356" stroke-width="2.8"/>
        <!-- Cute quilt polka dots & fold -->
        <path d="M68 74 C62 94, 62 114, 68 126" stroke="#FFFDF9" stroke-width="5" fill="none" stroke-linecap="round"/>
        <circle cx="96" cy="84" r="4.5" fill="#FFFDF9" opacity="0.85"/>
        <circle cx="126" cy="78" r="4.5" fill="#FFFDF9" opacity="0.85"/>
        <circle cx="114" cy="104" r="4.5" fill="#FFFDF9" opacity="0.85"/>
        <circle cx="142" cy="100" r="4.5" fill="#FFFDF9" opacity="0.85"/>
        <circle cx="88" cy="112" r="4" fill="#FFFDF9" opacity="0.85"/>
      </g>
      <!-- Floating cozy music note -->
      <text x="136" y="42" font-size="20" fill="#F472B6" class="pg-float">♪</text>
      <text x="20" y="46" font-size="15" fill="#FBBF24" class="pg-float">✦</text>
    </svg>`;
  }

  const isPink = pose === "strawberry";
  const bodyTop = isPink ? "#F9B8CA" : "#9AB0C1";
  const bodyBot = isPink ? "#F299B2" : "#7C93A6";
  const wingFill = isPink ? "#F4A5BC" : "#889FB1";

  // Left & right wing postures per costume
  let wings = `
    <path class="pg-wing-l" d="M37 88 C18 76, 14 58, 25 53 C33 50, 42 64, 43 77 Z" fill="${wingFill}" stroke="#5C5356" stroke-width="2.7"/>
    <path class="pg-wing-r" d="M123 88 C142 76, 146 58, 135 53 C127 50, 118 64, 117 77 Z" fill="${wingFill}" stroke="#5C5356" stroke-width="2.7"/>
  `;
  if (pose === "conductor") {
    // Crisp salute with right wing (viewer's left) & ticket bag
    wings = `
      <path class="pg-wing-l" d="M40 82 C20 68, 22 48, 36 47 C45 47, 48 60, 44 72 Z" fill="${wingFill}" stroke="#5C5356" stroke-width="2.7"/>
      <path d="M122 86 C138 94, 140 112, 129 116 C121 118, 116 104, 118 93 Z" fill="${wingFill}" stroke="#5C5356" stroke-width="2.7"/>
    `;
  } else if (pose === "shopper" || pose === "chef") {
    wings = `
      <path class="pg-wing-l" d="M38 88 C19 86, 16 102, 27 108 C35 111, 43 101, 43 92 Z" fill="${wingFill}" stroke="#5C5356" stroke-width="2.7"/>
      <path class="pg-wing-r" d="M122 88 C141 86, 144 102, 133 108 C125 111, 117 101, 117 92 Z" fill="${wingFill}" stroke="#5C5356" stroke-width="2.7"/>
    `;
  }

  // Eyes expression
  let eyes = `
    <g class="pg-eyes">
      <ellipse cx="62" cy="70" rx="4.3" ry="4.8" fill="#3B3235"/>
      <circle cx="60.6" cy="68.4" r="1.5" fill="#FFFFFF"/>
      <ellipse cx="98" cy="70" rx="4.3" ry="4.8" fill="#3B3235"/>
      <circle cx="96.6" cy="68.4" r="1.5" fill="#FFFFFF"/>
    </g>
  `;
  if (pose === "chef") {
    eyes = `
      <path d="M57 70 Q62 64 67 70" stroke="#3B3235" stroke-width="3" fill="none" stroke-linecap="round"/>
      <path d="M93 70 Q98 64 103 70" stroke="#3B3235" stroke-width="3" fill="none" stroke-linecap="round"/>
    `;
  }

  // Costume layers (behind/on head & held props)
  let headwear = "";
  let outfit = "";
  let props = "";

  if (pose === "hanamaru") {
    headwear = `
      <!-- Cute Golden Crown -->
      <path d="M63 32 L67 16 L75 25 L80 13 L85 25 L93 16 L97 32 Z" fill="#FCD34D" stroke="#5C5356" stroke-width="2.5" stroke-linejoin="round"/>
      <circle cx="67" cy="15" r="2.5" fill="#FB7185"/>
      <circle cx="80" cy="12" r="2.8" fill="#38BDF8"/>
      <circle cx="93" cy="15" r="2.5" fill="#FB7185"/>
    `;
    props = `
      <!-- Red Japanese Hanamaru Flower Stamp Emblem -->
      <g transform="translate(131, 42) rotate(10)" class="pg-float">
        <circle cx="0" cy="0" r="17" fill="#FFF1F2" stroke="#E11D48" stroke-width="2.5"/>
        <path d="M0 -12 C5 -15, 11 -10, 10 -4 C15 -2, 14 6, 8 8 C8 14, 0 15, -3 10 C-9 14, -14 8, -11 2 C-15 -3, -10 -11, -4 -9 C-3 -13, -1 -13, 0 -12 Z" fill="none" stroke="#E11D48" stroke-width="2.3"/>
        <path d="M-4 0 C-4 -4, 4 -4, 4 1 C4 5, -5 6, -6 0 C-6 -6, 6 -7, 7 1" fill="none" stroke="#E11D48" stroke-width="2" stroke-linecap="round"/>
      </g>
      <text x="16" y="40" font-size="16" fill="#FBBF24" class="pg-float">✦</text>
      <text x="26" y="24" font-size="12" fill="#F472B6">★</text>
    `;
  } else if (pose === "pilot") {
    headwear = `
      <!-- Vintage Brown Leather Aviator Cap + Goggles -->
      <path d="M41 56 C41 28, 119 28, 119 56 C122 66, 115 74, 111 66 C106 48, 54 48, 49 66 C45 74, 38 66, 41 56 Z" fill="#92400E" stroke="#5C5356" stroke-width="2.6"/>
      <rect x="52" y="34" width="24" height="15" rx="7" fill="#BAE6FD" stroke="#5C5356" stroke-width="2.5"/>
      <rect x="84" y="34" width="24" height="15" rx="7" fill="#BAE6FD" stroke="#5C5356" stroke-width="2.5"/>
      <line x1="76" y1="41" x2="84" y2="41" stroke="#5C5356" stroke-width="2.8"/>
      <path d="M56 38 L63 38" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M88 38 L95 38" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round"/>
    `;
    outfit = `
      <!-- Sky-blue Flight Scarf -->
      <path d="M47 86 Q80 98 113 86 Q116 95 109 98 Q80 107 51 98 Q44 95 47 86 Z" fill="#38BDF8" stroke="#5C5356" stroke-width="2.4"/>
      <path d="M98 96 L112 117 L100 120 L91 99 Z" fill="#0284C7" stroke="#5C5356" stroke-width="2.3" stroke-linejoin="round"/>
    `;
    props = `
      <!-- Cute Toy Airplane in left wing -->
      <g transform="translate(22, 46) rotate(-18)" class="pg-float">
        <ellipse cx="0" cy="0" rx="16" ry="6.5" fill="#FFFFFF" stroke="#5C5356" stroke-width="2.2"/>
        <path d="M-3 -5 L-9 -16 L2 -5 Z" fill="#38BDF8" stroke="#5C5356" stroke-width="2"/>
        <path d="M-2 4 L-8 15 L4 4 Z" fill="#38BDF8" stroke="#5C5356" stroke-width="2"/>
        <path d="M-14 -2 L-19 -9 L-11 -3 Z" fill="#F43F5E" stroke="#5C5356" stroke-width="1.8"/>
      </g>
    `;
  } else if (pose === "chef") {
    headwear = `
      <!-- Puffy White Chef Toque Hat -->
      <path d="M54 36 C44 32, 46 16, 60 17 C65 8, 95 8, 100 17 C114 16, 116 32, 106 36 Z" fill="#FFFFFF" stroke="#5C5356" stroke-width="2.5"/>
      <rect x="55" y="31" width="50" height="9" rx="3" fill="#FFFDF9" stroke="#5C5356" stroke-width="2.4"/>
    `;
    outfit = `
      <!-- Cute Peach Polka-Dot Chef Apron -->
      <path d="M52 94 Q80 101 108 94 L112 128 Q80 136 48 128 Z" fill="#FED7AA" stroke="#5C5356" stroke-width="2.4"/>
      <path d="M68 108 C68 103, 80 103, 80 110 C80 103, 92 103, 92 108 C92 115, 80 121, 80 121 C80 121, 68 115, 68 108 Z" fill="#FB7185"/>
    `;
    props = `
      <!-- Cute Burger & Onigiri Rice Ball -->
      <g transform="translate(22, 95)">
        <path d="M-13 0 C-13 -10, 13 -10, 13 0 Z" fill="#F59E0B" stroke="#5C5356" stroke-width="2.1"/>
        <rect x="-14" y="0" width="28" height="4" rx="2" fill="#22C55E"/>
        <rect x="-13" y="3" width="26" height="4.5" rx="2" fill="#78350F"/>
        <path d="M-12 7.5 L12 7.5 C12 12, -12 12, -12 7.5 Z" fill="#FBBF24" stroke="#5C5356" stroke-width="2.1"/>
      </g>
      <g transform="translate(138, 95)">
        <path d="M0 -12 L13 9 C14 12, -14 12, -13 9 Z" fill="#FFFFFF" stroke="#5C5356" stroke-width="2.2" stroke-linejoin="round"/>
        <rect x="-6" y="2" width="12" height="9" rx="1.5" fill="#334155"/>
      </g>
    `;
  } else if (pose === "conductor") {
    headwear = `
      <!-- Seibu-style Navy Railway Conductor Cap -->
      <path d="M49 38 C51 22, 109 22, 111 38 Z" fill="#1E3A8A" stroke="#5C5356" stroke-width="2.5"/>
      <rect x="47" y="35" width="66" height="7" rx="3" fill="#1D4ED8" stroke="#5C5356" stroke-width="2.3"/>
      <path d="M45 42 Q80 49 115 42 Q111 38 49 38 Z" fill="#1E293B" stroke="#5C5356" stroke-width="2.2"/>
      <circle cx="80" cy="30" r="4" fill="#FBBF24" stroke="#5C5356" stroke-width="1.6"/>
    `;
    outfit = `
      <!-- Crossbody Ticket Pouch -->
      <line x1="50" y1="88" x2="108" y2="124" stroke="#92400E" stroke-width="3.5" stroke-linecap="round"/>
      <rect x="96" y="112" width="20" height="16" rx="4" fill="#FBBF24" stroke="#5C5356" stroke-width="2.3"/>
      <circle cx="106" cy="119" r="2.2" fill="#5C5356"/>
    `;
  } else if (pose === "strawberry") {
    headwear = `
      <!-- Cute Red Dotted Strawberry Hood + Green Leaf Crown -->
      <path d="M38 66 C35 28, 125 28, 122 66 C117 44, 43 44, 38 66 Z" fill="#FB7185" stroke="#5C5356" stroke-width="2.6"/>
      <circle cx="56" cy="40" r="2" fill="#FEF08A"/>
      <circle cx="104" cy="40" r="2" fill="#FEF08A"/>
      <circle cx="80" cy="34" r="2" fill="#FEF08A"/>
      <path d="M80 26 C72 16, 60 20, 67 28 C72 22, 77 28, 80 28 C83 28, 88 22, 93 28 C100 20, 88 16, 80 26 Z" fill="#4ADE80" stroke="#5C5356" stroke-width="2.3" stroke-linejoin="round"/>
      <path d="M80 24 L80 15" stroke="#22C55E" stroke-width="3" stroke-linecap="round"/>
    `;
    props = `
      <text x="18" y="52" font-size="19" fill="#EC4899" class="pg-float">♫</text>
      <text x="132" y="48" font-size="17" fill="#F43F5E" class="pg-float">♥</text>
    `;
  } else if (pose === "shopper") {
    outfit = `
      <!-- Cozy Knitted Berry-Red Winter Scarf -->
      <path d="M46 85 Q80 97 114 85 Q117 95 110 99 Q80 109 50 99 Q43 95 46 85 Z" fill="#F43F5E" stroke="#5C5356" stroke-width="2.5"/>
      <rect x="56" y="96" width="14" height="22" rx="5" fill="#E11D48" stroke="#5C5356" stroke-width="2.3"/>
      <line x1="59" y1="104" x2="67" y2="104" stroke="#FECDD3" stroke-width="2.5"/>
    `;
    props = `
      <!-- Cute Pastel Shopping Bag & Gift Box -->
      <g transform="translate(22, 108)">
        <path d="M-7 -6 C-7 -14, 7 -14, 7 -6" fill="none" stroke="#5C5356" stroke-width="2.3"/>
        <rect x="-12" y="-6" width="24" height="22" rx="4" fill="#DDD6FE" stroke="#5C5356" stroke-width="2.3"/>
        <circle cx="0" cy="5" r="4" fill="#A78BFA"/>
      </g>
      <g transform="translate(138, 108)">
        <rect x="-11" y="-5" width="22" height="19" rx="3" fill="#FDE68A" stroke="#5C5356" stroke-width="2.3"/>
        <line x1="0" y1="-5" x2="0" y2="14" stroke="#F43F5E" stroke-width="3"/>
        <line x1="-11" y1="4" x2="11" y2="4" stroke="#F43F5E" stroke-width="3"/>
      </g>
    `;
  } else if (pose === "wizard") {
    headwear = `
      <!-- Starry Pastel-Purple Wizard Hat & Round Glasses -->
      <path d="M45 40 L80 6 L115 40 Z" fill="#A78BFA" stroke="#5C5356" stroke-width="2.6" stroke-linejoin="round"/>
      <ellipse cx="80" cy="40" rx="42" ry="8" fill="#8B5CF6" stroke="#5C5356" stroke-width="2.5"/>
      <text x="74" y="30" font-size="12" fill="#FDE047">★</text>
      <!-- Cute round spectacles -->
      <circle cx="62" cy="70" r="10.5" fill="none" stroke="#D97706" stroke-width="2.3"/>
      <circle cx="98" cy="70" r="10.5" fill="none" stroke="#D97706" stroke-width="2.3"/>
      <line x1="72.5" y1="70" x2="87.5" y2="70" stroke="#D97706" stroke-width="2.3"/>
    `;
    props = `
      <!-- Glowing Star-Tipped Magic Wand & $RC Coin -->
      <g transform="translate(22, 46) rotate(-25)" class="pg-float">
        <line x1="0" y1="22" x2="0" y2="0" stroke="#92400E" stroke-width="3.5" stroke-linecap="round"/>
        <polygon points="0,-11 3,-3 11,-3 5,2 7,10 0,5 -7,10 -5,2 -11,-3 -3,-3" fill="#FDE047" stroke="#5C5356" stroke-width="2" stroke-linejoin="round"/>
      </g>
      <g transform="translate(136, 48)" class="pg-float">
        <circle cx="0" cy="0" r="12" fill="#FBBF24" stroke="#5C5356" stroke-width="2.2"/>
        <text x="0" y="4" text-anchor="middle" font-size="9.5" font-weight="bold" fill="#78350F">RC</text>
      </g>
    `;
  }

  return `<svg viewBox="0 0 160 156" width="${size}" height="${size}" class="penguin-svg pose-${pose}" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="body_${uid}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${bodyTop}"/>
        <stop offset="100%" stop-color="${bodyBot}"/>
      </linearGradient>
    </defs>
    <!-- Soft pastel drop shadow -->
    <ellipse cx="80" cy="145" rx="46" ry="8" fill="#CBD5E1" opacity="0.5"/>
    <g class="pg-bounce">
      <!-- Stubby little feet -->
      <ellipse cx="63" cy="139" rx="11" ry="6" fill="#FBBF24" stroke="#5C5356" stroke-width="2.5"/>
      <ellipse cx="97" cy="139" rx="11" ry="6" fill="#FBBF24" stroke="#5C5356" stroke-width="2.5"/>
      <!-- Chubby Mochi Capsule Body -->
      <path d="M80 28 C46 28, 35 58, 35 94 C35 126, 52 139, 80 139 C108 139, 125 126, 125 94 C125 58, 114 28, 80 28 Z" fill="url(#body_${uid})" stroke="#5C5356" stroke-width="2.9"/>
      <!-- Baby Emperor Penguin Curved White Face Mask + Fluffy Belly -->
      <path d="M44 76 C44 55, 65 53, 80 65 C95 53, 116 55, 116 76 C118 105, 113 135, 80 135 C47 135, 42 105, 44 76 Z" fill="#FFFDF9"/>
      <!-- Soft rosy blush cheeks -->
      <ellipse cx="51" cy="78" rx="7.5" ry="4.8" fill="#FDA4AF" opacity="0.82"/>
      <ellipse cx="109" cy="78" rx="7.5" ry="4.8" fill="#FDA4AF" opacity="0.82"/>
      <!-- Eyes -->
      ${eyes}
      <!-- Tiny Baby Beak -->
      <ellipse cx="80" cy="74.5" rx="5.8" ry="4.2" fill="#FBBF24" stroke="#5C5356" stroke-width="2.2"/>
      <!-- Outfit (scarf/apron/bag) -->
      ${outfit}
      <!-- Stumpy Flippers -->
      ${wings}
      <!-- Headwear (crown/aviator/chef/conductor/strawberry/wizard) -->
      ${headwear}
      <!-- Props (Hanamaru stamp, airplane, burger, wand, gift) -->
      ${props}
    </g>
  </svg>`;
}
