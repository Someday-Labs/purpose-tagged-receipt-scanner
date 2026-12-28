import { test } from "node:test";
import assert from "node:assert/strict";
import { seedDb } from "../src/storage.ts";
import { addTag, renameTag, deleteTag } from "../src/tags.ts";
import { learnTag } from "../src/suggester.ts";
import { startApp, form } from "./helpers.ts";

test("add rejects blank and duplicate names; rename keeps ids", () => {
  const db = seedDb();
  assert.throws(() => addTag(db, "  "));
  assert.throws(() => addTag(db, "travel"));
  const t = addTag(db, "Marketing");
  renameTag(db, t.id, "Ads");
  assert.equal(db.tags.find((x) => x.id === t.id)!.name, "Ads");
  assert.throws(() => renameTag(db, t.id, "Software"));
});

test("delete untags receipts and drops learned mappings", () => {
  const db = seedDb();
  const travel = db.tags.find((t) => t.name === "Travel")!.id;
  learnTag(db, "Acme", travel);
  deleteTag(db, travel);
  assert.ok(!db.tags.some((t) => t.id === travel));
  assert.ok(db.receipts.every((r) => r.tagId !== travel));
  assert.deepEqual(db.vendorTags, {});
});

test("tags page endpoints add, rename and delete", async () => {
  const app = await startApp();
  try {
    await fetch(`${app.base}/tags`, form({ name: "Marketing" }));
    const t = app.store.db.tags.find((x) => x.name === "Marketing")!;
    await fetch(`${app.base}/tags/${t.id}/rename`, form({ name: "Ads" }));
    assert.equal(app.store.db.tags.find((x) => x.id === t.id)!.name, "Ads");
    await fetch(`${app.base}/tags/${t.id}/delete`, form({}));
    assert.ok(!app.store.db.tags.some((x) => x.id === t.id));
  } finally {
    app.close();
  }
});
