import type { Db } from "./models.ts";
import { newId } from "./storage.ts";

function clean(name: string, db: Db, exceptId?: string): string {
  const n = name.trim().replace(/\s+/g, " ");
  if (!n) throw new Error("Tag name cannot be empty");
  if (db.tags.some((t) => t.id !== exceptId && t.name.toLowerCase() === n.toLowerCase())) {
    throw new Error(`Tag "${n}" already exists`);
  }
  return n;
}

export function addTag(db: Db, name: string) {
  const tag = { id: newId(), name: clean(name, db) };
  db.tags.push(tag);
  return tag;
}

export function renameTag(db: Db, id: string, name: string): void {
  const tag = db.tags.find((t) => t.id === id);
  if (!tag) throw new Error("Tag not found");
  tag.name = clean(name, db, id);
}

/** Deleting a tag untags its receipts and forgets learned vendor mappings to it. */
export function deleteTag(db: Db, id: string): void {
  db.tags = db.tags.filter((t) => t.id !== id);
  for (const r of db.receipts) if (r.tagId === id) r.tagId = null;
  for (const [vendor, tagId] of Object.entries(db.vendorTags)) if (tagId === id) delete db.vendorTags[vendor];
}
