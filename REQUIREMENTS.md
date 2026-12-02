# Requirements: expertcorporatesolutions.com (MCP-ready website)

| | |
|---|---|
| Owner (business) | Managing Director |
| Owner (delivery) | Developer |
| Project owner (content) | Marketing lead |
| Reference build | This repository. It works end to end and passes 21 automated tests. |
| Target go-live | **Mon 4 Jan 2027** (target, not a commitment) |
| Status | Approved for build, 2 Dec 2026 |

You can deliver this by deploying the reference build as is (recommended), or by moving the features into your existing site. Either way, **Section 11 (Acceptance criteria) decides when the work is done.**

---

## 1. Why we are doing this

1. The current site loads all its content with JavaScript. Google, LinkedIn and AI tools see one line of text, so the site generates almost no leads.
2. Enterprise buyers increasingly ask AI assistants (Claude, ChatGPT, Copilot, Gemini) to find suppliers. We want those assistants to be able to read our catalogue and send us quote requests.
3. Every enquiry, from the website or from an AI assistant, must land in Zoho CRM with its source tagged, so web and AI-sourced QLOs can be measured.

## 2. Decisions already made (do not reopen without the MD)

| Decision | Choice |
|---|---|
| Sales model on the site | **Quote-led.** No cart, no online payment. |
| Main platform | Custom Node.js site (this repository). **Not Shopify** for the main site. |
| Hosting | **Render**, Singapore region, Starter instance (about $7/month), Hobby workspace ($0). |
| CRM | Zoho CRM (India data centre, `.in`). |
| Brand on the site | "Expert", with Excoso as the product brand. To be confirmed by the MD before launch. |
| Design language | Clean and product-first: white space, large type, big product photography. |

## 3. Scope

**In scope (phase 1):** public website, catalogue, product pages, quote list, quote form, MCP server, WebMCP, SEO/AI-discovery files, Zoho CRM lead creation, Render deployment, domain cut-over.

**Out of scope (phase 2, later):** syncing the catalogue automatically from Zoho Inventory/Commerce, customer login or portal, online payments, a Shopify pilot for fixed-price ready-to-ship kits, Hindi or Tamil versions.

## 4. Pages (functional requirements)

| ID | Page | Must have |
|---|---|---|
| P1 | Home `/` | Headline, two calls to action (Explore / Request a quote), 4 category tiles, filterable product shelf, "From brief to doorstep" process, industries, client names (only with permission), "Ask your AI assistant" section, quote form, footer with address, phone, email and WhatsApp |
| P2 | Catalogue `/products/` | All products; category filter that works with and without JavaScript (`?category=`, `?occasion=`) |
| P3 | Product `/products/<slug>/` | Name, description, price display, MOQ, colour options, branding options, price-tier table, quantity box, "Add to quote", specifications incl. SKU, HSN, GST, related products, "For AI assistants" strip |
| P4 | Quote `/quote/` | Shows the visitor's quote list (items, qty, colour, branding, remove), then the quote form |
| P5 | Thank you `/thank-you/` | Confirmation and link back to the catalogue |
| P6 | AI assistants `/ai/` | MCP endpoint, list of tools, how to connect (Claude Code command and JSON config) |
| P7 | 404 | Branded not-found page |

**Quote form fields:** Name*, Company*, Work email*, Mobile/WhatsApp*, Occasion, Quantity, Budget per unit (₹), Needed by (date), Delivery city, Products/notes, hidden items list, hidden honeypot field. (* = required)

**Quote form behaviour**
- With JavaScript: sent in the background, then the visitor goes to `/thank-you/`, and the quote list is cleared.
- Without JavaScript: a normal form post, then the visitor goes to `/thank-you/`.
- Errors are shown next to the button; the visitor never loses what they typed.
- **Privacy (DPDP Act 2023):** add one line under the form: "We use these details only to respond to your request. See our Privacy Policy." Link it to a `/privacy/` page with a short policy. *Not yet in the reference build; to be added.*

## 5. Crawlability and SEO (must have)

| ID | Requirement |
|---|---|
| S1 | **Every page is pre-rendered HTML.** Headline, product names, prices or "Price on request", and contact details must be in the HTML source, not injected by JavaScript. |
| S2 | Unique `<title>`, meta description and canonical URL on every page. |
| S3 | Open Graph and Twitter tags, plus `og:image` 1200×630 at `/assets/og-image.png`. |
| S4 | JSON-LD: `Organization` + `LocalBusiness` on every page, `Product` and `BreadcrumbList` on product pages, `ItemList` on the catalogue. Include `offers` only when a real price exists. |
| S5 | `/sitemap.xml` listing every page with `lastmod`. |
| S6 | `/robots.txt`: allow all, disallow `/api/`, point to the sitemap. |
| S7 | `/llms.txt`: a plain-English summary for AI tools, linking the MCP endpoint and the catalogue feed. |
| S8 | `/catalog.json`: public product feed in the same shape the MCP server returns. |
| S9 | One canonical host: the bare domain gets a 301 redirect to `https://www.expertcorporatesolutions.com` (env `CANONICAL_HOST`). |
| S10 | Staging (`*.onrender.com`) sends `X-Robots-Tag: noindex, nofollow`. |

## 6. MCP server (must have)

| Item | Requirement |
|---|---|
| Endpoint | `https://www.expertcorporatesolutions.com/mcp` |
| Transport | MCP **Streamable HTTP**, stateless. POST takes JSON-RPC 2.0 (single or batch) and returns `application/json`. GET returns 405. Notifications return 202. |
| Protocol versions | Accept `2025-11-25`, `2025-06-18`, `2025-03-26`. Echo the client's version if supported, otherwise answer with the newest. |
| Auth | None for catalogue tools (public data). |
| Methods | `initialize`, `ping`, `tools/list`, `tools/call`, `resources/list` (empty), `prompts/list` (empty). Unknown method returns `-32601`. |
| CORS | `Access-Control-Allow-Origin: *` on `/mcp`, `/catalog.json` and `/llms.txt`. |
| Rate limits | 120 MCP requests per minute per IP; 5 quote requests per 10 minutes per IP (web and MCP combined). |
| Request size | Maximum 64 KB. |

### Tools

| Tool | Read-only | Input | Returns |
|---|---|---|---|
| `search_products` | yes | `query`, `category`, `occasion`, `budget_per_unit_inr`, `quantity`, `eco_only`, `limit` (1–30) | Matching products with full details and URLs |
| `get_product` | yes | `sku` (SKU or slug) | One product: specs, colours, branding methods, MOQ, price tiers, lead times |
| `list_categories` | yes | none | Categories, occasions, industries and company contact details |
| `check_lead_time` | yes | `sku`, `quantity`, `need_by` (YYYY-MM-DD) | Production lead time, earliest dispatch date, whether the date looks feasible, and below-MOQ flag |
| `request_quote` | **no** | `name`, `company`, `email`, `phone` (required); `occasion`, `quantity`, `budget_per_unit_inr`, `need_by`, `city`, `notes`, `items[]` | Reference number; creates a Zoho CRM lead |

### Business rules the MCP server must enforce
1. **Never invent data.** A `null` price, MOQ or lead time is returned as `null`, with "Price on request" or "on request". The server instructions tell agents not to state unknown values.
2. Prices are in INR and **exclude GST**. Every product response says so.
3. `request_quote` creates a **request, not an order**. Its description tells agents to call it only after the person has confirmed their details and agreed to share them.
4. Tool annotations: `readOnlyHint: true` on the four read tools; `request_quote` has `readOnlyHint: false`, `destructiveHint: false`, `openWorldHint: true`.
5. Bad input returns a tool result with `isError: true` and a readable message, not a crash.
6. Catalogue edits go live without a server restart (the data file is re-read on each call).

## 7. WebMCP (in-browser AI agents)
- If `navigator.modelContext` exists, register `search_products`, `add_to_quote` and `fill_quote_form`. Use `registerTool`, falling back to `provideContext`.
- `fill_quote_form` **only fills the form**. The visitor must press Send. The tool never submits.
- If the API is missing or throws an error, the site works normally. WebMCP is an early-preview standard, so wrap it in try/catch.

## 8. Zoho CRM integration
| Item | Requirement |
|---|---|
| Data centre | India: `accounts.zoho.in`, `www.zohoapis.in/crm/v7` |
| Auth | Self Client OAuth with a refresh token, scope `ZohoCRM.modules.leads.CREATE`. Store the client ID, client secret and refresh token in Render environment variables only, never in git. |
| Lead mapping | `Last_Name`, `First_Name` (split from Name), `Company`, `Email`, `Phone`, `City`, `Lead_Source` = `Website`, `Description` = channel + occasion + quantity + budget + needed-by + items + notes |
| Channel tag | Description starts with `Channel: Website form` or `Channel: AI agent (MCP)`. |
| Workflow | Send with `trigger: ["workflow"]` so Zoho assignment rules and alerts fire. |
| Reliability | **Every request is first written to `/var/data/quotes.jsonl`** (Render disk), then pushed to Zoho. If Zoho fails, the visitor still sees success, the record is kept and the error is logged. |
| Response target | Sales Manager to set the reply time for web quotes (suggested: within 4 working hours). |

## 9. Data files (the business edits these; no code changes needed)
- `data/products.json`: one entry per product, with `sku`, `slug`, `name`, `category`, `tag`, `summary`, `description`, `occasions[]`, `colours[]`, `branding_methods[]`, `specs{}`, `hsn`, `gst_rate`, `moq`, `price_tiers[{min_qty, max_qty, unit_price_inr, lead_time_days}]`, `eco`. **Unknown = `null`, never a guess.**
- `data/site.json`: company details, industries, occasions, seasonal banner, `clients_display` (names shown only with written permission).
- Product photos: `public/assets/products/<slug>.jpg`, square, at least 1200 px, white background. They are used automatically.

## 10. Non-functional requirements
| Area | Target |
|---|---|
| Performance | Lighthouse mobile Performance ≥ 90 and SEO ≥ 95 (targets). Photos in WebP/JPEG, at most 200 KB each, lazy-loaded below the first screen. |
| Accessibility | Lighthouse Accessibility ≥ 95; works with keyboard only; visible focus; text contrast at least 4.5:1; real `<button>`, `<a>` and `<label>` elements. |
| Mobile | Fully usable at 360 px width with no sideways scroll. |
| Security | HTTPS only; `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`, `Permissions-Policy` headers; path-traversal blocked; input length-limited; honeypot on the form; no secrets in the repository. |
| Uptime | Render health check on `/healthz`. Free uptime monitor (e.g. UptimeRobot) on `/healthz` with alerts to the Developer and the Marketing lead. |
| Dependencies | None at runtime (Node.js 20+ built-ins only). Do not add frameworks without the MD's approval. |

## 11. Acceptance criteria (the work is done when all are ticked)

**Automated**
- [ ] `npm test` passes (21 checks) on the final commit.
- [ ] `bash scripts/verify.sh https://www.expertcorporatesolutions.com` passes on the live site.

**Content**
- [ ] At least 50 real SKUs loaded, each with photo, MOQ, at least one price tier, lead time, HSN and GST, **or** explicitly "on request".
- [ ] Phone, email, WhatsApp, hero and tile photos, and `og-image.png` are in place, with no placeholder text anywhere (`grep -rl "\[PHONE\]\|\[EMAIL\]\|\[PRICE\]\|Photo coming soon" dist/` finds nothing; see RUNBOOK step 3.7).
- [ ] Client names shown only where written permission is on file with the Sales Manager.
- [ ] Privacy line and `/privacy/` page are live.

**Search and AI**
- [ ] "View page source" on home and on one product page shows the full text content.
- [ ] Google Rich Results Test passes for one product page.
- [ ] Sitemap submitted in Google Search Console and indexed pages are increasing.
- [ ] Claude connected to `/mcp` can find a product, give its MOQ and price tier, and send a test quote. Screenshot the conversation.
- [ ] Bare domain redirects to www, and the staging domain shows `noindex`.

**CRM**
- [ ] 3 test quotes from the web form and 2 from Claude via MCP appear in Zoho CRM as Leads, with the correct channel tag and owner assignment. Delete them after testing.
- [ ] If Zoho is unavailable, the quote is still saved on the Render disk.

**Sign-off**
- [ ] MD reviews staging on a phone and gives written approval on WhatsApp before the domain moves.

## 12. Timeline and owners

| By | What | Owner |
|---|---|---|
| Fri 4 Dec 2026 | Render live on staging; `verify.sh` passes against the staging URL | Developer |
| Fri 4 Dec 2026 | "Website" lead source and the web-quote reply time set up in Zoho | Sales Manager |
| Tue 15 Dec 2026 | Top 50 SKUs with MOQ, price tiers, lead time and branding options | Product team (Excoso) |
| Tue 15 Dec 2026 | HSN and GST for the same SKUs | Accounts |
| Tue 15 Dec 2026 | Client name permissions | Sales Manager |
| Sun 20 Dec 2026 | Product photos (white background) for 50 SKUs, plus hero and tile photos | Marketing lead |
| Wed 23 Dec 2026 | Zoho self-client keys generated and added to Render | Developer with the Zoho admin |
| Thu 31 Dec 2026 | Content loaded, privacy page live, all acceptance criteria met on staging | Developer |
| Thu 31 Dec 2026 | Phone review and written sign-off | MD |
| Mon 4 Jan 2027 | DNS cut-over, Search Console, Google Business Profile, MCP Registry listing | Developer and Marketing lead |

**Weekly status:** every Saturday, a short WhatsApp to the MD covering what was done, what's next, blockers and the date at risk.

## 13. Measurement (from February 2027)
Monthly, by channel (website form vs AI agent via MCP): enquiries → QLOs → orders → billing → gross profit. Visitors and page views are supporting data only, not results.
