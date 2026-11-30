#!/usr/bin/env node
// 本地预览：零依赖，`node scripts/serve.mjs dist` 起在 PORT（缺省 8080）。
// 收到 /band-design/x 和 /x 发同一个文件。查找顺序为 x、x.html、x/index.html。/assets/ 下的文件名带内容哈希，
// 永久缓存，其余 no-cache；无扩展名找不到回 404.html，带扩展名找不到回纯文本 404。
// 最后一段正好是 `index`（不带扩展名，如 /components/index）不按 x.html 回退：那样会把目录页
// components/index.html 当成它发 200，页面里再画「没有这一页」，成了软 404；直接按找不到处理。
import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, join, normalize, resolve, sep } from "node:path";

const root = resolve(process.argv[2] ?? "dist");
const port = Number(process.env.PORT ?? 8080);
const PREFIX = "/band-design";

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".md": "text/markdown; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".map": "application/json; charset=utf-8",
};

/** 请求路径 → 站内路径（去掉 /band-design 前缀）；`null` 表示要 301 到带斜杠的根。 */
export function sitePath(pathname) {
  if (pathname === PREFIX) return null;
  if (pathname.startsWith(`${PREFIX}/`)) return pathname.slice(PREFIX.length);
  return pathname;
}

/** 站内路径 → 盘上候选文件；越出根目录或解码失败返回空数组。 */
export function candidates(rootDir, p) {
  let decoded;
  try {
    decoded = decodeURIComponent(p);
  } catch {
    return [];
  }
  if (decoded.includes("\0")) return [];
  if (/(^|\/)index$/.test(decoded)) return [];
  const base = normalize(join(rootDir, decoded));
  if (base !== rootDir && !base.startsWith(rootDir + sep)) return [];
  return [base, `${base}.html`, join(base, "index.html")];
}

async function firstFile(files) {
  for (const f of files) {
    const s = await stat(f).catch(() => null);
    if (s?.isFile()) return { file: f, size: s.size };
  }
  return null;
}

function send(res, rootDir, hit, status, head) {
  const immutable = /[/\\]assets[/\\]/.test(hit.file.slice(rootDir.length));
  res.writeHead(status, {
    "content-type": TYPES[extname(hit.file)] ?? "application/octet-stream",
    "content-length": String(hit.size),
    "cache-control": immutable ? "public, max-age=31536000, immutable" : "no-cache",
    "x-content-type-options": "nosniff",
  });
  if (head) res.end();
  else createReadStream(hit.file).pipe(res);
}

export function handler(rootDirIn = root) {
  const rootDir = resolve(rootDirIn);
  return async (req, res) => {
    const head = req.method === "HEAD";
    if (req.method !== "GET" && !head) {
      res.writeHead(405, { allow: "GET, HEAD" }).end();
      return;
    }
    const url = new URL(req.url ?? "/", "http://x");
    if (url.pathname === "/healthz") {
      res.writeHead(200, { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" });
      res.end(head ? undefined : "ok");
      return;
    }
    const p = sitePath(url.pathname);
    if (p === null) {
      res.writeHead(301, { location: `${PREFIX}/${url.search}` }).end();
      return;
    }
    const hit = await firstFile(candidates(rootDir, p));
    if (hit) return send(res, rootDir, hit, 200, head);
    if (!extname(p)) {
      const notFound = await firstFile([join(rootDir, "404.html")]);
      if (notFound) return send(res, rootDir, notFound, 404, head);
    }
    res.writeHead(404, { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" });
    res.end(head ? undefined : "Not Found");
  };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  createServer(handler()).listen(port, () => {
    console.log(`[band-design] serving ${root} on :${port}`);
  });
}
