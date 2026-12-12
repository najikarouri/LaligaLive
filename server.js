// Node 18+ | FD_KEY=مفتاحك node server.js
const http = require("http"), fs = require("fs"), path = require("path");
const KEY = process.env.FD_KEY, API = "https://api.football-data.org/v4/competitions/PD";
const cache = {};
const day = n => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
const routes = {
  "/api/matches": () => `/matches?dateFrom=${day(-2)}&dateTo=${day(8)}`,
  "/api/results": () => "/matches?status=FINISHED",
  "/api/standings": () => "/standings"
};
http.createServer(async (req, res) => {
  const send = (code, type, body) => { res.writeHead(code, {"Content-Type": type + "; charset=utf-8"}); res.end(body); };
  const route = routes[req.url];
  if (!route) {
    if (req.url !== "/") return send(404, "text/plain", "Not found");
    return send(200, "text/html", fs.readFileSync(path.join(__dirname, "index.html")));
  }
  try {
    let c = cache[req.url];
    if (!c || Date.now() - c.at > 60000) {   // كاش دقيقة بسبب حد الطلبات
      const r = await fetch(API + route(), {headers: {"X-Auth-Token": KEY}});
      if (!r.ok) throw new Error("API " + r.status);
      c = cache[req.url] = {at: Date.now(), body: await r.text()};
    }
    send(200, "application/json", c.body);
  } catch (e) {
    console.error(e.message);
    send(502, "application/json", JSON.stringify({error: e.message}));
  }
}).listen(3000, () => console.log("http://localhost:3000" + (KEY ? "" : "  (FD_KEY ناقص)")));
