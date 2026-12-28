import { test } from "node:test";
import assert from "node:assert/strict";
import { seedDb } from "../src/storage.ts";
import { filterReceipts } from "../src/receipts.ts";
import { startApp } from "./helpers.ts";

const db = seedDb("2026-12-01");

test("no filter returns everything, newest first", () => {
  const all = filterReceipts(db, {});
  assert.equal(all.length, 8);
  assert.deepEqual(all.map((r) => r.date), [...all.map((r) => r.date)].sort().reverse());
});

test("text search matches vendor, description and tag name", () => {
  assert.deepEqual(filterReceipts(db, { q: "adobe" }).map((r) => r.vendor), ["Adobe"]);
  assert.deepEqual(filterReceipts(db, { q: "FLIGHT" }).map((r) => r.vendor), ["Delta Air Lines"]);
  assert.equal(filterReceipts(db, { q: "travel" }).length, 2);
});

test("filters by month, tag and vendor, and combines them", () => {
  assert.equal(filterReceipts(db, { month: "2026-09" }).length, 2);
  const travel = db.tags.find((t) => t.name === "Travel")!.id;
  assert.equal(filterReceipts(db, { tagId: travel }).length, 2);
  assert.equal(filterReceipts(db, { vendor: "uber" }).length, 1);
  assert.equal(filterReceipts(db, { tagId: travel, month: "2026-09" }).length, 1);
  assert.equal(filterReceipts(db, { tagId: travel, vendor: "GitHub" }).length, 0);
});

test("/receipts page applies query filters", async () => {
  const app = await startApp();
  try {
    const html = await (await fetch(`${app.base}/receipts?q=staples`)).text();
    assert.match(html, /<a href="\/receipts\/[^"]+">Staples<\/a>/);
    assert.doesNotMatch(html, /<a href="\/receipts\/[^"]+">Adobe<\/a>/);
  } finally {
    app.close();
  }
});
