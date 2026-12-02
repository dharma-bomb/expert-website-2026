// Product logic shared by the website build, the server and (later) the MCP server.
// Data files are re-read on every call, so catalogue edits go live without a restart.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const DATA_DIR = process.env.DATA_DIR || path.join(ROOT, 'data');

function readJson(name) {
  return JSON.parse(fs.readFileSync(path.join(DATA_DIR, name), 'utf8'));
}

export function loadSite() {
  return readJson('site.json');
}

export function loadProducts() {
  const list = readJson('products.json');
  if (!Array.isArray(list)) throw new Error('data/products.json must be a list');
  return list.map(normalise);
}

// Fill missing fields with safe empty values. Unknown stays null; we never guess.
function normalise(p) {
  return {
    sku: String(p.sku),
    slug: String(p.slug),
    name: String(p.name),
    category: p.category ?? null,
    tag: p.tag ?? null,
    summary: p.summary ?? '',
    description: p.description ?? '',
    occasions: Array.isArray(p.occasions) ? p.occasions : [],
    colours: Array.isArray(p.colours) ? p.colours : [],
    branding_methods: Array.isArray(p.branding_methods) ? p.branding_methods : [],
    specs: p.specs && typeof p.specs === 'object' ? p.specs : {},
    hsn: p.hsn ?? null,
    gst_rate: p.gst_rate ?? null,
    moq: Number.isFinite(p.moq) ? p.moq : null,
    price_tiers: (Array.isArray(p.price_tiers) ? p.price_tiers : []).map((t) => ({
      min_qty: Number.isFinite(t.min_qty) ? t.min_qty : null,
      max_qty: Number.isFinite(t.max_qty) ? t.max_qty : null,
      unit_price_inr: Number.isFinite(t.unit_price_inr) ? t.unit_price_inr : null,
      lead_time_days: Number.isFinite(t.lead_time_days) ? t.lead_time_days : null,
    })),
    eco: p.eco === true,
  };
}

export function slugify(s) {
  return String(s).toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

export function categoryList(site, products) {
  const names = (site.categories || []).map((c) => c.name);
  for (const p of products) if (p.category && !names.includes(p.category)) names.push(p.category);
  return names.map((name) => {
    const meta = (site.categories || []).find((c) => c.name === name) || {};
    return { name, slug: slugify(name), blurb: meta.blurb || '', count: products.filter((p) => p.category === name).length };
  });
}

export function occasionList(site, products) {
  const names = [...(site.occasions || [])];
  for (const p of products) for (const o of p.occasions) if (!names.includes(o)) names.push(o);
  return names.map((name) => ({ name, slug: slugify(name) }));
}

export function findProduct(products, key) {
  if (!key) return null;
  const k = String(key).trim().toLowerCase();
  return products.find((p) => p.sku.toLowerCase() === k || p.slug === k) || null;
}

const inr = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });
export function formatINR(n) {
  return n == null ? null : inr.format(n);
}

export function lowestPrice(p) {
  const prices = p.price_tiers.map((t) => t.unit_price_inr).filter((v) => v != null);
  return prices.length ? Math.min(...prices) : null;
}

export function priceLabel(p) {
  const low = lowestPrice(p);
  return low == null ? 'Price on request' : `From ${formatINR(low)} / unit + GST`;
}

export function moqLabel(p) {
  return p.moq == null ? 'MOQ on request' : `MOQ ${p.moq} units`;
}

// The price tier that applies to a quantity, or null if none matches.
export function tierFor(p, qty) {
  const q = Number(qty);
  if (!Number.isFinite(q)) return null;
  return p.price_tiers.find((t) => (t.min_qty == null || q >= t.min_qty) && (t.max_qty == null || q <= t.max_qty)) || null;
}

export function filterProducts(products, f = {}) {
  const query = (f.query || '').trim().toLowerCase();
  const words = query ? query.split(/\s+/) : [];
  return products.filter((p) => {
    if (f.category && slugify(p.category || '') !== slugify(f.category)) return false;
    if (f.occasion && !p.occasions.some((o) => slugify(o) === slugify(f.occasion))) return false;
    if (f.eco_only && !p.eco) return false;
    if (words.length) {
      const hay = [p.name, p.sku, p.category, p.tag, p.summary, p.description, ...p.occasions, ...p.colours, ...p.branding_methods]
        .filter(Boolean).join(' ').toLowerCase();
      if (!words.every((w) => hay.includes(w))) return false;
    }
    if (f.budget_per_unit_inr != null) {
      const low = lowestPrice(p);
      if (low != null && low > Number(f.budget_per_unit_inr)) return false; // unknown price is kept
    }
    if (f.quantity != null && p.moq != null && Number(f.quantity) < p.moq) return false;
    return true;
  });
}

export function productPath(p) {
  return `/products/${p.slug}/`;
}

export function imagePath(p) {
  const rel = `assets/products/${p.slug}.jpg`;
  return fs.existsSync(path.join(ROOT, 'public', rel)) ? `/${rel}` : null;
}
