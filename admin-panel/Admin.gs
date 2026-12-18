/**
 * EXPERT ADMIN — data service for the admin panel at expertcorporatesolutions.com/admin
 * ---------------------------------------------------------------------------------
 * The panel page lives on your website. It talks to this script, which reads and writes
 * your "New Expert website" Google Sheet and Drive. Staff log in with email + password
 * (set on the Team page) — no Google sign-in needed, so it works in any browser.
 *
 * DEPLOY:  Deploy → Manage deployments → ✎ → Execute as: Me · Who has access: Anyone
 *          → Version: New version → Deploy.   (Anyone = the page can reach it; every
 *          request still needs a valid login.)
 * FIRST LOGIN: run  setupAdmin  once — the log shows your email and a temporary password.
 * ROLES:  Admin    = everything: dashboard, leads, assigning salespeople, products, website, team.
 *         Sales Manager = copied (CC) on every lead assignment email.
 *         Sales Person = gets leads assigned to them by email (no lead data in the panel yet; products only if they log in).
 *         Employee = Products only (add / edit products, specs, photos and vendor details). No lead data.
 * PRODUCTS: the Products page keeps the "Catalogue" tab (one row per product).
 *         Vendor columns stay in the sheet and the admin panel only; the website never reads them.
 */
const SHEET_ID = '1pO4Pc5DlVWNfu015C2aY0zjzMysC0m2K25S74lHI4Iw';   // "New Expert website"
const LEADS_TAB = 'Sheet1';
const TEAM_TAB = 'Team';
const ACTIVITY_TAB = 'Lead Activity';
const CONTENT_TAB = 'Website Content';
const CATALOG_TAB = 'Catalogue';            // products shown on the website and to AI assistants
const ADMIN_URL = 'https://www.expertcorporatesolutions.com/admin/';
const SITE_URL = 'https://www.expertcorporatesolutions.com/';
const ARTWORK_FOLDER = 'Expert Admin – Lead Artwork';
const IMAGES_FOLDER = 'Expert Website – Images';
const MAX_UPLOAD_MB = 10;
const SESSION_HOURS = 6;                  // you stay logged in this long after your last action
const NOTIFY_ON_ASSIGN = true;            // email a salesperson when a lead is assigned to them

const STATUSES = ['New', 'Contacted', 'Requirement understood', 'Options sent', 'Quotation sent', 'Negotiation', 'Won', 'Lost'];
const CLOSED = ['Won', 'Lost'];
const SOURCES = ['Website', 'Phone call', 'WhatsApp', 'Email', 'Referral', 'Meta ads', 'LinkedIn', 'Walk-in', 'Existing customer', 'Other'];
const CRM_COLS = ['Lead ID', 'Status', 'Lead Value (₹)', 'Salesperson', 'Next Follow-up', 'Last Note', 'Artwork', 'Updated By', 'Updated At', 'Source'];
const TEAM_HEAD = ['Email', 'Name', 'Role', 'Active', 'Password (do not edit)'];

/* =========================================================== helpers */
function book_() { return SpreadsheetApp.openById(SHEET_ID); }
function norm_(s) { return String(s || '').toLowerCase().replace(/[^a-z0-9]/g, ''); }
function tz_() { return Session.getScriptTimeZone() || 'Asia/Kolkata'; }
function ymd_(d) { return d instanceof Date && !isNaN(d) ? Utilities.formatDate(d, tz_(), 'yyyy-MM-dd') : ''; }
function iso_(d) { return d instanceof Date && !isNaN(d) ? d.toISOString() : (d ? String(d) : ''); }
function clean_(v, n) { return String(v == null ? '' : v).replace(/^[=+\-@]/, "'$&").trim().slice(0, n || 500); }
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

function sheet_(name, headers) {
  const ss = book_();
  let sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    if (headers) {
      sh.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight('bold').setBackground('#111112').setFontColor('#ffffff');
      sh.setFrozenRows(1);
    }
  }
  return sh;
}

/* =========================================================== passwords & sessions */
function hash_(salt, pw) {
  const bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, salt + '|' + pw, Utilities.Charset.UTF_8);
  return bytes.map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join('');
}
function makeHash_(pw) { const salt = Utilities.getUuid().replace(/-/g, ''); return salt + '$' + hash_(salt, pw); }
function checkHash_(stored, pw) {
  const p = String(stored || '').split('$');
  return p.length === 2 && hash_(p[0], pw) === p[1];
}
function tempPassword_() {
  const chars = 'ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
  let s = ''; for (var i = 0; i < 10; i++) s += chars.charAt(Math.floor(Math.random() * chars.length));
  return s;
}
function teamSheet_() {
  const sh = sheet_(TEAM_TAB, TEAM_HEAD);
  if (String(sh.getRange(1, 5).getValue()) === '') sh.getRange(1, 5).setValue(TEAM_HEAD[4]).setFontWeight('bold');
  return sh;
}
function readTeamRaw_() {
  const sh = teamSheet_();
  const n = sh.getLastRow() - 1;
  if (n < 1) return [];
  return sh.getRange(2, 1, n, 5).getValues().map(function (r, i) {
    return {
      row: i + 2, email: String(r[0]).trim().toLowerCase(), name: String(r[1] || r[0]).trim(),
      role: roleOf_(r[2]),
      active: !(r[3] === false || /^(no|false|0)$/i.test(String(r[3]))), hash: String(r[4] || ''),
    };
  }).filter(function (t) { return t.email; });
}
const ROLES = ['Admin', 'Sales Manager', 'Sales Person', 'Employee'];
function roleOf_(v) { v = String(v || '').trim().toLowerCase(); return v === 'admin' ? 'Admin' : /^sales ?manager$/.test(v) ? 'Sales Manager' : /^sales ?person$/.test(v) ? 'Sales Person' : 'Employee'; }
function readTeam_() {
  return readTeamRaw_().map(function (t) { return { email: t.email, name: t.name, role: t.role, active: t.active, hasPassword: !!t.hash }; });
}

let CURRENT = null;          // the logged-in team member for this request
function me_() { return CURRENT; }
function require_(role) {
  const m = me_();
  if (!m) throw new Error('SESSION');
  if (role === 'Admin' && m.role !== 'Admin') throw new Error('Only Admins can do this.');
  return m;
}

function login_(email, pw) {
  email = String(email || '').trim().toLowerCase();
  const cache = CacheService.getScriptCache();
  const tries = Number(cache.get('fail:' + email) || 0);
  if (tries >= 5) throw new Error('Too many wrong attempts. Please wait 10 minutes and try again.');
  const t = readTeamRaw_().filter(function (x) { return x.email === email; })[0];
  if (!t || !t.active || !t.hash || !checkHash_(t.hash, String(pw || ''))) {
    cache.put('fail:' + email, String(tries + 1), 600);
    Utilities.sleep(600);
    throw new Error('Wrong email or password.');
  }
  cache.remove('fail:' + email);
  const token = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '');
  cache.put('s:' + token, t.email, SESSION_HOURS * 3600);
  return { token: token, name: t.name };
}
function session_(token) {
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return null;
  const cache = CacheService.getScriptCache();
  const email = cache.get('s:' + token);
  if (!email) return null;
  const t = readTeamRaw_().filter(function (x) { return x.email === email && x.active; })[0];
  if (!t) { cache.remove('s:' + token); return null; }
  cache.put('s:' + token, email, SESSION_HOURS * 3600);   // keep the session alive while in use
  return { email: t.email, name: t.name, role: t.role };
}

/* =========================================================== the API the admin page calls */
const API = {
  bootstrap: function () { return api_bootstrap(); },
  updateLead: function (id, patch) { return api_updateLead(id, patch); },
  createLead: function (lead) { return api_createLead(lead); },
  addNote: function (id, text) { return api_addNote(id, text); },
  activity: function (id) { return api_activity(id); },
  uploadArtwork: function (id, file) { return api_uploadArtwork(id, file); },
  content: function () { return api_content(); },
  saveContent: function (changes) { return api_saveContent(changes); },
  uploadImage: function (file) { return api_uploadImage(file); },
  importImageUrls: function (urls) { return api_importImageUrls(urls); },
  byb: function () { return api_byb(); },
  saveByb: function (x) { return api_saveByb(x); },
  deleteByb: function (id) { return api_deleteByb(id); },
  setBybProducts: function (skus) { return api_setBybProducts(skus); },
  team: function () { return api_team(); },
  saveTeam: function (rows) { return api_saveTeam(rows); },
  mailSettings: function () { return api_mailSettings(); },
  saveMailSettings: function (v) { return api_saveMailSettings(v); },
  changePassword: function (oldPw, newPw) { return api_changePassword(oldPw, newPw); },
  logout: function () { return true; },
  products: function () { return api_products(); },
  saveProduct: function (p) { return api_saveProduct(p); },
  importProducts: function (list) { return api_importProducts(list); },
  deleteProduct: function (sku) { return api_deleteProduct(sku); },
};

function doPost(e) {
  let req = {};
  try { req = JSON.parse((e && e.postData && e.postData.contents) || '{}'); } catch (_) { return json_({ error: 'Bad request' }); }
  const lock = LockService.getScriptLock();
  try {
    if (req.fn === 'login') return json_({ ok: login_(req.email, req.password) });
    CURRENT = session_(req.token);
    if (!CURRENT) return json_({ error: 'SESSION' });
    if (req.fn === 'logout') { CacheService.getScriptCache().remove('s:' + req.token); return json_({ ok: true }); }
    const fn = API[req.fn];
    if (!fn) return json_({ error: 'Unknown action' });
    lock.waitLock(20000);
    return json_({ ok: fn.apply(null, Array.isArray(req.args) ? req.args : []) });
  } catch (err) {
    return json_({ error: String(err && err.message || err) });
  } finally {
    try { lock.releaseLock(); } catch (_) {}
    CURRENT = null;
  }
}
function doGet() { return json_({ ok: true, service: 'expert-admin', panel: ADMIN_URL }); }

/* =========================================================== assignment email CCs */
/* Copied on every assignment: the 3 permanent CCs set on the Team page + the Sales Managers (all of them by default; when assigning from a lead you can pick which ones). */
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
function mailSettings_() {
  const p = PropertiesService.getScriptProperties();
  let cc = []; try { cc = JSON.parse(p.getProperty('CC_LIST') || '[]'); } catch (e) { cc = []; }
  return { cc: [cc[0] || '', cc[1] || '', cc[2] || ''] };
}
function api_mailSettings() { require_('Admin'); return mailSettings_(); }
function api_saveMailSettings(v) {
  require_('Admin');
  const one = function (x) { x = String(x || '').trim().toLowerCase(); if (x && !EMAIL_RE.test(x)) throw new Error('"' + x + '" is not a valid email address.'); return x; };
  const cc = [0, 1, 2].map(function (i) { return one((v.cc || [])[i]); });
  const p = PropertiesService.getScriptProperties();
  p.setProperty('CC_LIST', JSON.stringify(cc));
  return mailSettings_();
}
function ccFor_(to, pick) {
  const s = mailSettings_(), seen = {}; seen[String(to).toLowerCase()] = 1;
  const managers = readTeam_().filter(function (t) { return t.active && t.role === 'Sales Manager' && (!pick || pick.indexOf(t.email) >= 0); }).map(function (t) { return t.email; });
  return s.cc.concat(managers).filter(function (e) { e = String(e || '').toLowerCase(); if (!e || seen[e]) return false; seen[e] = 1; return true; }).join(',');
}

/* =========================================================== assignment email */
/** Emails the salesperson everything they need to follow up the lead (they don't need to log in). */
function sendAssignEmail_(to, lead, by, followUp, pickManagers) {
  const team = readTeam_();
  const who = (team.filter(function (t) { return t.email === to; })[0] || {}).name || to.split('@')[0];
  const row = function (k, v) { return v ? '<tr><td style="padding:6px 14px 6px 0;color:#666;vertical-align:top">' + k + '</td><td style="padding:6px 0"><b>' + esc_(v) + '</b></td></tr>' : ''; };
  const wa = String(lead.phone || '').replace(/\D/g, '');
  const waNum = wa.length === 10 ? '91' + wa : wa;
  const html =
    '<div style="font-family:Arial,sans-serif;font-size:14px;color:#111;max-width:600px">' +
    '<p>Hi ' + esc_(who) + ',</p>' +
    '<p><b>' + esc_(by.name) + '</b> has assigned you a new lead. Please contact the customer' + (followUp ? ' by <b>' + esc_(followUp) + '</b>' : ' as soon as possible') + '.</p>' +
    '<table style="border-collapse:collapse;margin:12px 0">' +
    row('Lead ID', lead.id) + row('Received', lead.date ? Utilities.formatDate(new Date(lead.date), tz_(), 'dd MMM yyyy, h:mm a') : '') +
    row('Source', lead.source) + row('Company', lead.company) + row('Contact', lead.name) + row('Phone', lead.phone) + row('Email', lead.email) +
    row('Needs', lead.needs) + row('Budget / unit', lead.budget) + row('Quantity', lead.quantity) + row('Status', lead.status) +
    '</table>' +
    (lead.message ? '<p style="color:#666;margin-bottom:4px">Requirement / message</p><div style="white-space:pre-wrap;background:#f6f6f6;padding:12px;border-radius:8px">' + esc_(lead.message) + '</div>' : '') +
    '<p style="margin-top:18px">' +
    (lead.phone ? '<a href="tel:' + esc_(lead.phone) + '">Call</a> &nbsp;·&nbsp; ' : '') +
    (waNum ? '<a href="https://wa.me/' + waNum + '">WhatsApp</a> &nbsp;·&nbsp; ' : '') +
    (lead.email ? '<a href="mailto:' + esc_(lead.email) + '?subject=' + encodeURIComponent('Your enquiry with Expert Corporate Solutions') + '">Email the customer</a>' : '') +
    '</p><p style="color:#666">Reply to this email with updates and ' + esc_(by.name) + ' will see them.</p></div>';
  MailApp.sendEmail({
    to: to, cc: ccFor_(to, pickManagers), replyTo: by.email, name: 'Expert Leads',
    subject: 'New lead for you: ' + (lead.company || lead.name) + ' (' + lead.id + ')',
    htmlBody: html,
    body: 'New lead ' + lead.id + ' assigned by ' + by.name + '\nCompany: ' + lead.company + '\nContact: ' + lead.name + '\nPhone: ' + lead.phone +
      '\nEmail: ' + lead.email + '\nNeeds: ' + lead.needs + '\nBudget: ' + lead.budget + '  Quantity: ' + lead.quantity + '\nMessage: ' + lead.message,
  });
}
function esc_(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

/* =========================================================== leads */
function leadsSheet_() {
  const sh = book_().getSheetByName(LEADS_TAB);
  if (!sh) throw new Error('Tab "' + LEADS_TAB + '" not found.');
  const lastCol = Math.max(1, sh.getLastColumn());
  const heads = sh.getRange(1, 1, 1, lastCol).getValues()[0].map(norm_);
  const missing = CRM_COLS.filter(function (c) { return heads.indexOf(norm_(c)) < 0; });
  if (missing.length) sh.getRange(1, lastCol + 1, 1, missing.length).setValues([missing]).setFontWeight('bold').setBackground('#fff4ee');
  return sh;
}
function cols_(sh) {
  const heads = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
  const map = {};
  heads.forEach(function (h, i) { const n = norm_(h); if (n && map[n] === undefined) map[n] = i; });
  return map;
}
/** Gives every enquiry a Lead ID (EXP-0001…), status "New" and source "Website" if missing. */
function ensureIds_(sh, c, values) {
  const idCol = c['leadid'], stCol = c['status'], srcCol = c['source'];
  let max = 0;
  values.forEach(function (r) { const m = String(r[idCol] || '').match(/(\d+)$/); if (m) max = Math.max(max, +m[1]); });
  let changed = false;
  values.forEach(function (r) {
    const hasData = r.some(function (v, i) { return i !== idCol && i !== stCol && i !== srcCol && String(v).trim() !== ''; });
    if (!hasData) return;
    if (!r[idCol]) { max++; r[idCol] = 'EXP-' + ('000' + max).slice(-4); changed = true; }
    if (!r[stCol]) { r[stCol] = 'New'; changed = true; }
    if (!r[srcCol]) { r[srcCol] = 'Website'; changed = true; }
  });
  if (changed && values.length) {
    [idCol, stCol, srcCol].forEach(function (col) {
      sh.getRange(2, col + 1, values.length, 1).setValues(values.map(function (r) { return [r[col]]; }));
    });
  }
}
function toLead_(r, c, rowNo) {
  const g = function () { for (var i = 0; i < arguments.length; i++) { const k = c[arguments[i]]; if (k !== undefined && r[k] !== '' && r[k] != null) return r[k]; } return ''; };
  const art = String(g('artwork') || '').split('\n').filter(String).map(function (line) {
    const p = line.split(' | '); return { name: p[0], url: p[1] || p[0] };
  });
  const fu = g('nextfollowup');
  return {
    id: String(g('leadid')), row: rowNo, date: iso_(g('timestamp')),
    name: String(g('name')), company: String(g('companyname', 'company')), email: String(g('email')),
    phone: String(g('phonenumber', 'phone')).replace(/^'/, ''), needs: String(g('giftingneeds', 'interestedin')),
    budget: String(g('budget')), quantity: String(g('quantity')), message: String(g('requirementmessage', 'message')),
    status: String(g('status') || 'New'), value: Number(String(g('leadvalue')).replace(/[^\d.]/g, '')) || 0,
    salesperson: String(g('salesperson')).toLowerCase(), followUp: fu instanceof Date ? ymd_(fu) : String(fu || ''),
    lastNote: String(g('lastnote')), artwork: art, updatedBy: String(g('updatedby')), updatedAt: iso_(g('updatedat')),
    source: String(g('source') || 'Website'),
  };
}
function readLeads_() {
  const sh = leadsSheet_();
  const c = cols_(sh);
  const n = sh.getLastRow() - 1;
  if (n < 1) return { sh: sh, c: c, leads: [] };
  const values = sh.getRange(2, 1, n, sh.getLastColumn()).getValues();
  ensureIds_(sh, c, values);
  const leads = [];
  values.forEach(function (r, i) { if (r[c['leadid']]) leads.push(toLead_(r, c, i + 2)); });
  return { sh: sh, c: c, leads: leads };
}
function canSee_(m, lead) { return m.role === 'Admin'; }   // only Admins see lead data
function findLead_(id) {
  const d = readLeads_();
  const lead = d.leads.filter(function (l) { return l.id === id; })[0];
  if (!lead) throw new Error('Lead ' + id + ' not found (it may have been deleted from the sheet).');
  return { sh: d.sh, c: d.c, lead: lead };
}
function log_(id, by, type, details) {
  sheet_(ACTIVITY_TAB, ['Time', 'Lead ID', 'By', 'Type', 'Details']).appendRow([new Date(), id, by, type, clean_(details, 2000)]);
}
function stamp_(sh, c, row, m) {
  sh.getRange(row, c['updatedby'] + 1).setValue(m.name);
  sh.getRange(row, c['updatedat'] + 1).setValue(new Date());
}

function api_bootstrap() {
  const m = require_();
  if (m.role !== 'Admin') {   // Employees: products only, no lead data
    return { me: m, statuses: [], closed: [], sources: [], siteUrl: SITE_URL, maxUploadMb: MAX_UPLOAD_MB, team: [], leads: [], today: ymd_(new Date()) };
  }
  const d = readLeads_();
  return {
    me: m, statuses: STATUSES, closed: CLOSED, sources: SOURCES, siteUrl: SITE_URL, maxUploadMb: MAX_UPLOAD_MB,
    team: readTeam_().filter(function (t) { return t.active; }).map(function (t) { return { email: t.email, name: t.name, role: t.role }; }),
    leads: d.leads.filter(function (l) { return canSee_(m, l); }),
    today: ymd_(new Date()),
  };
}

/** A lead from a phone call, WhatsApp, walk-in… added by hand. */
function api_createLead(x) {
  const m = require_('Admin');
  x = x || {};
  if (!String(x.company || x.name || '').trim()) throw new Error('Enter at least a company or contact name.');
  const d = readLeads_(), sh = d.sh, c = d.c;
  let max = 0;
  d.leads.forEach(function (l) { const mm = l.id.match(/(\d+)$/); if (mm) max = Math.max(max, +mm[1]); });
  const id = 'EXP-' + ('000' + (max + 1)).slice(-4);
  const row = sh.getLastRow() + 1;
  const set = function (key, v) { if (c[key] !== undefined && v !== '' && v != null) sh.getRange(row, c[key] + 1).setValue(v); };
  set('timestamp', new Date()); set('name', clean_(x.name, 120)); set('companyname', clean_(x.company, 160));
  set('email', clean_(x.email, 160)); set('phonenumber', clean_(x.phone, 30)); set('giftingneeds', clean_(x.needs, 120));
  set('budget', clean_(x.budget, 40)); set('quantity', clean_(x.quantity, 40)); set('requirementmessage', clean_(x.message, 1500));
  set('leadid', id); set('status', 'New'); set('source', SOURCES.indexOf(x.source) >= 0 ? x.source : 'Other');
  const sp = m.role === 'Admin' ? String(x.salesperson || '') : m.email;
  set('salesperson', sp);
  stamp_(sh, c, row, m);
  log_(id, m.name, 'Created', 'Lead added by hand (' + (x.source || 'Other') + ')');
  const lead = findLead_(id).lead;
  if (NOTIFY_ON_ASSIGN && sp && sp !== m.email) {
    try { sendAssignEmail_(sp, lead, m, ''); log_(id, m.name, 'Assigned', 'Emailed ' + sp); }
    catch (e) { log_(id, m.name, 'Email', 'Could not email ' + sp + ': ' + (e && e.message || e)); }
  }
  return lead;
}

function api_updateLead(id, patch) {
  const m = require_('Admin');
  const f = findLead_(id), sh = f.sh, c = f.c, lead = f.lead, row = lead.row;
  if (!canSee_(m, lead)) throw new Error('This lead is assigned to someone else.');
  const team = readTeam_();
  const nameOf = function (e) { const t = team.filter(function (x) { return x.email === e; })[0]; return t ? t.name : (e || 'nobody'); };

  if (patch.status !== undefined && patch.status !== lead.status) {
    if (STATUSES.indexOf(patch.status) < 0) throw new Error('Unknown status.');
    sh.getRange(row, c['status'] + 1).setValue(patch.status);
    log_(id, m.name, 'Status', lead.status + ' → ' + patch.status);
  }
  if (patch.value !== undefined && Number(patch.value) !== lead.value) {
    const v = Math.max(0, Number(patch.value) || 0);
    sh.getRange(row, c['leadvalue'] + 1).setValue(v);
    log_(id, m.name, 'Value', '₹' + lead.value.toLocaleString('en-IN') + ' → ₹' + v.toLocaleString('en-IN'));
  }
  if (patch.source !== undefined && patch.source !== lead.source && SOURCES.indexOf(patch.source) >= 0) {
    sh.getRange(row, c['source'] + 1).setValue(patch.source);
    log_(id, m.name, 'Source', lead.source + ' → ' + patch.source);
  }
  if (patch.salesperson !== undefined && patch.salesperson !== lead.salesperson) {
    const to = String(patch.salesperson || '').toLowerCase();
    if (to && !team.some(function (t) { return t.email === to && t.active; })) throw new Error('That person is not on the team list.');
    if (m.role !== 'Admin' && to && to !== m.email) throw new Error('Only Admins can assign leads to other people.');
    sh.getRange(row, c['salesperson'] + 1).setValue(to);
    log_(id, m.name, 'Assigned', nameOf(lead.salesperson) + ' → ' + nameOf(to));
    if (NOTIFY_ON_ASSIGN && to && to !== m.email) {
      try { sendAssignEmail_(to, lead, m, patch.followUp !== undefined ? patch.followUp : lead.followUp, Array.isArray(patch.ccManagers) ? patch.ccManagers.map(function (e) { return String(e).toLowerCase(); }) : null); }
      catch (e) { log_(id, m.name, 'Email', 'Could not email ' + to + ': ' + (e && e.message || e)); }
    }
  }
  if (patch.followUp !== undefined && patch.followUp !== lead.followUp) {
    if (patch.followUp && !/^\d{4}-\d{2}-\d{2}$/.test(patch.followUp)) throw new Error('Pick a valid date.');
    const v = patch.followUp ? new Date(patch.followUp + 'T09:00:00') : '';
    sh.getRange(row, c['nextfollowup'] + 1).setValue(v);
    if (v) sh.getRange(row, c['nextfollowup'] + 1).setNumberFormat('dd mmm yyyy');
    log_(id, m.name, 'Follow-up', patch.followUp ? 'Next follow-up set to ' + patch.followUp : 'Follow-up cleared');
  }
  stamp_(sh, c, row, m);
  return findLead_(id).lead;
}

function api_addNote(id, text) {
  const m = require_('Admin');
  const t = clean_(text, 2000);
  if (!t) throw new Error('Note is empty.');
  const f = findLead_(id);
  if (!canSee_(m, f.lead)) throw new Error('This lead is assigned to someone else.');
  f.sh.getRange(f.lead.row, f.c['lastnote'] + 1).setValue(t.slice(0, 500));
  log_(id, m.name, 'Note', t);
  stamp_(f.sh, f.c, f.lead.row, m);
  return { lead: findLead_(id).lead, activity: api_activity(id) };
}

function api_activity(id) {
  require_('Admin');
  const sh = sheet_(ACTIVITY_TAB, ['Time', 'Lead ID', 'By', 'Type', 'Details']);
  const rows = sh.getDataRange().getValues().slice(1);
  return rows.filter(function (r) { return String(r[1]) === id; }).reverse().map(function (r) {
    return { time: iso_(r[0]), by: String(r[2]), type: String(r[3]), details: String(r[4]) };
  });
}

function folder_(name, parent) {
  const it = parent ? parent.getFoldersByName(name) : DriveApp.getFoldersByName(name);
  return it.hasNext() ? it.next() : (parent ? parent.createFolder(name) : DriveApp.createFolder(name));
}
function blob_(file) {
  const bytes = Utilities.base64Decode(String(file && file.data || ''));
  if (!bytes.length) throw new Error('The file is empty.');
  if (bytes.length > MAX_UPLOAD_MB * 1024 * 1024) throw new Error('File is larger than ' + MAX_UPLOAD_MB + ' MB.');
  const name = String(file.name || 'file').replace(/[\\/:*?"<>|]/g, '_').slice(0, 120);
  return Utilities.newBlob(bytes, file.mime || 'application/octet-stream', name);
}

function api_uploadArtwork(id, file) {
  const m = require_('Admin');
  const f = findLead_(id);
  if (!canSee_(m, f.lead)) throw new Error('This lead is assigned to someone else.');
  const dir = folder_(id + ' – ' + (f.lead.company || f.lead.name || 'lead').slice(0, 60), folder_(ARTWORK_FOLDER));
  const df = dir.createFile(blob_(file));
  try { df.setSharing(DriveApp.Access.DOMAIN_WITH_LINK, DriveApp.Permission.VIEW); } catch (e) { /* keep default sharing */ }
  const cell = f.sh.getRange(f.lead.row, f.c['artwork'] + 1);
  const prev = String(cell.getValue() || '');
  cell.setValue((prev ? prev + '\n' : '') + df.getName() + ' | ' + df.getUrl());
  log_(id, m.name, 'Artwork', 'Uploaded ' + df.getName());
  stamp_(f.sh, f.c, f.lead.row, m);
  return { lead: findLead_(id).lead, activity: api_activity(id) };
}

/* =========================================================== website content (Admin only) */
function contentSheet_() {
  const sh = book_().getSheetByName(CONTENT_TAB);
  if (!sh) throw new Error('The "' + CONTENT_TAB + '" tab is missing. In the sheet\'s own Apps Script (Extensions → Apps Script) run setupContentTab once.');
  return sh;
}
/* The landing page's "Inside Expert" photo wall: its rows are added to the content tab the first time the admin opens. */
const WORKSPACE_ROWS = [["Workspace", "Small label", "workspace.eyebrow", "Inside Expert"], ["Workspace", "Heading", "workspace.title", "Where your brand gets made"], ["Workspace", "Orange word(s) in heading", "workspace.highlight", "brand"], ["Workspace", "Intro text", "workspace.intro", "Design, sampling, branding and packing happen under one roof in Thiruverkadu, Chennai. Hover or tap a photo to see what happens there."], ["Workspace", "Three points (one per line)", "workspace.points", "In-house design studio\nSampling and quality checks\nBranding and packing line"], ["Workspace", "Design studio › Title", "workspace.items.design-studio.title", "Design studio"], ["Workspace", "Design studio › Details (shown on hover)", "workspace.items.design-studio.text", "Artwork, mock-ups and brand-fit checks before anything is produced."], ["Workspace", "Design studio › Photo", "workspace.items.design-studio.image", ""], ["Workspace", "Sample room › Title", "workspace.items.sample-room.title", "Sample room"], ["Workspace", "Sample room › Details (shown on hover)", "workspace.items.sample-room.text", "Physical samples you can approve before the full order is made."], ["Workspace", "Sample room › Photo", "workspace.items.sample-room.image", ""], ["Workspace", "Branding floor › Title", "workspace.items.branding-floor.title", "Branding floor"], ["Workspace", "Branding floor › Details (shown on hover)", "workspace.items.branding-floor.text", "Printing, embroidery, engraving and embossing with your logo."], ["Workspace", "Branding floor › Photo", "workspace.items.branding-floor.image", ""], ["Workspace", "Quality desk › Title", "workspace.items.quality-desk.title", "Quality desk"], ["Workspace", "Quality desk › Details (shown on hover)", "workspace.items.quality-desk.text", "Every piece inspected against the approved sample."], ["Workspace", "Quality desk › Photo", "workspace.items.quality-desk.image", ""], ["Workspace", "Packing line › Title", "workspace.items.packing-line.title", "Packing line"], ["Workspace", "Packing line › Details (shown on hover)", "workspace.items.packing-line.text", "Kits assembled, packed and labelled for each recipient."], ["Workspace", "Packing line › Photo", "workspace.items.packing-line.image", ""], ["Workspace", "Product wall › Title", "workspace.items.product-wall.title", "Product wall"], ["Workspace", "Product wall › Details (shown on hover)", "workspace.items.product-wall.text", "Hundreds of gifts and merchandise options to choose from."], ["Workspace", "Product wall › Photo", "workspace.items.product-wall.image", ""], ["Workspace", "Meeting room › Title", "workspace.items.meeting-room.title", "Meeting room"], ["Workspace", "Meeting room › Details (shown on hover)", "workspace.items.meeting-room.text", "Where our team plans your order with you, in person or online."], ["Workspace", "Meeting room › Photo", "workspace.items.meeting-room.image", ""], ["Workspace", "Dispatch › Title", "workspace.items.dispatch.title", "Dispatch"], ["Workspace", "Dispatch › Details (shown on hover)", "workspace.items.dispatch.text", "Bulk and doorstep deliveries across Tamil Nadu and India."], ["Workspace", "Dispatch › Photo", "workspace.items.dispatch.image", ""]];
function ensureWorkspaceRows_(sh) {
  const keys = sh.getRange(1, 3, sh.getLastRow(), 1).getValues().map(function (r) { return String(r[0]).trim(); });
  const add = WORKSPACE_ROWS.filter(function (r) { return keys.indexOf(r[2]) < 0; }).map(function (r) { return [r[0], r[1], r[2], r[3], '']; });
  if (add.length) sh.getRange(sh.getLastRow() + 1, 1, add.length, 5).setNumberFormat('@').setValues(add);
}
function api_content() {
  require_('Admin');
  ensureWorkspaceRows_(contentSheet_());
  const rows = contentSheet_().getDataRange().getDisplayValues();
  return rows.slice(1).filter(function (r) { return r[2]; }).map(function (r) {
    return { section: r[0], label: r[1], key: r[2], current: r[3], value: r[4] };
  });
}
function api_saveContent(changes) {
  const m = require_('Admin');
  const sh = contentSheet_();
  const keys = sh.getRange(1, 3, sh.getLastRow(), 1).getValues().map(function (r) { return String(r[0]).trim(); });
  const add = [];
  (changes || []).forEach(function (ch) {
    const key = String(ch.key || '').trim();
    if (!/^[a-z][\w.-]*$/i.test(key)) return;
    const val = String(ch.value == null ? '' : ch.value).slice(0, 2000);
    const i = keys.indexOf(key);
    if (i > 0) sh.getRange(i + 1, 5).setNumberFormat('@').setValue(val);
    else if (val) add.push([ch.section || key.split('.')[0], ch.label || key, key, '', val]);
  });
  if (add.length) sh.getRange(sh.getLastRow() + 1, 1, add.length, 5).setNumberFormat('@').setValues(add);
  return { saved: (changes || []).length, by: m.name };
}
function api_uploadImage(file) {
  require_();   // Admins and Employees (product photos)
  const b = blob_(file);
  if (!/^image\//.test(b.getContentType())) throw new Error('Please choose an image file (JPG, PNG, WebP or SVG).');
  const df = folder_(IMAGES_FOLDER).createFile(b);
  try { df.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); }
  catch (e) { throw new Error('Saved to Drive, but your Google Workspace does not allow "anyone with the link" sharing, so the website cannot show it. Ask your Workspace admin to allow link sharing.'); }
  return { url: 'https://drive.google.com/file/d/' + df.getId() + '/view', preview: 'https://lh3.googleusercontent.com/d/' + df.getId() + '=w800' };
}

/* Copies public images (Expert Internal /img/ links) into the Drive images folder; returns the new links in the same order. */
function api_importImageUrls(urls) {
  require_();
  const out = [];
  (urls || []).slice(0, 12).forEach(function (u) {
    u = String(u || '').trim();
    if (!/^https:\/\/expertinternal\.in\/img\//.test(u)) { out.push(u); return; }
    const r = UrlFetchApp.fetch(u, { muteHttpExceptions: true });
    if (r.getResponseCode() !== 200) throw new Error('Could not download ' + u);
    const b = r.getBlob();
    if (!/^image\//.test(b.getContentType())) throw new Error('Not an image: ' + u);
    b.setName(decodeURIComponent(u.split('/').pop()).replace(/[\\/:*?"<>|]/g, '_').slice(0, 120));
    const df = folder_(IMAGES_FOLDER).createFile(b);
    df.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    out.push('https://drive.google.com/file/d/' + df.getId() + '/view');
  });
  return { urls: out };
}

/* =========================================================== products (Admin only) */
/*
 * One row per product in the "Catalogue" tab. You can also edit the tab by hand:
 *  · lists (Collections, Occasions, Colours, Branding methods): separated by commas
 *  · Specs: one per line, "Material: Stainless steel"
 *  · Price tiers: one per line, "50-199 | 640 | 10"  = quantity range | ₹ per unit excl. GST | lead time in working days.
 *    Last tier can be "500+". Leave price or days empty if not known: the website shows "on request".
 *  · Leave anything you don't know EMPTY. The website never guesses.
 */
const CAT_HEAD = ['SKU', 'Slug', 'Name', 'Category', 'Collections', 'Tag', 'Summary', 'Description', 'Occasions', 'Colours',
  'Branding methods', 'Specs', 'HSN', 'GST %', 'MOQ', 'Price tiers', 'Eco', 'Image', 'Show on website', 'Updated by', 'Updated at',
  'Show on landing page', 'Landing page text',                                        // read by the website
  'Vendor name', 'Vendor contact person', 'Vendor phone', 'Vendor email', 'Vendor cost price (₹)', 'Vendor notes',   // admin panel only
  'Brand', 'Product type', 'Subcategory', 'Full description (HTML)', 'Key features', 'Search tags', 'Status', 'New arrival', 'Best seller',
  'Technical specifications (HTML)',                                                  // read by the website (the website script picks columns by NAME)
  'MRP (₹)', 'Selling price (₹)', 'B2B price (₹)', 'Discount %', 'Stock availability', 'Available quantity',   // private: MRP, selling price, discount, stock never go to the website
  'Lead time', 'Bulk order enquiry', 'Customization available', 'Branding charges',
  // internal master data (private: never sent to the website)
  'Variant', 'Backup vendor', 'Production LT (days)', 'Customization LT (days)', 'Total fulfilment SLA (days)', 'Max logo size', 'Artwork format',
  'Standard packaging', 'Bulk packaging', 'Returnable', 'Defect replacement SLA', 'Sample available', 'Sample LT (days)', 'Tier (A/B/C)', 'Price band',
  'Last reviewed', 'Category owner',
  'Gallery images', 'Shopify variant ID', 'Sell on Shopify', 'Shopify product ID'];   // extra photos, one link per line (read by the website)
const MASTER_KEYS = ['variant', 'backup_vendor', 'prod_lt', 'cust_lt', 'total_sla', 'max_logo', 'artwork', 'std_pack', 'bulk_pack', 'returnable', 'defect_sla', 'sample', 'sample_lt', 'tier', 'price_band', 'reviewed', 'owner'];
const MASTER_FROM = 49;   // 0-based index of 'Variant'
const VENDOR_FROM = 23;   // 0-based index of the first vendor column; the website script stops before it

function catalogSheet_() {
  const sh = sheet_(CATALOG_TAB, CAT_HEAD);
  const have = sh.getLastColumn();
  if (have < CAT_HEAD.length || String(sh.getRange(1, 1).getValue()) !== 'SKU') {
    if (sh.getMaxColumns() < CAT_HEAD.length) sh.insertColumnsAfter(sh.getMaxColumns(), CAT_HEAD.length - sh.getMaxColumns());
    const from = String(sh.getRange(1, 1).getValue()) !== 'SKU' ? 0 : have;   // only add the missing headers
    sh.getRange(1, from + 1, 1, CAT_HEAD.length - from).setValues([CAT_HEAD.slice(from)]).setFontWeight('bold').setBackground('#111112').setFontColor('#ffffff');
    sh.setFrozenRows(1);
  }
  return sh;
}
/** Keeps only safe formatting tags in rich text (the website cleans it again before showing it). */
function html_(v, n) {
  let s = String(v == null ? '' : v).slice(0, n || 8000);
  s = s.replace(/<(script|style|iframe|object|embed)[\s\S]*?<\/\1>/gi, '');
  s = s.replace(/<\/?([a-z0-9]+)([^>]*)>/gi, function (m, tag, attrs) {
    tag = tag.toLowerCase();
    const close = m.charAt(1) === '/';
    if (['p', 'br', 'strong', 'b', 'em', 'i', 'u', 'ul', 'ol', 'li', 'h3', 'h4'].indexOf(tag) >= 0) return close ? '</' + tag + '>' : '<' + tag + '>';
    if (tag === 'a') {
      if (close) return '</a>';
      const h = (attrs.match(/href\s*=\s*"([^"]*)"/i) || attrs.match(/href\s*=\s*'([^']*)'/i) || [])[1] || '';
      return /^(https?:|mailto:|tel:)/i.test(h) ? '<a href="' + h.replace(/"/g, '&quot;') + '" rel="noopener">' : '';
    }
    return '';
  });
  return s.trim();
}
function yes_(v) { return /^(yes|true|1)$/i.test(String(v == null ? '' : v)); }
function lines_(v) { return String(v || '').split('\n').map(function (x) { return x.trim(); }).filter(String); }
function list_(v) { return String(v || '').split(',').map(function (x) { return x.trim(); }).filter(String); }
function num_(v) { const s = String(v == null ? '' : v).replace(/[₹,\s]/g, ''); if (s === '' || /request/i.test(s)) return null; const n = Number(s); return isFinite(n) ? n : null; }
function slug_(s) { return String(s || '').toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60); }
function parseTiers_(text) {
  return String(text || '').split('\n').map(function (line) {
    const p = line.split('|').map(function (x) { return x.trim(); });
    const q = (p[0] || '').replace(/\s/g, '').match(/^(\d+)(?:-(\d+)|\+)?$/);
    if (!q) return null;
    return { min_qty: +q[1], max_qty: q[2] ? +q[2] : null, unit_price_inr: num_(p[1]), lead_time_days: num_(p[2]) };
  }).filter(Boolean);
}
function tiersText_(tiers) {
  return (tiers || []).map(function (t) {
    return t.min_qty + (t.max_qty ? '-' + t.max_qty : '+') + ' | ' + (t.unit_price_inr == null ? '' : t.unit_price_inr) + ' | ' + (t.lead_time_days == null ? '' : t.lead_time_days);
  }).join('\n');
}
function parseSpecs_(text) {
  const o = {};
  String(text || '').split('\n').forEach(function (line) { const i = line.indexOf(':'); if (i > 0) o[line.slice(0, i).trim()] = line.slice(i + 1).trim(); });
  return o;
}
function rowToProduct_(r) {
  return {
    sku: String(r[0]).trim(), slug: String(r[1]).trim(), name: String(r[2]).trim(), category: String(r[3]).trim(),
    collections: list_(r[4]).map(slug_), tag: String(r[5]).trim(), summary: String(r[6]), description: String(r[7]),
    occasions: list_(r[8]), colours: list_(r[9]), branding_methods: list_(r[10]), specs: parseSpecs_(r[11]),
    hsn: String(r[12]).trim(), gst_rate: num_(r[13]), moq: num_(r[14]), price_tiers: parseTiers_(r[15]),
    eco: /^(yes|true|1)$/i.test(String(r[16])), image: String(r[17]).trim(), visible: !/^(no|false|0)$/i.test(String(r[18])),
    updatedBy: String(r[19]), updatedAt: iso_(r[20]),
    featured: /^(yes|true|1)$/i.test(String(r[21] || '')), featured_text: String(r[22] || ''),
    vendor: { name: String(r[23] || ''), contact: String(r[24] || ''), phone: String(r[25] || '').replace(/^'/, ''), email: String(r[26] || ''),
      cost: r[27] === '' || r[27] == null ? '' : String(r[27]), notes: String(r[28] || '') },
    brand: String(r[29] || ''), product_type: String(r[30] || ''), subcategory: String(r[31] || ''), description_html: String(r[32] || ''),
    key_features: lines_(r[33]), tags: list_(r[34]), status: String(r[35] || '') || (/^(no|false|0)$/i.test(String(r[18])) ? 'Inactive' : 'Active'),
    new_arrival: yes_(r[36]), best_seller: yes_(r[37]), tech_specs_html: String(r[38] || ''),
    mrp: r[39] === '' || r[39] == null ? '' : String(r[39]), selling_price: r[40] === '' || r[40] == null ? '' : String(r[40]),
    b2b_price: r[41] === '' || r[41] == null ? '' : String(r[41]), discount: r[42] === '' || r[42] == null ? '' : String(r[42]),
    stock: String(r[43] || ''), stock_qty: r[44] === '' || r[44] == null ? '' : String(r[44]),
    lead_time: String(r[45] || ''), bulk_enquiry: yes_(r[46]), customization: yes_(r[47]), branding_charges: String(r[48] || ''),
    shopify_variant: String(r[MASTER_FROM + MASTER_KEYS.length + 1] || '').trim(),
    shopify_sell: /^(yes|true|1)$/i.test(String(r[MASTER_FROM + MASTER_KEYS.length + 2] || '')) || (String(r[MASTER_FROM + MASTER_KEYS.length + 2] || '') === '' && !!String(r[MASTER_FROM + MASTER_KEYS.length + 1] || '').trim()),
    shopify_product: String(r[MASTER_FROM + MASTER_KEYS.length + 3] || '').trim(),
    gallery: String(r[MASTER_FROM + MASTER_KEYS.length] || '').split('\n').map(function (x) { return x.trim(); }).filter(String),
    master: (function () { const o = {}; MASTER_KEYS.forEach(function (k, i) { const v = r[MASTER_FROM + i]; o[k] = v == null ? '' : (v instanceof Date ? iso_(v).slice(0, 10) : String(v)); }); return o; })(),
  };
}
function api_products() {
  require_();
  const sh = catalogSheet_();
  const n = sh.getLastRow() - 1;
  if (n < 1) return [];
  return sh.getRange(2, 1, n, CAT_HEAD.length).getValues().map(rowToProduct_).filter(function (p) { return p.sku || p.name; });
}
/** Adds or updates one product. p.originalSku = the SKU before editing (empty for a new product). */
function api_saveProduct(p) {
  const m = require_();   // Admins and Employees
  p = p || {};
  const name = clean_(p.name, 150);
  if (!name) throw new Error('Enter the product name.');
  const sku = clean_(p.sku, 40).toUpperCase().replace(/\s+/g, '-');
  if (!/^[A-Z0-9][A-Z0-9._-]*$/.test(sku)) throw new Error('Enter a SKU using letters, numbers and dashes (e.g. DW-001).');
  const slug = slug_(p.slug || name);
  const sh = catalogSheet_();
  const n = sh.getLastRow() - 1;
  const rows = n > 0 ? sh.getRange(2, 1, n, 2).getValues() : [];
  const orig = String(p.originalSku || '').toUpperCase();
  let at = -1;
  rows.forEach(function (r, i) {
    const s = String(r[0]).toUpperCase();
    if (orig && s === orig) at = i;
    else if (s === sku) throw new Error('Another product already uses SKU ' + sku + '.');
    else if (String(r[1]) === slug && s !== orig) throw new Error('Another product already uses the web address "' + slug + '". Change the name or slug.');
  });
  const tiers = (p.price_tiers || []).filter(function (t) { return t && num_(t.min_qty) != null; }).map(function (t) {
    return { min_qty: num_(t.min_qty), max_qty: num_(t.max_qty), unit_price_inr: num_(t.unit_price_inr), lead_time_days: num_(t.lead_time_days) };
  }).sort(function (a, b) { return a.min_qty - b.min_qty; });
  const specs = Object.keys(p.specs || {}).filter(function (k) { return String(k).trim() && String(p.specs[k]).trim(); })
    .map(function (k) { return clean_(k, 60) + ': ' + clean_(p.specs[k], 200); }).join('\n');
  const status = ['Active', 'Inactive', 'Draft'].indexOf(p.status) >= 0 ? p.status : (p.visible === false ? 'Inactive' : 'Active');
  const join = function (a) { return (a || []).map(function (x) { return clean_(x, 80); }).filter(String).join(', '); };
  const row = [sku, slug, name, clean_(p.category, 60), join((p.collections || []).map(slug_)), clean_(p.tag, 30), clean_(p.summary, 300),
    clean_(p.description || String(p.description_html || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '), 3000), join(p.occasions), join(p.colours), join(p.branding_methods), specs,
    clean_(p.hsn, 20), num_(p.gst_rate) == null ? '' : num_(p.gst_rate), num_(p.moq) == null ? '' : num_(p.moq), tiersText_(tiers),
    p.eco ? 'Yes' : 'No', clean_(p.image, 500), status === 'Active' ? 'Yes' : 'No', m.name, new Date(),
    p.featured ? 'Yes' : 'No', clean_(p.featured_text, 200)];
  const v = p.vendor || {};
  row.push(clean_(v.name, 150), clean_(v.contact, 100), clean_(v.phone, 30), clean_(v.email, 150), num_(v.cost) == null ? '' : num_(v.cost), clean_(v.notes, 2000));
  const mrp = num_(p.mrp), sell = num_(p.selling_price), b2b = num_(p.b2b_price);
  const disc = mrp && sell != null && mrp > 0 ? Math.max(0, Math.round((1 - sell / mrp) * 1000) / 10) : '';   // auto-calculated
  row.push(clean_(p.brand, 80), clean_(p.product_type, 60), clean_(p.subcategory, 80), html_(p.description_html, 8000),
    (p.key_features || []).map(function (x) { return clean_(x, 150); }).filter(String).join('\n'), join(p.tags),
    status, p.new_arrival ? 'Yes' : 'No', p.best_seller ? 'Yes' : 'No', html_(p.tech_specs_html, 8000),
    mrp == null ? '' : mrp, sell == null ? '' : sell, b2b == null ? '' : b2b, disc,
    clean_(p.stock, 30), num_(p.stock_qty) == null ? '' : num_(p.stock_qty),
    clean_(p.lead_time, 60), p.bulk_enquiry ? 'Yes' : 'No', p.customization ? 'Yes' : 'No', clean_(p.branding_charges, 100));
  const mx = p.master || {};
  MASTER_KEYS.forEach(function (k) { row.push(clean_(mx[k], 100)); });
  row.push((p.gallery || []).map(function (u) { return clean_(u, 500); }).filter(String).slice(0, 12).join('\n'));
  // Shopify: create/update the product there when "Sell on Shopify" is ticked (never blocks saving the product)
  let variantId = String(p.shopify_variant || '').replace(/\D/g, '').slice(0, 20), shopProduct = String(p.shopify_product || '').replace(/\D/g, '');
  let shopWarn = '';
  if (p.sell_shopify || shopProduct) {
    try {
      const r = shopifySync_({ name: name, sku: sku, html: p.description_html || p.description || p.summary, brand: p.brand, type: p.product_type, tags: p.tags, image: p.image,
        price: sell != null ? sell : lowestTier_(tiers) }, !!p.sell_shopify, status, shopProduct);
      if (r) { shopProduct = r.productId; if (r.variantId) variantId = r.variantId; }
    } catch (e) { shopWarn = String(e && e.message || e); }
  }
  row.push(variantId, p.sell_shopify ? 'Yes' : 'No', shopProduct);
  const target = at >= 0 ? at + 2 : sh.getLastRow() + 1;
  sh.getRange(target, MASTER_FROM + 1, 1, MASTER_KEYS.length).setNumberFormat('@');
  sh.getRange(target, 1, 1, 15).setNumberFormat('@');   // keep SKU, HSN etc. as typed
  sh.getRange(target, 26).setNumberFormat('@');         // vendor phone
  sh.getRange(target, 1, 1, row.length).setValues([row]);
  sh.getRange(target, 16).setWrap(true);
  const saved = rowToProduct_(row);
  if (shopWarn) saved.shopify_warning = shopWarn;
  return saved;
}
/* =========================================================== Shopify sync */
/* Setup: Apps Script → Project settings → Script properties: SHOPIFY_STORE (e.g. qkz3hy-ai.myshopify.com), SHOPIFY_CLIENT_ID, SHOPIFY_CLIENT_SECRET. */
function lowestTier_(tiers) {
  const v = (tiers || []).map(function (t) { return t.unit_price_inr; }).filter(function (x) { return x != null; });
  return v.length ? Math.min.apply(null, v) : null;
}
/** Run once from the editor (pick testShopify, press Run): asks for the "contact other websites" permission and checks the Shopify keys. */
function testShopify() {
  const c = shopifyCfg_();
  if (!c) { Logger.log('Missing: add SHOPIFY_STORE, SHOPIFY_CLIENT_ID and SHOPIFY_CLIENT_SECRET in Project settings → Script properties.'); return; }
  CacheService.getScriptCache().remove('shopify:' + c.store);
  shopifyToken_(c);
  const d = shopifyGql_(c, '{ shop { name } }');
  Logger.log('Shopify connected: ' + d.shop.name);
}
function shopifyCfg_() {
  const p = PropertiesService.getScriptProperties();
  const c = { store: String(p.getProperty('SHOPIFY_STORE') || '').trim(), id: String(p.getProperty('SHOPIFY_CLIENT_ID') || '').trim(), secret: String(p.getProperty('SHOPIFY_CLIENT_SECRET') || '').trim() };
  return c.store && c.id && c.secret ? c : null;
}
function shopifyToken_(c) {
  const cache = CacheService.getScriptCache(), key = 'shopify:' + c.store;
  const hit = cache.get(key); if (hit) return hit;
  const r = UrlFetchApp.fetch('https://' + c.store + '/admin/oauth/access_token', { method: 'post', muteHttpExceptions: true,
    payload: { client_id: c.id, client_secret: c.secret, grant_type: 'client_credentials' } });
  let j = {}; try { j = JSON.parse(r.getContentText() || '{}'); } catch (_) {}
  if (r.getResponseCode() !== 200 || !j.access_token) throw new Error('Could not log in to Shopify (' + r.getResponseCode() + '). Check the three Shopify values in Script properties.');
  cache.put(key, j.access_token, 20000);
  return j.access_token;
}
function shopifyGql_(c, query, variables) {
  const r = UrlFetchApp.fetch('https://' + c.store + '/admin/api/2025-01/graphql.json', { method: 'post', contentType: 'application/json', muteHttpExceptions: true,
    headers: { 'X-Shopify-Access-Token': shopifyToken_(c) }, payload: JSON.stringify({ query: query, variables: variables || {} }) });
  const j = JSON.parse(r.getContentText() || '{}');
  if (j.errors) throw new Error('Shopify: ' + JSON.stringify(j.errors).slice(0, 200));
  return j.data;
}
/** Creates or updates one Shopify product (one variant). Returns { productId, variantId }. `sell` false = hide it (draft). */
function shopifySync_(x, sell, status, productId) {
  const c = shopifyCfg_();
  if (!c) { if (sell) throw new Error('Saved here, but not sent to Shopify: the Shopify keys are not set in Script properties yet.'); return null; }
  if (sell && (x.price == null || !(x.price > 0))) throw new Error('Saved here, but not sent to Shopify: add a Selling price or a price tier first.');
  const live = sell && status === 'Active';
  const input = {
    title: x.name, descriptionHtml: String(x.html || ''), vendor: x.brand || 'Expert', productType: x.type || '',
    status: live ? 'ACTIVE' : 'DRAFT', tags: (x.tags || []).slice(0, 20),
    productOptions: [{ name: 'Title', values: [{ name: 'Default Title' }] }],
    variants: [{ optionValues: [{ optionName: 'Title', name: 'Default Title' }], price: String(x.price == null ? 0 : x.price), sku: x.sku }],
  };
  if (productId) input.id = 'gid://shopify/Product/' + productId;
  const d = shopifyGql_(c, 'mutation($i:ProductSetInput!){productSet(input:$i,synchronous:true){product{id variants(first:1){nodes{id}}} userErrors{message}}}', { i: input });
  const e = d.productSet.userErrors || [];
  if (e.length) throw new Error('Shopify: ' + e.map(function (u) { return u.message; }).join('; '));
  const pr = d.productSet.product, pid = pr.id.split('/').pop(), vid = pr.variants.nodes[0].id.split('/').pop();
  if (!productId && /^https?:/.test(String(x.image || '')) ) {
    let src = String(x.image); const m = src.match(/drive\.google\.com\/file\/d\/([^/]+)/);
    if (m) src = 'https://lh3.googleusercontent.com/d/' + m[1] + '=w1200';
    try { shopifyGql_(c, 'mutation($p:ID!,$m:[CreateMediaInput!]!){productCreateMedia(productId:$p,media:$m){mediaUserErrors{message}}}', { p: pr.id, m: [{ originalSource: src, mediaContentType: 'IMAGE' }] }); } catch (_) {}
  }
  return { productId: pid, variantId: vid };
}
/** Bulk upload: saves up to 25 products per call; one product failing does not stop the others. */
function api_importProducts(list) {
  require_();
  const lock = LockService.getScriptLock(); lock.waitLock(30000);
  try {
    return (list || []).slice(0, 25).map(function (p) {
      try { api_saveProduct(p); return { sku: p && p.sku, ok: true }; }
      catch (e) { return { sku: p && p.sku, ok: false, error: String(e && e.message || e) }; }
    });
  } finally { lock.releaseLock(); }
}
function api_deleteProduct(sku) {
  require_('Admin');
  const sh = catalogSheet_();
  const n = sh.getLastRow() - 1;
  if (n < 1) return false;
  const skus = sh.getRange(2, 1, n, 1).getValues().map(function (r) { return String(r[0]).toUpperCase(); });
  const i = skus.indexOf(String(sku || '').toUpperCase());
  if (i < 0) throw new Error('Product ' + sku + ' not found.');
  sh.deleteRow(i + 2);
  return true;
}


/* =========================================================== BYB – Build Your Box (boxes and cards) */
/* Tab "BYB": one row per box or card. The website script (?action=byb) shows only rows with Active = Yes. */
const BYB_TAB = 'BYB';
const BYB_HEAD = ['ID', 'Type', 'Name', 'Description', 'Image', 'Price (₹ per unit excl. GST)', 'MOQ', 'Lead time (days)', 'Size', 'Material',
  'Fits / finish', 'Colour', 'Text colour', 'Text position', 'Text style', 'Active', 'Sort', 'Updated by', 'Updated at'];
function bybSheet_() { return sheet_(BYB_TAB, BYB_HEAD); }
function rowToByb_(r) {
  return { id: String(r[0] || ''), type: String(r[1] || 'Box'), name: String(r[2] || ''), description: String(r[3] || ''), image: String(r[4] || ''),
    price: r[5] === '' || r[5] == null ? '' : String(r[5]), moq: r[6] === '' || r[6] == null ? '' : String(r[6]), lead_time: r[7] === '' || r[7] == null ? '' : String(r[7]),
    size: String(r[8] || ''), material: String(r[9] || ''), fits: String(r[10] || ''), colour: String(r[11] || ''),
    text_color: String(r[12] || ''), text_pos: String(r[13] || 'Middle'), text_style: String(r[14] || 'Serif'),
    active: String(r[15] || 'Yes').toLowerCase() !== 'no', sort: r[16] === '' || r[16] == null ? '' : String(r[16]) };
}
function api_byb() {
  require_();
  const sh = bybSheet_();
  const n = sh.getLastRow() - 1;
  if (n < 1) return [];
  return sh.getRange(2, 1, n, BYB_HEAD.length).getValues().map(rowToByb_).filter(function (x) { return x.id || x.name; });
}
function api_saveByb(x) {
  const m = require_();
  x = x || {};
  const name = clean_(x.name, 100);
  if (!name) throw new Error('Enter a name.');
  const type = x.type === 'Card' ? 'Card' : 'Box';
  const id = clean_(x.id, 40) ? slug_(x.id) : slug_(type + '-' + name);
  const sh = bybSheet_();
  const n = sh.getLastRow() - 1;
  const ids = n > 0 ? sh.getRange(2, 1, n, 1).getValues().map(function (r) { return String(r[0]); }) : [];
  const orig = String(x.originalId || '');
  const at = orig ? ids.indexOf(orig) : -1;
  if (ids.indexOf(id) >= 0 && ids.indexOf(id) !== at) throw new Error('Another item already uses the ID "' + id + '". Change the name.');
  const pos = ['Top', 'Middle', 'Bottom'].indexOf(x.text_pos) >= 0 ? x.text_pos : 'Middle';
  const style = ['Serif', 'Sans', 'Script'].indexOf(x.text_style) >= 0 ? x.text_style : 'Serif';
  const col = /^#[0-9a-f]{6}$/i.test(String(x.text_color || '')) ? x.text_color : '';
  const row = [id, type, name, clean_(x.description, 500), clean_(x.image, 500), num_(x.price) == null ? '' : num_(x.price), num_(x.moq) == null ? '' : num_(x.moq),
    num_(x.lead_time) == null ? '' : num_(x.lead_time), clean_(x.size, 80), clean_(x.material, 80), clean_(x.fits, 80), clean_(x.colour, 60), col, pos, style,
    x.active === false ? 'No' : 'Yes', num_(x.sort) == null ? '' : num_(x.sort), m.name, new Date()];
  const target = at >= 0 ? at + 2 : sh.getLastRow() + 1;
  sh.getRange(target, 1, 1, 3).setNumberFormat('@');
  sh.getRange(target, 1, 1, row.length).setValues([row]);
  return rowToByb_(row);
}
/** Products offered in the BYB builder. An empty list means "all products". */
function api_setBybProducts(skus) {
  const m = require_();
  const want = {}; (skus || []).forEach(function (s) { want[String(s).toUpperCase()] = true; });
  const lock = LockService.getScriptLock(); lock.waitLock(30000);
  try {
    const sh = bybSheet_();
    const n = sh.getLastRow() - 1;
    if (n > 0) {
      const types = sh.getRange(2, 2, n, 1).getValues();
      for (var i = n - 1; i >= 0; i--) if (String(types[i][0]) === 'Product') sh.deleteRow(i + 2);
    }
    const prods = api_products().filter(function (p) { return want[String(p.sku).toUpperCase()]; });
    prods.forEach(function (p, i) {
      const row = [p.sku, 'Product', p.name, '', '', '', '', '', '', '', '', '', '', '', '', 'Yes', i + 1, m.name, new Date()];
      const at = sh.getLastRow() + 1;
      sh.getRange(at, 1, 1, 3).setNumberFormat('@');
      sh.getRange(at, 1, 1, row.length).setValues([row]);
    });
    return prods.map(function (p) { return p.sku; });
  } finally { lock.releaseLock(); }
}
function api_deleteByb(id) {
  require_('Admin');
  const sh = bybSheet_();
  const n = sh.getLastRow() - 1;
  if (n < 1) return false;
  const ids = sh.getRange(2, 1, n, 1).getValues().map(function (r) { return String(r[0]); });
  const i = ids.indexOf(String(id || ''));
  if (i < 0) throw new Error('Item not found.');
  sh.deleteRow(i + 2);
  return true;
}

/* =========================================================== team & passwords */
function api_team() { require_('Admin'); return readTeam_(); }
/** rows: [{ email, name, role, active, password? }] — a password here sets a new (temporary) password. */
function api_saveTeam(rows) {
  const m = require_('Admin');
  const old = {};
  readTeamRaw_().forEach(function (t) { old[t.email] = t.hash; });
  const seen = {};
  const out = [];
  (rows || []).forEach(function (r) {
    const email = String(r.email || '').trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || seen[email]) return;
    seen[email] = true;
    const pw = String(r.password || '');
    if (pw && pw.length < 8) throw new Error('Password for ' + email + ' must be at least 8 characters.');
    out.push([email, clean_(r.name, 80) || email.split('@')[0], roleOf_(r.role), r.active === false ? 'No' : 'Yes', pw ? makeHash_(pw) : (old[email] || '')]);
  });
  if (!out.some(function (r) { return r[0] === m.email && r[2] === 'Admin' && r[3] === 'Yes'; })) throw new Error('You cannot remove your own Admin access.');
  const sh = teamSheet_();
  if (sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, 5).clearContent();
  if (out.length) sh.getRange(2, 1, out.length, 5).setValues(out);
  return readTeam_();
}
function api_changePassword(oldPw, newPw) {
  const m = require_();
  if (String(newPw || '').length < 8) throw new Error('New password must be at least 8 characters.');
  const t = readTeamRaw_().filter(function (x) { return x.email === m.email; })[0];
  if (!t || !checkHash_(t.hash, String(oldPw || ''))) throw new Error('Your current password is not correct.');
  teamSheet_().getRange(t.row, 5).setValue(makeHash_(String(newPw)));
  return true;
}

/* =========================================================== reminders */
function sendFollowUpReminders() {
  const today = ymd_(new Date());
  const team = readTeam_().filter(function (t) { return t.active; });
  const admins = team.filter(function (t) { return t.role === 'Admin'; }).map(function (t) { return t.email; });
  const due = {};
  readLeads_().leads.forEach(function (l) {
    if (!l.followUp || l.followUp > today || CLOSED.indexOf(l.status) >= 0) return;
    if (!l.salesperson) return;   // unassigned leads: no reminder emails
    [l.salesperson].forEach(function (e) { (due[e] = due[e] || []).push(l); });
  });
  Object.keys(due).forEach(function (email) {
    const list = due[email].map(function (l) {
      return '• ' + l.id + ' — ' + (l.company || l.name) + ' (' + l.status + ')' + (l.followUp < today ? '  OVERDUE since ' + l.followUp : '') + '\n   ' + l.phone + '  ' + l.email;
    }).join('\n');
    const isAdm = admins.indexOf(email) >= 0;
    MailApp.sendEmail(email, 'Follow-ups due today: ' + due[email].length, 'Leads to follow up:\n\n' + list + (isAdm ? '\n\nOpen the admin panel: ' + ADMIN_URL : ''));
  });
}
/** Run once: emails each salesperson their due follow-ups every morning at about 9 am. */
function setupReminders() {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'sendFollowUpReminders') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('sendFollowUpReminders').timeBased().everyDays(1).atHour(9).create();
  Logger.log('Daily follow-up reminder is on (around 9 am).');
}

/* =========================================================== one-time setup */
/**
 * Run once (▶ Run). Creates the Team / Lead Activity tabs, the lead columns and Drive folders,
 * makes you an Admin and prints your login. Safe to run again: it only fills in what is missing.
 */
function setupAdmin() {
  const email = String(Session.getActiveUser().getEmail() || Session.getEffectiveUser().getEmail()).toLowerCase();
  const sh = teamSheet_();
  let me = readTeamRaw_().filter(function (t) { return t.email === email; })[0];
  if (!me) { sh.appendRow([email, email.split('@')[0], 'Admin', 'Yes', '']); me = readTeamRaw_().filter(function (t) { return t.email === email; })[0]; }
  sheet_(ACTIVITY_TAB, ['Time', 'Lead ID', 'By', 'Type', 'Details']);
  readLeads_();
  folder_(ARTWORK_FOLDER); folder_(IMAGES_FOLDER);
  catalogSheet_();
  if (!me.hash) {
    const pw = tempPassword_();
    sh.getRange(me.row, 3, 1, 3).setValues([['Admin', 'Yes', makeHash_(pw)]]);
    Logger.log('READY. Log in at ' + ADMIN_URL + '\n   Email:    ' + email + '\n   Password: ' + pw + '\n(Change it after logging in: click your name → Change password.)');
  } else {
    Logger.log('READY. You already have a password. Forgot it? Run resetMyPassword.');
  }
}
/** Forgot your password? Run this — the log shows a new temporary password for the script owner. */
function resetMyPassword() {
  const email = String(Session.getActiveUser().getEmail() || Session.getEffectiveUser().getEmail()).toLowerCase();
  const t = readTeamRaw_().filter(function (x) { return x.email === email; })[0];
  if (!t) { setupAdmin(); return; }
  const pw = tempPassword_();
  teamSheet_().getRange(t.row, 5).setValue(makeHash_(pw));
  Logger.log('New temporary password for ' + email + ':  ' + pw);
}
