import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";
import { candidates, handler, sitePath } from "./serve.mjs";

describe("sitePath", () => {
  it("带不带 /band-design 前缀落到同一个站内路径", () => {
    assert.equal(sitePath("/band-design/components/button"), "/components/button");
    assert.equal(sitePath("/components/button"), "/components/button");
    assert.equal(sitePath("/band-design/"), "/");
    assert.equal(sitePath("/band-design"), null);
    assert.equal(sitePath("/band-designer"), "/band-designer");
  });
});

describe("candidates", () => {
  it("越出根目录或解码失败给空", () => {
    assert.deepEqual(candidates("/srv/dist", "/../etc/passwd"), []);
    assert.deepEqual(candidates("/srv/dist", "/%E0%A4%A"), []);
    assert.deepEqual(candidates("/srv/dist", "/a%00b"), []);
    assert.equal(candidates("/srv/dist", "/x").length, 3);
  });

  it("最后一段是 index（不带扩展名）不回退：/components/index 不发目录页，按找不到处理", () => {
    assert.deepEqual(candidates("/srv/dist", "/components/index"), []);
    assert.deepEqual(candidates("/srv/dist", "/index"), []);
    assert.equal(candidates("/srv/dist", "/components/index.html").length, 3);
    assert.equal(candidates("/srv/dist", "/indexes").length, 3);
  });
});

describe("handler", () => {
  it("发文件、.html 回退、404 页、/healthz、assets 永久缓存", async () => {
    const root = mkdtempSync(join(tmpdir(), "serve-"));
    mkdirSync(join(root, "assets"));
    writeFileSync(join(root, "index.html"), "home");
    writeFileSync(join(root, "a.html"), "A");
    writeFileSync(join(root, "404.html"), "nf");
    writeFileSync(join(root, "assets", "x-1.js"), "js");
    mkdirSync(join(root, "c"));
    writeFileSync(join(root, "c", "index.html"), "C");
    const server = createServer(handler(root)).listen(0);
    const port = server.address().port;
    const get = async (p) => {
      const r = await fetch(`http://127.0.0.1:${port}${p}`, { redirect: "manual" });
      return { status: r.status, body: await r.text(), cache: r.headers.get("cache-control"), loc: r.headers.get("location") };
    };
    try {
      assert.deepEqual(await get("/healthz").then((r) => [r.status, r.body]), [200, "ok"]);
      assert.deepEqual(await get("/band-design/").then((r) => [r.status, r.body]), [200, "home"]);
      assert.deepEqual(await get("/band-design/a").then((r) => [r.status, r.body]), [200, "A"]);
      assert.deepEqual(await get("/a").then((r) => [r.status, r.body]), [200, "A"]);
      assert.deepEqual(await get("/band-design").then((r) => [r.status, r.loc]), [301, "/band-design/"]);
      assert.deepEqual(await get("/band-design/nope").then((r) => [r.status, r.body]), [404, "nf"]);
      assert.equal((await get("/band-design/nope.js")).status, 404);
      assert.deepEqual(await get("/band-design/c").then((r) => [r.status, r.body]), [200, "C"]);
      assert.deepEqual(await get("/band-design/c/index").then((r) => [r.status, r.body]), [404, "nf"]);
      assert.deepEqual(await get("/band-design/c/index.html").then((r) => [r.status, r.body]), [200, "C"]);
      const js = await get("/band-design/assets/x-1.js");
      assert.equal(js.cache, "public, max-age=31536000, immutable");
      assert.equal((await get("/band-design/a")).cache, "no-cache");
    } finally {
      server.close();
    }
  });
});
