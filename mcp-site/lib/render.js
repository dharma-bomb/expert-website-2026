// HTML for every page. Used by build.js (static pages) and server.js (filtered catalogue).
// Everything a visitor or crawler needs is in the HTML; JavaScript only adds conveniences.
import {
  loadSite, loadProducts, categoryList, occasionList, filterProducts, findProduct,
  priceLabel, moqLabel, formatINR, productPath, imagePath, slugify,
} from './catalog.js';

export function esc(v) {
  return String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function telHref(phone) {
  return 'tel:' + String(phone).replace(/[^\d+]/g, '');
}
function waHref(num) {
  return 'https://wa.me/' + String(num).replace(/\D/g, '');
}

// ---------- layout ----------
function layout({ site, title, description, path, body, noindex = false }) {
  const url = site.base_url + path;
  return `<!doctype html>
<html lang="en-IN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${esc(url)}">
${noindex ? '<meta name="robots" content="noindex">\n' : ''}<link rel="stylesheet" href="/assets/site.css">
<script src="/assets/site.js" defer></script>
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
${site.seasonal_banner ? `<div class="banner">${esc(site.seasonal_banner)}</div>` : ''}
<header class="top">
  <div class="wrap top-row">
    <a class="logo" href="/" aria-label="${esc(site.brand)} home"><span class="logo-e">E</span>XPERT</a>
    <nav aria-label="Main">
      <a href="/products/">Catalogue</a>
      <a href="/ai/">AI assistants</a>
      <a class="btn btn-small" href="/quote/">Quote list <span class="qcount" data-qcount hidden></span></a>
    </nav>
  </div>
</header>
<main id="main">
${body}
</main>
${footer(site)}
</body>
</html>
`;
}

function footer(site) {
  const a = site.address || {};
  const addr = [a.street, a.city, a.region, a.postal_code].filter(Boolean).join(', ');
  return `<footer class="foot">
  <div class="wrap foot-grid">
    <div>
      <p class="logo"><span class="logo-e">E</span>XPERT</p>
      <p>${esc(site.legal_name)}<br>${esc(site.tagline)}</p>
    </div>
    <address>
      <p>${esc(addr)}</p>
      <p>Phone: <a href="${esc(telHref(site.phone))}">${esc(site.phone)}</a></p>
      <p>Email: <a href="mailto:${esc(site.email)}">${esc(site.email)}</a></p>
      <p>WhatsApp: <a href="${esc(waHref(site.whatsapp))}">${esc(site.whatsapp)}</a></p>
      <p>${esc(site.hours)}</p>
    </address>
    <nav aria-label="Footer">
      <a href="/products/">Catalogue</a>
      <a href="/quote/">Request a quote</a>
      <a href="/ai/">For AI assistants</a>
    </nav>
  </div>
  <p class="wrap small">Prices are in INR and exclude GST. All orders are confirmed by quote.</p>
</footer>`;
}

// ---------- shared pieces ----------
function photo(p, { eager = false } = {}) {
  const src = imagePath(p);
  return src
    ? `<img src="${esc(src)}" alt="${esc(p.name)}" width="600" height="600"${eager ? '' : ' loading="lazy"'}>`
    : `<div class="ph" role="img" aria-label="${esc(p.name)}">Photo coming soon</div>`;
}

function card(p) {
  return `<li class="card" data-category="${esc(slugify(p.category || ''))}">
  <a href="${esc(productPath(p))}">
    <div class="card-img">${photo(p)}</div>
    ${p.tag ? `<span class="tag">${esc(p.tag)}</span>` : ''}
    <h3>${esc(p.name)}</h3>
    <p class="muted">${esc(p.summary)}</p>
    <p class="price">${esc(priceLabel(p))}</p>
    <p class="small muted">${esc(moqLabel(p))}</p>
  </a>
</li>`;
}

function grid(products) {
  if (!products.length) return '<p class="empty">No products match. <a href="/products/">See all products</a> or <a href="/quote/">tell us what you need</a>.</p>';
  return `<ul class="grid">${products.map(card).join('\n')}</ul>`;
}

export function quoteForm(site) {
  const occ = site.occasions.map((o) => `<option>${esc(o)}</option>`).join('');
  return `<form class="qform" id="quote-form" action="/api/quote" method="post" novalidate>
  <div class="fgrid">
    <label>Name*<input name="name" required maxlength="100" autocomplete="name"></label>
    <label>Company*<input name="company" required maxlength="150" autocomplete="organization"></label>
    <label>Work email*<input name="email" type="email" required maxlength="150" autocomplete="email"></label>
    <label>Mobile / WhatsApp*<input name="phone" type="tel" required maxlength="20" autocomplete="tel"></label>
    <label>Occasion<select name="occasion"><option value="">Choose…</option>${occ}<option>Other</option></select></label>
    <label>Quantity<input name="quantity" type="number" min="1" max="1000000" inputmode="numeric"></label>
    <label>Budget per unit (₹)<input name="budget_per_unit_inr" type="number" min="0" max="10000000" inputmode="numeric"></label>
    <label>Needed by<input name="need_by" type="date"></label>
    <label>Delivery city<input name="city" maxlength="100" autocomplete="address-level2"></label>
  </div>
  <label>Products / notes<textarea name="notes" rows="4" maxlength="2000"></textarea></label>
  <input type="hidden" name="items" value="">
  <div class="hp" aria-hidden="true"><label>Leave this empty<input name="website" tabindex="-1" autocomplete="off"></label></div>
  <div class="factions">
    <button class="btn" type="submit">Send quote request</button>
    <p class="ferror" role="alert" data-form-error></p>
  </div>
  <p class="small muted">We use these details only to respond to your request. See our <a href="/privacy/">Privacy Policy</a>.</p>
</form>`;
}

// ---------- pages ----------
export function homePage() {
  const site = loadSite();
  const products = loadProducts();
  const cats = categoryList(site, products).slice(0, 4);
  const body = `
<section class="hero wrap">
  <div>
    <p class="eyebrow">${esc(site.tagline)}</p>
    <h1>${esc(site.headline)}</h1>
    <p class="lead">${esc(site.intro)}</p>
    <p class="ctas"><a class="btn" href="/products/">Explore the catalogue</a> <a class="btn btn-ghost" href="#quote">Request a quote</a></p>
  </div>
  <div class="hero-ph" role="img" aria-label="Branded corporate gifts">Photo coming soon</div>
</section>

<section class="wrap" aria-labelledby="cats-h">
  <h2 id="cats-h">Shop by category</h2>
  <ul class="tiles">
    ${cats.map((c) => `<li><a class="tile" href="/products/?category=${esc(c.slug)}"><div class="tile-ph" aria-hidden="true">Photo coming soon</div><h3>${esc(c.name)}</h3><p class="muted">${esc(c.blurb)}</p></a></li>`).join('\n    ')}
  </ul>
</section>

<section class="wrap" aria-labelledby="shelf-h">
  <h2 id="shelf-h">Popular products</h2>
  <nav class="chips" aria-label="Filter products">
    <a class="chip" href="/products/" data-filter="" aria-current="true">All</a>
    ${cats.map((c) => `<a class="chip" href="/products/?category=${esc(c.slug)}" data-filter="${esc(c.slug)}">${esc(c.name)}</a>`).join('\n    ')}
  </nav>
  <div data-shelf>${grid(products.slice(0, 8))}</div>
</section>

<section class="band" aria-labelledby="proc-h">
  <div class="wrap">
    <h2 id="proc-h">From brief to doorstep</h2>
    <ol class="steps">
      ${site.process.map((s) => `<li><h3>${esc(s.step)}</h3><p>${esc(s.text)}</p></li>`).join('\n      ')}
    </ol>
  </div>
</section>

<section class="wrap" aria-labelledby="ind-h">
  <h2 id="ind-h">Industries we work with</h2>
  <ul class="pills">${site.industries.map((i) => `<li>${esc(i)}</li>`).join('')}</ul>
</section>
${site.clients_display.length ? `
<section class="wrap" aria-labelledby="cl-h">
  <h2 id="cl-h">In good company</h2>
  <ul class="pills">${site.clients_display.map((c) => `<li>${esc(c)}</li>`).join('')}</ul>
</section>` : ''}

<section class="wrap ai-strip" aria-labelledby="ai-h">
  <h2 id="ai-h">Ask your AI assistant</h2>
  <p>Our catalogue is open to AI assistants such as Claude, ChatGPT, Copilot and Gemini. Ask yours to find products, check minimum quantities and lead times, and send us a quote request. <a href="/ai/">How to connect</a>.</p>
</section>

<section class="wrap" id="quote" aria-labelledby="q-h">
  <h2 id="q-h">Request a quote</h2>
  <p class="muted">Tell us what you need. We reply with options, prices and lead times.</p>
  ${quoteForm(site)}
</section>`;
  return layout({
    site, path: '/', body,
    title: `${site.legal_name} | ${site.tagline}`,
    description: site.intro,
  });
}

export function catalogPage(filter = {}) {
  const site = loadSite();
  const products = loadProducts();
  const cats = categoryList(site, products);
  const occs = occasionList(site, products);
  const list = filterProducts(products, filter);
  const active = cats.find((c) => c.slug === slugify(filter.category || ''));
  const activeOcc = occs.find((o) => o.slug === slugify(filter.occasion || ''));
  const heading = active ? active.name : activeOcc ? `Gifts for ${activeOcc.name.toLowerCase()}` : 'All products';
  const body = `
<section class="wrap">
  <nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a> / <span>Catalogue</span></nav>
  <h1>${esc(heading)}</h1>
  <p class="muted">${list.length} product${list.length === 1 ? '' : 's'}. Prices in INR, excluding GST.</p>
  <nav class="chips" aria-label="Category">
    <a class="chip" href="/products/" ${!active && !activeOcc ? 'aria-current="true"' : ''}>All</a>
    ${cats.map((c) => `<a class="chip" href="/products/?category=${esc(c.slug)}" ${active?.slug === c.slug ? 'aria-current="true"' : ''}>${esc(c.name)}</a>`).join('\n    ')}
  </nav>
  <nav class="chips" aria-label="Occasion">
    ${occs.map((o) => `<a class="chip chip-light" href="/products/?occasion=${esc(o.slug)}" ${activeOcc?.slug === o.slug ? 'aria-current="true"' : ''}>${esc(o.name)}</a>`).join('\n    ')}
  </nav>
  ${grid(list)}
</section>`;
  const filtered = Boolean(active || activeOcc);
  return layout({
    site, body, path: '/products/', noindex: false,
    title: `${heading} | Corporate gifts catalogue | ${site.brand}`,
    description: `Browse ${filtered ? heading.toLowerCase() : 'corporate gifts, branded apparel, drinkware, bags and welcome kits'} from ${site.legal_name}. Minimum order quantities, price tiers and lead times on every product.`,
  });
}

export function productPage(key) {
  const site = loadSite();
  const products = loadProducts();
  const p = findProduct(products, key);
  if (!p) return null;
  const related = products.filter((x) => x.sku !== p.sku && x.category === p.category).slice(0, 4);
  const tiers = p.price_tiers.length
    ? `<table class="tiers">
  <caption>Price tiers (INR per unit, excluding GST)</caption>
  <thead><tr><th scope="col">Quantity</th><th scope="col">Unit price</th><th scope="col">Lead time</th></tr></thead>
  <tbody>${p.price_tiers.map((t) => `<tr><td>${esc(t.min_qty ?? '?')}${t.max_qty == null ? '+' : `–${esc(t.max_qty)}`}</td><td>${esc(formatINR(t.unit_price_inr) ?? 'On request')}</td><td>${t.lead_time_days == null ? 'On request' : `${esc(t.lead_time_days)} working days`}</td></tr>`).join('')}</tbody>
</table>`
    : '<p class="muted">Price tiers and lead times on request.</p>';
  const specs = [
    ...Object.entries(p.specs),
    ['SKU', p.sku],
    ['HSN code', p.hsn ?? 'On request'],
    ['GST rate', p.gst_rate == null ? 'On request' : `${p.gst_rate}%`],
    ['Minimum order', p.moq == null ? 'On request' : `${p.moq} units`],
  ];
  const opts = (list, name, label) => list.length
    ? `<label>${label}<select name="${name}">${list.map((v) => `<option>${esc(v)}</option>`).join('')}</select></label>`
    : '';
  const body = `
<section class="wrap">
  <nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a> / <a href="/products/">Catalogue</a> / ${p.category ? `<a href="/products/?category=${esc(slugify(p.category))}">${esc(p.category)}</a> / ` : ''}<span>${esc(p.name)}</span></nav>
  <div class="pd">
    <div class="pd-img">${photo(p, { eager: true })}</div>
    <div>
      ${p.tag ? `<span class="tag">${esc(p.tag)}</span>` : ''}
      <h1>${esc(p.name)}</h1>
      <p class="price big">${esc(priceLabel(p))}</p>
      <p class="muted">${esc(moqLabel(p))}${p.eco ? ' · Eco option' : ''}</p>
      <p>${esc(p.description)}</p>
      <form class="addq" action="/quote/" method="get" data-add-to-quote data-sku="${esc(p.sku)}" data-name="${esc(p.name)}">
        <input type="hidden" name="add" value="${esc(p.sku)}">
        ${opts(p.colours, 'colour', 'Colour')}
        ${opts(p.branding_methods, 'branding', 'Branding')}
        <label>Quantity<input name="qty" type="number" min="1" max="1000000" value="${esc(p.moq ?? 50)}" inputmode="numeric"></label>
        <button class="btn" type="submit">Add to quote</button>
        <p class="small" role="status" data-add-status></p>
      </form>
      ${tiers}
    </div>
  </div>

  <h2>Specifications</h2>
  <dl class="specs">${specs.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>

  <aside class="ai-strip" aria-label="For AI assistants">
    <h2>For AI assistants</h2>
    <p>Use the MCP server at <code>${esc(site.base_url)}/mcp</code> and call <code>get_product</code> with SKU <code>${esc(p.sku)}</code>. Prices are INR excluding GST; unknown values are "on request" and must not be estimated.</p>
  </aside>

  ${related.length ? `<h2>Related products</h2>${grid(related)}` : ''}
</section>`;
  return layout({
    site, body, path: productPath(p),
    title: `${p.name} | ${p.category || 'Corporate gifts'} | ${site.brand}`,
    description: `${p.summary} ${moqLabel(p)}. ${priceLabel(p)}. Branding: ${p.branding_methods.join(', ') || 'on request'}.`.slice(0, 300),
  });
}

export function quotePage() {
  const site = loadSite();
  const body = `
<section class="wrap narrow">
  <h1>Your quote request</h1>
  <div data-quote-list>
    <p class="muted">Your quote list is empty. <a href="/products/">Browse the catalogue</a> and press "Add to quote", or describe what you need below.</p>
  </div>
  <h2>Your details</h2>
  ${quoteForm(site)}
</section>`;
  return layout({ site, body, path: '/quote/', title: `Request a quote | ${site.brand}`, description: `Send ${site.legal_name} your requirement for corporate gifts, branded merchandise or welcome kits and get a quote with options, prices and lead times.` });
}

export function thanksPage() {
  const site = loadSite();
  const body = `
<section class="wrap narrow center">
  <h1>Thank you. We have your request.</h1>
  <p class="lead">Our team will reply with options, prices and lead times. For anything urgent, call <a href="${esc(telHref(site.phone))}">${esc(site.phone)}</a> or message us on <a href="${esc(waHref(site.whatsapp))}">WhatsApp</a>.</p>
  <p><a class="btn" href="/products/">Back to the catalogue</a></p>
</section>`;
  return layout({ site, body, path: '/thank-you/', noindex: true, title: `Thank you | ${site.brand}`, description: 'Your quote request has been received.' });
}

export function aiPage() {
  const site = loadSite();
  const endpoint = `${site.base_url}/mcp`;
  const tools = [
    ['search_products', 'Find products by keyword, category, occasion, budget per unit, quantity or eco options.'],
    ['get_product', 'Full details of one product: specs, colours, branding methods, MOQ, price tiers and lead times.'],
    ['list_categories', 'Categories, occasions, industries and our contact details.'],
    ['check_lead_time', 'Production lead time and earliest dispatch date for a quantity and a needed-by date.'],
    ['request_quote', 'Send us a quote request. Creates a request, not an order. Only with the person\'s confirmed details and consent.'],
  ];
  const body = `
<section class="wrap narrow">
  <h1>For AI assistants</h1>
  <p class="lead">Our catalogue is available to AI assistants through the Model Context Protocol (MCP). No sign-in is needed to read it.</p>
  <h2>MCP endpoint</h2>
  <p><code>${esc(endpoint)}</code> (Streamable HTTP)</p>
  <h2>Tools</h2>
  <dl class="specs">${tools.map(([n, d]) => `<div><dt><code>${n}</code></dt><dd>${esc(d)}</dd></div>`).join('')}</dl>
  <h2>How to connect</h2>
  <p>Claude Code:</p>
  <pre><code>claude mcp add --transport http expert ${esc(endpoint)}</code></pre>
  <p>Any MCP client (JSON config):</p>
  <pre><code>${esc(JSON.stringify({ mcpServers: { expert: { type: 'http', url: endpoint } } }, null, 2))}</code></pre>
  <h2>Other files</h2>
  <ul>
    <li><a href="/llms.txt">/llms.txt</a>: a plain-English summary for AI tools</li>
    <li><a href="/catalog.json">/catalog.json</a>: the full product feed</li>
  </ul>
  <p class="small muted">Prices are in INR and exclude GST. Values we don't know are shown as "on request"; assistants should not estimate them.</p>
</section>`;
  return layout({ site, body, path: '/ai/', title: `AI assistants and MCP | ${site.brand}`, description: `Connect Claude, ChatGPT, Copilot or Gemini to the ${site.legal_name} catalogue through our MCP server and send quote requests.` });
}

export function privacyPage() {
  const site = loadSite();
  const body = `
<section class="wrap narrow prose">
  <h1>Privacy Policy</h1>
  <p>${esc(site.legal_name)} ("we") collects personal data only when you send us a quote request, through this website or through an AI assistant connected to our catalogue.</p>
  <h2>What we collect</h2>
  <p>Your name, company, work email, mobile or WhatsApp number, and the details of your requirement (occasion, quantity, budget, date, city, products and notes).</p>
  <h2>Why we collect it</h2>
  <p>Only to respond to your request: to send you options, prices and lead times, and to follow up on that request. We do not sell your data or use it for unrelated marketing.</p>
  <h2>Where it is stored</h2>
  <p>In our customer relationship management system (Zoho CRM, India data centre) and in a backup record on our web server. Access is limited to our sales and customer teams.</p>
  <h2>How long we keep it</h2>
  <p>For as long as needed to handle your request and any order that follows, and as required by Indian tax and accounting law.</p>
  <h2>Your rights</h2>
  <p>Under the Digital Personal Data Protection Act, 2023, you can ask us to access, correct or erase your personal data, or withdraw your consent. Email <a href="mailto:${esc(site.email)}">${esc(site.email)}</a> and we will respond promptly.</p>
  <p class="small muted">Last updated: December 2026.</p>
</section>`;
  return layout({ site, body, path: '/privacy/', title: `Privacy Policy | ${site.brand}`, description: `How ${site.legal_name} uses the personal data you share in a quote request.` });
}

export function notFoundPage() {
  const site = loadSite();
  const body = `
<section class="wrap narrow center">
  <h1>Page not found</h1>
  <p class="lead">That page doesn't exist or has moved.</p>
  <p><a class="btn" href="/products/">Browse the catalogue</a> <a class="btn btn-ghost" href="/">Home</a></p>
</section>`;
  return layout({ site, body, path: '/404', noindex: true, title: `Page not found | ${site.brand}`, description: 'Page not found.' });
}

export function allProductKeys() {
  return loadProducts().map((p) => p.slug);
}
