import { test } from "node:test";
import assert from "node:assert/strict";
import { FakeExtractor } from "../src/extractor.ts";

const ex = new FakeExtractor();

test("extractor is deterministic for the same file", async () => {
  const input = { filename: "scan001.jpg", content: Buffer.from("abc") };
  assert.deepEqual(await ex.extract(input), await ex.extract(input));
});

test("extractor returns well-formed fields", async () => {
  const r = await ex.extract({ filename: "x.pdf", content: Buffer.from("hello") });
  assert.ok(r.vendor && r.description);
  assert.match(r.date, /^\d{4}-\d{2}-\d{2}$/);
  assert.ok(r.total >= 5 && r.total < 310);
});

test("extractor honours vendor name and date in filename", async () => {
  const r = await ex.extract({ filename: "Uber_receipt_2026-03-14.png", content: Buffer.from("z") });
  assert.equal(r.vendor, "Uber");
  assert.equal(r.date, "2026-03-14");
});

test("different content gives (usually) different output", async () => {
  const a = await ex.extract({ filename: "a.jpg", content: Buffer.from("1") });
  const b = await ex.extract({ filename: "a.jpg", content: Buffer.from("2") });
  assert.notDeepEqual(a, b);
});
