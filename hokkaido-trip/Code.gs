/**
 * ❄️ 北海道雪見旅帳 (8人團) — Optional Google Sheets 24/7 Cloud Sync Backend (Code.gs)
 *
 * How to connect (60 seconds):
 * 1. Create a blank Google Sheet → Extensions → Apps Script → paste this file into Code.gs.
 * 2. Click Deploy → New deployment → Type: Web app
 *    - Execute as: Me
 *    - Who has access: Anyone (share the URL only with the 8 trip members, or set an optional Room Passcode in Settings)
 * 3. Copy the Web App URL (https://script.google.com/macros/s/.../exec) and paste it into
 *    the Hokkaido Trip website → 右上角「設定」 → 「Google Sheet 永久雲端同步」.
 *
 * Features:
 * - Conflict-free ID-based merge (two friends logging expenses at the same time never overwrite each other!)
 * - Auto-populates a clean, human-readable `Expenses_Ledger` tab in your Google Sheet alongside `State_Store`.
 */

const STORE_SHEET = 'State_Store';
const LEDGER_SHEET = 'Expenses_Ledger';

function doGet(e) {
  const params = (e && e.parameter) || {};
  const state = readStoredState_();
  if (params.passcode && state.passcode && params.passcode !== state.passcode) {
    return jsonOut_({ ok: false, error: 'Passcode mismatch' });
  }
  return jsonOut_({ ok: true, state: state });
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

    return jsonOut_({ ok: true, state: merged });
  } catch (err) {
    return jsonOut_({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

function mergeStates_(cur, inc) {
  const out = Object.assign({}, cur);
  if (inc.settings && (!cur.settingsUpdatedAt || (inc.settingsUpdatedAt || 0) >= cur.settingsUpdatedAt)) {
    out.settings = inc.settings;
    out.settingsUpdatedAt = inc.settingsUpdatedAt || Date.now();
  }

  // Merge expenses by unique id (respecting tombstones `deleted: true` and `updatedAt`)
  const expMap = {};
  (cur.expenses || []).forEach(function (tx) { if (tx && tx.id) expMap[tx.id] = tx; });
  (inc.expenses || []).forEach(function (tx) {
    if (!tx || !tx.id) return;
    const prev = expMap[tx.id];
    if (!prev || (tx.updatedAt || 0) >= (prev.updatedAt || 0)) {
      expMap[tx.id] = tx;
    }
  });
  out.expenses = Object.keys(expMap).map(function (k) { return expMap[k]; }).sort(function (a, b) {
    return String(b.date || '').localeCompare(String(a.date || '')) || ((b.createdAt || 0) - (a.createdAt || 0));
  });

  // Merge itinerary days & items if newer
  if (inc.itinerary && (!cur.itineraryUpdatedAt || (inc.itineraryUpdatedAt || 0) >= cur.itineraryUpdatedAt)) {
    out.itinerary = inc.itinerary;
    out.itineraryUpdatedAt = inc.itineraryUpdatedAt || Date.now();
  }

  // Merge checklist / group tasks by id
  const taskMap = {};
  (cur.tasks || []).forEach(function (t) { if (t && t.id) taskMap[t.id] = t; });
  (inc.tasks || []).forEach(function (t) {
    if (!t || !t.id) return;
    const prev = taskMap[t.id];
    if (!prev || (t.updatedAt || 0) >= (prev.updatedAt || 0)) {
      taskMap[t.id] = t;
    }
  });
  if (Object.keys(taskMap).length > 0) {
    out.tasks = Object.keys(taskMap).map(function (k) { return taskMap[k]; });
  }

  // Merge settled payment records by id
  const setMap = {};
  (cur.settlements || []).forEach(function (s) { if (s && s.id) setMap[s.id] = s; });
  (inc.settlements || []).forEach(function (s) {
    if (!s || !s.id) return;
    const prev = setMap[s.id];
    if (!prev || (s.updatedAt || 0) >= (prev.updatedAt || 0)) {
      setMap[s.id] = s;
    }
  });
  out.settlements = Object.keys(setMap).map(function (k) { return setMap[k]; });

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
  const raw = sh.getRange('A1').getValue();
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
  sh.getRange('A1').setValue(JSON.stringify(state));
}

function rebuildReadableLedger_(state) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(LEDGER_SHEET);
  if (!sh) sh = ss.insertSheet(LEDGER_SHEET);
  sh.clearContents();

  const headers = ['日期 Date', 'Day', '類別 Category', '項目 Merchant / Note', '原幣 Currency', '日圓 JPY (¥)', '港幣 HKD ($)', '墊支人 Paid By', '分攤成員 Split Among', '免稅 Tax-Free'];
  const rows = [headers];
  const ratePer100 = (state.settings && Number(state.settings.jpyRatePer100)) || 4.84;

  (state.expenses || []).filter(function (x) { return !x.deleted; }).forEach(function (tx) {
    const jpy = tx.currency === 'JPY' ? Number(tx.amount) : Math.round((Number(tx.amount) / ratePer100) * 100);
    const hkd = tx.currency === 'HKD' ? Number(tx.amount) : Number(((Number(tx.amount) * ratePer100) / 100).toFixed(2));
    rows.push([
      tx.date || '',
      tx.dayLabel || '',
      tx.category || '',
      tx.title || '',
      tx.currency || 'JPY',
      jpy,
      hkd,
      tx.paidBy || '',
      (tx.participants || []).join(', '),
      tx.taxFree ? '免稅 10%' : ''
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
