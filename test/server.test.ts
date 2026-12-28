import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "../src/server.ts";

test("server answers /health", async () => {
  const server = createServer();
  await new Promise<void>((r) => server.listen(0, r));
  const { port } = server.address() as { port: number };
  const res = await fetch(`http://127.0.0.1:${port}/health`);
  assert.deepEqual(await res.json(), { ok: true });
  server.close();
});
