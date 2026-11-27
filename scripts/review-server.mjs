// Local-only preview of the Pages paths. Optionally mount a baseline checkout for QA.
import http from "node:http";
import { readFile, stat, realpath } from "node:fs/promises";
import path from "node:path";
import { gzipSync } from "node:zlib";

const [siteArg = ".", baselineArg, portArg = "8174"] = process.argv.slice(2);
const site = await realpath(siteArg);
const baseline =
  baselineArg && baselineArg !== "-" ? await realpath(baselineArg) : null;
const mime = {
  html: "text/html",
  css: "text/css",
  js: "application/javascript",
  json: "application/json",
  png: "image/png",
  webp: "image/webp",
  svg: "image/svg+xml",
  woff2: "font/woff2",
  ico: "image/x-icon",
};
const cache = new Map();
const publicPaths =
  /^(?:index\.html|p[1345]\/index\.html|(?:assets|data\/library|proof-court)\/.+)$/;
const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, "http://localhost");
    const isBaseline = url.pathname.startsWith(
      "/baseline/Rock-Paper-Scissors/",
    );
    const prefix = isBaseline
      ? "/baseline/Rock-Paper-Scissors/"
      : "/Rock-Paper-Scissors/";
    if (!url.pathname.startsWith(prefix) || (isBaseline && !baseline))
      throw Error();
    let relative = decodeURIComponent(url.pathname.slice(prefix.length));
    if (!relative || relative.endsWith("/")) relative += "index.html";
    if (relative.split("/").some((p) => p.startsWith("."))) throw Error();
    if (
      !publicPaths.test(relative) &&
      !(!isBaseline && (relative.startsWith("data/practice-v1/") || /^data\/step-3\/p[1345]\/\w+\/(?:questions\/q\d+\.png|mark_scheme\/q\d+\.png|\w+-(?:q|ms)\.webp)$/.test(relative)))
    )
      throw Error();
    const root = isBaseline ? baseline : site;
    const file = await realpath(path.join(root, relative));
    if (!file.startsWith(root + path.sep)) throw Error();
    const ext = path.extname(file).slice(1);
    const gz =
      /^(html|json|js|css|svg)$/.test(ext) &&
      (req.headers["accept-encoding"] || "").includes("gzip");
    const mtime = (await stat(file)).mtimeMs;
    const cacheKey = file + ":" + gz;
    let hit = cache.get(cacheKey);
    if (hit?.mtime !== mtime) {
      const bytes = await readFile(file);
      hit = { mtime, body: gz ? gzipSync(bytes, { level: 6 }) : bytes };
      if (gz) cache.set(cacheKey, hit);
    }
    res.writeHead(200, {
      "Content-Type": mime[ext] || "application/octet-stream",
      "Content-Length": hit.body.length,
      "Cache-Control": "max-age=600",
      Vary: "Accept-Encoding",
      ...(gz ? { "Content-Encoding": "gzip" } : {}),
    });
    res.end(hit.body);
  } catch {
    res.writeHead(404);
    res.end();
  }
});
server.listen(Number(portArg), "127.0.0.1", () =>
  console.log(
    "http://127.0.0.1:" + server.address().port + "/Rock-Paper-Scissors/",
  ),
);
