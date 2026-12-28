import type { Db, Receipt } from "./models.ts";

export interface ReceiptFilter {
  q?: string; // text search over vendor, description, filename and tag name
  month?: string; // YYYY-MM
  tagId?: string; // tag id, or "none" for untagged
  vendor?: string; // exact vendor (case-insensitive)
}

export function filterReceipts(db: Db, f: ReceiptFilter): Receipt[] {
  const q = f.q?.trim().toLowerCase();
  const tagName = (r: Receipt) => db.tags.find((t) => t.id === r.tagId)?.name ?? "";
  return db.receipts
    .filter((r) => {
      if (q && ![r.vendor, r.description, r.filename, tagName(r)].some((s) => s.toLowerCase().includes(q))) return false;
      if (f.month && !r.date.startsWith(f.month)) return false;
      if (f.tagId === "none" && r.tagId) return false;
      if (f.tagId && f.tagId !== "none" && r.tagId !== f.tagId) return false;
      if (f.vendor && r.vendor.toLowerCase() !== f.vendor.toLowerCase()) return false;
      return true;
    })
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
}

export function receiptMonths(db: Db): string[] {
  return [...new Set(db.receipts.map((r) => r.date.slice(0, 7)))].sort().reverse();
}

export function receiptVendors(db: Db): string[] {
  return [...new Set(db.receipts.map((r) => r.vendor))].sort((a, b) => a.localeCompare(b));
}
