// Taş Şifası mağaza API'si. Statik sayfalar ASSETS'ten sunulur; buraya yalnız /api/* gelir.
import iller from "../src/data/cities.json" with { type: "json" };
import { tasarimCoz, bileklikFiyati, eksikAdi, kargoUcreti, tl, MM } from "../src/assets/js/fiyat.js";
import { urunAnahtari } from "../src/assets/js/maliyet.js";
import { Hata, json, govde, metin, kurusOku, istekOku, yukle, no, urunler, TAS, URUN, BONCUK, DURUMLAR, AYARLAR, ZORUNLU, GUN } from "./ortak.js";
import { siparisSorgulari, iadeSorgulari, bileklikKalemi, yetmeyenler, stokHatasi, stokYollari } from "./stok.js";
import { raporYollari } from "./rapor.js";
import { sozlesme } from "./sozlesme.js";
import { siparisEpostasi, denemeEpostasi } from "./eposta.js";

const OTURUM = 14 * GUN;
const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
const sha = async (s) => hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)));
const rastgele = (n = 24) => hex(crypto.getRandomValues(new Uint8Array(n)));
/** İki özeti sabit sürede karşılaştırır (ikisi de 64 haneli SHA-256). */
const ayni = (a, b) => { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; };

const ipOzeti = (req) => sha("tassifasi:" + (req.headers.get("CF-Connecting-IP") || "yerel"));

/* ───────── Sepet ───────── */
function sepetHesapla(liste, K, stok) {
  if (!Array.isArray(liste) || !liste.length || liste.length > 30) throw new Hata(400, "Sepet boş ya da çok kalabalık.");
  const kalemler = liste.map((x) => {
    const qty = x?.adet; if (!Number.isInteger(qty) || qty < 1 || qty > 20) throw new Hata(400, "Geçersiz adet.");
    if (x.tasarim != null) {
      const t = tasarimCoz(x.tasarim, K); if (!t) throw new Hata(400, "Bileklik tasarımı okunamadı. Atölyede açıp yeniden ekleyin.");
      const f = bileklikFiyati(t, K); if (!f.kurus) throw new Hata(409, `Bu bileklikteki bazı parçalar şu an satışta değil ya da yetmiyor: ${f.eksik.map((e) => eksikAdi(e, (s) => TAS[s])).join(", ")}.`);
      return bileklikKalemi(x.tasarim, t, f.kurus, qty);
    }
    const u = typeof x.slug === "string" && Object.hasOwn(URUN, x.slug) ? URUN[x.slug] : null, f = u && K.urun[x.slug];
    if (!u || !f?.kurus || f.gizli) throw new Hata(409, `${u ? u.name : "Bir ürün"} şu an satışta değil.`);
    return { kind: "urun", ref: x.slug, title: u.name, detail: u.size || "", unit: f.kurus, qty, parca: { [urunAnahtari(x.slug)]: 1 } };
  });
  const az = yetmeyenler(kalemler, stok); if (az.length) throw new Hata(409, az.map((e) => (e.var ? `${e.ad}: stokta ${e.var} adet var.` : `${e.ad} tükendi.`)).join(" "));
  const ara = kalemler.reduce((a, k) => a + k.unit * k.qty, 0), kargo = kargoUcreti(ara, K.ayar);
  return { kalemler, ara, kargo, toplam: ara + kargo };
}

function musteriOku(m, zorunlu) {
  const al = (k, max) => metin(m?.[k], max);
  const v = { ad: al("ad", 80), tel: al("tel", 24), eposta: al("eposta", 120), il: al("il", 30), ilce: al("ilce", 40), adres: al("adres", 300), not: al("not", 400) };
  if (!zorunlu) return v;
  let t = v.tel.replace(/\D/g, ""); if (t.startsWith("90")) t = t.slice(2); if (t.startsWith("0")) t = t.slice(1);
  const h = {};
  if (v.ad.length < 5 || !v.ad.includes(" ")) h.ad = "Ad ve soyadını yaz.";
  if (!/^5\d{9}$/.test(t)) h.tel = "Cep telefonunu 05xx xxx xx xx biçiminde yaz.";
  if (!EPOSTA.test(v.eposta)) h.eposta = "Geçerli bir e-posta yaz.";
  if (!Object.hasOwn(iller, v.il)) h.il = "İl seç.";
  if (v.ilce.length < 2) h.ilce = "İlçeni yaz.";
  if (v.adres.length < 10) h.adres = "Mahalle, sokak ve kapı numarasını yaz.";
  if (Object.keys(h).length) throw new Hata(422, "Formda eksik ya da hatalı alanlar var.", { alanlar: h });
  v.tel = `0${t}`; return v;
}

const EPOSTA = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Satıcıya yeni sipariş haberi. Sipariş zaten kayıtlıdır; e-posta gitmezse müşteri etkilenmez, hata loga yazılır. */
async function haberVer(env, token, kime, m, sepet, kok) {
  try {
    const { id } = await env.DB.prepare("SELECT id FROM orders WHERE token = ?").bind(token).first();
    await env.EPOSTA.send({ to: kime, ...siparisEpostasi({ no: no(id), m, sepet, link: `${kok}/panel/#siparis-${id}` }) });
  } catch (e) { console.error(JSON.stringify({ olay: "siparis-eposta", kod: e?.code, hata: String(e?.message || e) })); }
}

async function siparisVer(req, env, ctx) {
  const g = await govde(req), db = env.DB, onizle = g.onizle === true;
  if (!onizle) {
    istekOku(g.istek); // Aynı form iki kez gönderilirse ikinci sipariş açılmaz
    const eski = await db.prepare("SELECT token FROM orders WHERE request_id = ?").bind(g.istek).first(); if (eski) return json({ token: eski.token });
  }
  const { ayar, K, stok } = await yukle(db);
  if (!K.acik) throw new Hata(409, "Şu an siteden sipariş alamıyoruz. WhatsApp'tan yazabilirsiniz.");
  const sepet = sepetHesapla(g.sepet, K, stok), m = musteriOku(g.musteri, !onizle), simdi = Date.now(), belge = sozlesme(ayar, m, sepet, simdi);
  if (onizle) return json({ ara: sepet.ara, kargo: sepet.kargo, toplam: sepet.toplam, sozlesme: belge });
  if (g.onay !== true) throw new Hata(422, "Sözleşmeyi onaylaman gerekiyor.", { alanlar: { onay: "Devam etmek için onayla." } });
  if (g.beklenen !== sepet.toplam) throw new Hata(409, `Fiyatlar güncellendi. Yeni toplam: ${tl(sepet.toplam)}. Kontrol edip yeniden gönder.`, { yenile: true });
  const ip = await ipOzeti(req), son = await db.prepare("SELECT COUNT(*) n FROM orders WHERE ip_hash = ? AND created_at > ?").bind(ip, simdi - 3600000).first();
  if (son.n >= 8) throw new Hata(429, "Kısa sürede çok fazla sipariş verildi. Lütfen WhatsApp'tan yazın.");
  const token = rastgele(), banka = JSON.stringify({ ad: ayar.hesap_ad, iban: ayar.iban, banka: ayar.banka });
  const o = { token, request_id: g.istek, name: m.ad, phone: m.tel, email: m.eposta, city: m.il, district: m.ilce, address: m.adres, note: m.not, subtotal: sepet.ara, shipping: sepet.kargo, total: sepet.toplam, bank: banka, contract: belge, ip_hash: ip, created_at: simdi, updated_at: simdi, due_at: simdi + ayar.odeme_gun * GUN };
  try {
    await db.batch(siparisSorgulari(db, o, sepet.kalemler, +ayar.sarf || 0));
  } catch (e) {
    const eski = await db.prepare("SELECT token FROM orders WHERE request_id = ?").bind(g.istek).first(); if (eski) return json({ token: eski.token });
    if (stokHatasi(e)) throw new Hata(409, "Ürünlerden biri az önce tükendi. Sepetini kontrol et.", { yenile: true });
    throw e;
  }
  if (ayar.bildirim) ctx.waitUntil(haberVer(env, token, ayar.bildirim, m, sepet, new URL(req.url).origin));
  return json({ token }, 201);
}

async function siparisGoster(token, env) {
  if (!/^[0-9a-f]{48}$/.test(token || "")) throw new Hata(404, "Sipariş bulunamadı.");
  const o = await env.DB.prepare("SELECT * FROM orders WHERE token = ?").bind(token).first(); if (!o) throw new Hata(404, "Sipariş bulunamadı.");
  const { results } = await env.DB.prepare("SELECT kind, ref, title, detail, unit, qty FROM order_items WHERE order_id = ? ORDER BY id").bind(o.id).all();
  return json({ no: no(o.id), durum: o.status, ad: o.name, il: o.city, ilce: o.district, ara: o.subtotal, kargo: o.shipping, toplam: o.total, banka: o.status === "bekliyor" ? JSON.parse(o.bank) : null, son: o.due_at, tarih: o.created_at, tasiyici: o.carrier, takip: o.tracking, sozlesme: o.contract, kalemler: results });
}

/* ───────── Panel ───────── */
const CEREZ = "ts_panel";
const cerez = (req) => (req.headers.get("Cookie") || "").split(/;\s*/).find((c) => c.startsWith(CEREZ + "="))?.slice(CEREZ.length + 1) || "";
const cerezYaz = (req, v, sn) => `${CEREZ}=${v}; Path=/api/panel; HttpOnly; SameSite=Strict; Max-Age=${sn}${new URL(req.url).protocol === "https:" ? "; Secure" : ""}`;

async function giris(req, env) {
  const { sifre } = await govde(req, 2000), db = env.DB, ip = await ipOzeti(req), simdi = Date.now();
  const n = await db.prepare("SELECT COUNT(*) n FROM login_attempts WHERE ip_hash = ? AND at > ?").bind(ip, simdi - 900000).first();
  if (n.n >= 8) throw new Hata(429, "Çok fazla deneme yapıldı. 15 dakika sonra yeniden dene.");
  const kayit = await db.prepare("SELECT value FROM settings WHERE key = 'panel_hash'").first();
  if (!kayit || !ayni(await sha(String(sifre ?? "")), kayit.value)) { await db.prepare("INSERT INTO login_attempts (ip_hash, at) VALUES (?, ?)").bind(ip, simdi).run(); throw new Hata(401, "Şifre yanlış."); }
  const t = rastgele(32);
  await db.batch([db.prepare("INSERT INTO sessions (hash, expires_at) VALUES (?, ?)").bind(await sha(t), simdi + OTURUM), db.prepare("DELETE FROM sessions WHERE expires_at < ?").bind(simdi), db.prepare("DELETE FROM login_attempts WHERE at < ? OR ip_hash = ?").bind(simdi - GUN, ip)]);
  return json({ tamam: true }, 200, { "Set-Cookie": cerezYaz(req, t, OTURUM / 1000) });
}

export function ibanGecerli(s) { // TR + 24 hane, mod 97
  if (!/^TR\d{24}$/.test(s)) return false;
  let k = 0; for (const c of s.slice(4) + "2927" + s.slice(2, 4)) k = (k * 10 + +c) % 97; return k === 1;
}

async function panel(req, env, yol) {
  const db = env.DB, t = cerez(req), post = req.method === "POST";
  const oturum = t && (await db.prepare("SELECT 1 FROM sessions WHERE hash = ? AND expires_at > ?").bind(await sha(t), Date.now()).first());
  if (!oturum) throw new Hata(401, "Giriş yap.");
  if (yol === "cikis" && post) { await db.prepare("DELETE FROM sessions WHERE hash = ?").bind(await sha(t)).run(); return json({ tamam: true }, 200, { "Set-Cookie": cerezYaz(req, "", 0) }); }
  if (yol === "veri" && !post) {
    const { ayar, K, eksik, stok } = await yukle(db), { results } = await db.prepare("SELECT status, COUNT(*) n, SUM(total) t FROM orders GROUP BY status").all();
    return json({ ayar, eksik, acik: K.acik, K, stok, sayilar: results, taslar: Object.keys(BONCUK).map((s) => ({ slug: s, ad: TAS[s] })), urunler: urunler.map((u) => ({ slug: u.slug, ad: u.name, ...(K.urun[u.slug] || { kurus: null, stok: null, gizli: false }) })) });
  }
  const yanit = (await raporYollari(req, env, yol, DURUMLAR)) || (await stokYollari(req, env, yol)); if (yanit) return yanit;
  const eslesme = yol.match(/^siparis\/(\d{1,9})$/);
  if (eslesme) {
    const id = +eslesme[1], o = await db.prepare("SELECT * FROM orders WHERE id = ?").bind(id).first(); if (!o) throw new Hata(404, "Sipariş bulunamadı.");
    if (!post) { const { results } = await db.prepare("SELECT kind, ref, title, detail, unit, qty, cost FROM order_items WHERE order_id = ? ORDER BY id").bind(id).all(); const { ip_hash, request_id, ...a } = o; return json({ ...a, no: no(id), kalemler: results }); }
    const g = await govde(req), durum = g.durum ?? o.status, al = (k, eski, max) => (g[k] === undefined ? eski : String(g[k]).trim().slice(0, max));
    if (!DURUMLAR.includes(durum)) throw new Hata(422, "Geçersiz durum.");
    if (o.status === "iptal" && durum !== "iptal") throw new Hata(409, "İptal edilen sipariş yeniden açılamaz.");
    const simdi = Date.now(), odendi = durum === "bekliyor" ? null : durum === "iptal" ? o.paid_at : o.paid_at ?? simdi;
    const guncelle = db.prepare("UPDATE orders SET status = ?, carrier = ?, tracking = ?, admin_note = ?, paid_at = ?, updated_at = ? WHERE id = ? AND status = ?").bind(durum, al("tasiyici", o.carrier, 40), al("takip", o.tracking, 60), al("not", o.admin_note, 1000), odendi, simdi, id, o.status);
    const sonuc = await db.batch([...(durum === "iptal" && o.status !== "iptal" ? iadeSorgulari(db, id, o.status, g.stoga !== false, simdi) : []), guncelle]);
    if (!sonuc.at(-1).meta.changes) throw new Hata(409, "Sipariş bu arada değişti. Sayfayı yenile."); return json({ tamam: true });
  }
  if (yol === "boncuk" && post) { // Tablo tek sorguda yazılır: taş × çap yüzlerce hücre, D1 sorgu sayısını sınırlar
    const g = await govde(req, 60000), yaz = [], sil = [];
    for (const [tas, satir] of Object.entries(g.fiyatlar || {})) {
      if (!Object.hasOwn(BONCUK, tas)) throw new Hata(422, "Bilinmeyen taş.");
      for (const mm of MM) { if (!(mm in satir)) continue; const k = kurusOku(satir[mm], `${TAS[tas]} ${mm} mm`); if (k) yaz.push([tas, mm, k]); else sil.push([tas, mm]); }
    }
    await db.batch([
      db.prepare("INSERT INTO bead_prices (stone, mm, kurus) SELECT value->>0, value->>1, value->>2 FROM json_each(?1) WHERE true ON CONFLICT (stone, mm) DO UPDATE SET kurus = excluded.kurus").bind(JSON.stringify(yaz)),
      db.prepare("DELETE FROM bead_prices WHERE (stone, mm) IN (SELECT value->>0, value->>1 FROM json_each(?1))").bind(JSON.stringify(sil)),
    ]);
    return json({ tamam: true });
  }
  if (yol === "urunler" && post) {
    const g = await govde(req, 60000), is = [];
    for (const u of Array.isArray(g.urunler) ? g.urunler : []) {
      if (!Object.hasOwn(URUN, u?.slug)) throw new Hata(422, "Bilinmeyen ürün."); const k = kurusOku(u.kurus, URUN[u.slug].name);
      is.push(db.prepare("INSERT INTO products (slug, kurus, hidden) VALUES (?1, ?2, ?3) ON CONFLICT (slug) DO UPDATE SET kurus = ?2, hidden = ?3").bind(u.slug, k, u.gizli ? 1 : 0));
    }
    if (is.length) await db.batch(is); return json({ tamam: true });
  }
  if (yol === "ayarlar" && post) {
    const g = await govde(req), yeni = {};
    for (const [k, v] of Object.entries(g)) {
      const d = Object.hasOwn(AYARLAR, k) ? AYARLAR[k] : null; if (!d) throw new Hata(422, "Bilinmeyen ayar.");
      if (d.tur === "metin") yeni[k] = String(v ?? "").trim().slice(0, d.max || 120);
      else if (d.tur === "anahtar") yeni[k] = v ? "1" : "0";
      else if (d.tur === "yuzde" && (v === null || v === "")) yeni[k] = "";
      else if (d.tur === "kurus") yeni[k] = k === "kargo" && v === 0 ? "0" : String(kurusOku(v, "Tutar") ?? "");
      else { if (!Number.isInteger(v) || v < (d.min ?? 0) || v > d.max) throw new Hata(422, `Sayı ${d.min ?? 0} ile ${d.max} arasında olmalı.`); yeni[k] = String(v); }
    }
    if (yeni.iban) { yeni.iban = yeni.iban.replace(/\s/g, "").toUpperCase(); if (!ibanGecerli(yeni.iban)) throw new Hata(422, "IBAN hatalı. TR ile başlayan 26 karakteri kontrol et."); }
    if (yeni.bildirim && !EPOSTA.test(yeni.bildirim)) throw new Hata(422, "Bildirim e-postası hatalı.");
    if (yeni.acik === "1") { const { ayar } = await yukle(db), son = { ...ayar, ...yeni }, eksik = Object.keys(ZORUNLU).filter((k) => son[k] === ""); if (eksik.length) throw new Hata(422, `Satışı açmadan önce doldur: ${eksik.map((k) => ZORUNLU[k]).join(", ")}.`); }
    await db.prepare("INSERT INTO settings (key, value) SELECT key, value FROM json_each(?1) WHERE true ON CONFLICT (key) DO UPDATE SET value = excluded.value").bind(JSON.stringify(yeni)).run(); return json({ tamam: true });
  }
  if (yol === "deneme-eposta" && post) {
    await govde(req, 2000); const { ayar } = await yukle(db); if (!ayar.bildirim) throw new Hata(422, "Önce bildirim e-postasını yazıp kaydet.");
    try { await env.EPOSTA.send({ to: ayar.bildirim, ...denemeEpostasi(new URL(req.url).origin) }); }
    catch (e) {
      console.error(JSON.stringify({ olay: "deneme-eposta", kod: e?.code, hata: String(e?.message || e) }));
      throw new Hata(502, ["E_RECIPIENT_NOT_ALLOWED", "E_RECIPIENT_PLAN_RESTRICTED"].includes(e?.code) ? "Bu adres Cloudflare'de doğrulanmamış, e-posta gönderilemiyor." : `E-posta gönderilemedi (${e?.code || "bilinmeyen hata"}).`);
    }
    return json({ tamam: true });
  }
  throw new Hata(404, "Bulunamadı.");
}

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url), yol = url.pathname;
    if (!yol.startsWith("/api/")) return env.ASSETS.fetch(req);
    try {
      if (!["GET", "POST"].includes(req.method)) throw new Hata(405, "Desteklenmeyen istek.");
      if (req.method === "POST" && req.headers.get("Origin") !== url.origin) throw new Hata(403, "Geçersiz kaynak.");
      if (yol === "/api/katalog" && req.method === "GET") return json((await yukle(env.DB)).K);
      if (yol === "/api/siparis") return req.method === "POST" ? await siparisVer(req, env, ctx) : await siparisGoster(req.headers.get("X-Siparis"), env);
      if (yol === "/api/panel/giris" && req.method === "POST") return await giris(req, env);
      if (yol.startsWith("/api/panel/")) return await panel(req, env, yol.slice(11));
      throw new Hata(404, "Bulunamadı.");
    } catch (e) {
      if (e instanceof Hata) return json({ hata: e.message, ...e.ek }, e.status);
      console.error(JSON.stringify({ yol, metot: req.method, hata: String(e?.stack || e) }));
      return json({ hata: "Beklenmeyen bir sorun oldu. Biraz sonra yeniden dene." }, 500);
    }
  },
};
