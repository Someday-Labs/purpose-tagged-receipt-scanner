import type { Db } from "./models.ts";

/** Built-in keyword rules, keyed by default tag name. */
const KEYWORDS: Record<string, string[]> = {
  "Travel": ["uber", "lyft", "airline", "air lines", "delta", "hilton", "hotel", "airbnb", "taxi", "amtrak"],
  "Software": ["adobe", "github", "zoom", "notion", "slack", "figma", "dropbox", "software", "cloud"],
  "Office Supplies": ["staples", "office depot", "paper", "ink", "supply", "supplies"],
  "Client Meeting": ["coffee", "cafe", "grille", "restaurant", "bistro", "bar", "kitchen"],
};

export function normalizeVendor(vendor: string): string {
  return vendor.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

/** Returns a tag id: learned vendor mapping first, then keyword rules, else null. */
export function suggestTag(db: Db, vendor: string): string | null {
  const key = normalizeVendor(vendor);
  if (!key) return null;
  // exact match first, then "uber inc" matching a learned "uber"
  const learnedKey = db.vendorTags[key] ? key : Object.keys(db.vendorTags).find((k) => key.startsWith(k + " "));
  const learned = learnedKey ? db.vendorTags[learnedKey] : undefined;
  if (learned && db.tags.some((t) => t.id === learned)) return learned;
  for (const tag of db.tags) {
    const words = KEYWORDS[tag.name];
    if (words?.some((w) => key.includes(w))) return tag.id;
  }
  return null;
}

/** Remember that this vendor should get this tag next time. */
export function learnTag(db: Db, vendor: string, tagId: string | null): void {
  const key = normalizeVendor(vendor);
  if (!key || !tagId) return;
  db.vendorTags[key] = tagId;
}
