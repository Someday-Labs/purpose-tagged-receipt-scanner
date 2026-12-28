import { test } from "node:test";
import assert from "node:assert/strict";
import { startApp, form } from "./helpers.ts";

test("end to end: upload, edit, save, search, filter and export", async () => {
  const app = await startApp();
  try {
    const x = await (await fetch(`${app.base}/api/extract`, {
      method: "POST", headers: { "x-filename": "Zoom_2026-11-20.pdf" }, body: Buffer.from("%PDF-fake"),
    })).json();
    assert.equal(x.extraction.vendor, "Zoom");
    // user edits the description (with a comma and a quote) before saving
    await fetch(`${app.base}/receipts`, form({
      vendor: x.extraction.vendor, date: x.extraction.date, total: String(x.extraction.total),
      description: 'Plan, "Pro"', tagId: x.suggestedTagId, suggestedTagId: x.suggestedTagId,
      storedFile: x.storedFile, filename: "Zoom_2026-11-20.pdf",
    }));

    const list = await (await fetch(`${app.base}/receipts?q=zoom&month=2026-11`)).text();
    assert.match(list, />Zoom<\/a>/);
    const none = await (await fetch(`${app.base}/receipts?q=zoom&month=2026-01`)).text();
    assert.doesNotMatch(none, />Zoom<\/a>/);

    const csv = await (await fetch(`${app.base}/export.csv`)).text();
    assert.ok(csv.includes('"Plan, ""Pro"""'));
    assert.ok(csv.includes("Zoom_2026-11-20.pdf"));
    assert.equal(csv.trim().split("\r\n").length, 10); // header + 8 seeded + 1 new
  } finally {
    app.close();
  }
});

test("rejects invalid receipt submissions", async () => {
  const app = await startApp();
  try {
    const res = await fetch(`${app.base}/receipts`, form({ vendor: "", date: "bad", total: "x" }));
    assert.equal(res.status, 400);
    assert.equal(app.store.db.receipts.length, 8);
  } finally {
    app.close();
  }
});
