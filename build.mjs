// Taş Şifası — statik site derleyici (bağımlılıksız).
//   node build.mjs           → dist/ klasörünü üretir
//   node build.mjs --serve   → derler, http://localhost:4321 adresinde sunar ve değişiklikleri izler

import { readFileSync, writeFileSync, mkdirSync, rmSync, cpSync, existsSync, watch, statSync, createReadStream } from "node:fs";
import { createHash } from "node:crypto";
import { createServer } from "node:http";
import { spawnSync } from "node:child_process";
import { dirname, join, extname } from "node:path";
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

/** Atölyedeki renk süzgeci: taşın ana renginden bulunur, veride "renk" varsa o geçerlidir. */
function tone(hex, given) {
  if (given) return given;
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255), M = Math.max(r, g, b), m = Math.min(r, g, b), l = (M + m) / 2, d = M - m;
  const s = d / (1 - Math.abs(2 * l - 1) || 1), h = !d ? 0 : M === r ? (((g - b) / d) * 60 + 360) % 360 : M === g ? (b - r) / d * 60 + 120 : (r - g) / d * 60 + 240;
  if (l > .84 || (l > .74 && s < .3)) return "beyaz"; if (l < .17 || s < .1) return "siyah";
  if (h < 12 || h >= 345) return l > .6 ? "pembe" : "kirmizi"; if (h < 40) return l < .5 && s < .62 ? "kahve" : "turuncu"; if (h < 66) return l < .45 && s < .4 ? "kahve" : "sari";
  if (h < 172) return "yesil"; if (h < 245) return "mavi"; if (h < 292) return "mor"; return "pembe";
}

async function build() {
  const t0 = Date.now();
  // Şablonlar her derlemede taze yüklensin (izleme modunda önbelleği atlamak için sorgu ekleriz).
  const bust = `?t=${t0}`;
  const load = (p) => import(pathToFileURL(join(SRC, p)).href + bust);
  const [{ renderArt }, { homePage }, { collectionPage, productPage }, content, studio, store] = await Promise.all([
    load("lib/art.mjs"),
    load("templates/pages/home.mjs"),
    load("templates/pages/shop.mjs"),
    load("templates/pages/content.mjs"),
    load("templates/pages/studio.mjs"),
    load("templates/pages/store.mjs"),
  ]);

  const site = readJSON("site.json");
  const tax = readJSON("taxonomy.json");
  // Burç simgeleri telefonlarda emoji olarak çizilmesin: metin sunumu seçicisi (U+FE0E).
  for (const z of tax.zodiac) z.symbol += "︎";
  const stones = readJSON("stones.json");
  const extra = readJSON("atolye-taslari.json"); // yalnız atölyede olan boncuk taşları (rehberde ve ürünlerde yok)
  const calc = readJSON("calc.json"), cities = readJSON("cities.json");
  const products = readJSON("products.json").map((p, i) => ({ ...p, _order: i }));

  const by = (list) => Object.fromEntries(list.map((x) => [x.slug, x]));
  const ctx = {
    site, tax, stones, products,
    stoneBySlug: by(stones), productBySlug: by(products), catBySlug: by(tax.categories),
    chakraBySlug: by(tax.chakras), intentionBySlug: by(tax.intentions), zodiacBySlug: by(tax.zodiac),
  };

  // 3B sayfalara giden veri: boncuk olarak kullanılabilen taşlar ve hesap kuralları
  const { beads, _not, ...rules } = calc;
  ctx.calc = calc; ctx.cities = cities;
  const bead = (s, b) => ({ renk: tone(s.palette.base, b.renk), slug: s.slug, name: s.name, line: s.line, palette: s.palette, palettes: s.palettes, code: b.code, kind: b.kind, density: b.density, soft: b.soft, look: b.look });
  ctx.guideBeads = stones.filter((s) => beads[s.slug]).map((s) => bead(s, beads[s.slug]));
  ctx.beadStones = [...ctx.guideBeads, ...extra.map((s) => bead(s, s))];
  ctx.beadInfo = by([...stones, ...extra]);
  // Ana sayfa ve Taş Haritam yalnız rehberdeki taşları kullanır; atölyeye hepsi gider
  ctx.data3d = { stones: by(ctx.guideBeads), calc: rules, signs: Object.fromEntries(tax.zodiac.map((z) => [z.slug, z.name])) };

  // Veri tutarlılığı: bilinmeyen taş/kategori/çakra varsa derlemeyi durdur.
  const problems = [];
  for (const p of products) {
    if (!ctx.catBySlug[p.category]) problems.push(`${p.slug}: kategori yok → ${p.category}`);
    for (const s of p.stones || [p.stone]) if (!ctx.stoneBySlug[s]) problems.push(`${p.slug}: taş yok → ${s}`);
  }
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
  for (const f of ["css/site.css", "css/3d.css", "css/magaza.css", "css/panel.css", "js/fiyat.js", "js/maliyet.js", "js/odeme.js", "js/siparis.js", "js/panel.js", "js/panel/ortak.js", "js/panel/grafik.js", "js/panel/ozet.js", "js/panel/satis.js", "js/panel/stok.js", "js/panel/katalog.js", "js/site.js", "js/motion.js", "js/calc.js", "js/bicim.js", "js/atolye.js", "js/harita.js", "js/3d/stones.js", "js/3d/bicim-geo.js", "js/3d/bracelet.js", "js/3d/hero.js"]) hash.update(readFileSync(join(SRC, "assets", f)));
  ctx.version = hash.digest("hex").slice(0, 8);

  // İllüstrasyonlar
  for (const p of products) {
    write(`assets/art/${p.slug}.svg`, renderArt({ shape: p.art, stones: (p.stones || [p.stone]).map((s) => ctx.stoneBySlug[s]), seed: p.slug }));
  }
  for (const s of stones) {
    const shape = ["kolye", "bileklik"].includes(s.art) ? "tek" : s.art === "yuvarlanmis" ? "tek" : s.art;
    write(`assets/art/tas-${s.slug}.svg`, renderArt({ shape, stones: [s], seed: `tas-${s.slug}` }));
  }

  // Sayfalar
  const pages = [
    ["index.html", homePage(ctx), "/", "1.0"],
    ["koleksiyon/index.html", collectionPage(ctx), "/koleksiyon/", "0.9"],
    ["atolye/index.html", studio.studioPage(ctx), "/atolye/", "0.9"],
    ["tas-haritam/index.html", studio.chartPage(ctx), "/tas-haritam/", "0.9"],
    ["tas-rehberi/index.html", content.guidePage(ctx), "/tas-rehberi/", "0.8"],
    ["hakkimizda/index.html", content.aboutPage(ctx), "/hakkimizda/", "0.5"],
    ["iletisim/index.html", content.contactPage(ctx), "/iletisim/", "0.6"],
    ["bilgilendirme/index.html", content.infoPage(ctx), "/bilgilendirme/", "0.2"],
    ...products.map((p) => [`urun/${p.slug}/index.html`, productPage(ctx, p), `/urun/${p.slug}/`, "0.7"]),
  ];
  for (const [file, html] of pages) write(file, html);
  write("odeme/index.html", store.checkoutPage(ctx));
  write("siparis/index.html", store.orderPage(ctx));
  write("panel/index.html", store.adminPage(ctx));
  write("404.html", content.notFoundPage(ctx));

  // Sepet/liste için hafif ürün verisi (ileride e-ticaret API'si bunun yerini alacak)
  write("data/products.json", JSON.stringify(products.map((p) => ({ slug: p.slug, name: p.name, price: p.price ?? null, img: p.images?.[0] || `/assets/art/${p.slug}.svg`, url: `/urun/${p.slug}/`, stock: p.stock })), null, 0));

  const today = new Date().toISOString().slice(0, 10);
  write("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.map(([, , loc, pr]) => `  <url><loc>${site.url}${loc}</loc><lastmod>${today}</lastmod><priority>${pr}</priority></url>`).join("\n")}\n</urlset>\n`);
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
    "  X-Content-Type-Options: nosniff",
    "  Referrer-Policy: strict-origin-when-cross-origin",
    "  X-Frame-Options: SAMEORIGIN",
    "  Permissions-Policy: camera=(), microphone=(), geolocation=()", "",
  ].join("\n"));

  console.log(`✓ ${pages.length + 1} sayfa, ${products.length + stones.length} illüstrasyon — ${Date.now() - t0} ms`);
}

/* ---------- Geliştirme sunucusu ---------- */
const TYPES = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".woff2": "font/woff2", ".ico": "image/x-icon", ".xml": "application/xml", ".txt": "text/plain", ".webmanifest": "application/manifest+json" };

function serve(port = 4321) {
  createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
    let file = join(OUT, p);
    if (existsSync(file) && statSync(file).isDirectory()) file = join(file, "index.html");
    if (!file.startsWith(OUT) || !existsSync(file)) {
      res.writeHead(404, { "Content-Type": TYPES[".html"] });
      return createReadStream(join(OUT, "404.html")).pipe(res);
    }
    res.writeHead(200, { "Content-Type": TYPES[extname(file)] || "application/octet-stream", "Cache-Control": "no-store" });
    createReadStream(file).pipe(res);
  }).listen(port, () => console.log(`→ http://localhost:${port}`));

  // Şablonlar birbirini içe aktardığı için her değişiklikte derlemeyi taze bir süreçte çalıştırırız.
  let timer;
  watch(SRC, { recursive: true }, () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      const r = spawnSync(process.execPath, [fileURLToPath(import.meta.url)], { stdio: "inherit" });
      if (r.status !== 0) console.error("✗ derleme başarısız");
    }, 150);
  });
}

await build();
if (process.argv.includes("--serve")) serve(Number(process.env.PORT) || 4321);
