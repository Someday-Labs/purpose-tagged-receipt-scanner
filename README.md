# Purpose-Tagged Receipt Scanner

A spike for freelancers: upload a receipt, a **fake** AI extractor prefills an editable form, a purpose tag is suggested (and learns from your corrections), a bills list shows what's due soon, and everything exports to CSV.

## Run it

Requires Node 24 (runs the TypeScript directly; no build step, no dependencies).

```sh
npm start        # http://localhost:3000  (PORT and DATA_DIR env vars are optional)
npm test         # unit + HTTP tests
```

Data lives in `data/db.json` and uploaded files in `data/uploads/` (git-ignored). Delete `data/` to reset to the seed data.

## What works

- Seeded on first start: 8 receipts across Jul–Nov 2026 and 3 bills (one overdue, one due in 3 days, one in 3 weeks, relative to today).
- **Upload** (`/upload`): pick an image/PDF, or use the camera input on a phone. The form is prefilled (vendor, date, total, description, suggested tag); edit and save. The file is stored locally and viewable on the receipt detail page.
- **Tag learning**: if you save with a tag different from the suggestion, that vendor→tag mapping is remembered; the next upload from the vendor suggests the corrected tag. Try: upload `uber.jpg` (suggests Travel), change to Client Meeting, save, upload `uber2.jpg`.
- **Receipts** (`/receipts`): text search plus month, tag and vendor filters; click a row for details.
- **Tags** (`/tags`): add, rename, delete (deleting untags its receipts).
- **Bills** (`/bills`): add a bill, mark paid. A banner lists unpaid bills due within 7 days (and any overdue); overdue rows are red, due-soon rows amber, paid rows struck through.
- **CSV** (`/export.csv`, or the button on the receipts page): columns `date,vendor,description,total,tag,filename`, quotes/commas escaped, UTF-8 BOM for Excel.

## What's faked

- **Extraction is fake.** `FakeExtractor` (`src/extractor.ts`) does no OCR: vendor, date, total and description are derived deterministically from the filename (a known vendor name or `YYYY-MM-DD` in it is honoured) and a hash of the file bytes. It sits behind the `Extractor` interface; swap in a real vision model there.
- **Login is fake.** There is no auth; a single demo user is assumed.
- Keyword tag suggestions are a small hard-coded list keyed by the default tag names (renaming "Travel" stops its keywords matching; learned vendor mappings still work).
- Storage is one JSON file, written on each change; no locking or multi-user support.
- Seeded receipts have no file attached.

## Next steps

1. Implement `Extractor` with a real vision/OCR model, with confidence scores and line-item parsing.
2. Real auth and per-user storage (replace the single JSON file with SQLite/Postgres).
3. Edit and delete receipts after saving; bulk re-tag by vendor.
4. Make keyword rules user-editable, and apply bill reminders as email/push notifications.
5. Recurring bills, and CSV filters (export the current filtered view, date range).

## License

PolyForm Strict 1.0.0 (see `LICENSE`): noncommercial use only, and no changes or redistribution. The code is public so its checks can run, not for reuse.
