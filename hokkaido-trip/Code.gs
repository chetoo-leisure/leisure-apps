/**
 * ❄️ SHG Hokkaido 2027 (8人團) — Google Drive / Google Sheets 24/7 Cloud Sync Backend (Code.gs)
 *
 * 接駁方法（只需做一次，約 60 秒）：
 * 1. 喺你嘅 Google Drive 新增一張空白 Google Sheet（例如改名做「SHG Hokkaido 2027 旅費及行程雲端帳本」）。
 * 2. 點頂欄「擴充功能 (Extensions) → Apps Script」，清空原本內容，將呢份 Code.gs 全份貼入去並按儲存 (💾)。
 * 3. 點右上角「部署 (Deploy) → 新增部署作業 (New deployment)」：
 *    - 選取類型（齒輪圖示）：「網頁應用程式 (Web app)」
 *    - 執行身分 (Execute as)：「我 (Me)」
 *    - 誰可以存取 (Who has access)：「所有人 (Anyone)」
 * 4. 複製產生出嚟嘅網頁應用程式網址 (https://script.google.com/macros/s/.../exec)：
 *    - 貼俾 AI 寫入網站預設值（之後 8 位團友直接開同一條 GitHub 網址就自動永久同步，唔使逐部機設定）；或者
 *    - 喺網站右上角「⚙️ → ☁️ Google Sheet 永久雲端後台」貼上並按「儲存並立即同步」。
 *
 * 功能特點：
 * - 按獨立 ID + updatedAt 時間戳雙向無衝突合併（8 個人同時入單、加行程或加餐廳都唔會互相覆蓋）
 * - 自動分拆超過 40,000 字元嘅 JSON 儲存（突破 Google Sheet 單一儲存格 50,000 字上限）
 * - 自動喺同一份 Google Sheet 產生人類易讀嘅 `Expenses_Ledger`（旅費分帳總表）及 `Itinerary_Schedule`（9日行程及餐飲總表）
 */

const STORE_SHEET = 'State_Store';
const LEDGER_SHEET = 'Expenses_Ledger';
const ITIN_SHEET = 'Itinerary_Schedule';
const CHUNK_SIZE = 38000;

function doGet(e) {
  const params = (e && e.parameter) || {};
  const state = readStoredState_();
  if (params.passcode && state.passcode && params.passcode !== state.passcode) {
    return jsonOut_({ ok: false, error: 'Passcode mismatch' });
  }
  return jsonOut_({ ok: true, state: state, serverTs: Date.now() });
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const raw = (e && e.postData && e.postData.contents) || '{}';
    const body = JSON.parse(raw);
    const current = readStoredState_();

    if (current.passcode && body.passcode !== current.passcode) {
      return jsonOut_({ ok: false, error: 'Passcode mismatch' });
    }

    const incoming = body.state || {};
    const merged = mergeStates_(current, incoming);
    saveStoredState_(merged);
    rebuildReadableLedger_(merged);
    rebuildReadableItinerary_(merged);

    return jsonOut_({ ok: true, state: merged, serverTs: Date.now() });
  } catch (err) {
    return jsonOut_({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

function mergeById_(curArr, incArr) {
  const map = {};
  (Array.isArray(curArr) ? curArr : []).forEach(function (item) {
    if (item && item.id) map[item.id] = item;
  });
  (Array.isArray(incArr) ? incArr : []).forEach(function (item) {
    if (!item || !item.id) return;
    const prev = map[item.id];
    if (!prev || Number(item.updatedAt || 0) >= Number(prev.updatedAt || 0)) {
      map[item.id] = item;
    }
  });
  return Object.keys(map).map(function (k) { return map[k]; });
}

function mergeStates_(cur, inc) {
  const out = Object.assign({}, cur);

  const curSetTs = Number((cur.settings && cur.settings.updatedAt) || cur.settingsUpdatedAt || 0);
  const incSetTs = Number((inc.settings && inc.settings.updatedAt) || inc.settingsUpdatedAt || 0);
  if (inc.settings && incSetTs >= curSetTs) {
    out.settings = Object.assign({}, cur.settings || {}, inc.settings);
    out.settingsUpdatedAt = incSetTs || Date.now();
  }

  out.expenses = mergeById_(cur.expenses, inc.expenses).sort(function (a, b) {
    return String(b.date || '').localeCompare(String(a.date || '')) || (Number(b.createdAt || 0) - Number(a.createdAt || 0));
  });

  const cleanCurItin = (Array.isArray(cur.itinerary) ? cur.itinerary : []).filter(function (d) {
    return d && !/^day-[1-6]$/.test(String(d.id || ''));
  });
  const cleanIncItin = (Array.isArray(inc.itinerary) ? inc.itinerary : []).filter(function (d) {
    return d && !/^day-[1-6]$/.test(String(d.id || ''));
  });
  out.itinerary = mergeById_(cleanCurItin, cleanIncItin);

  const mergedTasks = mergeById_(cur.tasks, inc.tasks);
  if (mergedTasks.length > 0) {
    out.tasks = mergedTasks;
  }

  out.settlements = mergeById_(cur.settlements, inc.settlements);
  out.updatedAt = Date.now();
  return out;
}

function readStoredState_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(STORE_SHEET);
  if (!sh) {
    sh = ss.insertSheet(STORE_SHEET);
    sh.getRange('A1').setValue('{}');
    return {};
  }
  const lastRow = Math.max(1, sh.getLastRow());
  const vals = sh.getRange(1, 1, lastRow, 1).getValues();
  const raw = vals.map(function (r) { return String(r[0] || ''); }).join('');
  try {
    return JSON.parse(raw || '{}');
  } catch (_) {
    return {};
  }
}

function saveStoredState_(state) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(STORE_SHEET);
  if (!sh) sh = ss.insertSheet(STORE_SHEET);

  const json = JSON.stringify(state || {});
  const chunks = [];
  for (let i = 0; i < json.length; i += CHUNK_SIZE) {
    chunks.push([json.slice(i, i + CHUNK_SIZE)]);
  }
  if (chunks.length === 0) chunks.push(['{}']);

  sh.clearContents();
  sh.getRange(1, 1, chunks.length, 1).setValues(chunks);
}

function rebuildReadableLedger_(state) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(LEDGER_SHEET);
  if (!sh) sh = ss.insertSheet(LEDGER_SHEET);
  sh.clearContents();

  const headers = [
    '日期 Date',
    '行程日 Day',
    '類別 Category',
    '項目 Merchant / Title',
    '原幣 Currency',
    '原幣金額 Amount',
    '折合日圓 JPY (¥)',
    '折合港幣 HKD ($)',
    '先付團友 Paid By',
    '分攤對象 Split',
    '免稅 Tax-Free',
    '備註 Note'
  ];
  const rows = [headers];
  const ratePer100 = Number((state.settings && (state.settings.ratePer100Jpy || state.settings.jpyRatePer100)) || 4.84);

  (state.expenses || []).filter(function (x) { return x && !x.deleted; }).forEach(function (tx) {
    const amt = Number(tx.amount || 0);
    const jpy = tx.currency === 'JPY' ? Math.round(amt) : Math.round(amt / (ratePer100 / 100));
    const hkd = tx.currency === 'HKD' ? Number(amt.toFixed(2)) : Number(((amt * ratePer100) / 100).toFixed(2));
    const splitDesc = tx.splitMode === 'all'
      ? '全員 8 人平分'
      : (tx.splitMode === 'subset' && Array.isArray(tx.participants)
          ? tx.participants.join(', ')
          : '自訂份數');

    rows.push([
      tx.date || '',
      tx.day || tx.dayLabel || '',
      tx.category || '',
      tx.title || '',
      tx.currency || 'JPY',
      amt,
      jpy,
      hkd,
      tx.payer || tx.paidBy || '',
      splitDesc,
      tx.taxFree ? '免稅 10%' : '',
      tx.note || ''
    ]);
  });

  sh.getRange(1, 1, rows.length, headers.length).setValues(rows);
  sh.getRange(1, 1, 1, headers.length).setFontWeight('bold');
}

function rebuildReadableItinerary_(state) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(ITIN_SHEET);
  if (!sh) sh = ss.insertSheet(ITIN_SHEET);
  sh.clearContents();

  const headers = [
    '日子 Day',
    '主題 Title',
    '路線 Route',
    '住宿 Stay',
    '狀態 Status',
    '時間 & 景點 Stops',
    '餐廳 & 用餐時間 Meals'
  ];
  const rows = [headers];

  (state.itinerary || []).filter(function (d) { return d && !d.deleted; }).forEach(function (d) {
    const stopsText = (d.stops || []).map(function (s) {
      return (s.done ? '✅ ' : '') + '[' + (s.time || '') + '] ' + (s.icon ? s.icon + ' ' : '') + (s.place || '') + (s.note ? ' (' + s.note + ')' : '');
    }).join('\n');

    const mealsText = (d.meals || []).map(function (m) {
      const tag = m.status === 'booked' ? '🟢已訂' : '🟡待定';
      return '[' + (m.type || '餐飲') + (m.time ? ' ' + m.time : '') + ' · ' + tag + '] ' + (m.text || '');
    }).join('\n');

    rows.push([
      (d.icon ? d.icon + ' ' : '') + (d.day || ''),
      d.title || '',
      d.area || '',
      d.stay || '',
      d.statusLabel || '',
      stopsText,
      mealsText
    ]);
  });

  sh.getRange(1, 1, rows.length, headers.length).setValues(rows);
  sh.getRange(1, 1, 1, headers.length).setFontWeight('bold');
}

function jsonOut_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
