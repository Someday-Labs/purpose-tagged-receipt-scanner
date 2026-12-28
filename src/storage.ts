import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import type { Db } from "./models.ts";

export const DEFAULT_TAGS = ["Client Meeting", "Office Supplies", "Travel", "Software"];

export function newId(): string {
  return randomUUID().slice(0, 8);
}

export function todayISO(now: Date = new Date()): string {
  return now.toISOString().slice(0, 10);
}

export function addDays(iso: string, days: number): string {
  const d = new Date(iso + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function emptyDb(): Db {
  return {
    tags: DEFAULT_TAGS.map((name) => ({ id: newId(), name })),
    receipts: [],
    bills: [],
    vendorTags: {},
  };
}

/** Sample data: ~8 receipts over several months and 3 bills (overdue, soon, later). */
export function seedDb(today: string = todayISO()): Db {
  const db = emptyDb();
  const tag = (name: string) => db.tags.find((t) => t.name === name)!.id;
  const rows: [string, string, number, string, string][] = [
    ["2026-07-08", "Uber", 23.4, "Ride to client kickoff", "Travel"],
    ["2026-08-02", "Adobe", 59.99, "Creative Cloud monthly", "Software"],
    ["2026-08-19", "Staples", 41.27, "Printer paper and pens", "Office Supplies"],
    ["2026-09-05", "Blue Bottle Coffee", 18.5, "Coffee with prospective client", "Client Meeting"],
    ["2026-09-21", "Delta Air Lines", 342.1, "Flight to conference", "Travel"],
    ["2026-10-03", "GitHub", 21.0, "Team plan", "Software"],
    ["2026-10-28", "Office Depot", 87.65, "Monitor stand and cables", "Office Supplies"],
    ["2026-11-12", "The Capital Grille", 126.8, "Client dinner", "Client Meeting"],
  ];
  rows.forEach(([date, vendor, total, description, t], i) => {
    db.receipts.push({
      id: newId(),
      vendor,
      date,
      total,
      description,
      tagId: tag(t),
      filename: `sample-${i + 1}.pdf`,
      storedFile: null,
      createdAt: `${date}T12:00:00.000Z`,
    });
  });
  db.bills.push(
    { id: newId(), name: "Co-working desk", amount: 250, dueDate: addDays(today, -4), paid: false },
    { id: newId(), name: "Business internet", amount: 79.99, dueDate: addDays(today, 3), paid: false },
    { id: newId(), name: "Liability insurance", amount: 410, dueDate: addDays(today, 21), paid: false },
  );
  return db;
}

/** File-backed JSON store for the single demo user. Writes through on every save(). */
export class Store {
  readonly file: string;
  db: Db;

  constructor(file: string, seed: () => Db = () => seedDb()) {
    this.file = file;
    if (fs.existsSync(file)) {
      this.db = JSON.parse(fs.readFileSync(file, "utf8")) as Db;
    } else {
      this.db = seed();
      this.save();
    }
  }

  save(): void {
    fs.mkdirSync(path.dirname(this.file), { recursive: true });
    const tmp = this.file + ".tmp";
    fs.writeFileSync(tmp, JSON.stringify(this.db, null, 2));
    fs.renameSync(tmp, this.file);
  }
}
