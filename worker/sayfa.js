// Ürün gösteren sayfalar. Ürünler panelden değiştiği için derlemede değil, istek anında src/templates ile üretilir.
import site from "../src/data/site.json" with { type: "json" };
import tax from "../src/data/taxonomy.json" with { type: "json" };
import stones from "../src/data/stones.json" with { type: "json" };
import extra from "../src/data/atolye-taslari.json" with { type: "json" };
import calc from "../src/data/calc.json" with { type: "json" };
import { kurCtx, urunlerle, CIZIMLER, GUVENLIK } from "../src/lib/ctx.mjs";
import { renderArt } from "../src/lib/art.mjs";
import { esc } from "../src/lib/html.mjs";
import { artUrl } from "../src/templates/parts.mjs";
import { kategoriListesi } from "../src/templates/layout.mjs";
import { homePage } from "../src/templates/pages/home.mjs";
import { collectionPage, productPage } from "../src/templates/pages/shop.mjs";
import { guidePage } from "../src/templates/pages/content.mjs";

const yanit = (govde, tur, onbellek = "public, max-age=0, must-revalidate", ek = {}) => new Response(govde, { ...ek, headers: { "Content-Type": tur, "Cache-Control": onbellek, ...GUVENLIK } });
const HTML = "text/html; charset=utf-8", HAFTA = "public, max-age=604800", KALICI = "public, max-age=31536000, s-maxage=86400, immutable"; // s-maxage: silinen fotoğraf Cloudflare önbelleğinde en çok bir gün kalır

/* Dosyaların sürüm eki derlemede hesaplanır; Worker örneği başına bir kez okunur. */
let taban;
async function ortam(req, env) {
  if (!taban) { const r = await env.ASSETS.fetch(new Request(new URL("/data/surum.json", req.url))), { surum } = r.ok ? await r.json() : { surum: "0" }; taban = kurCtx({ site, tax, stones, extra, calc }, surum); }
  return taban;
}

/* Sitede görünen ürünü olan kategoriler */
const KATEGORILER = "SELECT slug, name, line, art FROM categories c WHERE EXISTS (SELECT 1 FROM products p WHERE p.category = c.slug AND p.hidden = 0 AND p.deleted_at IS NULL) ORDER BY sort, slug";

/** Sitede görünen ürünler ve kategoriler, şablonların beklediği biçimde: [ürünler, kategoriler] */
async function katalog(db, c) {
  const [{ results }, k] = await db.batch([db.prepare("SELECT p.slug, p.name, p.category, p.stones, p.art, p.size, p.badge, p.note, p.featured, p.photos, p.kurus, p.updated_at, s.qty FROM products p JOIN categories k ON k.slug = p.category LEFT JOIN stock s ON s.key = 'urun:' || p.slug WHERE p.hidden = 0 AND p.deleted_at IS NULL ORDER BY p.sort, p.slug"), db.prepare(KATEGORILER)]);
  return [results.map((r, i) => { const foto = JSON.parse(r.photos); return { slug: r.slug, name: r.name, category: r.category, stones: JSON.parse(r.stones), art: r.art, size: r.size, badge: r.badge, note: r.note, featured: !!r.featured, price: r.kurus ? r.kurus / 100 : null, qty: r.qty, images: foto.map((f) => `/foto/b/${f}.jpg`), thumbs: foto.map((f) => `/foto/k/${f}.jpg`), updated: r.updated_at, _order: i }; })
    .filter((p) => p.stones.length && p.stones.every((s) => c.beadInfo[s])), k.results]; // veri dosyasından kalkan taş sayfayı bozmasın
}

const SABIT = [["/", "1.0"], ["/koleksiyon/", "0.9"], ["/atolye/", "0.9"], ["/tas-haritam/", "0.9"], ["/tas-rehberi/", "0.8"], ["/hakkimizda/", "0.5"], ["/iletisim/", "0.6"], ["/bilgilendirme/", "0.2"]];
const siteHaritasi = (l) => `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${[...SABIT.map(([y, o]) => [y, o]), ...l.map((p) => [`/urun/${p.slug}/`, "0.7", p.updated])].map(([y, o, t]) => `  <url><loc>${esc(site.url + y)}</loc>${t ? `<lastmod>${new Date(t).toISOString().slice(0, 10)}</lastmod>` : ""}<priority>${o}</priority></url>`).join("\n")}\n</urlset>\n`;

/** /cizim/<çizim>/<taş+taş>/<ürün>.svg — fotoğrafı olmayan ürünün çizimi; adres her şeyi söyler, veritabanına bakılmaz. */
async function cizim(yol, req, env) {
  const m = yol.match(/^\/cizim\/([a-z]+)\/([a-z0-9+-]{2,300})\/([a-z0-9-]{1,80})\.svg$/), c = await ortam(req, env), l = m?.[2].split("+");
  if (!m || !Object.hasOwn(CIZIMLER, m[1]) || l.length > 10 || !l.every((s) => Object.hasOwn(c.beadInfo, s))) return null;
  return yanit(renderArt({ shape: m[1], stones: l.map((s) => c.beadInfo[s]), seed: m[3] }), "image/svg+xml", HAFTA);
}

async function foto(yol, req, env, ctx) {
  const m = yol.match(/^\/foto\/([bk]\/[0-9a-f]{24}\.jpg)$/); if (!m) return null;
  const depo = globalThis.caches?.default, anahtar = new Request(new URL(yol, req.url)), hazir = await depo?.match(anahtar); if (hazir) return hazir;
  const o = await env.FOTO.get(m[1]); if (!o) return null;
  const r = yanit(o.body, "image/jpeg", KALICI); if (depo) ctx.waitUntil(depo.put(anahtar, r.clone())); return r;
}

/* Kalan sayfalar dosyadan gelir; yalnız alt menülerindeki kategoriler burada yazılır */
const STATIK = new Set(["/tas-haritam/", "/hakkimizda/", "/iletisim/", "/bilgilendirme/", "/odeme/", "/siparis/"]);
async function statik(req, env) {
  const kategoriler = async () => { try { return (await env.DB.prepare(KATEGORILER).all()).results; } catch (e) { console.error(JSON.stringify({ olay: "alt-menu", hata: String(e) })); return []; } };
  // Koşullu istek iletilmez: dosya aynı kalsa da kategoriler değişmiş olabilir
  const [r, l] = await Promise.all([env.ASSETS.fetch(new Request(req.url)), kategoriler()]);
  return r.ok ? yanit((await r.text()).replace(/<ul data-kategoriler>.*?<\/ul>/s, () => String(kategoriListesi(l))), HTML) : r;
}

async function uret(yol, req, env, ctx) {
  if (yol.startsWith("/foto/")) return foto(yol, req, env, ctx);
  if (yol.startsWith("/cizim/")) return cizim(yol, req, env);
  if (STATIK.has(yol)) return statik(req, env);
  const c = await ortam(req, env), sayfa = { "/": homePage, "/tas-rehberi/": guidePage, "/koleksiyon/": collectionPage }[yol];
  let l, k; try { [l, k] = await katalog(env.DB, c); } catch (e) {
    // Veritabanına ulaşılamazsa ana sayfa ve rehber ürünsüz de işe yarar
    console.error(JSON.stringify({ yol, hata: String(e?.stack || e) }));
    if (yol === "/" || yol === "/tas-rehberi/") l = k = []; else return yanit("Koleksiyon şu an açılamıyor. Birkaç dakika sonra yeniden deneyin.", "text/plain; charset=utf-8", "no-store", { status: 503 });
  }
  const v = urunlerle(c, l, k);
  if (sayfa) return yanit(String(sayfa(v)), HTML);
  if (yol === "/sitemap.xml") return yanit(siteHaritasi(l), "application/xml; charset=utf-8");
  if (yol === "/data/products.json") return yanit(JSON.stringify(l.map((p) => ({ slug: p.slug, name: p.name, price: p.price, img: artUrl(p), url: `/urun/${p.slug}/` }))), "application/json; charset=utf-8");
  const p = v.productBySlug[yol.match(/^\/urun\/([a-z0-9-]+)\/$/)?.[1]]; return p ? yanit(String(productPage(v, p)), HTML) : null;
}

const YOLLAR = /^\/(?:$|koleksiyon(?:\/|$)|tas-rehberi(?:\/|$)|urun\/|foto\/|cizim\/|data\/products\.json$|sitemap\.xml$)/;
/** Worker'ın ürettiği sayfa; bu yollardan değilse ya da sayfa yoksa null (statik dosya ya da 404 sayfası sunulur). */
export async function sayfaYaniti(req, env, ctx) {
  const url = new URL(req.url), yol = url.pathname; if (!(YOLLAR.test(yol) || STATIK.has(yol)) || !["GET", "HEAD"].includes(req.method)) return null;
  if (/^\/(?:koleksiyon|tas-rehberi|urun\/[a-z0-9-]+)$/.test(yol)) return Response.redirect(`${url.origin}${yol}/${url.search}`, 301);
  const r = await uret(yol, req, env, ctx); return r && req.method === "HEAD" ? new Response(null, r) : r;
}
