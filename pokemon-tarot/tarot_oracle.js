/**
 * Authentic Rider-Waite-Smith (RWS) & Golden Dawn Tarot Engine + Multi-Provider AI API Oracle.
 * Zero hardcoded API keys: keys live strictly in browser localStorage or optional localhost proxy.
 */

window.TAROT_REALMS = [
  {
    id: "daily",
    icon: "☉",
    name: "Daily Compass",
    nameZh: "每日靈感指引",
    spreadName: "Single Arcana Significator (1 Card)",
    spreadNameZh: "單張核心象徵牌陣（1 張）",
    layout: "single",
    positions: [
      { slot: 1, role: "Core Significator", roleZh: "今日核心能量", lens: "Primary archetypal energy, posture to embody, and hidden blind spot." }
    ],
    questions: [
      { en: "What core energy should guide my focus and mindset today?", zh: "今日我最應該抱住咩核心能量同心態去面對一切？" },
      { en: "What subtle blind spot or unspoken truth am I overlooking right now?", zh: "我而家有咩潛在盲點或者忽略咗嘅細節需要留意？" },
      { en: "What inner strength within me is ready to evolve this week?", zh: "呢個星期我有邊種內在力量正準備進化突破？" }
    ]
  },
  {
    id: "trajectory",
    icon: "⏳",
    name: "Timeline & Flow",
    nameZh: "局勢演變時間軸",
    spreadName: "Classic RWS Linear Triad (3 Cards)",
    spreadNameZh: "經典偉特三張時間軸牌陣（3 張）",
    layout: "triad",
    positions: [
      { slot: 1, role: "Past / Root Foundation", roleZh: "過去根源・成因", lens: "Foundational influence or mindset that shaped the present." },
      { slot: 2, role: "Present / Active Reality", roleZh: "當下實況・核心張力", lens: "Current energy, immediate challenge, or active advantage." },
      { slot: 3, role: "Future / Momentum Trajectory", roleZh: "未來走向・順勢結果", lens: "Mutable trajectory where current momentum leads if unchanged." }
    ],
    questions: [
      { en: "How did my current situation take root, where does it stand now, and where is its momentum heading?", zh: "眼前局面點樣形成、而家處於咩狀態、順勢發展落去會走向邊度？" },
      { en: "What should I release from the past, embrace in the present, and prepare for next?", zh: "過去有咩應該放低、當下有咩要好好把握、下一步要點樣部署？" },
      { en: "Mind · Heart · Action: How can I align my thoughts, emotions, and concrete steps?", zh: "理智・情感・行動：我點樣令三者重新對齊、不再內耗？" }
    ]
  },
  {
    id: "crossroads",
    icon: "⚖",
    name: "Two-Path Crossroads",
    nameZh: "二選一抉擇十字路口",
    spreadName: "Golden Dawn Two-Path Crossroads (5 Cards)",
    spreadNameZh: "黃金黎明二選一抉擇牌陣（5 張）",
    layout: "crossroads",
    hasPathInputs: true,
    positions: [
      { slot: 1, role: "Heart of the Crossroads", roleZh: "抉擇核心・當下處境", lens: "Central truth governing the dilemma beneath surface pros and cons." },
      { slot: 2, role: "Path A — Immediate Flow", roleZh: "方案 A・近期氣場與推進", lens: "How energy unfolds immediately if choosing Path A." },
      { slot: 3, role: "Path A — Deep Lesson & Outcome", roleZh: "方案 A・隱藏代價與長遠結果", lens: "Underlying trade-off and eventual destination of Path A." },
      { slot: 4, role: "Path B — Immediate Flow", roleZh: "方案 B・近期氣場與推進", lens: "How energy unfolds immediately if choosing Path B." },
      { slot: 5, role: "Path B — Deep Lesson & Outcome", roleZh: "方案 B・隱藏代價與長遠結果", lens: "Underlying trade-off and eventual destination of Path B." }
    ],
    questions: [
      { en: "Between Path A and Path B, how do the energies, hidden trade-offs, and long-term outcomes compare?", zh: "喺方案 A 同方案 B 之間，兩條路嘅真實氣場、隱藏代價同長遠結果點樣比較？" },
      { en: "What happens if I act boldly right now (Path A) versus waiting patiently for clearer timing (Path B)?", zh: "如果而家果斷出手（方案 A）vs 耐心再等更明朗時機（方案 B），兩邊走向有咩分別？" },
      { en: "Should I deepen my current foundation (Path A) or pivot into an unfamiliar new chapter (Path B)?", zh: "我應該繼續深耕現有根基（方案 A），定係轉向全新領域（方案 B）？" }
    ]
  },
  {
    id: "relationship",
    icon: "💞",
    name: "Bonds & Mirror",
    nameZh: "感情與人際鏡像",
    spreadName: "RWS Interpersonal Mirror (6 Cards)",
    spreadNameZh: "雙向關係鏡像牌陣（6 張）",
    layout: "mirror",
    positions: [
      { slot: 1, role: "Your Conscious Stance", roleZh: "你嘅表層態度", lens: "How you consciously view and approach the connection." },
      { slot: 2, role: "Your Emotional Undercurrent", roleZh: "你嘅內心潛藏感受", lens: "Unspoken emotional need, vulnerability, or hope inside you." },
      { slot: 3, role: "What You Offer the Bond", roleZh: "你帶入關係嘅能量", lens: "Your active contribution or behavioral pattern." },
      { slot: 4, role: "Their Conscious Stance", roleZh: "對方嘅表層態度", lens: "How the other person/side consciously views the dynamic." },
      { slot: 5, role: "Their Emotional Undercurrent", roleZh: "對方嘅內心潛藏感受", lens: "Hidden feelings, pressures, or unspoken motives on their side." },
      { slot: 6, role: "Shared Alchemy & Trajectory", roleZh: "雙方合盤走向與指引", lens: "Where the mutual dynamic leads and how to harmonize it." }
    ],
    questions: [
      { en: "What is the true emotional dynamic and unspoken energy between us right now?", zh: "我哋之間而家真實嘅情感互動同埋未講出口嘅心底想法係點？" },
      { en: "Where do our expectations harmonize or clash, and how can we build deeper mutual trust?", zh: "我哋嘅期望喺邊度契合或磨擦，點樣可以化解誤會建立更深信任？" },
      { en: "What mirror lesson is this relationship holding up for my personal growth?", zh: "呢段關係好似一面鏡咁反映緊我咩成長課題？" }
    ]
  },
  {
    id: "career",
    icon: "❖",
    name: "Career & Wealth",
    nameZh: "事業・財富與計劃",
    spreadName: "Pentacle & Wand Mastery Cross (5 Cards)",
    spreadNameZh: "事業財富突破十字陣（5 張）",
    layout: "cross5",
    positions: [
      { slot: 1, role: "Present Standing", roleZh: "目前定位與基礎", lens: "Current professional, creative, or financial footing." },
      { slot: 2, role: "Core Bottleneck / Friction", roleZh: "核心阻力與樽頸", lens: "Main obstacle, risk blind spot, or energy leak." },
      { slot: 3, role: "Hidden Leverage / Gift", roleZh: "未充份發揮嘅優勢", lens: "Underutilized asset, edge, or ally working in your favour." },
      { slot: 4, role: "Strategic Next Move", roleZh: "下一步關鍵策略", lens: "Concrete tactical action to unlock momentum." },
      { slot: 5, role: "Compounding Harvest", roleZh: "長線成果與回報", lens: "Material and creative outcome when strategy is executed." }
    ],
    questions: [
      { en: "What is bottlenecking my career or project momentum, and what strategic move unlocks growth?", zh: "我目前工作或計劃卡喺邊個樽頸位，下一步點部署先能打開突破口？" },
      { en: "How should I calibrate my financial discipline, risk guardrails, and patience in this cycle?", zh: "呢個週期我應該點樣校準理財風險紀律、耐性同資源配置心態？" },
      { en: "Which creative direction or craft holds the strongest long-term compounding value for me?", zh: "邊一項專長或創作方向對我最有長線複利價值？" }
    ]
  },
  {
    id: "celtic",
    icon: "✦",
    name: "Celtic Cross",
    nameZh: "十張塞爾特十字",
    spreadName: "Traditional 1910 Waite Celtic Cross (10 Cards)",
    spreadNameZh: "正統 1910 偉特塞爾特十字大牌陣（10 張）",
    layout: "celtic",
    positions: [
      { slot: 1, role: "1 · The Present Significator", roleZh: "1・核心現況（本體）", lens: "Central energy enveloping the querent and question right now." },
      { slot: 2, role: "2 · The Crossing Challenge", roleZh: "2・橫跨挑戰（阻力／助力）", lens: "Force crossing directly across the center—what tests or catalyzes you." },
      { slot: 3, role: "3 · Subconscious Foundation", roleZh: "3・潛意識根基（下方）", lens: "Deep root cause or unspoken inner foundation beneath awareness." },
      { slot: 4, role: "4 · Passing Influence", roleZh: "4・剛過去嘅影響（後方）", lens: "Recent chapter receding behind you yet still echoing." },
      { slot: 5, role: "5 · Conscious Crown", roleZh: "5・意識目標與理想（上方）", lens: "What your conscious mind aims for or crowns the situation." },
      { slot: 6, role: "6 · Approaching Near Future", roleZh: "6・即將到來嘅近未來（前方）", lens: "Next immediate wave stepping onto your stage." },
      { slot: 7, role: "7 · Inner Posture & Self", roleZh: "7・自我態度與立場", lens: "How your own mindset and posture shape the matter." },
      { slot: 8, role: "8 · External Environment", roleZh: "8・外在環境與他人影響", lens: "Surrounding people, workplace, family, or macro atmosphere." },
      { slot: 9, role: "9 · Hopes & Secret Fears", roleZh: "9・內心渴望與隱憂", lens: "Twin emotional charge of aspiration and hidden anxiety." },
      { slot: 10, role: "10 · Culminating Synthesis", roleZh: "10・最終整合走向", lens: "Where all nine preceding forces converge if navigated as shown." }
    ],
    questions: [
      { en: "Give me a complete 10-card Celtic Cross reading on my overarching life chapter right now.", zh: "請就我現階段最核心嘅人生課題，做一次完整十張塞爾特十字深度解讀。" },
      { en: "What unseen subconscious roots, external forces, and destiny threads are shaping my path this season?", zh: "今季有咩深層潛意識根源、外在環境同命運脈絡正影響緊我嘅前路？" }
    ]
  }
];

const FRIENDLY_ELEMENTS = new Set(["Fire+Air", "Air+Fire", "Water+Earth", "Earth+Water"]);
const CONTRARY_ELEMENTS = new Set(["Fire+Water", "Water+Fire", "Air+Earth", "Earth+Air"]);

/**
 * Compute authentic Golden Dawn Elemental Dignities, Major/Minor karmic ratio,
 * reversal modulation, and numerological echoes for a drawn spread.
 */
window.computeEsotericDiagnostics = function (drawnCards, realm) {
  const counts = { Fire: 0, Water: 0, Air: 0, Earth: 0 };
  let majorCount = 0;
  let reversedCount = 0;
  const numCounts = {};
  let courtCount = 0;

  drawnCards.forEach((item) => {
    const c = item.card;
    counts[c.element] = (counts[c.element] || 0) + 1;
    if (c.arcana === "major") majorCount++;
    if (item.reversed) reversedCount++;
    if (c.rankType === "court") courtCount++;
    const nKey = c.arcana === "major" ? `Major-${c.number}` : `Num-${c.number}`;
    if (c.arcana === "minor" && c.number <= 10) {
      numCounts[c.number] = (numCounts[c.number] || 0) + 1;
    }
  });

  // Adjacent / structurally paired Elemental Dignities
  const dignities = [];
  const pairs = [];
  if (realm.id === "crossroads" && drawnCards.length === 5) {
    pairs.push([0, 1, "Crossroads → Path A"], [1, 2, "Path A Flow → Outcome"], [0, 3, "Crossroads → Path B"], [3, 4, "Path B Flow → Outcome"]);
  } else if (realm.id === "relationship" && drawnCards.length === 6) {
    pairs.push([0, 3, "Conscious Mirror (You ↔ Them)"], [1, 4, "Emotional Mirror (You ↔ Them)"], [2, 5, "Offering → Shared Alchemy"]);
  } else {
    for (let i = 0; i < drawnCards.length - 1; i++) {
      pairs.push([i, i + 1, `${drawnCards[i].position.role} → ${drawnCards[i + 1].position.role}`]);
    }
  }

  pairs.forEach(([i, j, label]) => {
    const a = drawnCards[i].card;
    const b = drawnCards[j].card;
    const key = `${a.element}+${b.element}`;
    let relation = "neutral";
    let descEn = `${a.element} (${a.name}) & ${b.element} (${b.name}) coexist neutrally.`;
    let descZh = `${a.nameZh}（${elemZh(a.element)}）與${b.nameZh}（${elemZh(b.element)}）能量平穩並存。`;
    if (a.element === b.element) {
      relation = "amplified";
      descEn = `Pure ${a.element} amplification between ${a.name} and ${b.name}—intensifies ${elementEssence(a.element, "en")}.`;
      descZh = `${a.nameZh}與${b.nameZh}同屬「${elemZh(a.element)}」元素疊加——強烈放大${elementEssence(a.element, "zh")}。`;
    } else if (FRIENDLY_ELEMENTS.has(key)) {
      relation = "friendly";
      descEn = `Friendly Golden Dawn dignity (${a.element} + ${b.element}): ${a.name} actively supports and strengthens ${b.name}.`;
      descZh = `黃金黎明相生共鳴（${elemZh(a.element)}＋${elemZh(b.element)}）：${a.nameZh}順勢助旺${b.nameZh}，推進自然流暢。`;
    } else if (CONTRARY_ELEMENTS.has(key)) {
      relation = "contrary";
      descEn = `Contrary elemental tension (${a.element} vs ${b.element}): ${a.name} and ${b.name} pull differently, asking for conscious balance.`;
      descZh = `元素張力碰撞（${elemZh(a.element)} vs ${elemZh(b.element)}）：${a.nameZh}與${b.nameZh}方向拉扯，需要有意識調和。`;
    }
    dignities.push({ label, relation, pair: `${a.name} ↔ ${b.name}`, descEn, descZh });
  });

  const sortedElems = Object.entries(counts).sort((a, b) => b[1] - a[1]);
  const dominantElement = sortedElems[0][0];
  const missingElements = Object.entries(counts).filter(([, v]) => v === 0).map(([k]) => k);
  const repeatedNums = Object.entries(numCounts).filter(([, c]) => c >= 2).map(([n, c]) => ({ number: Number(n), count: c }));

  const majorRatio = majorCount / drawnCards.length;
  let weightSummaryEn, weightSummaryZh;
  if (majorRatio >= 0.55) {
    weightSummaryEn = `${majorCount}/${drawnCards.length} Major Arcana: Deep karmic or macro life-chapter forces dominate—align with the larger tide rather than micro-forcing small details.`;
    weightSummaryZh = `大阿爾克那佔 ${majorCount}/${drawnCards.length} 張：代表呢件事屬於人生重要轉折或大環境課題，順應大勢與內在成長比強行微控細節更關鍵。`;
  } else if (majorCount === 0) {
    weightSummaryEn = `All Minor Arcana: Outcomes sit squarely in your daily hands, practical habits, and tactical choices—nothing is locked in stone.`;
    weightSummaryZh = `全數為小阿爾克那：主導權完全握喺你日常決定、溝通同實際行動手上，只要調整做法就能即時改變結果。`;
  } else {
    weightSummaryEn = `Balanced ${majorCount} Major + ${drawnCards.length - majorCount} Minor Arcana: Overarching life themes meet concrete day-to-day agency.`;
    weightSummaryZh = `${majorCount} 張大牌配 ${drawnCards.length - majorCount} 張小牌：既有宏觀課題指引，亦有充份個人行動空間去落實。`;
  }

  return {
    counts,
    majorCount,
    minorCount: drawnCards.length - majorCount,
    reversedCount,
    courtCount,
    dominantElement,
    missingElements,
    repeatedNums,
    dignities,
    weightSummaryEn,
    weightSummaryZh
  };
};

function elemZh(el) {
  return { Fire: "火", Water: "水", Air: "風", Earth: "土" }[el] || el;
}

function elementEssence(el, lang) {
  const map = {
    Fire: { en: "willpower, creative spark, and bold momentum", zh: "行動力、熱情與開創衝勁" },
    Water: { en: "emotional depth, intuition, and relational sensitivity", zh: "情感深度、直覺共鳴與人際敏感度" },
    Air: { en: "clarity of thought, truth, and strategic discernment", zh: "理性思維、真相洞察與決策分析" },
    Earth: { en: "tangible grounding, patience, and material craft", zh: "務實落地、資源穩健與長線耕耘" }
  };
  return map[el]?.[lang] || el;
}

/**
 * Build rich scholarly Rider-Waite-Smith + Pokemon Pose/Lore prompt for live AI API calls.
 */
window.buildTarotOracleMessages = function ({ realm, question, pathA, pathB, drawnCards, diag, lang }) {
  const langInstruction =
    lang === "zh"
      ? "Write the entire reading in natural, evocative, authentic Hong Kong Cantonese (香港廣東話，專業塔羅師口吻，自然流暢、有深度且具體落地，牌名可附英文對照)."
      : lang === "bi"
      ? "Write a clean Bilingual reading: for each section give concise authoritative English followed immediately by natural Hong Kong Cantonese (香港廣東話)."
      : "Write the entire reading in rich, articulate, grounded English like a seasoned Rider-Waite-Smith & Hermetic Golden Dawn Tarot master.";

  const spreadLines = drawnCards.map((item, idx) => {
    const c = item.card;
    const pr = c.precise || {};
    const ori = item.reversed ? "REVERSED (逆位 — blocked, internalized, delayed, or excessive flow)" : "UPRIGHT (正位 — clear externalized flow)";
    const kws = (item.reversed ? c.keywordsRev : c.keywordsUp).join(", ");
    return [
      `Position ${idx + 1} [${item.position.role} / ${item.position.roleZh}] (${item.position.lens}):`,
      `  • Card: ${c.roman} — ${c.name} (${c.nameZh}) | Dex #${String(c.pokemonId).padStart(3, "0")} | Orientation: ${ori}`,
      `  • Precise Verdict & Timing Window: ${pr.verdict || ""}`,
      `  • Pokédex Trait & Pose Choreography: ${c.pokemon} (${c.pokemonZh}) — ${c.pokemonLore}`,
      `  • Exact 1909 Rider-Waite Visual Scene: ${c.rwsSymbolism}`,
      `  • Esoteric Correspondence: Element=${c.element}, Astrology=${c.astrology} (${c.glyph}) | Keywords: ${kws}`,
      `  • Work/Decision Diagnostic: ${pr.work || c.upright}`,
      `  • Relationship/People Diagnostic: ${pr.love || c.upright}`,
      `  • ${item.reversed ? `Exact Reversed Pitfall & Fix: ${pr.fixRev || c.reversed}` : `Core Upright Execution: ${c.upright}`}`
    ].join("\n");
  }).join("\n\n");

  const dignityLines = diag.dignities.map((d) => `  • ${d.label}: ${d.descEn}`).join("\n");
  const crossroadContext = realm.hasPathInputs && (pathA || pathB)
    ? `\nNamed Decision Paths:\n  • Path A = "${pathA || "Option A"}"\n  • Path B = "${pathB || "Option B"}"\n`
    : "";

  const systemPrompt = `You are a razor-sharp Rider-Waite-Smith (RWS) & Hermetic Golden Dawn Tarot analyst reading this illustrated Pokémon Tarot deck.

PRECISION & STYLE RULES (CRITICAL — ZERO VAGUE FORTUNE-COOKIE FLUFF):
1. Lead directly with a clear, concrete answer to the querent's exact question: state the directional leaning (Favorable / Conditional / Hold & Audit / Pivot), the concrete timing window based on suit & astrological speed (Wands=days–2 weeks, Swords=immediate decision/days, Cups=2–4 weeks emotional cycle, Pentacles=1–6 months compounding), and whether macro forces (Major Arcana) or personal daily tactics (Minor Arcana) control the outcome.
2. For EVERY position, give a precise, domain-specific diagnosis tied strictly to that slot's role—explicitly citing both the 1909 Rider-Waite scene and the exact Pokédex trait/pose on the card. Never write generic filler that could apply to any question.
3. When a card is Reversed, diagnose the exact operational blockage, blind spot, or excess—and give the exact corrective fix.
4. Explain how the Golden Dawn Elemental Dignities (Fire+Air / Water+Earth reinforcement vs Fire+Water / Air+Earth friction) alter momentum between specific slots.
5. End with 3 numbered, concrete, verifiable action steps (Do / Don't / Trigger to watch). Never give medical, legal, or unauthorized financial betting commands.
6. ${langInstruction}

Format cleanly with Markdown headings (##):
- ## 🎯 Direct Verdict, Leaning & Timing Window (核心定調、傾向與時間窗口)
- ## 🃏 Position-by-Position Precise Diagnosis (逐張牌位精準拆解)
- ## ⚡ Elemental Dignities & Friction Points (黃金黎明元素生剋互動)
- ## 🛠 3 Concrete Next Steps & Blind-Spot Guardrail (三步具體行動清單與盲點防線)`;

  const userPrompt = `Querent's Question Realm: ${realm.name} (${realm.nameZh})
Spread Used: ${realm.spreadName}
Querent's Specific Question: "${question}"${crossroadContext}

Esoteric Telemetry of This Draw:
  • Major vs Minor Weight: ${diag.weightSummaryEn}
  • Elemental Count: Fire=${diag.counts.Fire}, Water=${diag.counts.Water}, Air=${diag.counts.Air}, Earth=${diag.counts.Earth} (Dominant: ${diag.dominantElement}; Missing: ${diag.missingElements.join(", ") || "None — all 4 elements present!"})
  • Reversals: ${diag.reversedCount}/${drawnCards.length} cards reversed; Court Cards: ${diag.courtCount}
  • Elemental Dignities Across Positions:
${dignityLines}

Drawn Cards in Spread Order:
${spreadLines}

Please deliver an authentic, deeply insightful Tarot reading tailored directly to this question and exact spread.`;

  return { systemPrompt, userPrompt };
};

/**
 * Deterministic Classical RWS + Pokemon Choreographic Reading Generator
 * (Used immediately before/without an external API key, or as an instant scholarly baseline).
 */
window.buildClassicalScholarlyReading = function ({ realm, question, pathA, pathB, drawnCards, diag, lang }) {
  const isZh = lang === "zh";
  const isBi = lang === "bi";
  const pA = pathA || (isZh ? "方案 A" : "Path A");
  const pB = pathB || (isZh ? "方案 B" : "Path B");
  const isLoveRealm = realm.id === "relationship";
  const isWorkRealm = realm.id === "career" || realm.id === "crossroads";

  const speedMapEn = {
    Fire: "Fast action window (days to 2 weeks — Fire/Wands momentum)",
    Air: "Immediate decision & fact-clarity window (24 hours to 10 days — Air/Swords precision)",
    Water: "Relational & emotional ripening cycle (2 to 4 weeks — Water/Cups rhythm)",
    Earth: "Tangible build & compounding horizon (1 to 6 months — Earth/Pentacles durability)"
  };
  const speedMapZh = {
    Fire: "快速行動窗口（數日至 2 星期內見分曉 —— 火元素／權杖節奏）",
    Air: "即時決策與釐清真相窗口（24 小時至 10 日內 —— 風元素／寶劍節奏）",
    Water: "情感與人際醞釀週期（2 至 4 星期 —— 水元素／聖杯節奏）",
    Earth: "實質落地與長線複利週期（1 至 6 個月穩步累積 —— 土元素／錢幣節奏）"
  };

  const anchor = drawnCards[drawnCards.length - 1];
  const anchorPr = anchor.card.precise || {};
  const lines = [];

  if (isZh) {
    lines.push(`## 🎯 核心結論、傾向與時間窗口`);
    lines.push(`針對提問：**「${question}」**（牌陣：*${realm.spreadNameZh}*）`);
    lines.push(`- **最終落點定調（${anchor.card.nameZh} · ${anchor.reversed ? "逆位" : "正位"}）**：${anchorPr.verdictZh || ""}`);
    lines.push(`- **應驗節奏與時間窗口**：主導元素為「${elemZh(diag.dominantElement)}」—— ${speedMapZh[diag.dominantElement]}`);
    lines.push(`- **可控度診斷**：${diag.weightSummaryZh}${
      diag.missingElements.length
        ? `（註：牌面暫缺「${diag.missingElements.map(elemZh).join("、")}」元素，執行時必須刻意補強${diag.missingElements.map((e) => elementEssence(e, "zh")).join("及")}。）`
        : `（四元素齊備，思考、情感、行動與資源形成完整閉環。）`
    }`);

    if (realm.id === "crossroads" && drawnCards.length === 5) {
      const cA = drawnCards[2], cB = drawnCards[4];
      lines.push(`- **二選一直球對比**：**${pA}** 長線落於 **${cA.card.nameZh}（${cA.reversed ? "逆位" : "正位"}）**［${(cA.card.precise || {}).verdictZh}］；**${pB}** 長線落於 **${cB.card.nameZh}（${cB.reversed ? "逆位" : "正位"}）**［${(cB.card.precise || {}).verdictZh}］。`);
    }

    lines.push(`\n## 🃏 逐張牌位精準拆解（1909 偉特構圖 × 圖鑑特性）`);
    drawnCards.forEach((item, i) => {
      const c = item.card;
      const pr = c.precise || {};
      const ori = item.reversed ? "逆位 Reversed" : "正位 Upright";
      let roleLabel = item.position.roleZh;
      if (realm.id === "crossroads") roleLabel = roleLabel.replace("方案 A", pA).replace("方案 B", pB);

      lines.push(`### ${i + 1}. 【${roleLabel}】 — #${String(c.pokemonId).padStart(3, "0")} ${c.nameZh}（${c.name}）· *${ori}*`);
      lines.push(`- **定調與時機**：${pr.verdictZh || ""}`);
      lines.push(`- **圖鑑招式與牌面姿態（${c.pokemonZh}）**：${c.pokemonLore}`);
      if (!isLoveRealm) lines.push(`- **事業・決策・資源精準解讀**：${pr.workZh || c.uprightZh}`);
      if (isLoveRealm || !isWorkRealm) lines.push(`- **感情・人際真實互動**：${pr.loveZh || c.uprightZh}`);
      lines.push(`- **${item.reversed ? "逆位盲點與即時修正" : "正位關鍵執行重點"}**：${item.reversed ? (pr.fixRevZh || c.reversedZh) : c.uprightZh}`);
    });

    if (diag.dignities.length > 0) {
      lines.push(`\n## ⚡ 黃金黎明元素生剋互動（Elemental Dignities）`);
      diag.dignities.forEach((d) => lines.push(`- **${d.pair}**：${d.descZh}`));
    }

    lines.push(`\n## 🛠 三步具體行動清單`);
    const first = drawnCards[0];
    const firstPr = first.card.precise || {};
    lines.push(`- **1. 即時第一步（針對${first.position.roleZh}）**：${first.reversed ? (firstPr.fixRevZh || first.card.reversedZh) : (isLoveRealm ? firstPr.loveZh : firstPr.workZh)}`);
    lines.push(`- **2. 收官錨點（針對${anchor.position.roleZh} · ${anchor.card.nameZh}）**：${anchor.reversed ? (anchorPr.fixRevZh || anchor.card.reversedZh) : anchor.card.uprightZh}`);
    lines.push(`- **3. 元素補強防線**：${
      diag.missingElements.length
        ? `主動補上缺失嘅「${diag.missingElements.map(elemZh).join("、")}」元素（${diag.missingElements.map((e) => elementEssence(e, "zh")).join("＋")}），避免單靠「${elemZh(diag.dominantElement)}」元素單腳跳。`
        : `保持四元素均衡推進，按「${elemZh(diag.dominantElement)}」元素時間窗口檢視成果。`
    }`);
  } else {
    lines.push(`## 🎯 Direct Verdict, Leaning & Timing Window`);
    lines.push(`Inquiry: **"${question}"** (*${realm.spreadName}*)`);
    lines.push(`- **Outcome Signal (${anchor.card.name} · ${anchor.reversed ? "Reversed" : "Upright"})**: ${anchorPr.verdict || ""}`);
    lines.push(`- **Timing Window (${diag.dominantElement} Dominant)**: ${speedMapEn[diag.dominantElement]}`);
    lines.push(`- **Control & Agency Ratio**: ${diag.weightSummaryEn}${
      diag.missingElements.length
        ? ` *(Missing **${diag.missingElements.join(" & ")}** — deliberately add ${diag.missingElements.map((e) => elementEssence(e, "en")).join(" and ")}.)*`
        : ` *(All 4 elements active — complete tactical & emotional circuit.)*`
    }`);
    if (realm.id === "crossroads" && drawnCards.length === 5) {
      const cA = drawnCards[2], cB = drawnCards[4];
      lines.push(`- **Head-to-Head Path Comparison**: **${pA}** culminates in **${cA.card.name} (${cA.reversed ? "Reversed" : "Upright"})** [${(cA.card.precise || {}).verdict}]; **${pB}** culminates in **${cB.card.name} (${cB.reversed ? "Reversed" : "Upright"})** [${(cB.card.precise || {}).verdict}].`);
    }
    if (isBi) {
      lines.push(`- **粵語核心定調**：終局落於 **${anchor.card.nameZh}（${anchor.reversed ? "逆位" : "正位"}）**［${anchorPr.verdictZh}］；${speedMapZh[diag.dominantElement]}。`);
    }

    lines.push(`\n## 🃏 Position-by-Position Precise Diagnosis`);
    drawnCards.forEach((item, i) => {
      const c = item.card;
      const pr = c.precise || {};
      const ori = item.reversed ? "Reversed (逆位)" : "Upright (正位)";
      let roleLabel = item.position.role;
      if (realm.id === "crossroads") roleLabel = roleLabel.replace("Path A", pA).replace("Path B", pB);

      lines.push(`### ${i + 1}. [${roleLabel}] — #${String(c.pokemonId).padStart(3, "0")} ${c.name} (${c.nameZh}) · *${ori}*`);
      lines.push(`- **Signal & Timing**: ${pr.verdict || ""}`);
      lines.push(`- **Pokédex & 1909 RWS Pose (${c.pokemon})**: ${c.pokemonLore} *(${c.rwsSymbolism})*`);
      if (!isLoveRealm) lines.push(`- **Work, Decisions & Resources**: ${pr.work || c.upright}`);
      if (isLoveRealm || !isWorkRealm) lines.push(`- **Relationships & People**: ${pr.love || c.upright}`);
      lines.push(`- **${item.reversed ? "Reversed Pitfall & Exact Fix" : "Concrete Execution"}**: ${item.reversed ? (pr.fixRev || c.reversed) : c.upright}`);
      if (isBi) {
        const domainZh = isLoveRealm ? pr.loveZh : pr.workZh;
        lines.push(`- **粵語精準拆解（${item.position.roleZh}）**：${domainZh} ${item.reversed ? pr.fixRevZh : ""}`);
      }
    });

    if (diag.dignities.length > 0) {
      lines.push(`\n## ⚡ Golden Dawn Elemental Dignities`);
      diag.dignities.forEach((d) => lines.push(`- **${d.label}**: ${d.descEn}${isBi ? `（${d.descZh}）` : ""}`));
    }

    const first = drawnCards[0];
    const firstPr = first.card.precise || {};
    lines.push(`\n## 🛠 3 Concrete Next Steps`);
    lines.push(`- **1. Immediate Action (${first.position.role})**: ${first.reversed ? (firstPr.fixRev || first.card.reversed) : (isLoveRealm ? firstPr.love : firstPr.work)}`);
    lines.push(`- **2. Trajectory Anchor (${anchor.position.role} · ${anchor.card.name})**: ${anchor.reversed ? (anchorPr.fixRev || anchor.card.reversed) : anchor.card.upright}`);
    lines.push(`- **3. Elemental Guardrail**: ${
      diag.missingElements.length
        ? `Compensate for missing **${diag.missingElements.join(" & ")}** by scheduling concrete checks around ${diag.missingElements.map((e) => elementEssence(e, "en")).join(" and ")}.`
        : `All four elements support execution—move within the ${diag.dominantElement} timing window above.`
    }`);
  }
  return lines.join("\n");
};

/**
 * Call live AI API across supported providers (Gemini, xAI Grok, OpenAI, OpenRouter, or Local Proxy).
 */
window.callLiveTarotAI = async function ({ config, systemPrompt, userPrompt, history = [] }) {
  const provider = config.provider || "gemini";
  const apiKey = (config.apiKey || "").trim();
  const model = (config.model || "").trim();

  if (provider === "local_proxy") {
    const endpoint = (config.endpoint || "http://localhost:8788/api/oracle").trim();
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ systemPrompt, userPrompt, history, model })
    });
    if (!res.ok) {
      const errTxt = await res.text();
      throw new Error(`Local Proxy HTTP ${res.status}: ${errTxt}`);
    }
    const data = await res.json();
    return data.text;
  }

  if (!apiKey) {
    throw new Error("No API key entered yet.");
  }

  if (provider === "gemini") {
    const m = model || "gemini-2.5-flash";
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(m)}:generateContent`;
    const contents = [];
    if (history.length === 0) {
      contents.push({ role: "user", parts: [{ text: userPrompt }] });
    } else {
      history.forEach((turn) => {
        contents.push({
          role: turn.role === "assistant" ? "model" : "user",
          parts: [{ text: turn.content }]
        });
      });
    }
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey
      },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents,
        generationConfig: { temperature: 0.78, maxOutputTokens: 2800 }
      })
    });
    if (!res.ok) {
      const errTxt = await res.text();
      throw new Error(`Gemini API ${res.status}: ${errTxt.slice(0, 260)}`);
    }
    const data = await res.json();
    const parts = data?.candidates?.[0]?.content?.parts || [];
    const txt = parts.map((p) => p.text || "").join("").trim();
    if (!txt) throw new Error("Gemini API returned an empty response.");
    return txt;
  }

  // OpenAI-compatible chat/completions providers: xAI Grok, OpenAI, OpenRouter, Custom
  const endpoints = {
    grok: "https://api.x.ai/v1/chat/completions",
    openai: "https://api.openai.com/v1/chat/completions",
    openrouter: "https://openrouter.ai/api/v1/chat/completions",
    custom: (config.endpoint || "").trim()
  };
  const defaults = {
    grok: "grok-3-mini",
    openai: "gpt-4o-mini",
    openrouter: "google/gemini-2.5-flash",
    custom: "gpt-4o-mini"
  };
  const endpoint = endpoints[provider];
  if (!endpoint) throw new Error(`Missing endpoint for provider: ${provider}`);

  const messages = [{ role: "system", content: systemPrompt }];
  if (history.length === 0) {
    messages.push({ role: "user", content: userPrompt });
  } else {
    history.forEach((t) => messages.push({ role: t.role, content: t.content }));
  }

  const res = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model: model || defaults[provider],
      messages,
      temperature: 0.78,
      max_tokens: 2600
    })
  });
  if (!res.ok) {
    const errTxt = await res.text();
    throw new Error(`${provider.toUpperCase()} API ${res.status}: ${errTxt.slice(0, 260)}`);
  }
  const data = await res.json();
  const txt = data?.choices?.[0]?.message?.content?.trim();
  if (!txt) throw new Error(`${provider.toUpperCase()} API returned an empty response.`);
  return txt;
};
