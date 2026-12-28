// import { test } from "node:test";
// import assert from "node:assert/strict";
// import { seedDb } from "../src/storage.ts";
// import { csvCell, receiptsToCsv } from "../src/csv.ts";
// import { startApp } from "./helpers.ts";

// test("csvCell escapes commas, quotes and newlines", () => {
//   assert.equal(csvCell("plain"), "plain");
//   assert.equal(csvCell("a,b"), '"a,b"');
//   assert.equal(csvCell('say "hi"'), '"say ""hi"""');
//   assert.equal(csvCell("line1\nline2"), '"line1\nline2"');
// });

// test("receiptsToCsv has the right header, one row per receipt and escaped fields", () => {
//   const db = seedDb();
//   db.receipts[0].vendor = 'Smith, "Bob" & Co';
//   db.receipts[0].description = "=SUM(A1)";
//   const lines = receiptsToCsv(db).trim().split("\r\n");
//   assert.equal(lines[0], "date,vendor,description,total,tag,filename");
//   assert.equal(lines.length, 9);
//   const row = lines.find((l) => l.includes("Smith"))!;
//   assert.ok(row.includes('"Smith, ""Bob"" & Co"'));
//   assert.ok(row.includes("'=SUM(A1)"));
//   assert.match(row, /,23\.40,Travel,sample-1\.pdf$/);
// });

// test("/export.csv downloads all receipts as an attachment", async () => {
//   const app = await startApp();
//   try {
//     const res = await fetch(`${app.base}/export.csv`);
//     assert.match(res.headers.get("content-type")!, /text\/csv/);
//     assert.match(res.headers.get("content-disposition")!, /attachment/);
//     const body = await res.text();
//     assert.equal(body.trim().split("\r\n").length, 9);
//   } finally {
//     app.close();
//   }
// });
