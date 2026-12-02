# Runbook: build, deploy and run expertcorporatesolutions.com

Follow the steps in order. Each step ends with a **check**, so do not move on until it passes.
Requirements and acceptance criteria are in `REQUIREMENTS.md`.

> **Before step 1 (status 2 Dec 2026):** this repository currently holds the existing React/Vite site that is live on GitHub Pages. The new reference build (`server.js`, `build.js`, `lib/`, `data/`, `render.yaml` and the 21-check `npm test`) has **not been added yet**. Steps 1–2 work only once it is. Until then, pushes to `main` still publish the current site on GitHub Pages.

---

## 0. What you need
- Node.js 20 or newer (`node -v`), git, and a terminal (macOS, Linux, or Windows with Git Bash or WSL).
- Access to the GitHub repository `dharma-bomb/expert-website-2026` (ask the MD to add you as a collaborator: repo → Settings → Collaborators).
- Render account access (ask the MD to invite you: Render → Workspace settings → Members).
- Later: Zoho CRM admin access (step 5) and the domain registrar login (step 7).

---

## 1. Run it on your machine (15 min)
```bash
git clone https://github.com/dharma-bomb/expert-website-2026.git
cd expert-website-2026
npm test          # builds the site, then runs 21 checks
npm start         # http://localhost:8080
```
In another terminal:
```bash
bash scripts/verify.sh http://localhost:8080
```
**Check:** `All 21 checks passed.` and the verify script ends with `ALL CHECKS PASSED`.

How the code is organised:
- `data/products.json` and `data/site.json` hold all the content.
- `build.js` writes static HTML into `dist/`.
- `server.js` serves `dist/`, plus `/mcp` and `/api/quote`.
- `lib/catalog.js` holds the product logic shared by the site and MCP. `lib/mcp.js` is the MCP server. `lib/leads.js` saves quotes and creates Zoho leads.
- `public/assets/` holds the CSS, JavaScript (including WebMCP) and images.

---

## 2. Deploy staging on Render (20 min)
1. Render dashboard → **+ New → Blueprint** → choose `expert-website-2026` → **Connect**.
2. Render reads `render.yaml`: service `expert-website`, Singapore, Starter, a 1 GB disk at `/var/data`.
3. Leave `ZOHO_CLIENT_ID`, `ZOHO_CLIENT_SECRET`, `ZOHO_REFRESH_TOKEN` and `CANONICAL_HOST` **empty** for now.
4. If Render asks for a card: the **MD or Accounts** enters it (company credit card, international transactions on). Country: India.
5. **Apply.** The first build takes about 3–5 minutes.
6. If you see "A Blueprint file was found, but there was an issue", read the error text. Fix `render.yaml`, push it, and tap **Retry**.

**Check:**
```bash
bash scripts/verify.sh https://expert-website.onrender.com     # use your actual Render URL
```
Then send the staging URL to the MD.

Every push to `main` now deploys automatically. To roll back: Render → service → **Events** → pick an earlier deploy → **Rollback**.

---

## 3. Load real content (ongoing until Tue 15 Dec)
1. **Products:** edit `data/products.json`. Replace the 8 sample SKUs. Fields you don't know stay `null` and show as "On request". Never guess a price or lead time.
2. **Photos:** save them as `public/assets/products/<slug>.jpg` (square, at least 1200 px, at most 200 KB). The build uses them automatically.
3. **Company details:** in `data/site.json`, fill `phone`, `email`, `whatsapp`, `social`, `seasonal_banner`, and `clients_display` (only names with written permission).
4. **Hero and tiles:** replace the `hero-ph` and `tile-ph` placeholders in `build.js` with `<img>` tags pointing to files in `public/assets/`.
5. **Share image:** add `public/assets/og-image.png` (1200×630).
6. **Privacy:** add a `/privacy/` page in `build.js` (copy the `thanks` page pattern), and add the privacy line under the quote form (REQUIREMENTS §4).
7. Run `npm test` and confirm there are no placeholders left:
   ```bash
   grep -rl "\[PHONE\]\|\[EMAIL\]\|\[PRICE\]\|Photo coming soon" dist/ || echo "No placeholders"
   ```
8. Commit and push. Render deploys within a few minutes.

**Check:** the staging site shows real products and photos, and `verify.sh` still passes.

---

## 4. Test the MCP server with Claude (10 min)
```bash
claude mcp add --transport http expert https://expert-website.onrender.com/mcp
```
Or in any MCP client config:
```json
{ "mcpServers": { "expert": { "type": "http", "url": "https://expert-website.onrender.com/mcp" } } }
```
Ask Claude: *"Find a branded bottle for 300 employees' welcome kits, tell me the MOQ and lead time, then request a quote for Test Company, test@example.com, 9876543210."*

**Check:** Claude uses `search_products`, then `get_product` or `check_lead_time`, then `request_quote`, and returns a reference such as `Q…`. It must say "on request" for any unknown price, never a made-up number. Take a screenshot for the acceptance record.

Manual test without Claude:
```bash
curl -s https://expert-website.onrender.com/mcp \
  -H 'Content-Type: application/json' -H 'Accept: application/json, text/event-stream' \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"search_products","arguments":{"query":"bottle"}}}'
```

---

## 5. Connect Zoho CRM (30 min, with the Zoho admin)
1. Go to **api-console.zoho.in** → **Add Client** → **Self Client** → **Create**.
2. **Generate Code** tab: scope `ZohoCRM.modules.leads.CREATE`, duration 10 minutes, description "Website leads" → **Create**. Copy the code.
3. Exchange it for a refresh token within 10 minutes:
   ```bash
   curl -s -X POST "https://accounts.zoho.in/oauth/v2/token" \
     -d grant_type=authorization_code -d client_id=XXXX -d client_secret=YYYY -d code=ZZZZ
   ```
   Copy `refresh_token` from the reply. It does not expire unless revoked. **Do not commit it or share it on WhatsApp.**
4. In Zoho CRM, make sure **Lead Source** has the value `Website` (Setup → Modules → Leads → Lead Source).
5. In Render → service → **Environment**, set `ZOHO_CLIENT_ID`, `ZOHO_CLIENT_SECRET` and `ZOHO_REFRESH_TOKEN` → **Save**. The service restarts.
6. Send 3 test quotes from the website and 2 via Claude (step 4).

**Check:** 5 new Leads in Zoho, each Description starting with `Channel: Website form` or `Channel: AI agent (MCP)`, assigned by your assignment rules. Delete them afterwards.
If a lead is missing, check Render → **Logs** for `[quote Q…] Zoho …`. The quote itself is still safe in `/var/data/quotes.jsonl` (Render → **Shell** → `tail /var/data/quotes.jsonl`).

---

## 6. Pre-launch checks (by Thu 31 Dec)
- [ ] All items in REQUIREMENTS §11 ticked on staging.
- [ ] Lighthouse (Chrome DevTools, Mobile) on home and one product page: Performance ≥ 90, Accessibility ≥ 95, SEO ≥ 95.
- [ ] Google Rich Results Test on one product page: valid `Product`.
- [ ] MD's written sign-off on WhatsApp.

---

## 7. Go-live: domain cut-over (Mon 4 Jan, 1 hour; do it early morning)
1. Render → service → **Settings → Custom Domains** → add `www.expertcorporatesolutions.com` and `expertcorporatesolutions.com`.
2. At the domain registrar, create **exactly the DNS records Render shows**: usually a `CNAME` for `www` pointing to the `onrender.com` host, and an `A` record (or ALIAS/ANAME) for the bare domain. Before you start, lower the TTL to 300 seconds, and remove any old A/CNAME records for those names.
   Keep any MX (email) records untouched.
3. Wait until Render shows both domains **Verified** with a certificate issued (5–60 minutes).
4. Render → **Environment** → set `CANONICAL_HOST=www.expertcorporatesolutions.com` → Save.
5. Run:
   ```bash
   bash scripts/verify.sh https://www.expertcorporatesolutions.com
   curl -sI http://expertcorporatesolutions.com | head -3     # expect 301 to https://www...
   ```
6. **Old site:** keep the old hosting for 7 days in case a rollback is needed (rollback = put the old DNS records back), then cancel it.

**Check:** `verify.sh` passes on the live domain, and email still works (send one test mail to the company address).

---

## 8. After launch (week 1)
1. **Google Search Console:** add the property `https://www.expertcorporatesolutions.com` (verify by DNS TXT record) → Sitemaps → submit `sitemap.xml`.
2. **Google Business Profile:** update the website link, phone, hours and photos (Marketing lead).
3. **MCP Registry:** list the server so AI clients can discover it. Follow the current instructions at `github.com/modelcontextprotocol/registry` and use the public endpoint `https://www.expertcorporatesolutions.com/mcp`.
4. **Uptime monitor:** UptimeRobot (free) watching `https://www.expertcorporatesolutions.com/healthz` every 5 minutes, alerting the Developer and the Marketing lead.
5. **First Saturday report** to the MD.

---

## 9. Everyday operations
| Task | How |
|---|---|
| Add or edit a product | Edit `data/products.json` (and add its photo) → `npm test` → commit → push. Live in about 3 minutes. |
| Seasonal banner | `data/site.json` → `seasonal_banner` (set to `null` to hide). |
| See raw quote records | Render → Shell → `tail -n 50 /var/data/quotes.jsonl` |
| Logs | Render → service → **Logs** |
| Roll back a bad deploy | Render → **Events** → previous deploy → **Rollback** |
| Rotate Zoho keys | Repeat step 5, update Render env, then revoke the old client in the Zoho API console. |

## 10. Troubleshooting
| Symptom | Likely cause and fix |
|---|---|
| Build fails on Render | Run `npm test` locally. Usually invalid JSON in `data/*.json` (a missing comma). |
| Quote form says "Too many requests" | The rate limit (5 per 10 minutes per IP). Wait, or test from another network. |
| Leads not in Zoho | Wrong or expired keys, wrong data centre (`.in` vs `.com`), or `Lead_Source` value missing in Zoho. Check Render logs. |
| Site shows "noindex" on the real domain | `CANONICAL_HOST` not set, or you are on the `onrender.com` address. |
| Claude can't connect to MCP | The URL must end in `/mcp`; check `curl -I` returns 405 for GET (that is correct) and that POST works (step 4). |
| Domain shows certificate error | DNS has not finished spreading, or old records remain. Recheck step 7.2 and wait. |
