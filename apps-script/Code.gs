/**
 * Expert Corporate Solutions — website Apps Script
 * Spreadsheet: "New Expert website"
 *
 *  • doPost  → saves contact-form enquiries into "Sheet1" (your existing columns).
 *  • doGet ?action=content → sends the "Website Content" tab to the website, so text and
 *    images typed there show on the site within about a minute.
 *
 * ONE-TIME SETUP (Extensions → Apps Script, paste this whole file over the old code, Save):
 *   1. Choose  setupContentTab  in the function list → ▶ Run → allow access.
 *      This adds the "Website Content" tab (your existing Sheet1 is not touched).
 *   2. Deploy → Manage deployments → ✎ Edit → Version: New version → Deploy.
 *      The /exec web address stays the same.
 */
const SHEET_ID = '1pO4Pc5DlVWNfu015C2aY0zjzMysC0m2K25S74lHI4Iw';
const ENQUIRY_TAB = 'Sheet1';
const CONTENT_TAB = 'Website Content';
const TEMPLATE_ID = '1131aJ4BWdeu0G-aiF4ruEPXrVMAX3X9UYl6sL5-7Da4'; // "Expert Website Content" (rows are copied from here once)
const NOTIFY_EMAIL = '';   // optional: an email address to notify on each new enquiry

const BUDGETS = ['₹200 – ₹500', '₹500 – ₹1,000', '₹1,000 – ₹1,500', 'Above ₹1,500'];
const QUANTITIES = ['Minimum 100', '100 – 500', '500 – 1,000', 'Above 1,000'];

function book_() { return SpreadsheetApp.openById(SHEET_ID); }
function norm_(s) { return String(s || '').toLowerCase().replace(/[^a-z0-9]/g, ''); }
function json(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

/* ------------------------------------------------------------------ enquiries */
function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    // accept JSON (new website) and normal form posts (older forms)
    let d = {};
    try { d = JSON.parse((e && e.postData && e.postData.contents) || '{}') || {}; } catch (_) { d = {}; }
    const params = (e && e.parameter) || {};
    Object.keys(params).forEach(function (k) { if (d[k] === undefined) d[k] = params[k]; });
    const byNorm = {};
    Object.keys(d).forEach(function (k) { byNorm[norm_(k)] = d[k]; });
    const pick = function () {
      for (var i = 0; i < arguments.length; i++) { const v = byNorm[arguments[i]]; if (v !== undefined && String(v).trim() !== '') return String(v); }
      return '';
    };
    const fromNewSite = d.elapsedMs !== undefined;

    // --- spam protection ---------------------------------------------------
    if (fromNewSite && d.website) return json({ result: 'success' });             // honeypot filled: drop silently
    if (fromNewSite && Number(d.elapsedMs || 0) < 3000) return json({ result: 'error', error: 'too_fast' });
    const clean = function (v, n) { return String(v || '').replace(/^[=+\-@]/, "'$&").trim().slice(0, n); }; // blocks formula injection
    const row = {
      name: clean(pick('name', 'fullname'), 120),
      company: clean(pick('company', 'companyname'), 160),
      email: clean(pick('email', 'emailaddress'), 160),
      phone: clean(pick('phone', 'phonenumber', 'mobile'), 30),
      needs: clean(pick('interest', 'giftingneeds', 'gifting', 'service'), 120),
      budget: clean(pick('budget'), 40),
      quantity: clean(pick('quantity'), 40),
      message: clean(pick('message', 'requirementmessage', 'requirement'), 1500),
    };
    const cache = CacheService.getScriptCache();
    const key = 'e:' + (row.email || row.phone).toLowerCase();
    if (cache.get(key)) return json({ result: 'error', error: 'rate_limited' });

    // --- validation ---------------------------------------------------------
    if (fromNewSite) {
      if (row.name.length < 2 || row.company.length < 2) return json({ result: 'error', error: 'missing_fields' });
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(row.email)) return json({ result: 'error', error: 'invalid_email' });
      if (row.phone.replace(/\D/g, '').length < 8) return json({ result: 'error', error: 'invalid_phone' });
      if (BUDGETS.indexOf(row.budget) < 0 || QUANTITIES.indexOf(row.quantity) < 0) return json({ result: 'error', error: 'invalid_choice' });
    } else if (!row.email && !row.phone) {
      return json({ result: 'error', error: 'missing_fields' });
    }

    // --- write into your existing columns, matched by heading -----------------
    lock.waitLock(10000);
    const sh = book_().getSheetByName(ENQUIRY_TAB);
    const heads = sh.getRange(1, 1, 1, Math.max(1, sh.getLastColumn())).getValues()[0];
    const r = sh.getLastRow() + 1;
    const map = {
      timestamp: new Date(), name: row.name, companyname: row.company, company: row.company, email: row.email,
      phonenumber: row.phone, phone: row.phone, giftingneeds: row.needs, interestedin: row.needs,
      budget: row.budget, quantity: row.quantity, requirementmessage: row.message, message: row.message,
    };
    const seen = {};
    heads.forEach(function (h, i) {
      const n = norm_(h);
      if (!n) return;
      let v;
      if (!seen[n] && map[n] !== undefined) v = map[n];           // first column with this name
      else if (byNorm[n] !== undefined && !seen[n]) v = clean(byNorm[n], 500);
      seen[n] = true;
      if (v !== undefined && v !== '') sh.getRange(r, i + 1).setValue(v);
    });
    cache.put(key, '1', 30);

    if (NOTIFY_EMAIL) {
      MailApp.sendEmail(NOTIFY_EMAIL, 'New website enquiry — ' + (row.company || row.name),
        ['Name: ' + row.name, 'Company: ' + row.company, 'Email: ' + row.email, 'Phone: ' + row.phone,
         'Gifting needs: ' + row.needs, 'Budget: ' + row.budget, 'Quantity: ' + row.quantity, 'Message: ' + row.message].join('\n'));
    }
    return json({ result: 'success' });
  } catch (err) {
    return json({ result: 'error', error: 'server_error' });
  } finally {
    try { lock.releaseLock(); } catch (_) {}
  }
}

/* ------------------------------------------------------------------ live content */
function doGet(e) {
  const action = e && e.parameter && e.parameter.action;
  if (action !== 'content') return json({ ok: true, service: 'expert-website' });

  const cache = CacheService.getScriptCache();
  const hit = cache.get('content');
  if (hit) return ContentService.createTextOutput(hit).setMimeType(ContentService.MimeType.JSON);
  try {
    const sh = book_().getSheetByName(CONTENT_TAB);
    const values = {};
    if (sh) {
      const rows = sh.getDataRange().getDisplayValues();
      const head = rows[0].map(function (h) { return String(h).trim().toLowerCase(); });
      const kCol = head.indexOf('key');
      const vCol = head.findIndex(function (h) { return h.indexOf('new value') === 0; });
      if (kCol < 0 || vCol < 0) throw new Error('missing Key / New value columns');
      for (var i = 1; i < rows.length; i++) {
        const k = String(rows[i][kCol] || '').trim();
        const v = String(rows[i][vCol] || '').trim();
        if (k && v && /^[a-z][\w.-]*$/i.test(k)) values[k] = v.slice(0, 2000);
      }
    }
    const out = JSON.stringify({ result: 'success', values: values });
    cache.put('content', out, 60);   // changes show within about a minute
    return ContentService.createTextOutput(out).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return json({ result: 'error', error: 'content_unavailable' });
  }
}

/** Run once: adds the "Website Content" tab with every editable text/image of the site. */
function setupContentTab() {
  const ss = book_();
  let sh = ss.getSheetByName(CONTENT_TAB);
  if (sh && sh.getLastRow() > 1) { Logger.log('"' + CONTENT_TAB + '" already exists — nothing changed.'); return; }
  if (!sh) sh = ss.insertSheet(CONTENT_TAB);
  const src = SpreadsheetApp.openById(TEMPLATE_ID).getSheetByName(CONTENT_TAB).getDataRange().getDisplayValues();
  const head = src[0].slice(0, 5);
  const data = src.slice(1).filter(function (r) { return r[2]; }).map(function (r) { return [r[0], r[1], r[2], r[3], '']; });
  sh.getRange(1, 1, 1, 5).setValues([head]).setFontWeight('bold').setFontColor('#ffffff').setBackground('#111112');
  sh.getRange(1, 5).setBackground('#e85222');
  sh.getRange(2, 1, data.length, 5).setNumberFormat('@').setValues(data).setVerticalAlignment('top').setWrap(true);
  sh.getRange(2, 3, data.length, 1).setFontColor('#999999').setFontSize(9);
  sh.getRange(2, 4, data.length, 1).setFontColor('#666666');
  sh.getRange(2, 5, data.length, 1).setBackground('#fff4ee');
  [150, 260, 240, 420, 420].forEach(function (w, i) { sh.setColumnWidth(i + 1, w); });
  sh.setFrozenRows(1);
  sh.getRange('E1').setNote('Type a new value to change the website (shows within ~1 minute). Clear it to undo. Do not edit the Key column.');
  Logger.log('Added "' + CONTENT_TAB + '" with ' + data.length + ' rows.');
  testContent();
}

/** Check that the website can read the content tab. */
function testContent() {
  Logger.log(doGet({ parameter: { action: 'content' } }).getContent());
}
