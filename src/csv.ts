import type { Db } from "./models.ts";
import { filterReceipts } from "./receipts.ts";

export const CSV_COLUMNS = ["date", "vendor", "description", "total", "tag", "filename"];

/** RFC 4180 escaping: quote fields containing comma, quote, CR or LF; double inner quotes. */
export function csvCell(value: string | number): string {
  const s = String(value);
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** Text typed by users could start with a spreadsheet formula trigger; neutralise it. */
function textCell(s: string): string {
  return csvCell(/^[=+\-@\t\r]/.test(s) ? "'" + s : s);
}

export function receiptsToCsv(db: Db): string {
  const rows = filterReceipts(db, {}).reverse(); // oldest first
  const lines = [CSV_COLUMNS.join(",")];
  for (const r of rows) {
    const tag = db.tags.find((t) => t.id === r.tagId)?.name ?? "";
    lines.push([r.date, textCell(r.vendor), textCell(r.description), r.total.toFixed(2), textCell(tag), textCell(r.filename)].join(","));
  }
  return lines.join("\r\n") + "\r\n";
}
