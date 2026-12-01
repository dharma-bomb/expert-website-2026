/**
 * EXPERT ADMIN — staff panel for leads and website content
 * ---------------------------------------------------------------------------
 * A separate Apps Script project (not the one that receives the website form).
 * Staff sign in with their @expertcorporatesolutions.com Google account.
 *
 *  • Leads      — every enquiry from the website form (tab "Sheet1"): status, value,
 *                 salesperson, next follow-up, notes, artwork files (saved to Drive).
 *  • Website    — edit the new website's text and images ("Website Content" tab).
 *  • Team       — who can sign in, and whether they are Admin or Sales.
 *
 * SETUP: see ADMIN-PANEL-SETUP.md (paste Admin.gs + Index.html, run setupAdmin, deploy).
 */
const SHEET_ID = '1pO4Pc5DlVWNfu015C2aY0zjzMysC0m2K25S74lHI4Iw';   // "New Expert website"
const LEADS_TAB = 'Sheet1';
const TEAM_TAB = 'Team';
const ACTIVITY_TAB = 'Lead Activity';
const CONTENT_TAB = 'Website Content';
const SITE_URL = 'https://www.expertcorporatesolutions.com/';      // used only to preview current images
const ARTWORK_FOLDER = 'Expert Admin – Lead Artwork';
const IMAGES_FOLDER = 'Expert Website – Images';
const MAX_UPLOAD_MB = 20;
const NOTIFY_ON_ASSIGN = true;          // email a salesperson when a lead is assigned to them

const STATUSES = ['New', 'Contacted', 'Requirement understood', 'Options sent', 'Quotation sent', 'Negotiation', 'Won', 'Lost'];
const CLOSED = ['Won', 'Lost'];
const CRM_COLS = ['Lead ID', 'Status', 'Lead Value (₹)', 'Salesperson', 'Next Follow-up', 'Last Note', 'Artwork', 'Updated By', 'Updated At'];

/* =========================================================== helpers */
function book_() { return SpreadsheetApp.openById(SHEET_ID); }
function norm_(s) { return String(s || '').toLowerCase().replace(/[^a-z0-9]/g, ''); }
function tz_() { return Session.getScriptTimeZone() || 'Asia/Kolkata'; }
function ymd_(d) { return d instanceof Date && !isNaN(d) ? Utilities.formatDate(d, tz_(), 'yyyy-MM-dd') : ''; }
function iso_(d) { return d instanceof Date && !isNaN(d) ? d.toISOString() : (d ? String(d) : ''); }
function clean_(v, n) { return String(v == null ? '' : v).replace(/^[=+\-@]/, "'$&").trim().slice(0, n || 500); }
function slug_(s) { return String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40); }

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

/* =========================================================== who is signed in */
function readTeam_() {
  const sh = sheet_(TEAM_TAB, ['Email', 'Name', 'Role', 'Active']);
  const rows = sh.getDataRange().getValues().slice(1);
  return rows.filter(function (r) { return r[0]; }).map(function (r) {
    return {
      email: String(r[0]).trim().toLowerCase(), name: String(r[1] || r[0]).trim(),
      role: String(r[2] || 'Sales').trim() === 'Admin' ? 'Admin' : 'Sales',
      active: !(r[3] === false || /^(no|false|0)$/i.test(String(r[3]))),
    };
  });
}
function me_() {
  const email = String(Session.getActiveUser().getEmail() || '').toLowerCase();
  if (!email) return null;
  const m = readTeam_().filter(function (t) { return t.email === email && t.active; })[0];
  return m || null;
}
function require_(role) {
  const m = me_();
  if (!m) throw new Error('You do not have access. Ask an Admin to add your email on the Team page.');
  if (role === 'Admin' && m.role !== 'Admin') throw new Error('Only Admins can do this.');
  return m;
}

/* =========================================================== web app */
function doGet() {
  const m = me_();
  if (!m) {
    const email = Session.getActiveUser().getEmail() || 'your account';
    return HtmlService.createHtmlOutput(
      '<div style="font-family:Inter,Arial,sans-serif;max-width:440px;margin:15vh auto;padding:32px;border:1px solid #e5e5e5;border-radius:20px">' +
      '<p style="color:#e85222;font-weight:700;letter-spacing:.2em;font-size:11px">EXPERT ADMIN</p>' +
      '<h2 style="margin:8px 0 12px">No access yet</h2><p style="color:#555;line-height:1.6">You are signed in as <b>' +
      String(email).replace(/[<>&"]/g, '') + '</b>. Ask an Admin to add this email on the <b>Team</b> page of the admin panel.</p></div>')
      .setTitle('Expert Admin');
  }
  return HtmlService.createHtmlOutputFromFile('Index').setTitle('Expert Admin')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

/* =========================================================== leads */
function leadsSheet_() {
  const sh = book_().getSheetByName(LEADS_TAB);
  if (!sh) throw new Error('Tab "' + LEADS_TAB + '" not found.');
  // make sure the follow-up columns exist (added once, to the right of your columns)
  const lastCol = Math.max(1, sh.getLastColumn());
  const heads = sh.getRange(1, 1, 1, lastCol).getValues()[0].map(norm_);
  const missing = CRM_COLS.filter(function (c) { return heads.indexOf(norm_(c)) < 0; });
  if (missing.length) {
    sh.getRange(1, lastCol + 1, 1, missing.length).setValues([missing]).setFontWeight('bold').setBackground('#fff4ee');
  }
  return sh;
}
function cols_(sh) {
  const heads = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
  const map = {};
  heads.forEach(function (h, i) { const n = norm_(h); if (n && map[n] === undefined) map[n] = i; });
  return map;
}
/** Gives every enquiry a Lead ID (EXP-0001…) and status "New" if it has none. */
function ensureIds_(sh, c, values) {
  const idCol = c[norm_('Lead ID')], stCol = c[norm_('Status')];
  let max = 0;
  values.forEach(function (r) { const m = String(r[idCol] || '').match(/(\d+)$/); if (m) max = Math.max(max, +m[1]); });
  let changed = false;
  values.forEach(function (r) {
    const hasData = r.some(function (v, i) { return i !== idCol && i !== stCol && String(v).trim() !== ''; });
    if (!hasData) return;
    if (!r[idCol]) { max++; r[idCol] = 'EXP-' + ('000' + max).slice(-4); changed = true; }
    if (!r[stCol]) { r[stCol] = 'New'; changed = true; }
  });
  if (changed && values.length) {
    sh.getRange(2, idCol + 1, values.length, 1).setValues(values.map(function (r) { return [r[idCol]]; }));
    sh.getRange(2, stCol + 1, values.length, 1).setValues(values.map(function (r) { return [r[stCol]]; }));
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
    phone: String(g('phonenumber', 'phone')), needs: String(g('giftingneeds', 'interestedin')),
    budget: String(g('budget')), quantity: String(g('quantity')), message: String(g('requirementmessage', 'message')),
    status: String(g('status') || 'New'), value: Number(String(g('leadvalue')).replace(/[^\d.]/g, '')) || 0,
    salesperson: String(g('salesperson')).toLowerCase(), followUp: fu instanceof Date ? ymd_(fu) : String(fu || ''),
    lastNote: String(g('lastnote')), artwork: art, updatedBy: String(g('updatedby')), updatedAt: iso_(g('updatedat')),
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
function canSee_(m, lead) { return m.role === 'Admin' || !lead.salesperson || lead.salesperson === m.email; }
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

/** Everything the panel needs when it opens. */
function api_bootstrap() {
  const m = require_();
  const d = readLeads_();
  const team = readTeam_();
  return {
    me: m, statuses: STATUSES, closed: CLOSED, siteUrl: SITE_URL, maxUploadMb: MAX_UPLOAD_MB,
    team: team.filter(function (t) { return t.active; }).map(function (t) { return { email: t.email, name: t.name, role: t.role }; }),
    leads: d.leads.filter(function (l) { return canSee_(m, l); }),
    today: ymd_(new Date()),
  };
}

function api_updateLead(id, patch) {
  const m = require_();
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
  if (patch.salesperson !== undefined && patch.salesperson !== lead.salesperson) {
    const to = String(patch.salesperson || '').toLowerCase();
    if (to && !team.some(function (t) { return t.email === to && t.active; })) throw new Error('That person is not on the team list.');
    if (m.role !== 'Admin' && to && to !== m.email) throw new Error('Only Admins can assign leads to other people.');
    sh.getRange(row, c['salesperson'] + 1).setValue(to);
    log_(id, m.name, 'Assigned', nameOf(lead.salesperson) + ' → ' + nameOf(to));
    if (NOTIFY_ON_ASSIGN && to && to !== m.email) {
      try {
        MailApp.sendEmail(to, 'Lead assigned to you: ' + (lead.company || lead.name) + ' (' + id + ')',
          m.name + ' assigned you a website lead.\n\n' +
          'Company: ' + lead.company + '\nContact: ' + lead.name + '\nPhone: ' + lead.phone + '\nEmail: ' + lead.email +
          '\nNeeds: ' + lead.needs + '\nBudget: ' + lead.budget + '  ·  Quantity: ' + lead.quantity + '\nMessage: ' + lead.message +
          '\n\nOpen the admin panel: ' + ScriptApp.getService().getUrl());
      } catch (e) { /* email quota or permission — the assignment is still saved */ }
    }
  }
  if (patch.followUp !== undefined && patch.followUp !== lead.followUp) {
    const v = patch.followUp ? new Date(patch.followUp + 'T09:00:00') : '';
    sh.getRange(row, c['nextfollowup'] + 1).setValue(v);
    if (v) sh.getRange(row, c['nextfollowup'] + 1).setNumberFormat('dd mmm yyyy');
    log_(id, m.name, 'Follow-up', patch.followUp ? 'Next follow-up set to ' + patch.followUp : 'Follow-up cleared');
  }
  stamp_(sh, c, row, m);
  return findLead_(id).lead;
}

function api_addNote(id, text) {
  const m = require_();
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
  require_();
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
  const bytes = Utilities.base64Decode(String(file.data || ''));
  if (bytes.length > MAX_UPLOAD_MB * 1024 * 1024) throw new Error('File is larger than ' + MAX_UPLOAD_MB + ' MB.');
  const name = String(file.name || 'file').replace(/[\\/:*?"<>|]/g, '_').slice(0, 120);
  return Utilities.newBlob(bytes, file.mime || 'application/octet-stream', name);
}

/** Artwork the customer sent — saved to Drive, linked on the lead. */
function api_uploadArtwork(id, file) {
  const m = require_();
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
  return { lead: findLead_(id).lead, activity: api_activity(id), folder: dir.getUrl() };
}

/* =========================================================== website content (Admin only) */
function contentSheet_() {
  const sh = book_().getSheetByName(CONTENT_TAB);
  if (!sh) throw new Error('Tab "' + CONTENT_TAB + '" not found — run setupContentTab in the website script first.');
  return sh;
}
function api_content() {
  require_('Admin');
  const rows = contentSheet_().getDataRange().getDisplayValues();
  return rows.slice(1).filter(function (r) { return r[2]; }).map(function (r) {
    return { section: r[0], label: r[1], key: r[2], current: r[3], value: r[4] };
  });
}
/** changes: [{ key, value, section?, label? }] — unknown keys (new items) are added as new rows. */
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
/** Website images: saved to Drive and shared "anyone with the link" so the website can show them. */
function api_uploadImage(file) {
  require_('Admin');
  const b = blob_(file);
  if (!/^image\//.test(b.getContentType())) throw new Error('Please choose an image file (JPG, PNG, WebP or SVG).');
  const df = folder_(IMAGES_FOLDER).createFile(b);
  try { df.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); }
  catch (e) { throw new Error('Saved to Drive, but your Google Workspace does not allow "anyone with the link" sharing, so the website cannot show it. Ask your Workspace admin to allow link sharing, or paste an image link from elsewhere.'); }
  return { url: 'https://drive.google.com/file/d/' + df.getId() + '/view', preview: 'https://lh3.googleusercontent.com/d/' + df.getId() + '=w800' };
}

/* =========================================================== team (Admin only) */
function api_team() { require_('Admin'); return readTeam_(); }
function api_saveTeam(rows) {
  const m = require_('Admin');
  const clean = (rows || []).map(function (r) {
    return [String(r.email || '').trim().toLowerCase(), String(r.name || '').trim(), r.role === 'Admin' ? 'Admin' : 'Sales', r.active === false ? 'No' : 'Yes'];
  }).filter(function (r) { return /@/.test(r[0]); });
  if (!clean.some(function (r) { return r[0] === m.email && r[2] === 'Admin' && r[3] === 'Yes'; })) throw new Error('You cannot remove your own Admin access.');
  const sh = sheet_(TEAM_TAB, ['Email', 'Name', 'Role', 'Active']);
  if (sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, 4).clearContent();
  if (clean.length) sh.getRange(2, 1, clean.length, 4).setValues(clean);
  return readTeam_();
}

/* =========================================================== reminders */
/** Emails each salesperson their follow-ups that are due today or overdue (unassigned ones go to Admins). */
function sendFollowUpReminders() {
  const today = ymd_(new Date());
  const team = readTeam_().filter(function (t) { return t.active; });
  const admins = team.filter(function (t) { return t.role === 'Admin'; }).map(function (t) { return t.email; });
  const due = {};
  readLeads_().leads.forEach(function (l) {
    if (!l.followUp || l.followUp > today || CLOSED.indexOf(l.status) >= 0) return;
    (l.salesperson ? [l.salesperson] : admins).forEach(function (e) { (due[e] = due[e] || []).push(l); });
  });
  const url = ScriptApp.getService().getUrl();
  Object.keys(due).forEach(function (email) {
    const list = due[email].map(function (l) {
      return '• ' + l.id + ' — ' + (l.company || l.name) + ' (' + l.status + ')' + (l.followUp < today ? '  OVERDUE since ' + l.followUp : '') + '\n   ' + l.phone + '  ' + l.email;
    }).join('\n');
    MailApp.sendEmail(email, 'Follow-ups due today: ' + due[email].length, 'Leads to follow up:\n\n' + list + '\n\nOpen the admin panel: ' + url);
  });
}
/** Run once: sends the follow-up email every morning at about 9 am. */
function setupReminders() {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'sendFollowUpReminders') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('sendFollowUpReminders').timeBased().everyDays(1).atHour(9).create();
  Logger.log('Daily follow-up reminder is on (around 9 am).');
}

/* =========================================================== one-time setup */
/** Run once from the editor: creates the Team / Lead Activity tabs, follow-up columns and Drive folders. */
function setupAdmin() {
  const email = String(Session.getActiveUser().getEmail() || Session.getEffectiveUser().getEmail()).toLowerCase();
  const team = sheet_(TEAM_TAB, ['Email', 'Name', 'Role', 'Active']);
  if (team.getLastRow() < 2) team.appendRow([email, email.split('@')[0], 'Admin', 'Yes']);
  sheet_(ACTIVITY_TAB, ['Time', 'Lead ID', 'By', 'Type', 'Details']);
  readLeads_();
  folder_(ARTWORK_FOLDER); folder_(IMAGES_FOLDER);
  Logger.log('Admin panel ready. You (' + email + ') are an Admin. Next: Deploy → New deployment → Web app.');
}
