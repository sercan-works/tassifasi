// Worker modüllerinin ortak parçaları: katalog, ayarlar, istek yardımcıları.
import calc from "../src/data/calc.json" with { type: "json" };
import urunler from "../src/data/products.json" with { type: "json" };
import rehber from "../src/data/stones.json" with { type: "json" };
import atolye from "../src/data/atolye-taslari.json" with { type: "json" };
import { MM, METALLER } from "../src/assets/js/fiyat.js";
import { BICIMLER, BICIM } from "../src/assets/js/bicim.js";
import { anahtarCoz } from "../src/assets/js/maliyet.js";

export { urunler };
export const TAS = Object.fromEntries([...rehber, ...atolye].map((t) => [t.slug, t.name])), URUN = Object.fromEntries(urunler.map((u) => [u.slug, u]));
// Boncuk olarak satılabilen taşlar: rehberdekiler (calc.json) + yalnız atölyede olanlar
export const BONCUK = { ...calc.beads, ...Object.fromEntries(atolye.map((t) => [t.slug, t])) };
const KODLAR = Object.fromEntries(Object.entries(BONCUK).map(([slug, b]) => [b.code, slug]));
/* Kesim farkı (%). "Kesme"nin anahtarı eskiden beri "kesme"dir; ötekiler "kesim_…". Boş: kesim satışa kapalı. */
const KESIM_ANAHTARI = Object.fromEntries(BICIMLER.filter((b) => b.slug !== "yuvarlak").map((b) => [b.slug, b.slug === "kesme" ? "kesme" : `kesim_${b.slug}`]));
export const DURUMLAR = ["bekliyor", "odendi", "hazirlaniyor", "kargoda", "teslim", "iptal"], KANALLAR = ["site", "whatsapp", "instagram", "elden"];
export const GUN = 86400000, TR = 3 * 3600000; // Türkiye saati sabit UTC+3
export const no = (id) => `TS-${1000 + id}`;

/* Panelden değiştirilebilen ayarlar. tur: metin | kurus | sayi | yuzde (boş olabilir) | anahtar */
export const AYARLAR = {
  acik: { tur: "anahtar", v: "0" }, hesap_ad: { tur: "metin" }, iban: { tur: "metin" }, banka: { tur: "metin" },
  satici_ad: { tur: "metin" }, satici_adres: { tur: "metin", max: 300 }, satici_tel: { tur: "metin" }, satici_eposta: { tur: "metin" }, satici_vergi: { tur: "metin" }, bildirim: { tur: "metin" },
  kargo: { tur: "kurus" }, limit: { tur: "kurus" }, iscilik: { tur: "kurus" }, sarf: { tur: "kurus" }, metal_bakir: { tur: "kurus" }, metal_altin: { tur: "kurus" }, metal_gumus: { tur: "kurus" },
  ...Object.fromEntries(Object.values(KESIM_ANAHTARI).map((k) => [k, { tur: "yuzde", v: k === "kesme" ? "0" : "", min: -90, max: 900 }])),
  odeme_gun: { tur: "sayi", v: "3", min: 1, max: 30 }, kargo_gun: { tur: "sayi", v: "3", min: 1, max: 20 },
};
export const ZORUNLU = { hesap_ad: "Hesap sahibi", iban: "IBAN", satici_ad: "Satıcı adı", satici_adres: "Satıcı adresi", satici_tel: "Satıcı telefonu", satici_eposta: "Satıcı e-postası", kargo: "Kargo ücreti" };

export class Hata extends Error { constructor(status, mesaj, ek) { super(mesaj); this.status = status; this.ek = ek; } }
export const json = (v, status = 200, h = {}) => Response.json(v, { status, headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", ...h } });

export async function govde(req, max = 40000) {
  if (!(req.headers.get("Content-Type") || "").startsWith("application/json")) throw new Hata(415, "Geçersiz istek.");
  if (+(req.headers.get("Content-Length") || 0) > max) throw new Hata(413, "İstek çok büyük.");
  const parca = [], r = req.body?.getReader(); let n = 0;
  for (; r;) { const { done, value } = await r.read(); if (done) break; n += value.length; if (n > max) { await r.cancel(); throw new Hata(413, "İstek çok büyük."); } parca.push(value); }
  const buf = new Uint8Array(n); let o = 0; for (const p of parca) { buf.set(p, o); o += p.length; }
  let v; try { v = JSON.parse(new TextDecoder().decode(buf)); } catch { v = null; }
  if (!v || typeof v !== "object" || Array.isArray(v)) throw new Hata(400, "Geçersiz istek."); return v;
}
/** Tek satırlık metin: denetim karakterleri atılır, kırpılır. */
export const metin = (v, max) => String(v ?? "").replace(/[\u0000-\u001f\u007f]+/g, " ").trim().slice(0, max);
export const kurusOku = (v, ad) => { if (v === null || v === "") return null; if (!Number.isInteger(v) || v < 1 || v > 100000000) throw new Hata(422, `${ad}: geçerli bir tutar yaz.`); return v; };
/** 0'a izin veren, zorunlu tam sayı. */
export const sayiOku = (v, ad, { min = 0, max = 1000000000 } = {}) => { if (!Number.isInteger(v) || v < min || v > max) throw new Hata(422, `${ad}: ${min} ile ${max.toLocaleString("tr-TR")} arasında bir sayı yaz.`); return v; };
export const istekOku = (v) => { if (!/^[0-9a-f-]{36}$/.test(v || "")) throw new Hata(400, "Geçersiz istek."); return v; };
/** "2026-12-27" → o günün Türkiye saatiyle başlangıcı (ms) */
export function gunOku(v, ad = "Tarih") { const t = /^20\d\d-\d\d-\d\d$/.test(v || "") ? Date.parse(`${v}T00:00:00Z`) : NaN; if (Number.isNaN(t) || new Date(t).toISOString().slice(0, 10) !== v) throw new Hata(422, `${ad}: geçerli bir gün seç.`); return t - TR; }
export const gunYaz = (ms) => new Date(ms + TR).toISOString().slice(0, 10);

/** Stok anahtarının okunur adı; tanınmayan anahtarda null. */
export function kalemAdi(key) {
  const p = anahtarCoz(key); if (!p) return null;
  if (p.tur === "urun") return Object.hasOwn(URUN, p.slug) ? URUN[p.slug].name : null;
  if (p.tur === "metal") return Object.hasOwn(METALLER, p.metal) ? `${METALLER[p.metal]} ara boncuk` : null;
  return Object.hasOwn(BONCUK, p.tas) && Object.hasOwn(BICIM, p.kesim) && MM.includes(p.mm) && key === `boncuk:${p.tas}:${p.kesim}:${p.mm}` ? `${TAS[p.tas]} ${p.mm} mm${p.kesim === "yuvarlak" ? "" : `, ${BICIM[p.kesim].ad.toLocaleLowerCase("tr")}`}` : null;
}

/** Ayarlar, fiyatlar ve stok. K herkese açık katalogdur: maliyet bilgisi içermez; stok (maliyetli) yalnız panele gider. */
export async function yukle(db) {
  const [a, b, p, s] = await db.batch([db.prepare("SELECT key, value FROM settings"), db.prepare("SELECT stone, mm, kurus FROM bead_prices"), db.prepare("SELECT slug, kurus, hidden FROM products"), db.prepare("SELECT key, qty, value, unit_cost, threshold FROM stock ORDER BY key")]);
  const ayar = Object.fromEntries(Object.entries(AYARLAR).map(([k, d]) => [k, d.v ?? ""]));
  for (const r of a.results) if (Object.hasOwn(AYARLAR, r.key)) ayar[r.key] = r.value;
  const boncuk = {}; for (const r of b.results) (boncuk[r.stone] ||= {})[r.mm] = r.kurus;
  const urun = {}; for (const r of p.results) if (URUN[r.slug]) urun[r.slug] = { kurus: r.kurus, stok: null, gizli: !!r.hidden };
  const stok = {}, acikStok = {};
  for (const { key, ...r } of s.results) {
    const k = anahtarCoz(key); if (!kalemAdi(key)) continue; stok[key] = r;
    if (k.tur === "urun") (urun[k.slug] ||= { kurus: null, stok: null, gizli: false }).stok = r.qty; else acikStok[key] = r.qty;
  }
  const eksik = Object.keys(ZORUNLU).filter((k) => ayar[k] === "").map((k) => ZORUNLU[k]);
  const K = { acik: ayar.acik === "1" && !eksik.length, kodlar: KODLAR, boncuk, urun, stok: acikStok, ayar: { kargo: +ayar.kargo || 0, limit: +ayar.limit || 0, iscilik: +ayar.iscilik || 0, kesim: Object.fromEntries(Object.entries(KESIM_ANAHTARI).map(([slug, k]) => [slug, ayar[k] === "" ? null : +ayar[k]])), gun: +ayar.odeme_gun, metal: { bakir: +ayar.metal_bakir || 0, altin: +ayar.metal_altin || 0, gumus: +ayar.metal_gumus || 0 } } };
  return { ayar, K, eksik, stok };
}
