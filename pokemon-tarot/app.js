/**
 * Arcana Poké-Tarot Sanctuary — Interactive Spread Controller, 3D Card Rituals,
 * 78-Card Compendium, Journal, and Live AI API Oracle UI.
 */
(function () {
  const DECK = window.POKEMON_TAROT_DECK || [];
  const REALMS = window.TAROT_REALMS || [];

  const LS_API = "poke_tarot_v1_api_cfg";
  const LS_JOURNAL = "poke_tarot_v1_journal";
  const LS_LANG = "poke_tarot_v1_lang";

  const STATE = {
    lang: localStorage.getItem(LS_LANG) || "bi",
    activeRealmId: "trajectory",
    shuffledPool: [],
    drawnCards: [],       // [{ position, card, reversed, revealed }]
    readingText: "",
    isLiveAiReading: false,
    liveModelUsed: "",
    chatHistory: [],      // [{ role, content }]
    systemPromptCache: "",
    compendiumFilter: "all",
    compendiumQuery: "",
    apiConfig: loadApiConfig()
  };

  function loadApiConfig() {
    try {
      const raw = localStorage.getItem(LS_API);
      if (raw) return JSON.parse(raw);
    } catch (_) {}
    return { provider: "gemini", apiKey: "", model: "gemini-2.5-flash", endpoint: "" };
  }

  function saveApiConfig(cfg) {
    STATE.apiConfig = cfg;
    localStorage.setItem(LS_API, JSON.stringify(cfg));
    refreshApiStatusChip();
  }

  function hasLiveApiConfigured() {
    const c = STATE.apiConfig;
    if (c.provider === "local_proxy") return true;
    return Boolean((c.apiKey || "").trim());
  }

  function getActiveRealm() {
    return REALMS.find((r) => r.id === STATE.activeRealmId) || REALMS[0];
  }

  function escapeHtml(s) {
    return String(s || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function renderMarkdownSafe(md) {
    const lines = String(md || "").split(/\r?\n/);
    let html = "";
    let inList = false;

    const fmtInline = (txt) =>
      escapeHtml(txt)
        .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
        .replace(/\*(.+?)\*/g, "<em>$1</em>")
        .replace(/`([^`]+)`/g, "<code>$1</code>");

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line) {
        if (inList) {
          html += "</ul>";
          inList = false;
        }
        continue;
      }
      if (line.startsWith("### ")) {
        if (inList) { html += "</ul>"; inList = false; }
        html += `<h3>${fmtInline(line.slice(4))}</h3>`;
      } else if (line.startsWith("## ")) {
        if (inList) { html += "</ul>"; inList = false; }
        html += `<h2>${fmtInline(line.slice(3))}</h2>`;
      } else if (line.startsWith("- ") || line.startsWith("* ") || line.startsWith("• ")) {
        if (!inList) { html += "<ul>"; inList = true; }
        html += `<li>${fmtInline(line.slice(2))}</li>`;
      } else {
        if (inList) { html += "</ul>"; inList = false; }
        html += `<p>${fmtInline(line)}</p>`;
      }
    }
    if (inList) html += "</ul>";
    return html;
  }

  function cryptoRandomInt(maxExclusive) {
    const arr = new Uint32Array(1);
    window.crypto.getRandomValues(arr);
    return arr[0] % maxExclusive;
  }

  function buildShuffledPool() {
    const scope = document.getElementById("deckScopeSelect").value;
    const allowRev = document.getElementById("allowReversalsChk").checked;
    const pool = (scope === "major22" ? DECK.filter((c) => c.arcana === "major") : DECK.slice()).map((card) => ({
      card,
      reversed: allowRev ? cryptoRandomInt(100) < 36 : false,
      picked: false
    }));
    for (let i = pool.length - 1; i > 0; i--) {
      const j = cryptoRandomInt(i + 1);
      const tmp = pool[i];
      pool[i] = pool[j];
      pool[j] = tmp;
    }
    return pool;
  }

  // --- UI RENDERERS ---
  function refreshApiStatusChip() {
    const dot = document.getElementById("apiStatusDot");
    const lbl = document.getElementById("apiStatusLabel");
    if (hasLiveApiConfigured()) {
      dot.classList.add("live");
      const pName = STATE.apiConfig.provider.toUpperCase();
      lbl.textContent = `AI Live · ${pName}`;
    } else {
      dot.classList.remove("live");
      lbl.textContent = STATE.lang === "zh" ? "接駁 AI API" : "Connect AI API";
    }
  }

  function renderRealms() {
    const grid = document.getElementById("realmGrid");
    const isZh = STATE.lang === "zh";
    grid.innerHTML = REALMS.map((r) => {
      const sel = r.id === STATE.activeRealmId ? "selected" : "";
      const title = isZh ? r.nameZh : (STATE.lang === "bi" ? `${r.name} · ${r.nameZh}` : r.name);
      const spread = isZh ? r.spreadNameZh : r.spreadName;
      return `
        <button type="button" class="realm-tile ${sel}" data-realm="${r.id}">
          <div class="realm-icon">${r.icon}</div>
          <div class="realm-name">${escapeHtml(title)}</div>
          <div class="realm-spread">${escapeHtml(spread)}</div>
        </button>
      `;
    }).join("");

    grid.querySelectorAll(".realm-tile").forEach((btn) => {
      btn.addEventListener("click", () => {
        STATE.activeRealmId = btn.dataset.realm;
        STATE.drawnCards = [];
        document.getElementById("fanStage").hidden = true;
        document.getElementById("readingSection").hidden = true;
        renderRealms();
        renderQuestionControls();
        renderSpreadBoard();
      });
    });
  }

  function renderQuestionControls() {
    const realm = getActiveRealm();
    const isZh = STATE.lang === "zh";
    document.getElementById("activeSpreadTag").textContent = isZh ? realm.spreadNameZh : realm.spreadName;

    const crossroadsPaths = document.getElementById("crossroadsPaths");
    crossroadsPaths.hidden = !realm.hasPathInputs;

    const presetList = document.getElementById("presetList");
    const qInput = document.getElementById("questionInput");

    presetList.innerHTML = realm.questions.map((q, idx) => {
      const text = isZh ? q.zh : q.en;
      return `<button type="button" class="preset-chip ${idx === 0 ? "active" : ""}" data-q="${escapeHtml(text)}">${escapeHtml(text)}</button>`;
    }).join("");

    if (realm.questions.length > 0) {
      qInput.value = isZh ? realm.questions[0].zh : realm.questions[0].en;
    }

    presetList.querySelectorAll(".preset-chip").forEach((chip) => {
      chip.addEventListener("click", () => {
        presetList.querySelectorAll(".preset-chip").forEach((c) => c.classList.remove("active"));
        chip.classList.add("active");
        qInput.value = chip.dataset.q;
      });
    });
  }

  function renderFanStage() {
    const realm = getActiveRealm();
    const needed = realm.positions.length - STATE.drawnCards.length;
    const fanStage = document.getElementById("fanStage");
    const fanPrompt = document.getElementById("fanPrompt");
    const fanStrip = document.getElementById("fanStrip");

    if (needed <= 0) {
      fanStage.hidden = true;
      return;
    }

    fanStage.hidden = false;
    const nextPos = realm.positions[STATE.drawnCards.length];
    const roleTitle = STATE.lang === "zh" ? nextPos.roleZh : nextPos.role;
    fanPrompt.textContent =
      STATE.lang === "zh"
        ? `請憑直覺由牌扇抽出第 ${STATE.drawnCards.length + 1}/${realm.positions.length} 張牌：【${roleTitle}】（仲差 ${needed} 張）`
        : `Select card ${STATE.drawnCards.length + 1} of ${realm.positions.length} for [${roleTitle}] (${needed} remaining)`;

    // Display 38 fanned cards from shuffledPool for ergonomic curved table picking
    const displayCount = Math.min(STATE.shuffledPool.length, 38);
    fanStrip.innerHTML = STATE.shuffledPool.slice(0, displayCount).map((entry, idx) => `
      <div class="fan-card ${entry.picked ? "picked" : ""}" data-pool-idx="${idx}" title="Draw Card">
        <img src="assets/card-back.png" alt="Face-down Tarot card" />
      </div>
    `).join("");

    fanStrip.querySelectorAll(".fan-card").forEach((el) => {
      el.addEventListener("click", () => {
        const pIdx = Number(el.dataset.poolIdx);
        const pickedEntry = STATE.shuffledPool[pIdx];
        if (!pickedEntry || pickedEntry.picked) return;
        if (STATE.drawnCards.length >= realm.positions.length) return;

        pickedEntry.picked = true;
        const pos = realm.positions[STATE.drawnCards.length];
        STATE.drawnCards.push({
          position: pos,
          card: pickedEntry.card,
          reversed: pickedEntry.reversed,
          revealed: false
        });
        renderFanStage();
        renderSpreadBoard();
      });
    });
  }

  function renderSpreadBoard() {
    const realm = getActiveRealm();
    const board = document.getElementById("spreadBoard");
    board.className = `spread-board layout-${realm.layout}`;

    const btnRevealAll = document.getElementById("btnRevealAll");
    const btnResetTable = document.getElementById("btnResetTable");
    const hasCards = STATE.drawnCards.length > 0;
    const allDrawn = STATE.drawnCards.length === realm.positions.length;
    const anyUnrevealed = STATE.drawnCards.some((d) => !d.revealed);

    btnRevealAll.hidden = !(hasCards && anyUnrevealed);
    btnResetTable.hidden = !hasCards;

    const isZh = STATE.lang === "zh";
    const pA = document.getElementById("pathAInput").value.trim();
    const pB = document.getElementById("pathBInput").value.trim();

    board.innerHTML = realm.positions.map((pos, idx) => {
      const drawn = STATE.drawnCards[idx];
      let roleText = isZh ? pos.roleZh : pos.role;
      if (realm.id === "crossroads") {
        if (pA) roleText = roleText.replace("Path A", pA).replace("方案 A", pA);
        if (pB) roleText = roleText.replace("Path B", pB).replace("方案 B", pB);
      }

      if (!drawn) {
        return `
          <div class="spread-slot slot-pos-${pos.slot}">
            <div class="slot-role-label">${escapeHtml(roleText)}</div>
            <div class="empty-placeholder">${pos.slot}</div>
          </div>
        `;
      }

      const c = drawn.card;
      const revClass = drawn.reversed ? "is-reversed" : "";
      const revWrap = drawn.revealed ? "revealed" : "";
      const cardTitle = isZh ? `${c.roman} · ${c.nameZh}` : `${c.roman} · ${c.name}`;
      const pokeSub = isZh ? c.pokemonZh : c.pokemon;
      const oriBadge = drawn.revealed
        ? `<span class="ori-badge ${drawn.reversed ? "rev" : ""}">${
            drawn.reversed ? (isZh ? "逆位 REVERSED" : "REVERSED · 逆位") : (isZh ? "正位 UPRIGHT" : "UPRIGHT · 正位")
          }</span>`
        : `<span class="ori-badge">${isZh ? "點擊翻牌" : "Click to Reveal"}</span>`;

      return `
        <div class="spread-slot slot-pos-${pos.slot}">
          <div class="slot-role-label">${escapeHtml(roleText)}</div>
          <div class="card-3d-wrap ${revWrap}" data-slot-idx="${idx}">
            <div class="card-3d-inner">
              <div class="card-face back">
                <img src="assets/card-back.png" alt="Tarot Card Back" />
              </div>
              <div class="card-face front ${revClass}">
                <img src="${c.image}" alt="${escapeHtml(c.name)}" />
              </div>
            </div>
          </div>
          <div class="slot-caption">
            <div class="slot-card-title">${drawn.revealed ? escapeHtml(cardTitle) : "✦ · · · ✦"}</div>
            <div class="slot-poke-sub">${drawn.revealed ? escapeHtml(pokeSub) : ""}</div>
            ${oriBadge}
          </div>
        </div>
      `;
    }).join("");

    board.querySelectorAll(".card-3d-wrap").forEach((wrap) => {
      wrap.addEventListener("click", () => {
        const idx = Number(wrap.dataset.slotIdx);
        const item = STATE.drawnCards[idx];
        if (!item) return;
        if (!item.revealed) {
          item.revealed = true;
          renderSpreadBoard();
          checkIfSpreadComplete();
        } else {
          openCardModal(item.card, item.reversed);
        }
      });
    });

    if (allDrawn && !anyUnrevealed && document.getElementById("readingSection").hidden) {
      checkIfSpreadComplete();
    }
  }

  async function checkIfSpreadComplete() {
    const realm = getActiveRealm();
    if (STATE.drawnCards.length < realm.positions.length) return;
    if (STATE.drawnCards.some((d) => !d.revealed)) return;

    const readingSection = document.getElementById("readingSection");
    readingSection.hidden = false;
    STATE.chatHistory = [];
    document.getElementById("followupThread").innerHTML = "";

    const diag = window.computeEsotericDiagnostics(STATE.drawnCards, realm);
    renderTelemetry(diag);

    const question = document.getElementById("questionInput").value.trim() ||
      (STATE.lang === "zh" ? realm.questions[0].zh : realm.questions[0].en);
    const pathA = document.getElementById("pathAInput").value.trim();
    const pathB = document.getElementById("pathBInput").value.trim();

    // Always render authentic classical RWS synthesis immediately so there is zero blank wait
    const classicalMd = window.buildClassicalScholarlyReading({
      realm, question, pathA, pathB, drawnCards: STATE.drawnCards, diag, lang: STATE.lang
    });
    STATE.readingText = classicalMd;
    STATE.isLiveAiReading = false;
    updateOracleDisplay(classicalMd, false, "");

    readingSection.scrollIntoView({ behavior: "smooth", block: "start" });

    // Automatically invoke live AI API if configured!
    if (hasLiveApiConfigured()) {
      await triggerLiveAiReading();
    }
  }

  function renderTelemetry(diag) {
    const isZh = STATE.lang === "zh";
    const grid = document.getElementById("telemetryGrid");
    const dignityHtml = diag.dignities.length
      ? diag.dignities.slice(0, 4).map((d) => `
          <div class="dignity-tag ${d.relation}">
            <strong>${escapeHtml(d.pair)}</strong>: ${escapeHtml(isZh ? d.descZh : d.descEn)}
          </div>
        `).join("")
      : `<div class="dignity-tag">${isZh ? "單張核心象徵牌：專注單一原型能量" : "Single-card draw: pure archetypal focus"}</div>`;

    grid.innerHTML = `
      <div class="telemetry-box">
        <div class="telemetry-label">${isZh ? "四元素能量分佈" : "Elemental Balance"}</div>
        <div class="elem-pills">
          <span class="elem-chip">🜂 Fire ${diag.counts.Fire}</span>
          <span class="elem-chip">🜄 Water ${diag.counts.Water}</span>
          <span class="elem-chip">🜁 Air ${diag.counts.Air}</span>
          <span class="elem-chip">🜃 Earth ${diag.counts.Earth}</span>
        </div>
        <div style="font-size:0.82rem; color:var(--text-muted); margin-top:8px;">
          ${escapeHtml(isZh ? diag.weightSummaryZh : diag.weightSummaryEn)}
        </div>
      </div>
      <div class="telemetry-box" style="grid-column: span 2;">
        <div class="telemetry-label">${isZh ? "黃金黎明元素生剋互動 (Elemental Dignities)" : "Golden Dawn Elemental Dignities"}</div>
        <div class="dignity-list">${dignityHtml}</div>
      </div>
    `;
  }

  function updateOracleDisplay(markdown, isLive, modelInfo) {
    const badge = document.getElementById("readingSourceBadge");
    const prose = document.getElementById("oracleProse");
    if (isLive) {
      badge.className = "source-badge live-ai";
      badge.textContent = `✦ Live AI Oracle · ${modelInfo}`;
    } else {
      badge.className = "source-badge";
      badge.textContent = STATE.lang === "zh"
        ? "正統偉特與黃金黎明牌陣解析（接駁 AI API 可生成即時深度合盤）"
        : "Classical RWS & Golden Dawn Synthesis (Connect AI API for Live Bespoke Synthesis)";
    }
    prose.innerHTML = renderMarkdownSafe(markdown);
  }

  async function triggerLiveAiReading() {
    if (!hasLiveApiConfigured()) {
      openApiModal();
      return;
    }
    const realm = getActiveRealm();
    if (STATE.drawnCards.length < realm.positions.length) return;

    const statusMsg = document.getElementById("readingStatusMsg");
    const btn = document.getElementById("btnInvokeAi");
    btn.disabled = true;
    statusMsg.textContent = STATE.lang === "zh"
      ? "✦ 正在透過 AI API 推演牌陣元素生剋與寶可夢象徵..."
      : "✦ Consulting AI Oracle API across spread positions & elemental dignities...";

    const diag = window.computeEsotericDiagnostics(STATE.drawnCards, realm);
    const question = document.getElementById("questionInput").value.trim() ||
      (STATE.lang === "zh" ? realm.questions[0].zh : realm.questions[0].en);
    const pathA = document.getElementById("pathAInput").value.trim();
    const pathB = document.getElementById("pathBInput").value.trim();

    const { systemPrompt, userPrompt } = window.buildTarotOracleMessages({
      realm, question, pathA, pathB, drawnCards: STATE.drawnCards, diag, lang: STATE.lang
    });
    STATE.systemPromptCache = systemPrompt;

    try {
      const aiText = await window.callLiveTarotAI({
        config: STATE.apiConfig,
        systemPrompt,
        userPrompt
      });
      STATE.readingText = aiText;
      STATE.isLiveAiReading = true;
      const modelLabel = `${STATE.apiConfig.provider.toUpperCase()} ${STATE.apiConfig.model || ""}`.trim();
      STATE.liveModelUsed = modelLabel;
      STATE.chatHistory = [
        { role: "user", content: userPrompt },
        { role: "assistant", content: aiText }
      ];
      updateOracleDisplay(aiText, true, modelLabel);
      statusMsg.textContent = STATE.lang === "zh" ? "✓ AI 深度解牌完成" : "✓ Live AI reading complete";
    } catch (err) {
      statusMsg.textContent = `⚠ ${err.message}`;
    } finally {
      btn.disabled = false;
    }
  }

  // --- FOLLOW-UP ORACLE Q&A ---
  async function handleFollowupSubmit(ev) {
    ev.preventDefault();
    const input = document.getElementById("followupInput");
    const q = input.value.trim();
    if (!q || STATE.drawnCards.length === 0) return;
    input.value = "";

    const thread = document.getElementById("followupThread");
    thread.insertAdjacentHTML("beforeend", `<div class="chat-turn user">${escapeHtml(q)}</div>`);

    if (!hasLiveApiConfigured()) {
      // Deterministic card-anchored fallback reply + prompt to connect API
      const ql = q.toLowerCase();
      const matched = STATE.drawnCards.find((d) =>
        ql.includes(d.card.name.toLowerCase()) ||
        ql.includes(d.card.pokemon.toLowerCase()) ||
        q.includes(d.card.nameZh) ||
        q.includes(d.card.pokemonZh)
      ) || STATE.drawnCards[STATE.drawnCards.length - 1];
      const c = matched.card;
      const reply = STATE.lang === "zh"
        ? `針對你問及嘅焦點，牌陣中嘅 **${c.nameZh}（${c.pokemonZh} · ${matched.reversed ? "逆位" : "正位"}）** 提示：${matched.reversed ? c.reversedZh : c.uprightZh}（如想進行多輪自由 AI 深度追問，可點擊右上角「接駁 AI API」輸入 Gemini / Grok / OpenAI Key。）`
        : `Focusing on **${c.name} (${c.pokemon} · ${matched.reversed ? "Reversed" : "Upright"})** in [${matched.position.role}]: ${matched.reversed ? c.reversed : c.upright} *(Connect a Gemini / Grok / OpenAI API key in top-right settings for live multi-turn AI dialogue.)*`;
      thread.insertAdjacentHTML("beforeend", `<div class="chat-turn assistant">${renderMarkdownSafe(reply)}</div>`);
      return;
    }

    const btn = document.getElementById("btnSendFollowup");
    btn.disabled = true;
    try {
      if (STATE.chatHistory.length === 0) {
        const realm = getActiveRealm();
        const diag = window.computeEsotericDiagnostics(STATE.drawnCards, realm);
        const { systemPrompt, userPrompt } = window.buildTarotOracleMessages({
          realm,
          question: document.getElementById("questionInput").value.trim(),
          pathA: document.getElementById("pathAInput").value.trim(),
          pathB: document.getElementById("pathBInput").value.trim(),
          drawnCards: STATE.drawnCards,
          diag,
          lang: STATE.lang
        });
        STATE.systemPromptCache = systemPrompt;
        STATE.chatHistory.push({ role: "user", content: userPrompt });
        STATE.chatHistory.push({ role: "assistant", content: STATE.readingText });
      }
      STATE.chatHistory.push({ role: "user", content: q });
      const answer = await window.callLiveTarotAI({
        config: STATE.apiConfig,
        systemPrompt: STATE.systemPromptCache,
        userPrompt: q,
        history: STATE.chatHistory
      });
      STATE.chatHistory.push({ role: "assistant", content: answer });
      thread.insertAdjacentHTML("beforeend", `<div class="chat-turn assistant">${renderMarkdownSafe(answer)}</div>`);
    } catch (err) {
      thread.insertAdjacentHTML("beforeend", `<div class="chat-turn assistant">⚠ ${escapeHtml(err.message)}</div>`);
    } finally {
      btn.disabled = false;
    }
  }

  // --- 78-CARD COMPENDIUM ---
  function renderCompendium() {
    const grid = document.getElementById("compendiumGrid");
    const q = STATE.compendiumQuery.toLowerCase();
    const isZh = STATE.lang === "zh";

    const filtered = DECK.filter((c) => {
      if (STATE.compendiumFilter === "major" && c.arcana !== "major") return false;
      if (["Wands", "Cups", "Swords", "Pentacles"].includes(STATE.compendiumFilter) && c.suit !== STATE.compendiumFilter) {
        return false;
      }
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.nameZh.includes(q) ||
        c.pokemon.toLowerCase().includes(q) ||
        c.pokemonZh.includes(q) ||
        c.element.toLowerCase().includes(q)
      );
    });

    grid.innerHTML = filtered.map((c) => `
      <div class="gallery-card" data-card-idx="${c.index}">
        <img src="${c.image}" alt="${escapeHtml(c.name)}" loading="lazy" />
        <div class="gallery-card-name">${escapeHtml(isZh ? `${c.roman} · ${c.nameZh}` : `${c.roman} · ${c.name}`)}</div>
        <div class="gallery-card-poke">${escapeHtml(isZh ? c.pokemonZh : c.pokemon)}</div>
      </div>
    `).join("");

    grid.querySelectorAll(".gallery-card").forEach((el) => {
      el.addEventListener("click", () => {
        const card = DECK[Number(el.dataset.cardIdx)];
        if (card) openCardModal(card, false);
      });
    });
  }

  // --- CARD INSPECTOR MODAL ---
  function openCardModal(card, initialReversed) {
    const modal = document.getElementById("cardModal");
    const body = document.getElementById("cardModalBody");
    let isRev = Boolean(initialReversed);

    const renderBody = () => {
      const pr = card.precise || {};
      body.innerHTML = `
        <div class="inspector-img-wrap">
          <img id="inspectorCardImg" class="${isRev ? "reversed" : ""}" src="${card.image}" alt="${escapeHtml(card.name)}" />
          <div style="display:flex; gap:8px; justify-content:center; margin-top:12px; flex-wrap:wrap;">
            <button type="button" class="secondary-btn" id="btnFlipInspector">↻ Upright / Reversed</button>
            <a class="gold-btn" href="${card.image}" download="${card.imageFile}" style="text-decoration:none; display:inline-block;">⬇ PNG</a>
          </div>
        </div>
        <div>
          <div style="font-family:var(--font-pixel); color:var(--poke-yellow); font-size:0.66rem; letter-spacing:0.04em;">
            #${String(card.pokemonId).padStart(3, "0")} · ${escapeHtml(card.roman)} · ${escapeHtml(card.astrology)} (${escapeHtml(card.glyph)})
          </div>
          <h2 id="modalCardTitle" class="poke-modal-title">
            ${escapeHtml(card.name)}
          </h2>
          <div style="font-family:var(--font-ui); font-weight:700; font-size:1.05rem; color:#fff2b2; margin-bottom:10px;">
            ${escapeHtml(card.nameZh)} · ${escapeHtml(card.pokemon)}（${escapeHtml(card.pokemonZh)}）
          </div>

          <div class="telemetry-box" style="margin-bottom:10px; border-color:rgba(255,210,40,0.55);">
            <div class="telemetry-label">🎯 Direct Verdict & Timing Window · 核心定調與時機</div>
            <div style="font-weight:700; font-size:0.93rem; color:#fff6cc;">${escapeHtml(pr.verdict || "")}</div>
            <div style="font-size:0.9rem; color:#d8e4fb; margin-top:3px;">${escapeHtml(pr.verdictZh || "")}</div>
          </div>

          <div class="telemetry-box" style="margin-bottom:10px;">
            <div class="telemetry-label">Pokédex Trait & 1909 Rider-Waite Pose Match</div>
            <div style="font-size:0.9rem;">${escapeHtml(card.pokemonLore)}</div>
            <div style="font-size:0.83rem; color:var(--text-muted); margin-top:5px;">${escapeHtml(card.rwsSymbolism)}</div>
          </div>

          <div class="precise-grid-2col">
            <div class="telemetry-box">
              <div class="telemetry-label">💼 Work, Decisions & Finance</div>
              <div style="font-size:0.88rem; margin-bottom:5px;">${escapeHtml(pr.work || card.upright)}</div>
              <div style="font-size:0.86rem; color:#dce6f7;">${escapeHtml(pr.workZh || card.uprightZh)}</div>
            </div>
            <div class="telemetry-box">
              <div class="telemetry-label">💞 Relationships & People</div>
              <div style="font-size:0.88rem; margin-bottom:5px;">${escapeHtml(pr.love || card.upright)}</div>
              <div style="font-size:0.86rem; color:#dce6f7;">${escapeHtml(pr.loveZh || card.uprightZh)}</div>
            </div>
          </div>

          <div class="telemetry-box">
            <div class="telemetry-label">🛠 Upright Action vs Reversed Pitfall Fix</div>
            <div style="font-size:0.88rem; margin-bottom:5px;"><strong>Upright:</strong> ${escapeHtml(card.upright)}（${escapeHtml(card.uprightZh)}）</div>
            <div style="font-size:0.88rem; color:#ffc8b4;"><strong>${escapeHtml(pr.fixRev || card.reversed)}</strong>（${escapeHtml(pr.fixRevZh || card.reversedZh)}）</div>
          </div>
        </div>
      `;

      document.getElementById("btnFlipInspector").addEventListener("click", () => {
        isRev = !isRev;
        document.getElementById("inspectorCardImg").classList.toggle("reversed", isRev);
      });
    };

    renderBody();
    modal.classList.add("open");
  }

  // --- JOURNAL ---
  function loadJournal() {
    try {
      return JSON.parse(localStorage.getItem(LS_JOURNAL) || "[]");
    } catch (_) {
      return [];
    }
  }

  function saveCurrentToJournal() {
    if (STATE.drawnCards.length === 0) return;
    const realm = getActiveRealm();
    const entries = loadJournal();
    entries.unshift({
      id: Date.now(),
      timestamp: new Date().toLocaleString(),
      realmName: `${realm.name} (${realm.nameZh})`,
      spreadName: realm.spreadName,
      question: document.getElementById("questionInput").value.trim(),
      isLiveAi: STATE.isLiveAiReading,
      model: STATE.liveModelUsed,
      cards: STATE.drawnCards.map((d) => ({
        role: d.position.role,
        name: `${d.card.roman} ${d.card.name} (${d.card.nameZh})`,
        pokemon: d.card.pokemon,
        reversed: d.reversed
      })),
      reading: STATE.readingText
    });
    localStorage.setItem(LS_JOURNAL, JSON.stringify(entries.slice(0, 30)));
    document.getElementById("readingStatusMsg").textContent =
      STATE.lang === "zh" ? "✓ 已儲存至占卜紀錄冊" : "✓ Saved to Reading Journal";
    renderJournal();
  }

  function renderJournal() {
    const box = document.getElementById("journalList");
    const entries = loadJournal();
    if (entries.length === 0) {
      box.innerHTML = `<p style="color:var(--text-muted);">No saved readings yet. Complete a spread in the Sanctuary and click "Save to Journal".</p>`;
      return;
    }
    box.innerHTML = entries.map((e) => `
      <div class="journal-entry">
        <div style="display:flex; justify-content:space-between; flex-wrap:wrap; gap:8px; margin-bottom:6px;">
          <strong style="color:var(--gold-bright);">${escapeHtml(e.realmName)} · ${escapeHtml(e.spreadName)}</strong>
          <span style="font-size:0.82rem; color:var(--text-muted);">${escapeHtml(e.timestamp)} ${e.isLiveAi ? `· ✦ ${escapeHtml(e.model)}` : ""}</span>
        </div>
        <div style="font-size:0.95rem; margin-bottom:8px;">Question: <em>"${escapeHtml(e.question)}"</em></div>
        <div style="display:flex; gap:6px; flex-wrap:wrap; margin-bottom:10px;">
          ${e.cards.map((c) => `<span class="ori-badge ${c.reversed ? "rev" : ""}">${escapeHtml(c.role)}: ${escapeHtml(c.name)} ${c.reversed ? "(Rev)" : "(Up)"}</span>`).join("")}
        </div>
        <details>
          <summary style="cursor:pointer; color:var(--gold-bright); font-size:0.88rem;">Read Full Interpretation</summary>
          <div class="oracle-prose" style="margin-top:10px;">${renderMarkdownSafe(e.reading)}</div>
        </details>
      </div>
    `).join("");
  }

  // --- API MODAL ---
  function openApiModal() {
    const c = STATE.apiConfig;
    document.getElementById("apiProviderSelect").value = c.provider || "gemini";
    document.getElementById("apiKeyInput").value = c.apiKey || "";
    document.getElementById("apiModelInput").value = c.model || "";
    document.getElementById("apiEndpointInput").value = c.endpoint || "http://localhost:8788/api/oracle";
    document.getElementById("apiTestResult").textContent = "";
    syncApiModalFields();
    document.getElementById("apiModal").classList.add("open");
  }

  function syncApiModalFields() {
    const prov = document.getElementById("apiProviderSelect").value;
    document.getElementById("apiKeyGroup").hidden = (prov === "local_proxy");
    document.getElementById("apiEndpointGroup").hidden = !(prov === "local_proxy" || prov === "custom");
    const placeholders = {
      gemini: "gemini-2.5-flash",
      grok: "grok-3-mini",
      openai: "gpt-4o-mini",
      openrouter: "google/gemini-2.5-flash",
      local_proxy: "gemini-2.5-flash",
      custom: "gpt-4o-mini"
    };
    document.getElementById("apiModelInput").placeholder = placeholders[prov] || "gemini-2.5-flash";
  }

  // --- EVENT WIRING ---
  function init() {
    const langSel = document.getElementById("langSelect");
    langSel.value = STATE.lang;
    langSel.addEventListener("change", () => {
      STATE.lang = langSel.value;
      localStorage.setItem(LS_LANG, STATE.lang);
      refreshApiStatusChip();
      renderRealms();
      renderQuestionControls();
      renderSpreadBoard();
      renderCompendium();
      if (STATE.drawnCards.length === getActiveRealm().positions.length && STATE.drawnCards.every((d) => d.revealed)) {
        const realm = getActiveRealm();
        const diag = window.computeEsotericDiagnostics(STATE.drawnCards, realm);
        renderTelemetry(diag);
        if (!STATE.isLiveAiReading) {
          const md = window.buildClassicalScholarlyReading({
            realm,
            question: document.getElementById("questionInput").value.trim(),
            pathA: document.getElementById("pathAInput").value.trim(),
            pathB: document.getElementById("pathBInput").value.trim(),
            drawnCards: STATE.drawnCards,
            diag,
            lang: STATE.lang
          });
          STATE.readingText = md;
          updateOracleDisplay(md, false, "");
        }
      }
    });

    // View tabs
    document.querySelectorAll("[data-view]").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("[data-view]").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        const target = btn.dataset.view;
        document.querySelectorAll(".view-section").forEach((sec) => {
          sec.classList.toggle("active", sec.id === `view-${target}`);
        });
      });
    });

    // Fan Deck Ritual
    document.getElementById("btnFanDeck").addEventListener("click", () => {
      STATE.shuffledPool = buildShuffledPool();
      STATE.drawnCards = [];
      document.getElementById("readingSection").hidden = true;
      renderFanStage();
      renderSpreadBoard();
    });

    // Quick Draw & Staggered 3D Reveal
    document.getElementById("btnQuickDraw").addEventListener("click", () => {
      const realm = getActiveRealm();
      STATE.shuffledPool = buildShuffledPool();
      STATE.drawnCards = realm.positions.map((pos, idx) => ({
        position: pos,
        card: STATE.shuffledPool[idx].card,
        reversed: STATE.shuffledPool[idx].reversed,
        revealed: false
      }));
      document.getElementById("fanStage").hidden = true;
      document.getElementById("readingSection").hidden = true;
      renderSpreadBoard();

      STATE.drawnCards.forEach((item, idx) => {
        setTimeout(() => {
          item.revealed = true;
          renderSpreadBoard();
          if (idx === STATE.drawnCards.length - 1) {
            checkIfSpreadComplete();
          }
        }, 180 + idx * 140);
      });
    });

    document.getElementById("btnRevealAll").addEventListener("click", () => {
      STATE.drawnCards.forEach((d) => { d.revealed = true; });
      renderSpreadBoard();
      checkIfSpreadComplete();
    });

    document.getElementById("btnResetTable").addEventListener("click", () => {
      STATE.drawnCards = [];
      document.getElementById("fanStage").hidden = true;
      document.getElementById("readingSection").hidden = true;
      renderSpreadBoard();
    });

    document.getElementById("btnInvokeAi").addEventListener("click", triggerLiveAiReading);
    document.getElementById("btnSaveJournal").addEventListener("click", saveCurrentToJournal);
    document.getElementById("followupForm").addEventListener("submit", handleFollowupSubmit);

    // Compendium filters & search
    document.querySelectorAll("#suitFilters .pill-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("#suitFilters .pill-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        STATE.compendiumFilter = btn.dataset.filter;
        renderCompendium();
      });
    });
    document.getElementById("compendiumSearch").addEventListener("input", (e) => {
      STATE.compendiumQuery = e.target.value.trim();
      renderCompendium();
    });

    // Journal clear
    document.getElementById("btnClearJournal").addEventListener("click", () => {
      localStorage.removeItem(LS_JOURNAL);
      renderJournal();
    });

    // Modals close
    document.getElementById("btnCloseCardModal").addEventListener("click", () => {
      document.getElementById("cardModal").classList.remove("open");
    });
    document.getElementById("cardModal").addEventListener("click", (e) => {
      if (e.target.id === "cardModal") e.currentTarget.classList.remove("open");
    });

    document.getElementById("btnOpenApiModal").addEventListener("click", openApiModal);
    document.getElementById("btnCloseApiModal").addEventListener("click", () => {
      document.getElementById("apiModal").classList.remove("open");
    });
    document.getElementById("apiModal").addEventListener("click", (e) => {
      if (e.target.id === "apiModal") e.currentTarget.classList.remove("open");
    });

    document.getElementById("apiProviderSelect").addEventListener("change", syncApiModalFields);
    document.getElementById("btnToggleKeyVis").addEventListener("click", (e) => {
      const inp = document.getElementById("apiKeyInput");
      const show = inp.type === "password";
      inp.type = show ? "text" : "password";
      e.currentTarget.textContent = show ? "Hide" : "Show";
    });

    document.getElementById("btnClearApiKey").addEventListener("click", () => {
      document.getElementById("apiKeyInput").value = "";
      saveApiConfig({ provider: "gemini", apiKey: "", model: "gemini-2.5-flash", endpoint: "" });
      document.getElementById("apiTestResult").textContent = "Cleared saved API key from browser localStorage.";
    });

    document.getElementById("btnTestApi").addEventListener("click", async () => {
      const testBox = document.getElementById("apiTestResult");
      const cfg = {
        provider: document.getElementById("apiProviderSelect").value,
        apiKey: document.getElementById("apiKeyInput").value.trim(),
        model: document.getElementById("apiModelInput").value.trim(),
        endpoint: document.getElementById("apiEndpointInput").value.trim()
      };
      testBox.style.color = "var(--gold-bright)";
      testBox.textContent = "Testing connection...";
      try {
        const out = await window.callLiveTarotAI({
          config: cfg,
          systemPrompt: "Reply in one short sentence.",
          userPrompt: "Say 'Arcana Oracle Connected!' if you receive this."
        });
        testBox.style.color = "#6be098";
        testBox.textContent = `✓ Connected: ${out.slice(0, 90)}`;
      } catch (err) {
        testBox.style.color = "#f28c75";
        testBox.textContent = `✕ ${err.message}`;
      }
    });

    document.getElementById("btnSaveApi").addEventListener("click", () => {
      saveApiConfig({
        provider: document.getElementById("apiProviderSelect").value,
        apiKey: document.getElementById("apiKeyInput").value.trim(),
        model: document.getElementById("apiModelInput").value.trim(),
        endpoint: document.getElementById("apiEndpointInput").value.trim()
      });
      document.getElementById("apiModal").classList.remove("open");
      if (STATE.drawnCards.length === getActiveRealm().positions.length && hasLiveApiConfigured()) {
        triggerLiveAiReading();
      }
    });

    refreshApiStatusChip();
    renderRealms();
    renderQuestionControls();
    renderSpreadBoard();
    renderCompendium();
    renderJournal();
  }

  document.addEventListener("DOMContentLoaded", init);
})();
