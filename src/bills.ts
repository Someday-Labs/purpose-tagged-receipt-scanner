import type { Bill, Db } from "./models.ts";
import { addDays, newId } from "./storage.ts";

export const REMINDER_DAYS = 7;
export type BillStatus = "paid" | "overdue" | "upcoming" | "later";

export function billStatus(b: Bill, today: string): BillStatus {
  if (b.paid) return "paid";
  if (b.dueDate < today) return "overdue";
  if (b.dueDate <= addDays(today, REMINDER_DAYS)) return "upcoming";
  return "later";
}

/** Unpaid bills due from today through the next 7 days (inclusive), soonest first. */
export function upcomingBills(bills: Bill[], today: string): Bill[] {
  return bills.filter((b) => billStatus(b, today) === "upcoming").sort((a, b) => a.dueDate.localeCompare(b.dueDate));
}

export function overdueBills(bills: Bill[], today: string): Bill[] {
  return bills.filter((b) => billStatus(b, today) === "overdue").sort((a, b) => a.dueDate.localeCompare(b.dueDate));
}

export function addBill(db: Db, name: string, amount: number, dueDate: string): Bill {
  if (!name.trim()) throw new Error("Bill name is required");
  if (!Number.isFinite(amount) || amount < 0) throw new Error("Amount must be a positive number");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dueDate) || Number.isNaN(Date.parse(dueDate))) throw new Error("A valid due date is required");
  const bill = { id: newId(), name: name.trim(), amount: Math.round(amount * 100) / 100, dueDate, paid: false };
  db.bills.push(bill);
  return bill;
}

export function markPaid(db: Db, id: string): void {
  const bill = db.bills.find((b) => b.id === id);
  if (!bill) throw new Error("Bill not found");
  bill.paid = true;
}

/** Sort: unpaid by due date first, paid last. */
export function sortedBills(bills: Bill[]): Bill[] {
  return [...bills].sort((a, b) => Number(a.paid) - Number(b.paid) || a.dueDate.localeCompare(b.dueDate));
}
