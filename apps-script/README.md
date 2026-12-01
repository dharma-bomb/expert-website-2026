# Enquiry form → Google Sheets

1. Open your leads Google Sheet → **Extensions → Apps Script**. Replace the code with `Code.gs` from this folder. (Already have a working quote-form script? You can keep it — just make sure it accepts the JSON fields listed below and returns `{"result":"success"}`.)
2. Optional: set `NOTIFY_EMAIL` to get an email per enquiry.
3. **Deploy → New deployment → Web app**. Execute as **Me**, access **Anyone**. Authorise.
4. Copy the URL ending in `/exec`.
5. In the website project create `.env` (copy `.env.example`) and set `VITE_ENQUIRY_ENDPOINT=<that URL>`, then rebuild (`npm run build`).
6. Test: submit the form on the site and check the "Website Enquiries" tab.

Fields sent (JSON, `Content-Type: text/plain`): `name, company, email, phone, budget, quantity, interest, message, website (honeypot), elapsedMs, page, submittedAt`.

Spam protection: hidden honeypot field, minimum 3-second fill time, 30-second per-email rate limit, server-side validation, and spreadsheet formula-injection guarding.

When you change `Code.gs`, use **Deploy → Manage deployments → Edit → New version** so the URL stays the same.
