import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { randomBytes } from "node:crypto";
import { Store, newId, todayISO } from "./storage.ts";
import { addBill, markPaid } from "./bills.ts";
import { receiptsToCsv } from "./csv.ts";
import { FakeExtractor, type Extractor } from "./extractor.ts";
import { suggestTag, learnTag } from "./suggester.ts";
import { filterReceipts } from "./receipts.ts";
import { addTag, renameTag, deleteTag } from "./tags.ts";
import { billsPage, tagsPage, uploadPage, receiptsPage, receiptDetailPage, layout, esc } from "./views.ts";

export const PORT = Number(process.env.PORT ?? 3000);
const MAX_UPLOAD = 15 * 1024 * 1024;

export interface AppOptions {
  store: Store;
  extractor: Extractor;
  uploadsDir: string;
}

const MIME: Record<string, string> = {
  ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".gif": "image/gif",
  ".webp": "image/webp", ".heic": "image/heic", ".pdf": "application/pdf",
};

async function readBody(req: http.IncomingMessage): Promise<Buffer> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const c of req) {
    size += (c as Buffer).length;
    if (size > MAX_UPLOAD) throw new HttpError(413, "File too large");
    chunks.push(c as Buffer);
  }
  return Buffer.concat(chunks);
}

class HttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

function send(res: http.ServerResponse, status: number, body: string | Buffer, type = "text/html; charset=utf-8", extra: Record<string, string> = {}) {
  res.writeHead(status, { "content-type": type, ...extra });
  res.end(body);
}
const redirect = (res: http.ServerResponse, to: string) => send(res, 303, "", "text/plain", { location: to });
const json = (res: http.ServerResponse, data: unknown) => send(res, 200, JSON.stringify(data), "application/json");

async function readForm(req: http.IncomingMessage): Promise<URLSearchParams> {
  return new URLSearchParams((await readBody(req)).toString("utf8"));
}

function safeExt(filename: string): string {
  const ext = path.extname(filename).toLowerCase();
  return /^\.[a-z0-9]{1,5}$/.test(ext) ? ext : ".bin";
}

export function createServer(opts: AppOptions): http.Server {
  const { store, extractor, uploadsDir } = opts;
  fs.mkdirSync(uploadsDir, { recursive: true });

  async function route(req: http.IncomingMessage, res: http.ServerResponse): Promise<void> {
    const url = new URL(req.url ?? "/", "http://localhost");
    const p = url.pathname;
    const m = req.method ?? "GET";
    const db = store.db;

    if (m === "GET" && p === "/health") return json(res, { ok: true });
    if (m === "GET" && p === "/") return redirect(res, "/receipts");
    if (m === "GET" && p === "/receipts") {
      const g = (k: string) => url.searchParams.get(k) || undefined;
      const f = { q: g("q"), month: g("month"), tagId: g("tagId"), vendor: g("vendor") };
      return send(res, 200, receiptsPage(db, filterReceipts(db, f), f));
    }
    if (m === "GET" && p === "/upload") return send(res, 200, uploadPage(db.tags));

    // Upload a file (raw body, filename in header): store it and run the extractor.
    if (m === "POST" && p === "/api/extract") {
      const filename = decodeURIComponent(String(req.headers["x-filename"] ?? "upload"));
      const content = await readBody(req);
      if (content.length === 0) throw new HttpError(400, "Empty file");
      const storedFile = randomBytes(8).toString("hex") + safeExt(filename);
      fs.writeFileSync(path.join(uploadsDir, storedFile), content);
      const extraction = await extractor.extract({ filename, content, mimeType: String(req.headers["content-type"] ?? "") });
      return json(res, { extraction, suggestedTagId: suggestTag(db, extraction.vendor), storedFile });
    }

    if (m === "POST" && p === "/receipts") {
      const f = await readForm(req);
      const vendor = (f.get("vendor") ?? "").trim();
      const date = f.get("date") ?? "";
      const total = Number(f.get("total"));
      if (!vendor || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(total) || total < 0) {
        throw new HttpError(400, "Vendor, a valid date and a valid total are required");
      }
      const tagId = db.tags.some((t) => t.id === f.get("tagId")) ? f.get("tagId") : null;
      const stored = f.get("storedFile") ?? "";
      const storedFile = /^[a-f0-9]{16}\.[a-z0-9]+$/.test(stored) && fs.existsSync(path.join(uploadsDir, stored)) ? stored : null;
      // The user's choice differs from what we suggested -> remember it for this vendor.
      if (tagId && tagId !== (f.get("suggestedTagId") || null)) learnTag(db, vendor, tagId);
      const receipt = {
        id: newId(), vendor, date, total: Math.round(total * 100) / 100,
        description: (f.get("description") ?? "").trim(), tagId,
        filename: f.get("filename") || storedFile || "manual", storedFile,
        createdAt: new Date().toISOString(),
      };
      db.receipts.push(receipt);
      store.save();
      return redirect(res, `/receipts/${receipt.id}`);
    }

    if (m === "GET" && p === "/export.csv") {
      // BOM so Excel reads the file as UTF-8
      return send(res, 200, "﻿" + receiptsToCsv(db), "text/csv; charset=utf-8", {
        "content-disposition": `attachment; filename="receipts-${todayISO()}.csv"`,
      });
    }
    if (m === "GET" && p === "/tags") return send(res, 200, tagsPage(db));
    if (m === "POST" && p === "/tags") {
      try { addTag(db, (await readForm(req)).get("name") ?? ""); } catch (e) { throw new HttpError(400, (e as Error).message); }
      store.save();
      return redirect(res, "/tags");
    }

    if (m === "GET" && p === "/bills") return send(res, 200, billsPage(db, todayISO()));
    if (m === "POST" && p === "/bills") {
      const f = await readForm(req);
      try { addBill(db, f.get("name") ?? "", Number(f.get("amount")), f.get("dueDate") ?? ""); } catch (e) { throw new HttpError(400, (e as Error).message); }
      store.save();
      return redirect(res, "/bills");
    }

    let mm: RegExpMatchArray | null;
    if (m === "POST" && (mm = p.match(/^\/bills\/([a-z0-9-]+)\/paid$/))) {
      try { markPaid(db, mm[1]); } catch (e) { throw new HttpError(404, (e as Error).message); }
      store.save();
      return redirect(res, "/bills");
    }
    if (m === "POST" && (mm = p.match(/^\/tags\/([a-z0-9-]+)\/(rename|delete)$/))) {
      if (mm[2] === "delete") deleteTag(db, mm[1]);
      else {
        try { renameTag(db, mm[1], (await readForm(req)).get("name") ?? ""); } catch (e) { throw new HttpError(400, (e as Error).message); }
      }
      store.save();
      return redirect(res, "/tags");
    }

    if (m === "GET" && (mm = p.match(/^\/receipts\/([a-z0-9-]+)$/))) {
      const r = db.receipts.find((x) => x.id === mm![1]);
      if (!r) throw new HttpError(404, "Receipt not found");
      return send(res, 200, receiptDetailPage(r, db.tags.find((t) => t.id === r.tagId)?.name ?? null));
    }

    if (m === "GET" && (mm = p.match(/^\/uploads\/([a-f0-9]{16}\.[a-z0-9]+)$/))) {
      const file = path.join(uploadsDir, mm[1]);
      if (!fs.existsSync(file)) throw new HttpError(404, "File not found");
      return send(res, 200, fs.readFileSync(file), MIME[path.extname(file)] ?? "application/octet-stream", {
        "content-disposition": "inline", "x-content-type-options": "nosniff",
      });
    }

    throw new HttpError(404, "Not found");
  }

  return http.createServer((req, res) => {
    route(req, res).catch((err) => {
      const status = err instanceof HttpError ? err.status : 500;
      if (status === 500) console.error(err);
      if (!res.headersSent) send(res, status, layout("Error", `<p>${esc(err.message)}</p><p><a href="/">Home</a></p>`));
    });
  });
}

export function createDefaultServer(dataDir = process.env.DATA_DIR ?? "data"): http.Server {
  return createServer({
    store: new Store(path.join(dataDir, "db.json")),
    extractor: new FakeExtractor(),
    uploadsDir: path.join(dataDir, "uploads"),
  });
}

if (import.meta.main) {
  createDefaultServer().listen(PORT, () => console.log(`Receipt scanner on http://localhost:${PORT}`));
}
