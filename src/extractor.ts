import { createHash } from "node:crypto";

export interface ExtractionInput {
  filename: string;
  content: Buffer;
  mimeType?: string;
}

export interface Extraction {
  vendor: string;
  date: string; // YYYY-MM-DD
  total: number;
  description: string;
}

/** Seam for a real vision/OCR model: implement this and pass it to the server. */
export interface Extractor {
  extract(input: ExtractionInput): Promise<Extraction>;
}

const VENDORS: [string, string][] = [
  ["Uber", "Ride share"],
  ["Adobe", "Software subscription"],
  ["Staples", "Office supplies"],
  ["Blue Bottle Coffee", "Coffee meeting"],
  ["Delta Air Lines", "Airfare"],
  ["GitHub", "Developer tools"],
  ["Office Depot", "Desk and office equipment"],
  ["The Capital Grille", "Business dinner"],
  ["Zoom", "Video conferencing plan"],
  ["Lyft", "Ride share"],
  ["Hilton", "Hotel stay"],
  ["Notion", "Workspace subscription"],
];

/**
 * FAKE extractor: no OCR, no model. Output is a pure function of the filename
 * (a known vendor name or an ISO date in it is honoured) and the file bytes' hash.
 */
export class FakeExtractor implements Extractor {
  async extract({ filename, content }: ExtractionInput): Promise<Extraction> {
    const hash = createHash("sha256").update(content).update(filename).digest();
    const lower = filename.toLowerCase().replace(/[^a-z0-9]+/g, " ");
    const named = VENDORS.find(([v]) => lower.includes(v.toLowerCase()));
    const [vendor, description] = named ?? VENDORS[hash[0] % VENDORS.length];

    const m = filename.match(/(\d{4})-(\d{2})-(\d{2})/);
    let date: string;
    if (m && !Number.isNaN(Date.parse(m[0]))) {
      date = m[0];
    } else {
      const month = 1 + (hash[1] % 12);
      const day = 1 + (hash[2] % 28);
      date = `2026-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    }

    const cents = ((hash[3] << 8) | hash[4]) % 30000; // up to $299.99
    const total = Math.round(500 + cents) / 100; // at least $5.00
    return { vendor, date, total, description };
  }
}
