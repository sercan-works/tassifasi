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

/** Sitede görünen ürünler, şablonların beklediği biçimde. */
async function urunler(db, c) {
  const { results } = await db.prepare("SELECT p.slug, p.name, p.category, p.stones, p.art, p.size, p.badge, p.note, p.featured, p.photos, p.kurus, p.updated_at, s.qty FROM products p LEFT JOIN stock s ON s.key = 'urun:' || p.slug WHERE p.hidden = 0 AND p.deleted_at IS NULL ORDER BY p.sort, p.slug").all();
  return results.map((r, i) => { const foto = JSON.parse(r.photos); return { slug: r.slug, name: r.name, category: r.category, stones: JSON.parse(r.stones), art: r.art, size: r.size, badge: r.badge, note: r.note, featured: !!r.featured, price: r.kurus ? r.kurus / 100 : null, qty: r.qty, images: foto.map((f) => `/foto/b/${f}.jpg`), thumbs: foto.map((f) => `/foto/k/${f}.jpg`), updated: r.updated_at, _order: i }; })
    .filter((p) => c.catBySlug[p.category] && p.stones.length && p.stones.every((s) => c.beadInfo[s])); // veri dosyasından kalkan kategori ya da taş sayfayı bozmasın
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

async function uret(yol, req, env, ctx) {
  if (yol.startsWith("/foto/")) return foto(yol, req, env, ctx);
  if (yol.startsWith("/cizim/")) return cizim(yol, req, env);
  const c = await ortam(req, env), sayfa = { "/": homePage, "/tas-rehberi/": guidePage, "/koleksiyon/": collectionPage }[yol];
  let l; try { l = await urunler(env.DB, c); } catch (e) {
    // Veritabanına ulaşılamazsa ana sayfa ve rehber ürünsüz de işe yarar
    console.error(JSON.stringify({ yol, hata: String(e?.stack || e) }));
    if (yol === "/" || yol === "/tas-rehberi/") l = []; else return yanit("Koleksiyon şu an açılamıyor. Birkaç dakika sonra yeniden deneyin.", "text/plain; charset=utf-8", "no-store", { status: 503 });
  }
  const v = urunlerle(c, l);
  if (sayfa) return yanit(String(sayfa(v)), HTML);
  if (yol === "/sitemap.xml") return yanit(siteHaritasi(l), "application/xml; charset=utf-8");
  if (yol === "/data/products.json") return yanit(JSON.stringify(l.map((p) => ({ slug: p.slug, name: p.name, price: p.price, img: artUrl(p), url: `/urun/${p.slug}/` }))), "application/json; charset=utf-8");
  const p = v.productBySlug[yol.match(/^\/urun\/([a-z0-9-]+)\/$/)?.[1]]; return p ? yanit(String(productPage(v, p)), HTML) : null;
}

const YOLLAR = /^\/(?:$|koleksiyon(?:\/|$)|tas-rehberi(?:\/|$)|urun\/|foto\/|cizim\/|data\/products\.json$|sitemap\.xml$)/;
/** Worker'ın ürettiği sayfa; bu yollardan değilse ya da sayfa yoksa null (statik dosya ya da 404 sayfası sunulur). */
export async function sayfaYaniti(req, env, ctx) {
  const url = new URL(req.url), yol = url.pathname; if (!YOLLAR.test(yol) || !["GET", "HEAD"].includes(req.method)) return null;
  if (/^\/(?:koleksiyon|tas-rehberi|urun\/[a-z0-9-]+)$/.test(yol)) return Response.redirect(`${url.origin}${yol}/${url.search}`, 301);
  const r = await uret(yol, req, env, ctx); return r && req.method === "HEAD" ? new Response(null, r) : r;
}
