# Task: Purpose-Tagged Receipt Scanner

Build a small web app for freelancers where uploading a receipt runs a fake AI extractor that fills an editable form, suggests a purpose tag that learns from corrections, and a simple bills list shows upcoming dues, with CSV export.

## Build
1. Set up a TypeScript Node web app with one-command start (npm start) and npm test, using file-based JSON storage for a single demo user
2. Define receipt, tag and bill data models plus a storage module with default tags (Client Meeting, Office Supplies, Travel, Software)
3. Add an Extractor interface with a fake implementation that returns vendor, date, total and description deterministically from the uploaded filename or file hash
4. Add a tag suggester that picks a purpose tag from vendor keywords and learns by remembering the vendor-to-tag mapping when the user corrects a tag
5. Build an upload page accepting image or PDF (with a camera capture input on phones) that shows the extracted values in an editable form and saves the receipt
6. Build a receipt list page with text search and filters by month, tag and vendor
7. Add an editable tag list page where users add, rename and delete purpose tags
8. Build a bills page to add a bill (name, amount, due date), mark it paid, and show an upcoming-due reminder banner for bills due within 7 days
9. Add a CSV export endpoint and button for all receipts
10. Add tests for the fake extractor, tag learning, receipt filters, upcoming-bill logic and CSV output

## Include
- Seed sample about 8 receipts across several months and vendors, and 3 bills with differing due dates
- The fake extractor sits behind a named Extractor interface so a real vision model can replace it later
- Uploaded files are stored locally and viewable from the receipt detail
- CSV columns: date, vendor, description, total, tag, filename, with correct escaping of commas and quotes
- After a user corrects a tag for a vendor, the next receipt from that vendor gets the corrected tag suggested
- Overdue bills are visually distinct from upcoming and paid ones
- README documents the run command and states that extraction and login are faked

## Out of scope
- Real AI vision or any external API calls
- Real login, email or passkey auth, and multi-user storage
- Gmail or inbox scanning
- QuickBooks and Xero integrations
- Multi-country tax line mapping or Schedule C mapping
- Mileage tracking and voice entry
- Native mobile apps and on-device processing
- Push or email reminders (only an in-app banner)

## Acceptance checks
- npm test passes, covering extractor, tag learning, filters, upcoming bills and CSV
- Running the documented single command starts the app with the seeded receipts and bills visible
- Uploading a file shows a prefilled editable form with a suggested tag, and saving adds it to the searchable, filterable list
- Changing a vendor's tag on one receipt makes the next upload from that vendor suggest the new tag
- The bills page shows an upcoming-due banner, and marking a bill paid removes it from the banner
- Export CSV downloads a file that opens correctly with all saved receipts

_Written by the Build Planner (plan.task/1) from the proposal for 2026-12-14-smart-receipt-scanner-where-2._
