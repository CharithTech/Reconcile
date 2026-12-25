# Reconcile
From payment proof to organized records.

A single-user prototype for the SmartDocs “Go Find a Real Problem” challenge. Use fictional data only.

## Research and scope

According to the supplied interview notes, Sri Swastik Enterprises agrees terms by customer relationship, receives deals and payment screenshots through WhatsApp, manually updates Excel and uses separate accounting software. The process works today. Following delayed payments across those tools may get harder as the business grows. No measured transaction volumes, error rates or savings were supplied.

A local tool can help organize that handoff. The other interviews concerned logistics approvals involving multiple organizations and intermittent supermarket connectivity. Neither root cause is easily changed by a standalone app.

**Design assumptions to validate** — A person can enter due dates reflecting negotiated terms, identify payments by a unique reference and allocate one payment to one invoice. They may want to export filtered records for their existing process. No business validation has been conducted here.

## Run and deploy

Open dist/index.html in desktop Chrome or Edge for a quick demo. The separately supplied Reconcile.html is the same build. For consistent storage use a stable local address. From the extracted Reconcile directory run:

```sh
python -m http.server 8080 --directory dist --bind 127.0.0.1
```

Visit http://127.0.0.1:8080. To develop with Node.js 22 or 24 and npm, run `npm ci` and `npm run dev`. Run `npm run build` to type-check and bundle. For static hosting, copy dist/index.html to the web root on a dedicated origin that permits inline scripts and styles. No backend, keys or external assets required. No deployment was performed.

## Two-minute demo

Start with the original synthetic records. Reset only if you can discard all local changes.

| Time | Action and talking point |
|---|---|
| 0–15s | Show Overview. A payment screenshot arrives separately from the invoice register. ₹71,300 is recorded but only ₹63,500 is applied. The ₹7,800 difference needs review. |
| 15–35s | Create invoice K-125 for Kaveri Coatings, ₹12,500. Keep the default dates. Point out the increase in outstanding. |
| 35–60s | Open Reconcile payment. Upload Demo-proof.png. Manually type Kaveri Coatings, 12500 and SAMPLE-125. Keep today's date. Explain that proof alone cannot establish bank receipt. |
| 60–85s | Compare the three Kaveri invoices. K-125 ranks first because the name and open amount match. Select it and confirm. |
| 85–100s | Open the new payment, then its invoice. Show Paid and ₹0 outstanding. |
| 100–120s | Open Outstanding payments, filter by Kaveri and export CSV. The older partial invoice still has ₹30,000 due. Open it to show the copy-only reminder. |

For the duplicate scenario enter DEMO-8026 as a new UTR. The seeded register contains one copy. A second is blocked. To show a partial payment instead, apply ₹12,500 to INV-1044 in a fresh demo. Its ₹30,000 balance becomes ₹17,500.

## Implementation and technical defense

React, TypeScript, Vite, Lucide and CSS. ledger.ts contains the calculations. main.tsx handles the interface, browser storage and CSV. There is no extraction or generative model in the app.

- Invoices and payments are the source of truth. A payment stores an invoice ID or an empty string. Resolving an unmatched item replaces that record. It cannot increase received totals a second time.
- Parse rupees and up to two fractional digits into integer paise. Sum linked amounts and subtract from face value. A positive balance after the local due date is overdue, including partial invoices. The dashboard counts all recorded payments, while only linked amounts reduce outstanding. Recent activity follows save order.
- Rank open invoices by normalized exact name (+60) or a shared word longer than two characters (+25), exact balance (+35) or smaller payment (+10), and payment on or after issue (+5). Ties retain earliest due order. A linked duplicate reference scores −100. All duplicates ignoring case and whitespace are blocked globally. Reasons are shown and no ranked row is auto-confirmed. Earlier payment dates are flagged but allowed. An excessive amount cannot be applied.
- Search invoices or payments, inspect history and evidence, copy reminders and export the current filtered view from each register. CSV includes UTF-8 BOM, quoted text and INR decimal amounts. Screenshots stay local. Import references as text in Excel to preserve leading zeros.

## Verification

Production type-check and Vite build passed. Python Playwright against the bundled local file in headless Chromium passed desktop and 375 × 812 viewport checks. The check covers invoice creation and totals, required and negative inputs, full and cumulative partial payments, duplicate warnings, overpayment blocking, unmatched save and resolution, explanations, overdue totals, all three CSV downloads, refresh, mobile upload and second-ranked selection, evidence persistence, filtering and reset. CSV contents were parsed in Python. Excel and physical phones were not tested.

To repeat after building, install Python Playwright with `python -m pip install playwright`, then `python -m playwright install chromium` and run `python check.py` from this directory. CHROME can point to a compatible executable. The test uses a fresh browser context.

## Limits and next steps

Browser localStorage holds the whole register including image data. It is unencrypted, quota-limited and specific to the browser and origin. File URL storage can vary by browser or path. Use one tab. Clearing site data or resetting deletes records. Each PNG or JPEG is limited to 1.5 MB. This is a small demo with no access controls, correction ledger, split allocations, bank verification, WhatsApp connection, automated reminders, accounting sync or tax functionality.

Next, observe the owner matching synthetic examples, especially ambiguous names and partial payments. Ask whether the export fits the existing spreadsheet. Explore correction history, larger image storage and reviewed OCR only after validating the workflow.
