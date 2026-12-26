// Mağaza API'si, bellekteki SQLite üzerinde uçtan uca: alım, maliyet, satış, stok düşümü, iptal, rapor.
import test from "node:test"; import assert from "node:assert/strict"; import { createHash, randomUUID } from "node:crypto"; import { readFileSync, readdirSync } from "node:fs";
import { masrafDagit, onerilenFiyat, marj, dizideKac, tasarimParcalari } from "../src/assets/js/maliyet.js";
import { bileklikFiyati, tasarimCoz, eksikAdi } from "../src/assets/js/fiyat.js";
const sqlite = await import("node:sqlite").catch(() => null), secenek = { skip: sqlite ? false : "node:sqlite için Node 22.5+ gerekir" };
const { default: worker } = await import("../worker/index.js");

/* D1'in kullandığımız yüzü */
function d1(db) {
  const hazir = (sql, v = []) => ({ bind: (...x) => hazir(sql, x), calistir() { const s = db.prepare(sql); if (s.columns().length) return { results: s.all(...v).map((r) => ({ ...r })), meta: { changes: 0 } }; return { results: [], meta: { changes: Number(s.run(...v).changes) } }; }, async all() { return this.calistir(); }, async run() { return this.calistir(); }, async first() { return this.calistir().results[0] ?? null; } });
  return { prepare: (sql) => hazir(sql), async batch(l) { db.exec("BEGIN"); try { const r = l.map((s) => s.calistir()); db.exec("COMMIT"); return r; } catch (e) { db.exec("ROLLBACK"); throw e; } } };
}
async function kur() {
  const db = new sqlite.DatabaseSync(":memory:"), klasor = new URL("../migrations/", import.meta.url); for (const f of readdirSync(klasor).sort()) db.exec(readFileSync(new URL(f, klasor), "utf8"));
  db.prepare("INSERT INTO settings VALUES ('panel_hash', ?)").run(createHash("sha256").update("gizli").digest("hex"));
  const env = { DB: d1(db) }; let cerez = "";
  const cagir = async (yol, veri) => { const r = await worker.fetch(new Request(`https://x.test/api/${yol}`, veri === undefined ? { headers: { Cookie: cerez } } : { method: "POST", headers: { "Content-Type": "application/json", Origin: "https://x.test", Cookie: cerez }, body: JSON.stringify(veri) }), env, { waitUntil() {} }); if (r.headers.get("Set-Cookie")) cerez = r.headers.get("Set-Cookie").split(";")[0]; return { durum: r.status, ...(await r.json()) }; };
  await cagir("panel/giris", { sifre: "gizli" });
  const p = async (yol, veri) => { const r = await cagir(`panel/${yol}`, veri); assert.ok(r.durum < 300, `${yol}: ${r.durum} ${r.hata}`); return r; };
  /* Defter ile bakiye her an tutmalı */
  const denk = () => { for (const s of db.prepare("SELECT s.key, s.qty, s.value, SUM(m.delta) d, SUM(m.value) v FROM stock s LEFT JOIN stock_moves m ON m.key = s.key GROUP BY s.key").all()) assert.deepEqual([s.qty, s.value], [s.d, s.v], s.key); };
  const stok = (k) => { denk(); const s = db.prepare("SELECT qty, value FROM stock WHERE key = ?").get(k); return s ? [s.qty, s.value] : null; };
  return { db, cagir, p, stok };
}
const A8 = "boncuk:ametist:yuvarlak:8", L8 = "boncuk:obsidyen:yuvarlak:8", bugun = new Date(Date.now() + 3 * 3600000).toISOString().slice(0, 10);
const alim = (satirlar, ek = 0) => ({ istek: randomUUID(), tedarikci: "Toptancı", gun: bugun, ek, satirlar: satirlar.map(([key, paket, ici, tutar]) => ({ key, paket, ici, tutar })) });
const satis = (kalemler, ek = {}) => ({ istek: randomUUID(), kanal: "whatsapp", durum: "odendi", ad: "Ayşe Yılmaz", tel: "0532 111 22 33", tarih: bugun, kargo: 0, kalemler, ...ek });

test("Ek masraf tutara göre bölünür, kuruş kaybolmaz", () => {
  assert.deepEqual(masrafDagit([100, 100, 100], 100), [34, 33, 33]); assert.deepEqual(masrafDagit([0, 0], 5), [3, 2]); assert.deepEqual(masrafDagit([300, 100], 0), [0, 0]); assert.deepEqual(masrafDagit([300, 100], 40), [30, 10]);
});
test("Fiyat önerisi, marj ve dizi boyu", () => { assert.equal(onerilenFiyat(208.33, 3), 650); assert.equal(onerilenFiyat(200, 3), 600); assert.equal(marj(1000, 250), 75); assert.equal(marj(0, 5), null); assert.equal(marj(100, null), null); assert.equal(dizideKac(8), 48); });

test("Alım stoğu ve ortalama maliyeti günceller; katalog maliyeti göstermez", secenek, async () => {
  const { p, cagir, stok } = await kur();
  await p("alim", alim([[A8, 3, 48, 36000], [L8, 2, 48, 12000]], 4800));
  assert.deepEqual(stok(A8), [144, 39600]); assert.deepEqual(stok(L8), [96, 13200]);
  const ikinci = alim([[A8, 1, 56, 20400]]); await p("alim", ikinci); assert.deepEqual(stok(A8), [200, 60000]); // birim 300
  await p("alim", ikinci); assert.deepEqual(stok(A8), [200, 60000]); // çift gönderim ikinci kez yazmaz
  const v = await p("veri"); assert.equal(v.stok[A8].unit_cost, 300); assert.equal(v.K.stok[A8], 200);
  const k = await cagir("katalog"); assert.equal(k.stok[A8], 200); assert.doesNotMatch(JSON.stringify(k), /unit_cost|value|maliyet|sarf/);
  assert.equal((await cagir("panel/alim", alim([["boncuk:yok:yuvarlak:8", 1, 1, 1]]))).durum, 422);
  assert.equal((await cagir("panel/alim", alim([["boncuk:ametist:yuvarlak:08", 1, 1, 1]]))).durum, 422);
});

test("Site siparişi taşları ve ara boncukları düşer, maliyeti yazar; iptal aynısını geri koyar", secenek, async () => {
  const { p, cagir, stok, db } = await kur(), M = "metal:altin";
  await p("alim", alim([[A8, 1, 100, 25000], [L8, 1, 30, 1000], [M, 1, 50, 5000]]));
  await p("boncuk", { fiyatlar: { ametist: { 8: 1000 }, "obsidyen": { 8: 500 } } });
  await p("ayarlar", { acik: true, hesap_ad: "A B", iban: "TR330006100519786457841326", satici_ad: "A B", satici_adres: "Bandırma", satici_tel: "0545", satici_eposta: "a@b.co", kargo: 5000, iscilik: 10000, sarf: 1500, metal_altin: 300 });
  const K = await cagir("katalog"); assert.equal(K.acik, true);
  const ac = K.kodlar, kod = (s) => Object.keys(ac).find((c) => ac[c] === s);
  let tasarim, t; for (let n = 14; n < 30 && !t; n++) { tasarim = new URLSearchParams({ mm: 8, b: 16, u: "rahat", a: 2, m: "altin", s: "y", d: Array.from({ length: n }, (_, i) => kod(i % 3 ? "ametist" : "obsidyen")).join("") }).toString(); t = tasarimCoz(tasarim, K); }
  const parca = tasarimParcalari(t), a = parca[A8], l = parca[L8]; assert.equal(parca[M], 2);
  const birim = bileklikFiyati(t, K).kurus, musteri = { ad: "Ayşe Yılmaz", tel: "05321112233", eposta: "a@b.co", il: "Ankara", ilce: "Çankaya", adres: "Deneme Mah. 1. Sokak No 2" };
  const ver = (adet) => cagir("siparis", { istek: randomUUID(), onay: true, beklenen: birim * adet + 5000, sepet: [{ tasarim, adet }], musteri });
  const cok = await ver(Math.ceil(30 / l) + 1); assert.equal(cok.durum, 409); assert.match(cok.hata, /Obsidyen/); assert.deepEqual(stok(A8), [100, 25000]);
  const r = await ver(1); assert.equal(r.durum, 201, r.hata);
  assert.deepEqual(stok(A8), [100 - a, 25000 - 250 * a]); assert.deepEqual(stok(M), [48, 4800]); const lav = stok(L8)[1]; assert.equal(stok(L8)[0], 30 - l);
  const o = await p("siparis/1"); assert.equal(o.kalemler[0].cost, 250 * a + (1000 - lav) + 200 + 1500);
  // Ödenmemiş sipariş ciro sayılmaz
  assert.equal((await p("ozet")).ay.ciro, 0); await p("siparis/1", { durum: "odendi" });
  let z = await p("ozet"); assert.deepEqual([z.ay.ciro, z.ay.maliyet, z.ay.belirsiz, z.ay.siparis], [birim, o.kalemler[0].cost, 0, 1]); assert.equal(z.gunler.at(-1).ciro, birim);
  await p("siparis/1", { durum: "iptal" }); assert.deepEqual([stok(A8), stok(L8), stok(M)], [[100, 25000], [30, 1000], [50, 5000]]);
  await p("siparis/1", { durum: "iptal", not: "x" }); assert.deepEqual(stok(A8), [100, 25000]); // ikinci kez geri yüklemez
  assert.equal((await p("ozet")).ay.ciro, 0);
  // Atölye, stoğu yetmeyen tasarımı adıyla söyler
  const f = bileklikFiyati(t, { ...K, stok: { [A8]: 3, [L8]: 0 } }); assert.equal(f.kurus, null); assert.deepEqual(f.eksik.map((e) => eksikAdi(e, () => "Taş")).sort(), ["Taş (stokta 3 adet)", "Taş (tükendi)"]);
  assert.equal(db.prepare("SELECT COUNT(*) n FROM orders").get().n, 1);
});

test("Panel satışı: aynı taş iki satırda, stok sıfırlanınca değer de sıfırlanır", secenek, async () => {
  const { p, cagir, stok } = await kur(); await p("alim", alim([[A8, 1, 7, 1000]]));
  const s = await p("satis", satis([{ tur: "boncuk", key: A8, adet: 3, birim: 500 }, { tur: "boncuk", key: A8, adet: 4, birim: 400 }]));
  assert.deepEqual(stok(A8), [0, 0]); const o = await p(`siparis/${s.id}`); assert.equal(o.kalemler.reduce((a, k) => a + k.cost, 0), 1000); assert.equal(o.phone, "05321112233"); assert.equal(o.channel, "whatsapp");
  const az = await cagir("panel/satis", satis([{ tur: "boncuk", key: A8, adet: 1, birim: 500 }])); assert.equal(az.durum, 409); assert.match(az.hata, /stokta 0, gereken 1/);
  // Kullanılamaz iade: stok artmaz, maliyet kayıp olarak rapora geçer
  await p(`siparis/${s.id}`, { durum: "iptal", stoga: false }); assert.deepEqual(stok(A8), [0, 0]);
  const r = await p(`rapor?bas=${bugun}&son=${bugun}`); assert.equal(r.toplam.ciro, 0); assert.equal(r.stokFarki, -1000); assert.equal(r.alim.tutar, 1000);
});

test("Alım yalnız ardından çıkış yoksa silinir", secenek, async () => {
  const { p, cagir, stok } = await kur(), a = await p("alim", alim([[A8, 1, 10, 1000]])), b = await p("alim", alim([[A8, 1, 10, 5000], [L8, 1, 5, 500]]));
  await p(`alim/${b.id}/sil`, {}); assert.deepEqual(stok(A8), [10, 1000]); assert.equal(stok(L8), null); // yalnız o alımla açılan kart kalkar
  assert.equal((await cagir(`panel/alim/${b.id}/sil`, {})).durum, 409);
  await p("satis", satis([{ tur: "boncuk", key: A8, adet: 1, birim: 500 }])); assert.equal((await cagir(`panel/alim/${a.id}/sil`, {})).durum, 409); assert.deepEqual(stok(A8), [9, 900]);
  assert.equal((await p(`rapor?bas=${bugun}&son=${bugun}`)).alim.tutar, 1000);
});

test("Sayım: açılış, eksik, maliyet düzeltmesi, takibi bırakma", secenek, async () => {
  const { p, cagir, stok } = await kur(), U = "urun:ametist-kule";
  assert.equal((await cagir("panel/sayim", { key: U, eski: null, adet: 4 })).durum, 422); await p("sayim", { key: U, eski: null, adet: 4, deger: 40000, esik: 2 }); assert.deepEqual(stok(U), [4, 40000]);
  assert.equal((await cagir("panel/sayim", { key: U, eski: 4, adet: 3 })).durum, 422); assert.equal((await cagir("panel/sayim", { key: U, eski: 9, adet: 3, not: "kırık" })).durum, 409);
  await p("sayim", { key: U, eski: 4, adet: 3, not: "kırık" }); assert.deepEqual(stok(U), [3, 30000]); await p("sayim", { key: U, eski: 3, adet: 3, deger: 24000, not: "fatura düzeltmesi" }); assert.deepEqual(stok(U), [3, 24000]);
  assert.equal((await cagir("panel/stok-birak", { key: U })).durum, 409); await p("sayim", { key: U, eski: 3, adet: 0, not: "bitti" }); assert.deepEqual(stok(U), [0, 0]);
  await p("sayim", { key: U, eski: 0, adet: 2, not: "bulundu" }); assert.deepEqual(stok(U), [2, 16000]); // son bilinen maliyetle
  await p("sayim", { key: U, eski: 2, adet: 0, not: "bitti" }); await p("stok-birak", { key: U }); assert.equal(stok(U), null);
  assert.equal((await p(`hareketler?key=${U}`)).hareketler.length, 6);
});

test("Rapor: maliyeti bilinmeyen satış kâra katılmaz; arama Türkçe harflerle çalışır", secenek, async () => {
  const { p, cagir } = await kur(); await p("alim", alim([["urun:ametist-kule", 2, 1, 20000]]));
  await p("satis", satis([{ tur: "urun", slug: "ametist-kule", adet: 1, birim: 25000 }, { tur: "urun", slug: "ametist-bileklik", adet: 2, birim: 30000 }], { ad: "Şule Işık", kanal: "elden", durum: "teslim", kargo: 7000 }));
  await p("satis", satis([{ tur: "urun", slug: "ametist-kule", adet: 1, birim: 25000 }], { durum: "bekliyor" }));
  const r = await p(`rapor?bas=${bugun}&son=${bugun}`); assert.deepEqual([r.toplam.ciro, r.toplam.maliyet, r.toplam.belirsiz, r.toplam.siparis], [85000, 10000, 60000, 1]); assert.equal(r.kanallar[0].kanal, "elden"); assert.equal(r.aylar.at(-1).ciro, 85000);
  for (const ara of ["şule", "IŞIK", "ışık", "TS-1001", "1001", "0532"]) assert.ok((await p(`siparisler?ara=${encodeURIComponent(ara)}`)).siparisler.some((s) => s.name === "Şule Işık"), ara);
  assert.equal((await p(`siparisler?ara=${encodeURIComponent("%")}`)).siparisler.length, 0); assert.equal((await p("musteriler?sirala=harcama")).musteriler[0].harcama, 92000); assert.equal((await p("kargo")).siparisler.length, 0);
  assert.equal((await cagir("panel/satis", satis([{ tur: "urun", slug: "ametist-kule", adet: 1, birim: 100 }], { tarih: "2099-01-01" }))).durum, 422);
  assert.equal((await worker.fetch(new Request("https://x.test/api/panel/rapor?bas=2026-01-01&son=2026-01-31"), { DB: { prepare: () => { throw new Error("oturumsuz sorgu"); } } }, {})).status, 401);
});
