import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { Store, DEFAULT_TAGS } from "../src/storage.ts";

test("new store seeds default tags, receipts and bills, and persists", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "rs-"));
  const file = path.join(dir, "db.json");
  const s = new Store(file);
  assert.deepEqual(s.db.tags.map((t) => t.name), DEFAULT_TAGS);
  assert.equal(s.db.receipts.length, 8);
  assert.equal(s.db.bills.length, 3);
  s.db.bills[0].paid = true;
  s.save();
  assert.equal(new Store(file).db.bills[0].paid, true);
});
