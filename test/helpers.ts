import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import type http from "node:http";
import { createServer } from "../src/server.ts";
import { Store } from "../src/storage.ts";
import { FakeExtractor } from "../src/extractor.ts";

export async function startApp() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "rs-app-"));
  const store = new Store(path.join(dir, "db.json"));
  const server: http.Server = createServer({ store, extractor: new FakeExtractor(), uploadsDir: path.join(dir, "uploads") });
  await new Promise<void>((r) => server.listen(0, r));
  const { port } = server.address() as { port: number };
  return { store, base: `http://127.0.0.1:${port}`, close: () => { server.close(); server.closeAllConnections(); } };
}

export function form(data: Record<string, string>) {
  return { method: "POST", redirect: "manual" as const, headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams(data).toString() };
}
