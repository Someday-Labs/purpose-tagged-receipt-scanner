import { test } from "node:test";
import assert from "node:assert/strict";
import { emptyDb } from "../src/storage.ts";
import { suggestTag, learnTag } from "../src/suggester.ts";

const idOf = (db: ReturnType<typeof emptyDb>, name: string) => db.tags.find((t) => t.name === name)!.id;

test("suggests from vendor keywords", () => {
  const db = emptyDb();
  assert.equal(suggestTag(db, "Uber"), idOf(db, "Travel"));
  assert.equal(suggestTag(db, "GitHub"), idOf(db, "Software"));
  assert.equal(suggestTag(db, "Staples"), idOf(db, "Office Supplies"));
  assert.equal(suggestTag(db, "Totally Unknown LLC"), null);
});

test("learns a corrected tag for a vendor, case/punctuation-insensitively", () => {
  const db = emptyDb();
  assert.equal(suggestTag(db, "Uber"), idOf(db, "Travel"));
  learnTag(db, "Uber", idOf(db, "Client Meeting"));
  assert.equal(suggestTag(db, "UBER"), idOf(db, "Client Meeting"));
  assert.equal(suggestTag(db, "uber, inc."), idOf(db, "Client Meeting"));
});

test("learned mapping to a deleted tag is ignored", () => {
  const db = emptyDb();
  learnTag(db, "Acme", idOf(db, "Software"));
  db.tags = db.tags.filter((t) => t.name !== "Software");
  assert.equal(suggestTag(db, "Acme"), null);
});
