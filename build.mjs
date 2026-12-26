// Taş Şifası — statik dosya derleyici (bağımlılıksız).
//   node build.mjs           → dist/ klasörünü üretir
//   node build.mjs --watch   → derler ve src/ değiştikçe yeniden derler (npm run dev bunu Worker ile birlikte açar)

import { readFileSync, writeFileSync, mkdirSync, rmSync, cpSync, watch } from "node:fs";
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = dirname(fileURLToPath(import.meta.url));
const SRC = join(ROOT, "src");
const OUT = join(ROOT, "dist");

const readJSON = (p) => JSON.parse(readFileSync(join(SRC, "data", p), "utf8"));
const write = (rel, content) => {
  const file = join(OUT, rel);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, String(content));
};

async function build() {
  const t0 = Date.now();
  // Şablonlar her derlemede taze yüklensin (izleme modunda önbelleği atlamak için sorgu ekleriz).
  const bust = `?t=${t0}`;
  const load = (p) => import(pathToFileURL(join(SRC, p)).href + bust);
  const [{ renderArt }, { kurCtx, CIZIMLER, GUVENLIK }, content, studio, store] = await Promise.all([
    load("lib/art.mjs"),
    load("lib/ctx.mjs"),
    load("templates/pages/content.mjs"),
    load("templates/pages/studio.mjs"),
    load("templates/pages/store.mjs"),
  ]);

  const site = readJSON("site.json"), tax = readJSON("taxonomy.json"), stones = readJSON("stones.json"), calc = readJSON("calc.json");
  const extra = readJSON("atolye-taslari.json"); // yalnız atölyede olan boncuk taşları (rehberde sayfası yok)
  const ctx = kurCtx({ site, tax, stones, extra, calc, cities: readJSON("cities.json") });

  // Veri tutarlılığı: bilinmeyen taş/kategori/çakra varsa derlemeyi durdur.
  const problems = [];
  for (const c of tax.categories) if (!CIZIMLER[c.art] || !c.cover?.stones.every((s) => ctx.beadInfo[s])) problems.push(`${c.slug}: kapak çizimi ya da taşı yok`);
  for (const s of stones) {
    for (const c of s.chakras) if (!ctx.chakraBySlug[c]) problems.push(`${s.slug}: çakra yok → ${c}`);
    for (const z of s.zodiac) if (!ctx.zodiacBySlug[z]) problems.push(`${s.slug}: burç yok → ${z}`);
    for (const n of s.intentions) if (!ctx.intentionBySlug[n]) problems.push(`${s.slug}: niyet yok → ${n}`);
  }
  const used = [calc.zodiac, calc.numbers, calc.chakras].flatMap((o) => Object.values(o).flatMap((x) => x.stones)).concat(calc.weekdays.flatMap((w) => w.stones), calc.months.map((m) => m.stone), ...Object.values(calc.intentions));
  for (const s of new Set(used)) if (!calc.beads[s] || !ctx.stoneBySlug[s]) problems.push(`calc.json: boncuk olarak tanımsız taş → ${s}`);
  for (const s of extra) {
    if (ctx.stoneBySlug[s.slug]) problems.push(`atolye-taslari.json: ${s.slug} rehberde zaten var`);
    for (const c of s.chakras) if (!ctx.chakraBySlug[c]) problems.push(`${s.slug}: çakra yok → ${c}`);
    if (!/^[a-z0-9]{2}$/.test(s.code)) problems.push(`${s.slug}: boncuk kodu iki küçük harf/rakam olmalı`);
  }
  if (new Set(ctx.beadStones.map((b) => b.code)).size !== ctx.beadStones.length) problems.push("Boncuk kodları benzersiz olmalı (calc.json, atolye-taslari.json)");
  if (problems.length) throw new Error("Veri hatası:\n  " + problems.join("\n  "));

  rmSync(OUT, { recursive: true, force: true });
  mkdirSync(OUT, { recursive: true });
  cpSync(join(SRC, "assets"), join(OUT, "assets"), { recursive: true });

  const hash = createHash("sha1");
  for (const f of ["css/site.css", "css/3d.css", "css/magaza.css", "css/panel.css", "js/fiyat.js", "js/maliyet.js", "js/odeme.js", "js/siparis.js", "js/panel.js", "js/panel/ortak.js", "js/panel/grafik.js", "js/panel/ozet.js", "js/panel/satis.js", "js/panel/stok.js", "js/panel/katalog.js", "js/panel/urun.js", "js/site.js", "js/motion.js", "js/calc.js", "js/bicim.js", "js/atolye.js", "js/harita.js", "js/3d/stones.js", "js/3d/bicim-geo.js", "js/3d/bracelet.js", "js/3d/hero.js"]) hash.update(readFileSync(join(SRC, "assets", f)));
  ctx.version = hash.digest("hex").slice(0, 8);

  // Taş çizimleri (ürünlerinki Worker'da, /cizim/)
  for (const s of [...stones, ...extra]) {
    const shape = !s.art || ["kolye", "bileklik", "yuvarlanmis"].includes(s.art) ? "tek" : s.art;
    write(`assets/art/tas-${s.slug}.svg`, renderArt({ shape, stones: [s], seed: `tas-${s.slug}` }));
  }

  // Ürün gösteren sayfalar (/, /koleksiyon/, /urun/*, /tas-rehberi/), site haritası ve ürün verisi burada değil:
  // ürünler panelden yönetildiği için onları Worker aynı şablonlarla üretir (worker/sayfa.js).
  const pages = {
    "atolye/index.html": studio.studioPage(ctx), "tas-haritam/index.html": studio.chartPage(ctx),
    "hakkimizda/index.html": content.aboutPage(ctx), "iletisim/index.html": content.contactPage(ctx), "bilgilendirme/index.html": content.infoPage(ctx),
    "odeme/index.html": store.checkoutPage(ctx), "siparis/index.html": store.orderPage(ctx), "panel/index.html": store.adminPage(ctx), "404.html": content.notFoundPage(ctx),
  };
  for (const [file, html] of Object.entries(pages)) write(file, html);
  write("data/surum.json", JSON.stringify({ surum: ctx.version })); // Worker'ın ürettiği sayfalar aynı sürüm ekini kullansın

  write("robots.txt", `User-agent: *\nAllow: /\nDisallow: /panel/\nDisallow: /odeme/\nDisallow: /siparis/\n\nSitemap: ${site.url}/sitemap.xml\n`);
  write("site.webmanifest", JSON.stringify({
    name: site.name, short_name: site.name, lang: "tr", start_url: "/", display: "standalone",
    background_color: "#F7F3EA", theme_color: "#F7F3EA",
    icons: [{ src: "/assets/img/brand/icon-192.png", sizes: "192x192", type: "image/png" }, { src: "/assets/img/brand/icon-512.png", sizes: "512x512", type: "image/png" }],
  }, null, 2));
  cpSync(join(SRC, "assets/img/brand/favicon.ico"), join(OUT, "favicon.ico"));
  // Modüller birbirini sürümsüz adresle çağırır; adres değişmediği için her seferinde tazelik sorulsun
  // Cloudflare Workers statik dosya başlıkları
  write("_headers", [
    "/assets/fonts/*", "  Cache-Control: public, max-age=31536000, immutable", "",
    "/assets/vendor/*", "  Cache-Control: public, max-age=31536000, immutable", "",
    "/assets/js/*", "  Cache-Control: public, max-age=0, must-revalidate", "",
    "/assets/img/*", "  Cache-Control: public, max-age=604800", "",
    "/*",
    ...Object.entries(GUVENLIK).map(([k, v]) => `  ${k}: ${v}`), "",
  ].join("\n"));

  console.log(`✓ ${Object.keys(pages).length} sayfa, ${stones.length + extra.length} taş çizimi — ${Date.now() - t0} ms`);
}

/* İzleme: şablonlar birbirini içe aktardığı için her değişiklikte derleme taze bir süreçte çalışır. */
function izle() {
  let timer;
  watch(SRC, { recursive: true }, () => {
    clearTimeout(timer);
    timer = setTimeout(() => { if (spawnSync(process.execPath, [fileURLToPath(import.meta.url)], { stdio: "inherit" }).status !== 0) console.error("✗ derleme başarısız"); }, 150);
  });
}

await build();
if (process.argv.includes("--watch")) izle();
