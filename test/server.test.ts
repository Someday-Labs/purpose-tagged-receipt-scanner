import { test } from "node:test";
import assert from "node:assert/strict";
import { startApp, form } from "./helpers.ts";

test("server answers /health and serves the upload page", async () => {
  const app = await startApp();
  assert.deepEqual(await (await fetch(`${app.base}/health`)).json(), { ok: true });
  const html = await (await fetch(`${app.base}/upload`)).text();
  assert.match(html, /capture="environment"/);
  app.close();
});

test("upload -> extract -> save flow stores the file and the receipt", async () => {
  const app = await startApp();
  const res = await fetch(`${app.base}/api/extract`, {
    method: "POST",
    headers: { "x-filename": "Uber_trip_2026-05-02.png" },
    body: Buffer.from("fake image bytes"),
  });
  const r = await res.json();
  assert.equal(r.extraction.vendor, "Uber");
  assert.equal(r.suggestedTagId, app.store.db.tags.find((t) => t.name === "Travel")!.id);

  const save = await fetch(`${app.base}/receipts`, form({
    vendor: "Uber", date: "2026-05-02", total: "12.50", description: "x", tagId: r.suggestedTagId,
    suggestedTagId: r.suggestedTagId, storedFile: r.storedFile, filename: "Uber_trip_2026-05-02.png",
  }));
  assert.equal(save.status, 303);
  const detail = await fetch(`${app.base}${save.headers.get("location")}`);
  assert.match(await detail.text(), /\/uploads\//);
  const file = await fetch(`${app.base}/uploads/${r.storedFile}`);
  assert.equal(file.headers.get("content-type"), "image/png");
  assert.equal(app.store.db.receipts.length, 9);
  app.close();
});

test("changing the suggested tag makes the next suggestion for that vendor use it", async () => {
  const app = await startApp();
  const meeting = app.store.db.tags.find((t) => t.name === "Client Meeting")!.id;
  const extract = async () =>
    (await fetch(`${app.base}/api/extract`, { method: "POST", headers: { "x-filename": "uber-1.jpg" }, body: Buffer.from("a") })).json();
  const first = await extract();
  assert.notEqual(first.suggestedTagId, meeting);
  await fetch(`${app.base}/receipts`, form({
    vendor: "Uber", date: "2026-05-02", total: "9", tagId: meeting, suggestedTagId: first.suggestedTagId, storedFile: first.storedFile,
  }));
  assert.equal((await extract()).suggestedTagId, meeting);
  app.close();
});
