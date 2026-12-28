import http from "node:http";

export const PORT = Number(process.env.PORT ?? 3000);

export function createServer(): http.Server {
  return http.createServer((req, res) => {
    if (req.url === "/health") {
      res.writeHead(200, { "content-type": "application/json" });
      res.end(JSON.stringify({ ok: true }));
      return;
    }
    res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
    res.end("<h1>Receipt scanner</h1>");
  });
}

if (import.meta.main) {
  createServer().listen(PORT, () => console.log(`Receipt scanner on http://localhost:${PORT}`));
}
