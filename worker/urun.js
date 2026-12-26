// Ürün ve kategori yönetimi. Bilgiler D1'de (products, categories), fotoğraflar R2'de (FOTO) durur.
// Fotoğrafı tarayıcı küçültür: her fotoğraf iki JPEG'dir, "b/<kimlik>.jpg" (ürün sayfası) ve "k/<kimlik>.jpg" (kart).
import { CIZIMLER } from "../src/lib/ctx.mjs";
import { urunAnahtari } from "../src/assets/js/maliyet.js";
import { Hata, json, govde, metin, kurusOku, TAS } from "./ortak.js";

const KIMLIK = /^[0-9a-f]{24}$/;
const EN_COK = { foto: 8, tas: 10, bayt: 4 * 1024 * 1024 };

const HARF = { ç: "c", ğ: "g", ı: "i", ö: "o", ş: "s", ü: "u", â: "a", î: "i", û: "u" };
/** "Ametist Kolye · 6 mm" → "ametist-kolye-6-mm" */
export const kisaAd = (ad, bos = "urun") => ad.toLocaleLowerCase("tr").replace(/[çğıöşüâîû]/g, (h) => HARF[h]).normalize("NFD").replace(/[^a-z0-9]+/g, "-").slice(0, 60).replace(/^-+|-+$/g, "") || bos;
/** Kısa adı dolu adreslerle çakışmayacak biçimde numaralar. */
function bosAdres(kok, dolu) { let slug = kok; for (let n = 2; dolu.includes(slug); n++) slug = `${kok}-${n}`; return slug; }

function urunOku(g) {
  const ad = metin(g.ad, 80); if (ad.length < 3) throw new Hata(422, "Ürünün adını yaz.");
  const taslar = Array.isArray(g.taslar) ? [...new Set(g.taslar)] : []; if (!taslar.length || taslar.some((t) => !Object.hasOwn(TAS, t))) throw new Hata(422, "En az bir taş seç.");
  if (taslar.length > EN_COK.tas) throw new Hata(422, `En çok ${EN_COK.tas} taş seçebilirsin.`);
  if (!Object.hasOwn(CIZIMLER, g.cizim)) throw new Hata(422, "Çizimi seç.");
  const fotolar = Array.isArray(g.fotolar) ? [...new Set(g.fotolar)] : []; if (fotolar.some((f) => !KIMLIK.test(f))) throw new Hata(422, "Fotoğraf tanınmadı, yeniden ekle.");
  if (fotolar.length > EN_COK.foto) throw new Hata(422, `En çok ${EN_COK.foto} fotoğraf ekleyebilirsin.`);
  return { name: ad, category: String(g.kategori ?? ""), stones: JSON.stringify(taslar), art: g.cizim, size: metin(g.boyut, 60), badge: metin(g.etiket, 24), note: metin(g.aciklama, 1000), featured: g.oneCikan ? 1 : 0, kurus: kurusOku(g.kurus ?? null, "Satış fiyatı"), hidden: g.gizli ? 1 : 0, photos: JSON.stringify(fotolar), updated_at: Date.now() };
}

const fotoSil = (env, ctx, l) => { if (l.length) ctx.waitUntil(env.FOTO.delete(l.flatMap((f) => [`b/${f}.jpg`, `k/${f}.jpg`])).catch((e) => console.error(JSON.stringify({ olay: "foto-sil", hata: String(e) })))); };

async function kaydet(req, env, ctx) {
  const g = await govde(req), u = urunOku(g), db = env.DB, alan = Object.keys(u);
  if (!(await db.prepare("SELECT 1 FROM categories WHERE slug = ?").bind(u.category).first())) throw new Hata(422, "Kategori seç.");
  if (g.slug) {
    const eski = await db.prepare("SELECT photos FROM products WHERE slug = ? AND deleted_at IS NULL").bind(String(g.slug)).first(); if (!eski) throw new Hata(404, "Ürün bulunamadı.");
    await db.prepare(`UPDATE products SET ${alan.map((a) => `${a} = ?`).join(", ")} WHERE slug = ?`).bind(...Object.values(u), g.slug).run();
    fotoSil(env, ctx, JSON.parse(eski.photos).filter((f) => !u.photos.includes(f))); return json({ slug: g.slug });
  }
  // Adres addan türer ve sonradan değişmez; silinmiş ürünlerin adresi de dolu sayılır
  const kok = kisaAd(u.name), { results } = await db.prepare("SELECT slug FROM products WHERE slug = ?1 OR slug LIKE ?1 || '-%'").bind(kok).all(), slug = bosAdres(kok, results.map((r) => r.slug));
  await db.prepare(`INSERT INTO products (slug, created_at, sort, ${alan.join(", ")}) VALUES (?, ?, (SELECT COALESCE(MIN(sort), 1) - 1 FROM products), ${alan.map(() => "?").join(", ")})`).bind(slug, u.updated_at, ...Object.values(u)).run();
  return json({ slug }, 201);
}

async function sil(req, env, ctx) {
  const slug = String((await govde(req, 2000)).slug), db = env.DB, key = urunAnahtari(slug), simdi = Date.now();
  const u = await db.prepare("SELECT photos, (SELECT qty FROM stock WHERE key = ?2) qty FROM products WHERE slug = ?1 AND deleted_at IS NULL").bind(slug, key).first(); if (!u) throw new Hata(404, "Ürün bulunamadı.");
  const [r] = await db.batch([db.prepare("UPDATE products SET deleted_at = ?1, updated_at = ?1, photos = '[]', featured = 0 WHERE slug = ?2 AND NOT EXISTS (SELECT 1 FROM stock WHERE key = ?3 AND qty > 0)").bind(simdi, slug, key),
    db.prepare("DELETE FROM stock WHERE key = ? AND qty = 0").bind(key)]);
  if (!r.meta.changes) throw new Hata(409, `Bu ürünün stokta ${u.qty} adedi var. Önce Stok sayfasından sıfırla ya da silmek yerine “Sitede görünsün” işaretini kaldır.`);
  fotoSil(env, ctx, JSON.parse(u.photos)); return json({ tamam: true });
}

/* Gövde çok parçalı formdur: buyuk ve kucuk, ikisi de JPEG. */
async function fotoYukle(req, env) {
  if (!(req.headers.get("Content-Type") || "").startsWith("multipart/form-data")) throw new Hata(415, "Geçersiz istek.");
  if (!(+req.headers.get("Content-Length") <= 2 * EN_COK.bayt)) throw new Hata(413, "Fotoğraf çok büyük.");
  const f = await req.formData().catch(() => null), oku = async (ad) => {
    const d = f?.get(ad); if (!d || typeof d === "string") throw new Hata(400, "Fotoğraf okunamadı."); if (d.size > EN_COK.bayt) throw new Hata(413, "Fotoğraf çok büyük.");
    const b = new Uint8Array(await d.arrayBuffer()); if (b[0] !== 0xff || b[1] !== 0xd8 || b[2] !== 0xff) throw new Hata(422, "Fotoğraf JPEG değil."); return b;
  };
  const [buyuk, kucuk] = [await oku("buyuk"), await oku("kucuk")], kimlik = [...crypto.getRandomValues(new Uint8Array(12))].map((b) => b.toString(16).padStart(2, "0")).join(""), ek = { httpMetadata: { contentType: "image/jpeg" } };
  await Promise.all([env.FOTO.put(`b/${kimlik}.jpg`, buyuk, ek), env.FOTO.put(`k/${kimlik}.jpg`, kucuk, ek)]); return json({ kimlik }, 201);
}

/* Ürün listesindeki toplu fiyat ve görünürlük; yalnız değişen satırlar gelir */
async function fiyatlar(req, env) {
  const g = await govde(req, 60000), l = (Array.isArray(g.urunler) ? g.urunler : []).map((u) => [String(u?.slug), kurusOku(u?.kurus ?? null, "Satış fiyatı"), u?.gizli ? 1 : 0]);
  await env.DB.prepare("UPDATE products SET kurus = j.kurus, hidden = j.gizli, updated_at = ?2 FROM (SELECT value->>0 slug, value->>1 kurus, value->>2 gizli FROM json_each(?1)) j WHERE products.slug = j.slug AND products.deleted_at IS NULL").bind(JSON.stringify(l), Date.now()).run();
  return json({ tamam: true });
}

/* ───────── Kategoriler ───────── */
export const kategoriler = async (db) => (await db.prepare("SELECT slug, name ad, line aciklama, art cizim FROM categories ORDER BY sort, slug").all()).results;

async function kategoriKaydet(req, env) {
  const g = await govde(req, 4000), ad = metin(g.ad, 40), kucuk = (s) => s.toLocaleLowerCase("tr"), l = await kategoriler(env.DB); if (ad.length < 2) throw new Hata(422, "Kategorinin adını yaz.");
  if (!Object.hasOwn(CIZIMLER, g.cizim)) throw new Hata(422, "Çizimi seç.");
  if (g.slug && !l.some((k) => k.slug === g.slug)) throw new Hata(404, "Kategori bulunamadı."); if (l.some((k) => k.slug !== g.slug && kucuk(k.ad) === kucuk(ad))) throw new Hata(409, "Bu adda bir kategori zaten var.");
  // Adres (?kategori=…) addan türer, ad değişse de aynı kalır; yeni kategori sona eklenir
  const slug = g.slug || bosAdres(kisaAd(ad, "kategori"), l.map((k) => k.slug));
  await env.DB.prepare("INSERT INTO categories (slug, name, line, art, sort) VALUES (?1, ?2, ?3, ?4, (SELECT COALESCE(MAX(sort), 0) + 1 FROM categories)) ON CONFLICT (slug) DO UPDATE SET name = excluded.name, line = excluded.line, art = excluded.art").bind(slug, ad, metin(g.aciklama, 120), g.cizim).run();
  return json({ slug }, g.slug ? 200 : 201);
}

/* Dolu kategori ancak ürünleri başka kategoriye (hedef) taşınarak silinir */
async function kategoriSil(req, env) {
  const g = await govde(req, 2000), slug = String(g.slug), hedef = String(g.hedef ?? ""), db = env.DB;
  const r = await db.batch([db.prepare("UPDATE products SET category = ?2, updated_at = ?3 WHERE category = ?1 AND ?1 <> ?2 AND EXISTS (SELECT 1 FROM categories WHERE slug = ?2)").bind(slug, hedef, Date.now()),
    db.prepare("DELETE FROM categories WHERE slug = ?1 AND NOT EXISTS (SELECT 1 FROM products WHERE category = ?1 AND deleted_at IS NULL)").bind(slug)]);
  if (!r[1].meta.changes) throw (await kategoriler(db)).some((k) => k.slug === slug) ? new Hata(409, "Bu kategoride ürün var. Önce ürünlerin taşınacağı kategoriyi seç.") : new Hata(404, "Kategori bulunamadı.");
  return json({ tamam: true });
}

async function kategoriSirala(req, env) {
  const g = await govde(req), l = (Array.isArray(g.slugler) ? g.slugler : []).map(String);
  await env.DB.prepare("UPDATE categories SET sort = j.key + 1 FROM json_each(?1) j WHERE categories.slug = j.value").bind(JSON.stringify(l)).run(); return json({ tamam: true });
}

/** Panelin ürün ve kategori yolları; tanımadığı yolda undefined döner. */
export async function urunYollari(req, env, yol, ctx) {
  if (req.method !== "POST") return undefined;
  if (yol === "urun") return kaydet(req, env, ctx);
  if (yol === "urun-sil") return sil(req, env, ctx);
  if (yol === "foto") return fotoYukle(req, env);
  if (yol === "urunler") return fiyatlar(req, env);
  if (yol === "kategori") return kategoriKaydet(req, env);
  if (yol === "kategori-sil") return kategoriSil(req, env);
  if (yol === "kategori-sira") return kategoriSirala(req, env);
}
