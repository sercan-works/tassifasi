// Taş Şifası — yayın: siteyi derler ve dist/ içeriğini GitHub'daki gh-pages dalına gönderir.
// GitHub Pages bu daldan yayın yapar; alan adı dist/CNAME dosyasından okunur.
//   npm run deploy

import { execSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = dirname(fileURLToPath(import.meta.url));
const run = (cmd, cwd = ROOT) => execSync(cmd, { cwd, stdio: "pipe", encoding: "utf8" }).trim();

const remote = run("git remote get-url origin");
const sha = run("git rev-parse --short HEAD");
const dirty = run("git status --porcelain");
if (dirty) console.warn("! Kaydedilmemiş değişiklikler var; yine de yerel hâli yayınlanıyor.");

execSync("node build.mjs", { cwd: ROOT, stdio: "inherit" });

const dist = join(ROOT, "dist");
run("git init -q -b gh-pages", dist);
run("git add -A", dist);
run(`git -c user.name="$(git -C .. config user.name)" -c user.email="$(git -C .. config user.email)" commit -q -m "Yayın ${sha}${dirty ? " (+yerel)" : ""}"`, dist);
execSync(`git push -q -f ${JSON.stringify(remote)} gh-pages`, { cwd: dist, stdio: "inherit" });
console.log(`✓ Yayınlandı (${sha}) → https://tassifasi.com — GitHub Pages 1 dakika içinde günceller.`);
