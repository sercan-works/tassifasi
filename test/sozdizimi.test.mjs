// Tarayıcıda ve Worker'da çalışan dosyalar burada içe aktarılmıyor; en azından derlenebildikleri denenir.
import test from "node:test"; import assert from "node:assert/strict"; import { promisify } from "node:util"; import { execFile } from "node:child_process"; import { readdirSync } from "node:fs";
const calistir = promisify(execFile), kok = new URL("..", import.meta.url).pathname;
const dosyalar = ["src/assets/js", "src/assets/js/3d", "src/assets/js/panel", "src/lib", "src/templates", "src/templates/pages", "worker"].flatMap((d) => readdirSync(kok + d).filter((f) => /\.m?js$/.test(f)).map((f) => `${d}/${f}`));
test("bütün JS dosyalarının sözdizimi geçerli", async () => {
  assert.ok(dosyalar.includes("src/assets/js/panel.js") && dosyalar.includes("worker/index.js"));
  const hatalar = (await Promise.all(dosyalar.map((f) => calistir(process.execPath, ["--check", kok + f]).then(() => null, (e) => `${f}: ${e.stderr.split("\n").slice(0, 5).join("\n")}`)))).filter(Boolean);
  assert.equal(hatalar.length, 0, hatalar.join("\n\n"));
});
