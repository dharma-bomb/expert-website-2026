/**
 * Expert Corporate Solutions — website Apps Script
 * Spreadsheet: "New Expert website"
 *
 *  • doPost  → saves contact-form enquiries into "Sheet1" (your existing columns).
 *  • doGet ?action=content → sends the "Website Content" tab to the website, so text and
 *    images typed there show on the site within about a minute.
 *  • doGet ?action=catalog → sends the products in the "Catalogue" tab (rows with
 *    "Show on website" = Yes) to the website and its AI-assistant (MCP) server.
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
const CATALOG_TAB = 'Catalogue';
const TEMPLATE_ID = '1131aJ4BWdeu0G-aiF4ruEPXrVMAX3X9UYl6sL5-7Da4'; // "Expert Website Content" (rows are copied from here once)
const NOTIFY_EMAIL = '';   // optional: an email address to notify on each new enquiry

const BUDGETS = ['₹200 – ₹500', '₹500 – ₹1,000', '₹1,000 – ₹1,500', 'Above ₹1,500'];
const QUANTITIES = ['Minimum 100', '100 – 500', '500 – 1,000', 'Above 1,000'];

function book_() { return SpreadsheetApp.openById(SHEET_ID); }
function norm_(s) { return String(s || '').toLowerCase().replace(/[^a-z0-9]/g, ''); }
function json(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }


/** Ensure CRM metadata columns exist and return their 1-based column numbers. */
function ensureCrmColumns_(sh) {
  const required = ['Lead ID', 'Status', 'Lead Value (₹)', 'Salesperson', 'Next Follow-up',
                    'Last Note', 'Artwork', 'Updated By', 'Updated At', 'Source'];
  let last = Math.max(1, sh.getLastColumn());
  let heads = sh.getRange(1, 1, 1, last).getValues()[0];
  const find = function (name) {
    const target = norm_(name);
    for (let i = 0; i < heads.length; i++) if (norm_(heads[i]) === target) return i + 1;
    return 0;
  };
  required.forEach(function (name) {
    if (!find(name)) {
      last++;
      sh.getRange(1, last).setValue(name).setFontWeight('bold');
      heads.push(name);
    }
  });
  const out = {};
  required.forEach(function (name) { out[norm_(name)] = find(name); });
  return out;
}

/** Generate a unique EXP-0001 style ID while doPost holds the script lock. */
function nextLeadId_(sh, idCol) {
  const lastRow = sh.getLastRow();
  let max = 0;
  if (lastRow >= 2) {
    sh.getRange(2, idCol, lastRow - 1, 1).getDisplayValues().forEach(function (r) {
      const m = String(r[0] || '').match(/(\d+)$/);
      if (m) max = Math.max(max, Number(m[1]));
    });
  }
  return 'EXP-' + ('000' + (max + 1)).slice(-4);
}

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
      if ((row.budget && BUDGETS.indexOf(row.budget) < 0) || (row.quantity && QUANTITIES.indexOf(row.quantity) < 0)) return json({ result: 'error', error: 'invalid_choice' });
    } else if (!row.email && !row.phone) {
      return json({ result: 'error', error: 'missing_fields' });
    }

    // --- write into your existing columns, matched by heading -----------------
    lock.waitLock(10000);
    const sh = book_().getSheetByName(ENQUIRY_TAB);
    if (!sh) throw new Error('Missing enquiry sheet: ' + ENQUIRY_TAB);
    const crm = ensureCrmColumns_(sh);
    const r = sh.getLastRow() + 1;
    const leadId = nextLeadId_(sh, crm.leadid);
    const map = {
      timestamp: new Date(), name: row.name, companyname: row.company, company: row.company, email: row.email,
      phonenumber: row.phone, phone: row.phone, giftingneeds: row.needs, interestedin: row.needs,
      budget: row.budget, quantity: row.quantity, requirementmessage: row.message, message: row.message,
      leadid: leadId, status: 'New', source: 'Website'
    };
    const heads = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
    const seen = {};
    heads.forEach(function (h, i) {
      const n = norm_(h);
      if (!n || seen[n]) return;
      let v;
      if (map[n] !== undefined) v = map[n];
      else if (byNorm[n] !== undefined) v = clean(byNorm[n], 500);
      seen[n] = true;
      if (v !== undefined && v !== '') sh.getRange(r, i + 1).setValue(v);
    });
    cache.put(key, '1', 30);

    if (NOTIFY_EMAIL) {
      MailApp.sendEmail(NOTIFY_EMAIL, 'New website enquiry — ' + (row.company || row.name),
        ['Name: ' + row.name, 'Company: ' + row.company, 'Email: ' + row.email, 'Phone: ' + row.phone,
         'Gifting needs: ' + row.needs, 'Lead ID: ' + leadId, 'Source: Website', 'Budget: ' + row.budget, 'Quantity: ' + row.quantity, 'Message: ' + row.message].join('\n'));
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
  if (action === 'catalog') return catalog_();
  if (action === 'byb') return byb_();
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

/* ------------------------------------------------------------------ BYB (Build Your Box) */
/* Reads the "BYB" tab by header name; only rows with Active = Yes go to the website. */
function byb_() {
  const cache = CacheService.getScriptCache();
  const hit = cache.get('byb');
  if (hit) return ContentService.createTextOutput(hit).setMimeType(ContentService.MimeType.JSON);
  try {
    const sh = book_().getSheetByName('BYB');
    const items = [];
    if (sh && sh.getLastRow() > 1) {
      const vals = sh.getRange(1, 1, sh.getLastRow(), sh.getLastColumn()).getValues();
      const col = {};
      vals[0].forEach(function (h, i) { col[String(h).toLowerCase().replace(/[^a-z0-9]/g, '')] = i; });
      const g = function (r, k) { const i = col[k]; return i == null || r[i] == null ? '' : String(r[i]).trim(); };
      for (var i = 1; i < vals.length; i++) {
        const r = vals[i];
        if (!g(r, 'id') || !g(r, 'name') || g(r, 'active').toLowerCase() === 'no') continue;
        items.push({ id: g(r, 'id'), type: g(r, 'type') === 'Card' ? 'Card' : (g(r, 'type') === 'Product' ? 'Product' : 'Box'), name: g(r, 'name'), description: g(r, 'description'), image: g(r, 'image'),
          price: num_(g(r, 'priceperunitexclgst')), moq: num_(g(r, 'moq')), lead_time: num_(g(r, 'leadtimedays')), size: g(r, 'size'), material: g(r, 'material'),
          fits: g(r, 'fitsfinish'), colour: g(r, 'colour'), text_color: g(r, 'textcolour'), text_pos: g(r, 'textposition') || 'Middle', text_style: g(r, 'textstyle') || 'Serif',
          sort: num_(g(r, 'sort')) });
      }
    }
    const out = JSON.stringify({ result: 'success', items: items });
    if (out.length < 90000) cache.put('byb', out, 60);
    return ContentService.createTextOutput(out).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return json({ result: 'error', error: 'byb_unavailable' });
  }
}

/* ------------------------------------------------------------------ product catalogue */
/* Same format as the admin panel's Products page (see Admin.gs). Unknown values stay null. */
function list_(v) { return String(v || '').split(',').map(function (x) { return x.trim(); }).filter(String); }
function num_(v) { const s = String(v == null ? '' : v).replace(/[₹,\s]/g, ''); if (s === '' || /request/i.test(s)) return null; const n = Number(s); return isFinite(n) ? n : null; }
function slug_(s) { return String(s || '').toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60); }
function catalog_() {
  const cache = CacheService.getScriptCache();
  const hit = cache.get('catalog');
  if (hit) return ContentService.createTextOutput(hit).setMimeType(ContentService.MimeType.JSON);
  try {
    const sh = book_().getSheetByName(CATALOG_TAB);
    const products = [];
    if (sh && sh.getLastRow() > 1) {
      // Picks columns by their HEADER NAME. Only the names below are public; vendor details, MRP, selling price,
      // discount % and stock are never sent to the website.
      const vals = sh.getRange(1, 1, sh.getLastRow(), sh.getLastColumn()).getValues();
      const col = {};
      vals[0].forEach(function (h, i) { col[String(h).trim()] = i; });
      const yes = function (v) { return /^(yes|true|1)$/i.test(String(v == null ? '' : v)); };
      vals.slice(1).forEach(function (row) {
        const get = function (h) { return col[h] == null ? '' : row[col[h]]; };
        const sku = String(get('SKU')).trim(), name = String(get('Name')).trim();
        const status = String(get('Status')).trim();
        const hidden = status ? status !== 'Active' : /^(no|false|0)$/i.test(String(get('Show on website')));
        if (!sku || !name || hidden) return;
        const specs = {};
        String(get('Specs') || '').split('\n').forEach(function (line) { const i = line.indexOf(':'); if (i > 0) specs[line.slice(0, i).trim()] = line.slice(i + 1).trim(); });
        let tiers = String(get('Price tiers') || '').split('\n').map(function (line) {
          const p = line.split('|').map(function (x) { return x.trim(); });
          const q = (p[0] || '').replace(/\s/g, '').match(/^(\d+)(?:-(\d+)|\+)?$/);
          return q ? { min_qty: +q[1], max_qty: q[2] ? +q[2] : null, unit_price_inr: num_(p[1]), lead_time_days: num_(p[2]) } : null;
        }).filter(Boolean);
        const moq = num_(get('MOQ')), b2b = num_(get('B2B price (₹)')), leadText = String(get('Lead time') || '').trim();
        if (b2b != null && !tiers.some(function (t) { return t.unit_price_inr != null; })) {   // no slab has a price: show the B2B price from the MOQ
          const d = leadText.match(/\d+/);
          const keep = tiers.map(function (t) { return t.lead_time_days; }).filter(function (x) { return x != null; })[0];
          tiers = [{ min_qty: moq || 1, max_qty: null, unit_price_inr: b2b, lead_time_days: d ? +d[0] : (keep == null ? null : keep) }];
        }
        const newA = yes(get('New arrival')), best = yes(get('Best seller'));
        products.push({
          sku: sku, slug: slug_(get('Slug') || name), name: name, category: String(get('Category')).trim() || null,
          collections: list_(get('Collections')).map(slug_), tag: String(get('Tag')).trim() || (best ? 'Bestseller' : (newA ? 'New' : null)),
          summary: String(get('Summary') || ''), description: String(get('Description') || ''),
          occasions: list_(get('Occasions')), colours: list_(get('Colours')), branding_methods: list_(get('Branding methods')), specs: specs,
          hsn: String(get('HSN')).trim() || null, gst_rate: num_(get('GST %')), moq: moq, price_tiers: tiers,
          shopify_variant: /^(no|false|0)$/i.test(String(get('Sell on Shopify') || '')) ? null : (String(get('Shopify variant ID') || '').replace(/\D/g, '') || null),
          eco: yes(get('Eco')), image: String(get('Image')).trim() || null,
          images: String(get('Gallery images') || '').split('\n').map(function (x) { return x.trim(); }).filter(String).slice(0, 12),
          featured: yes(get('Show on landing page')), featured_text: String(get('Landing page text') || '').trim() || null,
          brand: String(get('Brand')).trim() || null, product_type: String(get('Product type')).trim() || null,
          subcategory: String(get('Subcategory')).trim() || null, description_html: String(get('Full description (HTML)') || ''),
          key_features: String(get('Key features') || '').split('\n').map(function (x) { return x.trim(); }).filter(String),
          tags: list_(get('Search tags')), new_arrival: newA, best_seller: best, tech_specs_html: String(get('Technical specifications (HTML)') || ''),
          b2b_price: b2b, lead_time: leadText || null, bulk_enquiry: yes(get('Bulk order enquiry')),
          customization: yes(get('Customization available')), branding_charges: String(get('Branding charges') || '').trim() || null,
          sample_available: /^(yes|true|1)$/i.test(String(get('Sample available'))) ? true : (/^(no|false|0)$/i.test(String(get('Sample available'))) ? false : null),
          sample_lt_days: num_(get('Sample LT (days)')), production_lt_days: num_(get('Production LT (days)')), customization_lt_days: num_(get('Customization LT (days)')),
        });
      });
    }
    const out = JSON.stringify({ result: 'success', count: products.length, products: products });
    if (out.length < 90000) cache.put('catalog', out, 60);   // changes show within about a minute
    return ContentService.createTextOutput(out).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return json({ result: 'error', error: 'catalog_unavailable' });
  }
}
/** Check that the website can read the products. */
function testCatalog() { Logger.log(catalog_().getContent()); }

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
