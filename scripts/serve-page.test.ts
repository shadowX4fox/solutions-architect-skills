// sa-alia's page server (plugins/sa-alia/scripts/serve-page.js), tested here: the plugin's own tests run inside the mod
// engine, which opens no port.
import { afterAll, beforeAll, expect, test } from "bun:test";
import { mkdtempSync, rmSync, writeFileSync } from "fs";
import { tmpdir } from "os";
import { join } from "path";
const { serve, withButton, opener, portOf } = require("../plugins/sa-alia/scripts/serve-page.js");

let dir = "", file = "", s: any; const launched: string[] = [];
beforeAll(() => { dir = mkdtempSync(join(tmpdir(), "serve page ")); file = join(dir, "center.html"); writeFileSync(file, "<html><body>one</body></html>"); writeFileSync(join(dir, "other.html"), "secret"); s = serve(file, { lang: "es", launch: (f: string) => { launched.push(f); return true; } }); });
afterAll(() => { s.server.stop(true); rmSync(dir, { recursive: true, force: true }); });

test("the page with its button, read again on every load, the file untouched", async () => {
  const first = await (await fetch(s.url)).text(); expect(first).toContain("one"); expect(first).toContain("Abrir aparte");
  writeFileSync(file, "<html><body>two</body></html>");
  const r = await fetch(s.url); expect(await r.text()).toContain("two"); expect(r.headers.get("cache-control")).toBe("no-store");
  expect(await Bun.file(file).text()).toBe("<html><body>two</body></html>");
});
test("only this computer, this path, this name, this file", async () => {
  expect(s.url).toMatch(/^http:\/\/127\.0\.0\.1:\d+\/[0-9a-f]{32}\/$/);
  const at = new URL(s.url).origin;
  for (const u of [at + "/", at + "/center.html", s.url + "other.html", s.url + "../other.html"]) expect((await fetch(u)).status).toBe(404);
  expect((await fetch(s.url, { headers: { host: "evil.example" } })).status).toBe(404);
});
test("the file opens apart on the button's own request alone", async () => {
  expect((await fetch(s.url + "open", { method: "POST" })).status).toBe(404); expect((await fetch(s.url + "open")).status).toBe(404); expect(launched).toEqual([]);
  expect((await fetch(s.url + "open", { method: "POST", headers: { "x-alia": "1" } })).status).toBe(204); expect(launched).toEqual([file]);
});
test("the same file takes the same port; taken, any other", () => {
  expect(portOf(file)).toBe(portOf(file)); const two = serve(file); expect(two.server.port).not.toBe(s.server.port); two.server.stop(true);
});
test("a page that closes no body keeps its text; a `</body>` inside a script is not the place", () => {
  expect(withButton("<p>x", "en").startsWith("<p>x")).toBe(true);
  const h = withButton("<body><script>var a='</body>'</script>z</body>", "en"); expect(h.startsWith("<body><script>var a='</body>'</script>z<script>")).toBe(true);
});
test("the opener of each system", () => expect([opener("/a b", "linux"), opener("/a b", "darwin"), opener("C:\\a b", "win32")]).toEqual([["xdg-open", "/a b"], ["open", "/a b"], ["cmd", "/c", "start", "", "C:\\a b"]]));
