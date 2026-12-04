# Expert Admin — setup (one time, about 10 minutes)

Expert Admin is a private web page for your team:

- **Dashboard**: new leads, open pipeline, won this month, follow-ups due today.
- **Leads**: every website enquiry. Set the status, lead value, salesperson and next follow-up date, add notes, and upload the customer's artwork (saved in Google Drive). Includes call, WhatsApp and email buttons, and CSV export.
- **Website**: change any text or image on the new website, add new products, logos or industries, or hide items.
- **Team**: who can sign in. **Admins** see everything: reports, leads, assigning salespeople, products, website and team. **Employees** can only add and edit products (including private vendor details); they never see leads. Anyone on the list can be picked as a salesperson; they get each assigned lead by email.

Everyone signs in with their **@expertcorporatesolutions.com** Google account. No extra passwords.
All the data stays in your **New Expert website** Google Sheet:
- **Sheet1** gets a few extra columns on the right (Lead ID, Status, Value…).
- New tabs are added: **Team**, **Lead Activity** and **Website Content**.

---

## Step 0: The website script (if you haven't already)

In **New Expert website**, go to **Extensions → Apps Script**, paste `apps-script/Code.gs`, run **setupContentTab**, then **Deploy → Manage deployments → ✎ → New version → Deploy**.
This creates the **Website Content** tab that the admin panel edits.

## Step 1: Create the admin project

1. Go to **script.google.com** → **New project**. Click "Untitled project" at the top and rename it **Expert Admin**.
2. In `Code.gs`, delete everything and paste all of **`Admin.gs`**. Press **Ctrl+S**.
3. Click **+** next to *Files* → **HTML**, and name it **`Index`** (exactly, without ".html"). Delete what's inside and paste all of **`Index.html`**. Press **Ctrl+S**.

## Step 2: Run the setup once

1. In the function list at the top, choose **setupAdmin** → **▶ Run**.
2. Google asks for permission: **Review permissions** → your account → **Advanced → Go to Expert Admin → Allow**.
   It needs Sheets (leads), Drive (artwork & images) and Gmail (assignment & reminder emails).
3. The log says *"Admin panel ready. You (…) are an Admin."*

## Step 3: Publish it for your team

1. **Deploy → New deployment** → click the ⚙ next to *Select type* → **Web app**.
2. Set:
   - **Execute as:** **Me**
   - **Who has access:** **Anyone within Expert Corporate Solutions** (your company domain)
3. Click **Deploy** and copy the **Web app URL** (it ends in `/exec`). This is your admin panel link.
   Bookmark it and share it with your team.

## Step 4: Add your team

Open the link → **Team** → **+ Add person** → enter each person's work email, name and role → **Save team**.
Only people on this list can open the panel. Anyone else sees "No access yet".

## Step 5 (optional): Daily follow-up reminder emails

In the Apps Script editor, choose **setupReminders** → **▶ Run**.
Every morning at about 9 am, each salesperson gets an email listing their follow-ups that are due or overdue. Unassigned ones go to Admins.

---

## Good to know

- **When you change the code later:** **Deploy → Manage deployments → ✎ → Version: New version → Deploy**. The link stays the same.
- **Website text and images** change about a minute after you click *Save changes*.
  Image previews in the panel appear once the new website is live on your domain.
- **Uploaded website images** are shared as "anyone with the link can view" so the website can show them.
  If your Google Workspace blocks link sharing, the panel will tell you. Your Workspace admin can allow it.
- **Customer artwork** goes to Drive → *Expert Admin – Lead Artwork* → one folder per lead, visible to your company only.
- **Statuses** (New → Contacted → Requirement understood → Options sent → Quotation sent → Negotiation → Won / Lost)
  can be changed at the top of `Admin.gs` (`STATUSES`).
- Don't rename **Sheet1** or the columns the panel added. You can hide them in the sheet if you like.

---

## Products page (December 2026)

The admin panel has a **Products** page (Admins only). Each product is one row in the **Catalogue** tab of
"New Expert website". The new website and its AI-assistant (MCP) server read that tab every 2 minutes, so a
saved product shows on the website in about 2–3 minutes. Leave unknown values empty: the website says
"on request" and never guesses. Untick **Show on website** to hide a product without deleting it.

To switch it on (both are safe for the current website; they only add things):
1. **Admin script** (script.google.com → your admin project): paste `admin-panel/Admin.gs` over the code → Save →
   **Deploy → Manage deployments → ✎ → New version → Deploy**.
2. **Website script** (the sheet → Extensions → Apps Script): paste `apps-script/Code.gs` → Save →
   **Deploy → Manage deployments → ✎ → New version → Deploy**. Run **testCatalog** to check.
   This version also makes Budget and Quantity optional on the enquiry form, as the new website allows.
