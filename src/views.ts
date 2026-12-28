import type { Db, Receipt, Tag } from "./models.ts";
import { upcomingBills, overdueBills, billStatus, sortedBills, REMINDER_DAYS } from "./bills.ts";
import { receiptMonths, receiptVendors, type ReceiptFilter } from "./receipts.ts";

export function esc(s: unknown): string {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function money(n: number): string {
  return "$" + n.toFixed(2);
}

const CSS = `
body{font-family:system-ui,sans-serif;margin:0;color:#1d2433;background:#f6f7fa}
nav{background:#1d2433;padding:.6rem 1rem;display:flex;gap:1rem;flex-wrap:wrap;align-items:center}
nav a{color:#fff;text-decoration:none}nav b{color:#9fd0ff;margin-right:1rem}
main{max-width:860px;margin:1rem auto;padding:0 1rem}
table{width:100%;border-collapse:collapse;background:#fff}
th,td{padding:.45rem .6rem;border-bottom:1px solid #e3e6ee;text-align:left}
label{display:block;margin:.6rem 0 .2rem;font-weight:600}
input,select,button{font:inherit;padding:.4rem .5rem}
input[type=text],input[type=number],input[type=date],select{width:100%;box-sizing:border-box}
button,.btn{background:#2f6fed;color:#fff;border:0;border-radius:4px;padding:.45rem .9rem;cursor:pointer;text-decoration:none;display:inline-block}
button.danger{background:#c23b3b}
.inline{display:inline}.filters{display:flex;gap:.5rem;flex-wrap:wrap;margin-bottom:1rem}
.filters input,.filters select{width:auto}
.banner{background:#fff3cd;border:1px solid #e0c35a;padding:.7rem 1rem;border-radius:4px;margin-bottom:1rem}
.overdue td{background:#fde2e2;color:#8a1f1f}.upcoming td{background:#fff8e1}.paid td{color:#888;text-decoration:line-through}
.pill{padding:.1rem .5rem;border-radius:99px;background:#e3e9fb;font-size:.85em}
.muted{color:#6b7385}.card{background:#fff;padding:1rem;border-radius:6px}
`;

export function layout(title: string, body: string, banner = ""): string {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)} · Receipts</title>
<style>${CSS}</style></head><body>
<nav><b>Receipt Scanner</b><a href="/upload">Upload</a><a href="/receipts">Receipts</a><a href="/tags">Tags</a><a href="/bills">Bills</a><span class="muted" style="margin-left:auto;color:#aab">demo user (fake login)</span></nav>
<main>${banner}<h1>${esc(title)}</h1>${body}</main></body></html>`;
}

export function tagOptions(tags: Tag[], selected: string | null, blank = "— none —"): string {
  return (
    `<option value="">${esc(blank)}</option>` +
    tags.map((t) => `<option value="${esc(t.id)}"${t.id === selected ? " selected" : ""}>${esc(t.name)}</option>`).join("")
  );
}

export function uploadPage(tags: Tag[]): string {
  return layout(
    "Upload a receipt",
    `<div class="card">
<p>Choose an image or PDF, or take a photo on your phone. Extraction is <b>fake</b> (deterministic from the file) — edit anything before saving.</p>
<label for="file">Image or PDF</label>
<input id="file" type="file" accept="image/*,application/pdf">
<label for="cam">Or capture with camera (phones)</label>
<input id="cam" type="file" accept="image/*" capture="environment">
<p id="status" class="muted"></p>
<form id="form" method="post" action="/receipts" hidden>
<input type="hidden" name="storedFile"><input type="hidden" name="filename"><input type="hidden" name="suggestedTagId">
<label>Vendor</label><input type="text" name="vendor" required>
<label>Date</label><input type="date" name="date" required>
<label>Total</label><input type="number" name="total" step="0.01" min="0" required>
<label>Description</label><input type="text" name="description">
<label>Purpose tag <span id="sugg" class="muted"></span></label>
<select name="tagId">${tagOptions(tags, null)}</select>
<p><button type="submit">Save receipt</button></p>
</form></div>
<script>
const form = document.getElementById('form'), status = document.getElementById('status');
async function handle(file) {
  if (!file) return;
  status.textContent = 'Extracting…';
  const res = await fetch('/api/extract', { method: 'POST', headers: { 'x-filename': encodeURIComponent(file.name), 'content-type': file.type || 'application/octet-stream' }, body: file });
  if (!res.ok) { status.textContent = 'Upload failed: ' + await res.text(); return; }
  const r = await res.json();
  for (const k of ['vendor','date','total','description']) form.elements[k].value = r.extraction[k];
  form.elements.storedFile.value = r.storedFile;
  form.elements.filename.value = file.name;
  form.elements.suggestedTagId.value = r.suggestedTagId || '';
  form.elements.tagId.value = r.suggestedTagId || '';
  document.getElementById('sugg').textContent = r.suggestedTagId ? '(suggested)' : '(no suggestion)';
  status.textContent = 'Extracted from ' + file.name + ' — review and save.';
  form.hidden = false;
}
document.getElementById('file').addEventListener('change', e => handle(e.target.files[0]));
document.getElementById('cam').addEventListener('change', e => handle(e.target.files[0]));
</script>`,
  );
}

export function receiptsPage(db: Db, rows: Receipt[], f: ReceiptFilter): string {
  const opt = (v: string, label: string, sel: boolean) => `<option value="${esc(v)}"${sel ? " selected" : ""}>${esc(label)}</option>`;
  const tagName = (r: Receipt) => db.tags.find((t) => t.id === r.tagId)?.name;
  const total = rows.reduce((s, r) => s + r.total, 0);
  return layout(
    "Receipts",
    `<form class="filters" method="get" action="/receipts">
<input type="search" name="q" placeholder="Search…" value="${esc(f.q ?? "")}">
<select name="month"><option value="">All months</option>${receiptMonths(db).map((m) => opt(m, m, f.month === m)).join("")}</select>
<select name="tagId"><option value="">All tags</option>${opt("none", "Untagged", f.tagId === "none")}${db.tags.map((t) => opt(t.id, t.name, f.tagId === t.id)).join("")}</select>
<select name="vendor"><option value="">All vendors</option>${receiptVendors(db).map((v) => opt(v, v, f.vendor === v)).join("")}</select>
<button type="submit">Filter</button> <a class="btn" href="/receipts" style="background:#6b7385">Reset</a>
<a class="btn" href="/export.csv" style="background:#2a8a4a;margin-left:auto">Export CSV</a>
</form>
<table><tr><th>Date</th><th>Vendor</th><th>Description</th><th>Tag</th><th style="text-align:right">Total</th></tr>
${rows.map((r) => `<tr><td>${esc(r.date)}</td><td><a href="/receipts/${esc(r.id)}">${esc(r.vendor)}</a></td><td>${esc(r.description)}</td><td>${tagName(r) ? `<span class="pill">${esc(tagName(r))}</span>` : ""}</td><td style="text-align:right">${money(r.total)}</td></tr>`).join("") || `<tr><td colspan="5" class="muted">No receipts match.</td></tr>`}
</table><p class="muted">${rows.length} receipt(s), total ${money(total)}</p>`,
  );
}

export function tagsPage(db: Db): string {
  const used = (id: string) => db.receipts.filter((r) => r.tagId === id).length;
  return layout(
    "Purpose tags",
    `<table><tr><th>Name</th><th>Receipts</th><th></th></tr>
${db.tags.map((t) => `<tr><td><form class="inline" method="post" action="/tags/${esc(t.id)}/rename"><input type="text" name="name" value="${esc(t.name)}" style="width:14rem" required> <button type="submit">Rename</button></form></td>
<td>${used(t.id)}</td><td><form class="inline" method="post" action="/tags/${esc(t.id)}/delete" onsubmit="return confirm('Delete this tag? Its receipts become untagged.')"><button class="danger" type="submit">Delete</button></form></td></tr>`).join("")}
</table>
<form method="post" action="/tags" class="card" style="margin-top:1rem"><label for="n">Add a tag</label><input id="n" type="text" name="name" placeholder="e.g. Marketing" required> <p><button type="submit">Add tag</button></p></form>`,
  );
}

export function billsPage(db: Db, today: string): string {
  const upcoming = upcomingBills(db.bills, today);
  const overdue = overdueBills(db.bills, today);
  let banner = "";
  if (upcoming.length || overdue.length) {
    banner = `<div class="banner" role="alert"><b>Reminder:</b>`;
    if (upcoming.length) banner += ` ${upcoming.length} bill(s) due within ${REMINDER_DAYS} days: ${upcoming.map((b) => `${esc(b.name)} (${money(b.amount)}, ${esc(b.dueDate)})`).join("; ")}.`;
    if (overdue.length) banner += ` <span style="color:#8a1f1f">${overdue.length} overdue: ${overdue.map((b) => esc(b.name)).join(", ")}.</span>`;
    banner += `</div>`;
  }
  const label: Record<string, string> = { paid: "Paid", overdue: "Overdue", upcoming: "Due soon", later: "Upcoming" };
  const rows = sortedBills(db.bills).map((b) => {
    const s = billStatus(b, today);
    return `<tr class="${s}"><td>${esc(b.name)}</td><td>${money(b.amount)}</td><td>${esc(b.dueDate)}</td><td>${label[s]}</td>
<td>${b.paid ? "" : `<form class="inline" method="post" action="/bills/${esc(b.id)}/paid"><button type="submit">Mark paid</button></form>`}</td></tr>`;
  });
  return layout(
    "Bills",
    `<table><tr><th>Bill</th><th>Amount</th><th>Due</th><th>Status</th><th></th></tr>${rows.join("") || `<tr><td colspan="5" class="muted">No bills.</td></tr>`}</table>
<form method="post" action="/bills" class="card" style="margin-top:1rem"><b>Add a bill</b>
<label>Name</label><input type="text" name="name" required>
<label>Amount</label><input type="number" name="amount" step="0.01" min="0" required>
<label>Due date</label><input type="date" name="dueDate" required>
<p><button type="submit">Add bill</button></p></form>`,
    banner,
  );
}

export function receiptDetailPage(r: Receipt, tagName: string | null): string {
  const isImage = r.storedFile && /\.(png|jpe?g|gif|webp|heic)$/i.test(r.storedFile);
  const isPdf = r.storedFile && /\.pdf$/i.test(r.storedFile);
  let file = `<p class="muted">No file stored (sample data).</p>`;
  if (isImage) file = `<p><a href="/uploads/${esc(r.storedFile)}">Open file</a></p><img src="/uploads/${esc(r.storedFile)}" alt="receipt" style="max-width:100%">`;
  else if (isPdf) file = `<p><a href="/uploads/${esc(r.storedFile)}">Open PDF</a></p><iframe src="/uploads/${esc(r.storedFile)}" style="width:100%;height:480px"></iframe>`;
  else if (r.storedFile) file = `<p><a href="/uploads/${esc(r.storedFile)}">Open file</a></p>`;
  return layout(
    `Receipt: ${r.vendor}`,
    `<div class="card"><table>
<tr><th>Date</th><td>${esc(r.date)}</td></tr><tr><th>Vendor</th><td>${esc(r.vendor)}</td></tr>
<tr><th>Total</th><td>${money(r.total)}</td></tr><tr><th>Description</th><td>${esc(r.description)}</td></tr>
<tr><th>Tag</th><td>${tagName ? `<span class="pill">${esc(tagName)}</span>` : "—"}</td></tr>
<tr><th>File</th><td>${esc(r.filename)}</td></tr></table>${file}
<p><a href="/receipts">← All receipts</a></p></div>`,
  );
}
