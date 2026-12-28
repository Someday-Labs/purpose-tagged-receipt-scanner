import { test } from "node:test";
import assert from "node:assert/strict";
import type { Bill } from "../src/models.ts";
import { billStatus, upcomingBills, overdueBills, addBill, markPaid } from "../src/bills.ts";
import { emptyDb } from "../src/storage.ts";
import { startApp, form } from "./helpers.ts";

const today = "2026-12-10";
const bill = (id: string, dueDate: string, paid = false): Bill => ({ id, name: id, amount: 10, dueDate, paid });

test("upcoming = unpaid, due today through 7 days out", () => {
  const bills = [
    bill("overdue", "2026-12-09"),
    bill("today", "2026-12-10"),
    bill("day7", "2026-12-17"),
    bill("day8", "2026-12-18"),
    bill("paid-soon", "2026-12-12", true),
  ];
  assert.deepEqual(upcomingBills(bills, today).map((b) => b.id), ["today", "day7"]);
  assert.deepEqual(overdueBills(bills, today).map((b) => b.id), ["overdue"]);
  assert.equal(billStatus(bills[3], today), "later");
  assert.equal(billStatus(bills[4], today), "paid");
});

test("marking paid removes a bill from upcoming and overdue", () => {
  const db = emptyDb();
  const b = addBill(db, "Rent", 100, "2026-12-12");
  assert.equal(upcomingBills(db.bills, today).length, 1);
  markPaid(db, b.id);
  assert.equal(upcomingBills(db.bills, today).length, 0);
});

test("addBill validates input", () => {
  const db = emptyDb();
  assert.throws(() => addBill(db, "", 5, "2026-12-12"));
  assert.throws(() => addBill(db, "x", -1, "2026-12-12"));
  assert.throws(() => addBill(db, "x", 5, "nope"));
});

test("bills page shows banner and overdue styling; paying clears banner entry", async () => {
  const app = await startApp();
  try {
    let html = await (await fetch(`${app.base}/bills`)).text();
    assert.match(html, /class="banner"/);
    assert.match(html, /<tr class="overdue">/);
    const soon = app.store.db.bills.find((b) => b.name === "Business internet")!;
    await fetch(`${app.base}/bills/${soon.id}/paid`, form({}));
    html = await (await fetch(`${app.base}/bills`)).text();
    assert.doesNotMatch(html, /bill\(s\) due within/);
    assert.match(html, /<tr class="paid">/);
  } finally {
    app.close();
  }
});
