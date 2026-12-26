// Stok defteri: mal alımı, satış düşümü, iade, sayım. Her değişiklik stock_moves'a yazılır; stock tablosu güncel bakiyedir.
// Maliyet hareketli ağırlıklı ortalamadır: çıkan mal, eldeki toplam maliyetten adedi oranında pay götürür.
import { tasarimCoz, METALLER } from "../src/assets/js/fiyat.js";
import { BICIM } from "../src/assets/js/bicim.js";
import { urunAnahtari, tasarimParcalari, masrafDagit, varsayilanEsik } from "../src/assets/js/maliyet.js";
import { Hata, json, govde, metin, sayiOku, istekOku, gunOku, gunYaz, kalemAdi, urunAdlari, yukle, no, TAS, KANALLAR, GUN } from "./ortak.js";

/* Bakiyeye hareketleri işler. m: key, d (adet), v (tutar) sütunlu alt sorgu */
const ISLE = (m) => `UPDATE stock SET qty = qty + m.d, value = value + m.v, unit_cost = CASE WHEN qty + m.d > 0 THEN (value + m.v) * 1.0 / (qty + m.d) ELSE unit_cost END, updated_at = ?1 FROM (${m}) m WHERE m.key = stock.key`;
export const stokHatasi = (e) => /CHECK constraint/i.test(String(e));

/* ───────── Satış ───────── */
/** Tasarımın siparişte görünen dökümü ve harcadığı parçalar. */
export function bileklikKalemi(kod, t, unit, qty) {
  const say = {}; t.taslar.forEach((s, i) => { const k = t.kesimler[i], ad = k === "yuvarlak" ? TAS[s] : `${TAS[s]} (${BICIM[k].ad.toLocaleLowerCase("tr")})`; say[ad] = (say[ad] || 0) + 1; });
  const detail = [`${t.mm} mm`, `bilek ${String(t.bilek).replace(".", ",")} cm (${{ tam: "tam oturan", rahat: "rahat", bol: "bol" }[t.durus]})`, ...Object.entries(say).map(([ad, n]) => `${n} ${ad}`), ...(t.ara ? [`${t.ara} ${METALLER[t.metal].toLocaleLowerCase("tr")} ara boncuk`] : [])].join(", ");
  return { kind: "bileklik", ref: kod, title: "Özel tasarım bileklik", detail, unit, qty, parca: tasarimParcalari(t) };
}
/** Sayılan kalemlerden stoğu yetmeyenler: [{ ad, var, gerek }] */
export function yetmeyenler(kalemler, stok, U) {
  const gerek = {}; for (const k of kalemler) for (const [key, n] of Object.entries(k.parca)) gerek[key] = (gerek[key] || 0) + n * k.qty;
  return Object.entries(gerek).filter(([k, n]) => stok[k] && stok[k].qty < n).map(([k, n]) => ({ ad: kalemAdi(k, U), var: stok[k].qty, gerek: n }));
}
/**
 * Siparişi, kalemlerini, stok düşümünü ve satır maliyetini tek işlemde yazan sorgular.
 * Aynı kalem birkaç satırda geçerse maliyet biriken adede göre bölünür: payların toplamı kuruşu kuruşuna tutar.
 */
export function siparisSorgulari(db, o, kalemler, sarf) {
  const alan = Object.keys(o), simdi = o.updated_at, SIP = "(SELECT id FROM orders WHERE token = ?2)";
  const satir = JSON.stringify(kalemler.map((k, i) => [i, k.kind, k.ref, k.title, k.detail, k.unit, k.qty, Object.keys(k.parca).length, k.kind === "bileklik" ? sarf * k.qty : 0]));
  const dusum = JSON.stringify(kalemler.flatMap((k, i) => Object.entries(k.parca).map(([key, n]) => [i, key, n * k.qty])));
  return [
    db.prepare(`INSERT INTO orders (${alan.join(", ")}) VALUES (${alan.map(() => "?").join(", ")})`).bind(...Object.values(o)),
    db.prepare(`INSERT INTO order_items (order_id, line, kind, ref, title, detail, unit, qty) SELECT ${SIP}, value->>0, value->>1, value->>2, value->>3, value->>4, value->>5, value->>6 FROM json_each(?1) ORDER BY key`).bind(satir, o.token),
    db.prepare(`INSERT INTO stock_moves (key, delta, value, reason, order_id, line, created_at)
      SELECT key, -n, -COALESCE(ROUND(value * 1.0 * top / qty) - ROUND(value * 1.0 * (top - n) / qty), 0), 'satis', ${SIP}, line, ?3
      FROM (SELECT s.key, s.qty, s.value, d.line, d.n, SUM(d.n) OVER (PARTITION BY s.key ORDER BY d.line) top
        FROM (SELECT value->>0 line, value->>1 key, value->>2 n FROM json_each(?1)) d JOIN stock s ON s.key = d.key)`).bind(dusum, o.token, simdi),
    db.prepare(ISLE(`SELECT key, SUM(delta) d, SUM(value) v FROM stock_moves WHERE order_id = ${SIP} GROUP BY key`)).bind(simdi, o.token),
    db.prepare(`UPDATE order_items SET cost = c.v + j.sarf FROM (SELECT value->>0 line, value->>7 parca, value->>8 sarf FROM json_each(?1)) j
      JOIN (SELECT line, COUNT(*) n, -SUM(value) v FROM stock_moves WHERE order_id = ${SIP} GROUP BY line) c ON c.line = j.line AND c.n = j.parca
      WHERE order_items.order_id = ${SIP} AND order_items.line = j.line`).bind(satir, o.token),
  ];
}
/** İptal/iade: satışta düşen mal aynı maliyetle geri girer. stoga=false ise ardından fire yazılır (mal kullanılamaz durumda). */
export function iadeSorgulari(db, id, eskiDurum, stoga, simdi) {
  const kosul = "EXISTS (SELECT 1 FROM orders WHERE id = ?2 AND status = ?3 AND status <> 'iptal')";
  return [
    db.prepare(`INSERT INTO stock_moves (key, delta, value, reason, order_id, line, created_at) SELECT key, -delta, -value, 'iade', order_id, line, ?1 FROM stock_moves m WHERE order_id = ?2 AND reason = 'satis' AND key IN (SELECT key FROM stock) AND ${kosul}`).bind(simdi, id, eskiDurum),
    ...(stoga ? [] : [db.prepare(`INSERT INTO stock_moves (key, delta, value, reason, order_id, line, note, created_at) SELECT key, -delta, -value, 'fire', order_id, line, 'İade gelen mal kullanılamaz', ?1 FROM stock_moves WHERE order_id = ?2 AND reason = 'iade' AND ${kosul}`).bind(simdi, id, eskiDurum)]),
    db.prepare(ISLE(`SELECT key, SUM(delta) d, SUM(value) v FROM stock_moves WHERE order_id = ?2 AND reason IN ('iade', 'fire') AND ${kosul} GROUP BY key`)).bind(simdi, id, eskiDurum),
  ];
}

/* Panelden girilen satış: WhatsApp, Instagram, elden */
async function satisEkle(req, db) {
  const g = await govde(req), istek = istekOku(g.istek), eski = await db.prepare("SELECT id FROM orders WHERE request_id = ?").bind(istek).first(); if (eski) return json({ id: eski.id });
  if (!KANALLAR.includes(g.kanal) || g.kanal === "site") throw new Hata(422, "Satışın nereden geldiğini seç.");
  if (!["bekliyor", "odendi", "teslim"].includes(g.durum)) throw new Hata(422, "Durumu seç.");
  if (!Array.isArray(g.kalemler) || !g.kalemler.length || g.kalemler.length > 30) throw new Hata(422, "En az bir satır ekle.");
  const ad = metin(g.ad, 80); if (ad.length < 2) throw new Hata(422, "Müşterinin adını yaz.");
  const simdi = Date.now(), gun = gunOku(g.tarih, "Satış tarihi"), bugun = gunOku(gunYaz(simdi)); if (gun > bugun) throw new Hata(422, "Satış tarihi ileri bir gün olamaz.");
  const tarih = gun === bugun ? simdi : gun + GUN / 2, { ayar, K, U, stok } = await yukle(db);
  const kalemler = g.kalemler.map((x) => {
    const qty = sayiOku(x?.adet, "Adet", { min: 1, max: 9999 }), unit = sayiOku(x.birim, "Satış fiyatı", { max: 100000000 });
    if (x.tur === "bileklik") { const t = tasarimCoz(x.tasarim, K); if (!t) throw new Hata(422, "Atölye bağlantısı okunamadı. Tasarım tamamlanmış olmalı; adresi atölyeden yeniden kopyala."); return bileklikKalemi(x.tasarim, t, unit, qty); }
    const key = x.tur === "urun" ? urunAnahtari(x.slug) : String(x.key), isim = kalemAdi(key, U); if (!isim) throw new Hata(422, "Satılan ürünü seç.");
    if (x.tur === "urun") return { kind: "urun", ref: x.slug, title: isim, detail: U[x.slug].size, unit, qty, parca: { [key]: 1 } };
    return { kind: "boncuk", ref: key, title: isim, detail: "", unit, qty, parca: { [key]: 1 } };
  });
  const eksik = yetmeyenler(kalemler, stok, U); if (eksik.length) throw new Hata(409, `Stok yetmiyor. ${eksik.map((e) => `${e.ad}: stokta ${e.var}, gereken ${e.gerek}`).join("; ")}. Elinde varsa önce Stok sayfasından düzelt.`);
  const ara = kalemler.reduce((a, k) => a + k.unit * k.qty, 0), kargo = sayiOku(g.kargo ?? 0, "Kargo ücreti", { max: 10000000 });
  let tel = metin(g.tel, 24); const t = tel.replace(/\D/g, "").replace(/^(90|0)(?=5\d{9}$)/, ""); if (/^5\d{9}$/.test(t)) tel = `0${t}`;
  const token = [...crypto.getRandomValues(new Uint8Array(24))].map((b) => b.toString(16).padStart(2, "0")).join("");
  const o = { token, request_id: istek, status: g.durum, name: ad, phone: tel, email: "", city: metin(g.il, 30), district: metin(g.ilce, 40), address: metin(g.adres, 300), admin_note: metin(g.not, 1000), subtotal: ara, shipping: kargo, total: ara + kargo,
    bank: ayar.iban ? JSON.stringify({ ad: ayar.hesap_ad, iban: ayar.iban, banka: ayar.banka }) : "null", contract: "", ip_hash: "", channel: g.kanal, paid_at: g.durum === "bekliyor" ? null : tarih, created_at: tarih, updated_at: simdi, due_at: tarih + ayar.odeme_gun * GUN };
  try { await db.batch(siparisSorgulari(db, o, kalemler, +ayar.sarf || 0)); } catch (e) { if (stokHatasi(e)) throw new Hata(409, "Stok bu arada değişti. Sayfayı yenileyip yeniden dene."); throw e; }
  const { id } = await db.prepare("SELECT id FROM orders WHERE token = ?").bind(token).first(); return json({ id, no: no(id) }, 201);
}

/* ───────── Mal alımı ───────── */
async function alimEkle(req, db) {
  const g = await govde(req, 60000), istek = istekOku(g.istek), eski = await db.prepare("SELECT id FROM purchases WHERE request_id = ?").bind(istek).first(); if (eski) return json({ id: eski.id });
  if (!Array.isArray(g.satirlar) || !g.satirlar.length || g.satirlar.length > 100) throw new Hata(422, "En az bir satır ekle.");
  const simdi = Date.now(); if (gunOku(g.gun, "Alım tarihi") > simdi) throw new Hata(422, "Alım tarihi ileri bir gün olamaz.");
  const U = await urunAdlari(db), satirlar = g.satirlar.map((x) => {
    const ad = kalemAdi(String(x?.key), U); if (!ad) throw new Hata(422, "Her satırda alınan malı seç.");
    const paket = sayiOku(x.paket, `${ad}, miktar`, { min: 1, max: 100000 }), ici = sayiOku(x.ici, `${ad}, dizideki adet`, { min: 1, max: 10000 }), tutar = sayiOku(x.tutar, `${ad}, tutar`);
    return { key: x.key, paket, ici, adet: sayiOku(paket * ici, `${ad}, adet`, { min: 1, max: 1000000 }), tutar };
  });
  const ek = sayiOku(g.ek ?? 0, "Ek masraf"), mal = satirlar.reduce((a, s) => a + s.tutar, 0), pay = masrafDagit(satirlar.map((s) => s.tutar), ek);
  const veri = JSON.stringify(satirlar.map((s, i) => [s.key, s.paket, s.ici, s.adet, s.tutar, s.tutar + pay[i], varsayilanEsik(s.key)])), ALIM = "(SELECT id FROM purchases WHERE request_id = ?1)";
  await db.batch([
    db.prepare("INSERT INTO purchases (request_id, supplier, day, goods, extra, total, note, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)").bind(istek, metin(g.tedarikci, 80), g.gun, mal, ek, mal + ek, metin(g.not, 500), simdi),
    db.prepare(`INSERT INTO purchase_lines (purchase_id, key, packs, per, qty, amount, cost) SELECT ${ALIM}, value->>0, value->>1, value->>2, value->>3, value->>4, value->>5 FROM json_each(?2) ORDER BY key`).bind(istek, veri),
    db.prepare(`INSERT INTO stock_moves (key, delta, value, reason, purchase_id, created_at) SELECT key, qty, cost, 'alis', purchase_id, ?2 FROM purchase_lines WHERE purchase_id = ${ALIM} ORDER BY id`).bind(istek, simdi),
    db.prepare(`INSERT INTO stock (key, qty, value, unit_cost, threshold, updated_at) SELECT value->>0, SUM(value->>3), SUM(value->>5), SUM(value->>5) * 1.0 / SUM(value->>3), MAX(value->>6), ?2 FROM json_each(?1) WHERE true GROUP BY value->>0
      ON CONFLICT (key) DO UPDATE SET qty = qty + excluded.qty, unit_cost = (value + excluded.value) * 1.0 / (qty + excluded.qty), value = value + excluded.value, updated_at = excluded.updated_at`).bind(veri, simdi),
  ]);
  const { id } = await db.prepare("SELECT id FROM purchases WHERE request_id = ?").bind(istek).first(); return json({ id }, 201);
}
/* Alım yalnız ardından o mallardan çıkış olmadıysa geri alınabilir; yoksa ortalama maliyet bozulur. */
async function alimSil(id, db) {
  const simdi = Date.now(), ACIK = "EXISTS (SELECT 1 FROM purchases WHERE id = ?2 AND cancelled_at IS NULL)";
  const sonuc = await db.batch([
    db.prepare(`INSERT INTO stock_moves (key, delta, value, reason, purchase_id, created_at) SELECT key, -delta, -value, 'alis_iptal', purchase_id, ?1 FROM stock_moves WHERE purchase_id = ?2 AND reason = 'alis' AND ${ACIK}
      AND NOT EXISTS (SELECT 1 FROM stock_moves a JOIN stock_moves s ON s.key = a.key AND s.id > a.id WHERE a.purchase_id = ?2 AND a.reason = 'alis' AND s.reason NOT IN ('alis', 'alis_iptal'))
      AND NOT EXISTS (SELECT 1 FROM stock_moves WHERE purchase_id = ?2 AND key NOT IN (SELECT key FROM stock))`).bind(simdi, id),
    db.prepare(ISLE(`SELECT key, SUM(delta) d, SUM(value) v FROM stock_moves WHERE purchase_id = ?2 AND reason = 'alis_iptal' AND ${ACIK} GROUP BY key`)).bind(simdi, id),
    // Kalem yalnız bu alımla açılmıştıysa kart da kalkar: yanlış seçilen taş "tükendi" görünmesin
    db.prepare("DELETE FROM stock WHERE qty = 0 AND key IN (SELECT key FROM purchase_lines WHERE purchase_id = ?1) AND NOT EXISTS (SELECT 1 FROM stock_moves m WHERE m.key = stock.key AND m.purchase_id IS NOT ?1)").bind(id),
    db.prepare("UPDATE purchases SET cancelled_at = ?1 WHERE id = ?2 AND cancelled_at IS NULL AND EXISTS (SELECT 1 FROM stock_moves WHERE purchase_id = ?2 AND reason = 'alis_iptal')").bind(simdi, id),
  ]);
  if (!sonuc.at(-1).meta.changes) throw new Hata(409, "Alım silinemedi: daha önce silinmiş ya da bu mallardan sonradan satış veya sayım yapılmış. Yanlışı Stok sayfasında “Düzelt” ile gider.");
  return json({ tamam: true });
}

/* ───────── Sayım ve maliyet düzeltmesi ───────── */
async function sayim(req, db) {
  const g = await govde(req), key = String(g.key), ad = kalemAdi(key, await urunAdlari(db)); if (!ad) throw new Hata(422, "Kalemi seç.");
  const adet = sayiOku(g.adet, "Adet", { max: 1000000 }), esik = sayiOku(g.esik ?? varsayilanEsik(key), "Kritik eşik", { max: 100000 }), not = metin(g.not, 200), simdi = Date.now();
  const toplam = g.deger == null ? null : sayiOku(g.deger, "Maliyet"), s = await db.prepare("SELECT qty, value, unit_cost FROM stock WHERE key = ?").bind(key).first();
  if ((s?.qty ?? null) !== (g.eski ?? null)) throw new Hata(409, s ? "Stok bu arada değişti. Sayfayı yenileyip yeniden dene." : "Bu kalemin stok kartı yok.");
  if (!adet && toplam) throw new Hata(422, "Adet 0 iken maliyet yazılamaz.");
  if (!s) {
    if (adet && toplam == null) throw new Hata(422, "Eldeki malın birim maliyetini yaz.");
    await db.batch([db.prepare("INSERT INTO stock (key, qty, value, unit_cost, threshold, updated_at) VALUES (?, ?, ?, ?, ?, ?)").bind(key, adet, toplam || 0, adet ? toplam / adet : 0, esik, simdi),
      db.prepare("INSERT INTO stock_moves (key, delta, value, reason, note, created_at) VALUES (?, ?, ?, 'acilis', ?, ?)").bind(key, adet, toplam || 0, not, simdi)]);
    return json({ tamam: true });
  }
  const birim = s.qty ? s.value / s.qty : s.unit_cost; if (adet && toplam == null && !s.qty && !birim) throw new Hata(422, "Bu kalemin maliyeti bilinmiyor, birim maliyet yaz.");
  const deger = !adet ? 0 : toplam ?? (adet === s.qty ? s.value : Math.round(birim * adet)), fark = adet !== s.qty || deger !== s.value;
  if (fark && not.length < 2) throw new Hata(422, "Düzeltmenin sebebini yaz (sayım, kırık, yanlış giriş…).");
  const SABIT = "WHERE key = ?1 AND qty = ?2 AND value = ?3";
  const sonuc = await db.batch([
    ...(fark ? [db.prepare(`INSERT INTO stock_moves (key, delta, value, reason, note, created_at) SELECT key, ?4 - qty, ?5 - value, 'sayim', ?6, ?7 FROM stock ${SABIT}`).bind(key, s.qty, s.value, adet, deger, not, simdi)] : []),
    db.prepare(`UPDATE stock SET qty = ?4, value = ?5, unit_cost = CASE WHEN ?4 > 0 THEN ?5 * 1.0 / ?4 ELSE unit_cost END, threshold = ?6, updated_at = ?7 ${SABIT}`).bind(key, s.qty, s.value, adet, deger, esik, simdi),
  ]);
  if (!sonuc.at(-1).meta.changes) throw new Hata(409, "Stok bu arada değişti. Sayfayı yenileyip yeniden dene."); return json({ tamam: true });
}

/** Panelin stok yolları; tanımadığı yolda undefined döner. */
export async function stokYollari(req, env, yol) {
  const db = env.DB, post = req.method === "POST", q = new URL(req.url).searchParams;
  if (yol === "satis" && post) return satisEkle(req, db);
  if (yol === "sayim" && post) return sayim(req, db);
  if (yol === "alim" && post) return alimEkle(req, db);
  if (yol === "stok-birak" && post) {
    const { key } = await govde(req, 2000), r = await db.prepare("DELETE FROM stock WHERE key = ? AND qty = 0").bind(String(key)).run();
    if (!r.meta.changes) throw new Hata(409, "Yalnız stoğu 0 olan kalemin takibi bırakılabilir."); return json({ tamam: true });
  }
  if (yol === "hareketler" && !post) {
    const once = +q.get("once") || Number.MAX_SAFE_INTEGER, key = q.get("key");
    const { results } = await db.prepare(`SELECT id, key, delta, value, reason, order_id, purchase_id, note, created_at FROM stock_moves WHERE id < ?1 ${key ? "AND key = ?2" : ""} ORDER BY id DESC LIMIT 60`).bind(...(key ? [once, key] : [once])).all(), U = await urunAdlari(db, true);
    return json({ hareketler: results.map((m) => ({ ...m, ad: kalemAdi(m.key, U) || m.key, no: m.order_id && no(m.order_id) })) });
  }
  if (yol === "alimlar" && !post) {
    const once = +q.get("once") || Number.MAX_SAFE_INTEGER;
    const { results } = await db.prepare("SELECT id, supplier, day, goods, extra, total, note, cancelled_at, (SELECT json_group_array(key) FROM purchase_lines WHERE purchase_id = purchases.id) keys FROM purchases WHERE id < ? ORDER BY id DESC LIMIT 50").bind(once).all(), U = await urunAdlari(db, true);
    return json({ alimlar: results.map(({ keys, ...a }) => ({ ...a, mallar: JSON.parse(keys).map((k) => kalemAdi(k, U) || k) })) });
  }
  const m = yol.match(/^alim\/(\d{1,9})(\/sil)?$/);
  if (m && post && m[2]) { await govde(req, 2000); return alimSil(+m[1], db); }
  if (m && !post && !m[2]) {
    const a = await db.prepare("SELECT id, supplier, day, goods, extra, total, note, created_at, cancelled_at FROM purchases WHERE id = ?").bind(+m[1]).first(); if (!a) throw new Hata(404, "Alım bulunamadı.");
    const { results } = await db.prepare("SELECT key, packs, per, qty, amount, cost FROM purchase_lines WHERE purchase_id = ? ORDER BY id").bind(a.id).all(), U = await urunAdlari(db, true); return json({ ...a, satirlar: results.map((s) => ({ ...s, ad: kalemAdi(s.key, U) || s.key })) });
  }
}
