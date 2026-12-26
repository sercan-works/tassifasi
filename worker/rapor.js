// Ciro, maliyet ve kâr. Ciro: ödemesi alınmış, iptal edilmemiş siparişlerin ürün tutarı (kargo hariç), ödeme gününe göre.
// Maliyeti bilinmeyen satırlar (stoğu sayılmayan kalemler) kâra katılmaz, "belirsiz" olarak ayrı döner.
import { json, metin, gunOku, gunYaz, no, kalemAdi, GUN, TR } from "./ortak.js";

const SATIS = "FROM order_items i JOIN orders o ON o.id = i.order_id WHERE o.paid_at >= ?1 AND o.paid_at < ?2 AND o.status <> 'iptal'";
const TOPLAM = "COALESCE(SUM(i.unit * i.qty), 0) ciro, COALESCE(SUM(i.cost), 0) maliyet, COALESCE(SUM(CASE WHEN i.cost IS NULL THEN i.unit * i.qty END), 0) belirsiz, COUNT(DISTINCT o.id) siparis";
const GUNU = `strftime('%Y-%m-%d', (o.paid_at + ${TR}) / 1000, 'unixepoch')`;
const ayBasi = (gun, kay = 0) => { const [y, a] = gun.split("-").map(Number); return new Date(Date.UTC(y, a - 1 + kay, 1)).toISOString().slice(0, 10); };
const KALEMLER = "(SELECT group_concat(title || CASE WHEN qty > 1 THEN ' ×' || qty ELSE '' END, ', ') FROM order_items WHERE order_id = orders.id) kalemler";

async function ozet(db) {
  const simdi = Date.now(), bugun = gunYaz(simdi), bugunBas = gunOku(bugun), ay = gunOku(ayBasi(bugun)), gecen = gunOku(ayBasi(bugun, -1)), ilk = bugunBas - 29 * GUN, son = simdi + 1;
  const t = (a, b) => db.prepare(`SELECT ${TOPLAM} ${SATIS}`).bind(a, b);
  const [g, a, e, gunler, durumlar, yeni, geciken, bugunku] = await db.batch([t(bugunBas, son), t(ay, son), t(gecen, Math.min(gecen + (simdi - ay), ay)),
    db.prepare(`SELECT ${GUNU} gun, ${TOPLAM} ${SATIS} GROUP BY 1`).bind(ilk, son),
    db.prepare("SELECT status, COUNT(*) n FROM orders WHERE created_at >= ? GROUP BY status").bind(ilk),
    db.prepare("SELECT id, status, name, city, channel, total, created_at, due_at FROM orders ORDER BY id DESC LIMIT 8"),
    db.prepare("SELECT id, name, total, due_at FROM orders WHERE status = 'bekliyor' AND due_at < ? ORDER BY due_at LIMIT 8").bind(simdi + GUN / 2),
    db.prepare("SELECT COUNT(*) n FROM orders WHERE created_at >= ?").bind(bugunBas)]);
  const gunluk = Object.fromEntries(gunler.results.map((r) => [r.gun, r])), noEkle = (r) => r.results.map((o) => ({ ...o, no: no(o.id) }));
  return json({ bugun: { ...g.results[0], yeni: bugunku.results[0].n }, ay: a.results[0], gecenAy: e.results[0], durumlar: durumlar.results, sonSiparisler: noEkle(yeni), geciken: noEkle(geciken),
    gunler: Array.from({ length: 30 }, (_, i) => { const gun = gunYaz(ilk + i * GUN), r = gunluk[gun]; return { gun, ciro: r?.ciro || 0, siparis: r?.siparis || 0 }; }) });
}

async function rapor(q, db) {
  const bas = gunOku(q.get("bas"), "Başlangıç"), son = gunOku(q.get("son"), "Bitiş") + GUN, bugun = gunYaz(Date.now()), ilkAy = ayBasi(bugun, -11), d = (s) => db.prepare(s).bind(bas, son);
  const [t, alim, fark, urunler, taslar, kanallar, aylar] = await db.batch([d(`SELECT ${TOPLAM} ${SATIS}`),
    db.prepare("SELECT COALESCE(SUM(total), 0) tutar, COUNT(*) n FROM purchases WHERE cancelled_at IS NULL AND day >= ? AND day <= ?").bind(q.get("bas"), q.get("son")),
    d("SELECT COALESCE(SUM(value), 0) tutar FROM stock_moves WHERE reason IN ('sayim', 'fire') AND created_at >= ?1 AND created_at < ?2"),
    d(`SELECT i.title ad, SUM(i.qty) adet, ${TOPLAM} ${SATIS} GROUP BY i.kind, i.title ORDER BY ciro DESC LIMIT 100`),
    d("SELECT m.key, -SUM(m.delta) adet, -SUM(m.value) maliyet FROM stock_moves m JOIN orders o ON o.id = m.order_id WHERE m.reason = 'satis' AND m.key NOT LIKE 'urun:%' AND o.paid_at >= ?1 AND o.paid_at < ?2 AND o.status <> 'iptal' GROUP BY m.key ORDER BY adet DESC LIMIT 100"),
    d(`SELECT o.channel kanal, ${TOPLAM} ${SATIS} GROUP BY o.channel ORDER BY ciro DESC`),
    db.prepare(`SELECT substr(${GUNU}, 1, 7) ay, ${TOPLAM} ${SATIS} GROUP BY 1`).bind(gunOku(ilkAy), Date.now() + 1)]);
  const ayli = Object.fromEntries(aylar.results.map((r) => [r.ay, r]));
  return json({ toplam: t.results[0], alim: alim.results[0], stokFarki: fark.results[0].tutar, urunler: urunler.results, taslar: taslar.results.map((r) => ({ ...r, ad: kalemAdi(r.key, {}) || r.key })), kanallar: kanallar.results,
    aylar: Array.from({ length: 12 }, (_, i) => { const ay = ayBasi(ilkAy, i).slice(0, 7), r = ayli[ay]; return { ay, ciro: r?.ciro || 0, maliyet: r?.maliyet || 0, belirsiz: r?.belirsiz || 0 }; }) });
}

/** LIKE kalıbı. SQLite Türkçe büyük/küçük harfi eşlemez; Türkçe harflerin ve i/ı'nın yerine tek harf joker konur. */
export const benzer = (s) => `%${metin(s, 60).replace(/[\\%_]/g, "\\$&").replace(/[^\x00-\x7f]|i/gi, "_")}%`;

async function musteriler(q, db) {
  const ara = metin(q.get("ara"), 60), sira = { harcama: "harcama DESC", siparis: "siparis DESC" }[q.get("sirala")] || "son DESC";
  const { results } = await db.prepare(`SELECT MAX(name) ad, phone tel, MAX(email) eposta, MAX(city) il, COUNT(*) siparis, COALESCE(SUM(CASE WHEN paid_at IS NOT NULL THEN total END), 0) harcama, MAX(created_at) son
    FROM orders WHERE status <> 'iptal' ${ara ? "AND (name LIKE ?1 ESCAPE '\\' OR phone LIKE ?1 ESCAPE '\\' OR email LIKE ?1 ESCAPE '\\')" : ""} GROUP BY CASE WHEN phone <> '' THEN phone ELSE name END ORDER BY ${sira} LIMIT 200`).bind(...(ara ? [benzer(ara)] : [])).all();
  return json({ musteriler: results });
}

async function siparisler(q, db, DURUMLAR) {
  const durum = DURUMLAR.includes(q.get("durum")) ? q.get("durum") : null, ara = metin(q.get("ara"), 60), once = +q.get("once") || Number.MAX_SAFE_INTEGER, kosul = ["id < ?"], v = [once];
  if (durum) { kosul.push("status = ?"); v.push(durum); }
  if (ara) { const n = ara.match(/^(?:ts-?)?(\d{4,9})$/i); kosul.push(`(name LIKE ? ESCAPE '\\' OR phone LIKE ? ESCAPE '\\' OR city LIKE ? ESCAPE '\\'${n ? " OR id = ?" : ""})`); v.push(benzer(ara), benzer(ara), benzer(ara), ...(n ? [n[1] - 1000] : [])); }
  const { results } = await db.prepare(`SELECT id, status, name, phone, city, channel, total, carrier, tracking, created_at, due_at, ${KALEMLER} FROM orders WHERE ${kosul.join(" AND ")} ORDER BY id DESC LIMIT 50`).bind(...v).all();
  return json({ siparisler: results.map((o) => ({ ...o, no: no(o.id) })) });
}
async function kargo(db) {
  const { results } = await db.prepare(`SELECT id, status, name, phone, city, district, channel, total, carrier, tracking, paid_at, updated_at, ${KALEMLER} FROM orders WHERE status IN ('odendi', 'hazirlaniyor', 'kargoda') ORDER BY paid_at, id LIMIT 200`).all();
  return json({ siparisler: results.map((o) => ({ ...o, no: no(o.id) })) });
}

/** Panelin okuma yolları; tanımadığı yolda undefined döner. */
export async function raporYollari(req, env, yol, DURUMLAR) {
  if (req.method !== "GET") return undefined; const q = new URL(req.url).searchParams, db = env.DB;
  if (yol === "ozet") return ozet(db);
  if (yol === "rapor") return rapor(q, db);
  if (yol === "musteriler") return musteriler(q, db);
  if (yol === "siparisler") return siparisler(q, db, DURUMLAR);
  if (yol === "kargo") return kargo(db);
}
