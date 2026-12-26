// Panelden ürün yönetimi ve Worker'ın ürettiği sayfalar.
import test from "node:test"; import assert from "node:assert/strict"; import { randomUUID } from "node:crypto"; import { kur, secenek } from "./kur.mjs"; import { kisaAd } from "../worker/urun.js"; import { CIZIMLER } from "../src/lib/ctx.mjs";

const URUN = { ad: "Ametist Kolye", kategori: "kolyeler", taslar: ["ametist"], cizim: "kolye", boyut: "4 cm", etiket: "", aciklama: "Gümüş zincirli.", oneCikan: false, gizli: false, kurus: 45000, fotolar: [] };
const JPG = (n = 1) => new Blob([new Uint8Array([0xff, 0xd8, 0xff, 0xe0, n])]), form = (a = JPG(1), b = JPG(2)) => { const f = new FormData(); f.append("buyuk", a, "b.jpg"); f.append("kucuk", b, "k.jpg"); return f; };

test("Kısa ad Türkçe harfleri çevirir", () => { assert.equal(kisaAd("Şifalı Çiğdem IŞIĞI · 6 mm"), "sifali-cigdem-isigi-6-mm"); assert.equal(kisaAd("İĞNE  Öz"), "igne-oz"); assert.equal(kisaAd("★"), "urun"); assert.ok(kisaAd("a ".repeat(80)).length <= 60); });

test("Eski ürünler göçle gelir; ana sayfa, koleksiyon, rehber ve ürün sayfaları açılır", secenek, async () => {
  const { al, db } = await kur(); assert.equal(db.prepare("SELECT COUNT(*) n FROM products").get().n, 29);
  const [ana, kol, reh, tek, set] = await Promise.all(["/", "/koleksiyon/", "/tas-rehberi/", "/urun/ametist-kule/", "/urun/cakra-seti/"].map((y) => al(y)));
  for (const s of [ana, kol, reh, tek, set]) { assert.equal(s.durum, 200); assert.match(s.tur, /text\/html/); assert.match(s.metin, /site\.css\?v=deneme/); assert.doesNotMatch(s.metin, /undefined|\[object|NaN/); assert.equal(s.basliklar.get("X-Frame-Options"), "SAMEORIGIN"); }
  assert.equal(kol.metin.match(/data-product /g).length, 29); assert.match(ana.metin, /Öne çıkan/); assert.match(set.metin, /Setteki taşlar/); assert.match(tek.metin, /Fiyat sorunuz/); assert.match(reh.metin, /Bu taştan ürünler \(/);
  const yon = await al("/koleksiyon?kategori=setler"); assert.equal(yon.durum, 301); assert.equal(yon.basliklar.get("Location"), "https://x.test/koleksiyon/?kategori=setler");
  assert.equal((await al("/urun/yok/")).durum, 404); assert.match((await al("/hakkimizda/")).metin, /<title>statik<.*kategori=ham-taslar">Ham Taşlar<.*kategori=setler">Setler &amp; Hediyeler</); assert.equal((await al("/", { method: "HEAD" })).metin, "");
  // Her ürünün çizimi açılıyor
  for (const u of [...kol.metin.matchAll(/src="(\/cizim\/[^"]+)"/g)].map((m) => m[1])) { const c = await al(u); assert.equal(c.durum, 200, u); assert.match(c.tur, /svg/); assert.doesNotMatch(c.metin, /undefined|NaN/); }
});

test("Her çizim, tek taşla da çok taşla da ve yalnız atölyede olan taşla da çizilir", secenek, async () => {
  const { al } = await kur(); for (const c of Object.keys(CIZIMLER)) for (const t of ["ametist", "dumanli-kuvars", "ametist+sitrin+obsidyen", "ametist+sitrin+obsidyen+hematit+selenit+malahit+yesim+karneol+sodalit+akuamarin".replace("+sodalit", "")]) { const r = await al(`/cizim/${c}/${t}/x.svg`); assert.equal(r.durum, 200, `${c} ${t}`); assert.doesNotMatch(r.metin, /undefined|NaN/, `${c} ${t}`); }
  for (const y of ["/cizim/yok/ametist/x.svg", "/cizim/ham/yok/x.svg", "/cizim/ham/constructor/x.svg", "/cizim/ham/ametist/x.png"]) assert.equal((await al(y)).durum, 404, y);
});

test("Panelden eklenen ürün hemen sitede görünür; adı ve fiyatı değişir, adresi değişmez", secenek, async () => {
  const { p, al, cagir, stok } = await kur();
  const a = await p("urun", URUN), b = await p("urun", URUN); assert.equal(a.slug, "ametist-kolye"); assert.equal(b.slug, "ametist-kolye-2");
  const s = await al("/urun/ametist-kolye/"); assert.equal(s.durum, 200); assert.match(s.metin, /450 ₺/); assert.match(s.metin, /"price":450,"priceCurrency":"TRY"/);
  assert.ok((await al("/koleksiyon/")).metin.indexOf('data-slug="ametist-kolye-2"') < (await al("/koleksiyon/")).metin.indexOf('data-slug="ametist-ham-kume"')); // yeni ürün başta
  assert.match((await al("/sitemap.xml")).metin, /\/urun\/ametist-kolye\//); assert.ok(JSON.parse((await al("/data/products.json")).metin).some((u) => u.slug === "ametist-kolye" && u.price === 450));
  await p("urun", { ...URUN, slug: a.slug, ad: "Mor Kolye", kurus: null, taslar: ["dumanli-kuvars"], oneCikan: true }); const y = (await al("/urun/ametist-kolye/")).metin; assert.match(y, /Mor Kolye/); assert.match(y, /Fiyat sorunuz/); assert.doesNotMatch(y, /undefined|"offers"|<dt>Burç|tas-rehberi\/#dumanli/); assert.match((await al("/")).metin, /Mor Kolye/);
  // Alım, satış ve stok yeni ürünü tanır; biten ürün "Tükendi" görünür
  const K = "urun:ametist-kolye", gun = new Date(Date.now() + 3 * 3600000).toISOString().slice(0, 10); await p("alim", { istek: randomUUID(), tedarikci: "", gun, ek: 0, satirlar: [{ key: K, paket: 2, ici: 1, tutar: 20000 }] });
  assert.match((await al("/urun/ametist-kolye/")).metin, /Son 2 adet/);
  await p("satis", { istek: randomUUID(), kanal: "elden", durum: "teslim", ad: "Ali", tarih: gun, kargo: 0, kalemler: [{ tur: "urun", slug: a.slug, adet: 2, birim: 45000 }] }); assert.deepEqual(stok(K), [0, 0]);
  assert.match((await al("/urun/ametist-kolye/")).metin, /disabled>.*Tükendi/); assert.equal((await p("rapor?bas=" + gun + "&son=" + gun)).urunler[0].ad, "Mor Kolye");
  // Hatalı girişler
  for (const [g, h] of [[{ ad: "ab" }, /adını/], [{ kategori: "constructor" }, /Kategori/], [{ taslar: [] }, /taş/], [{ taslar: ["yok"] }, /taş/], [{ cizim: "x" }, /Çizim/], [{ kurus: -5 }, /tutar/], [{ fotolar: ["../x"] }, /Fotoğraf/]]) { const r = await cagir("panel/urun", { ...URUN, ...g }); assert.equal(r.durum, 422, JSON.stringify(g)); assert.match(r.hata, h); }
  assert.equal((await cagir("panel/urun", { ...URUN, slug: "yok" })).durum, 404);
});

test("Panelden gelen metin sayfada kod olarak çalışmaz", secenek, async () => {
  const { p, al } = await kur(), x = `</script><img src=x onerror="alert(1)">`; const { slug } = await p("urun", { ...URUN, ad: `Taş ${x}`, aciklama: x, etiket: "<b>x", boyut: x, oneCikan: true });
  for (const y of ["/", "/koleksiyon/", `/urun/${slug}/`]) { const m = (await al(y)).metin; assert.doesNotMatch(m, /<img src=x|<b>x/, y); }
  JSON.parse((await al(`/urun/${slug}/`)).metin.match(/ld\+json">(.+?)<\/script>/)[1]);
});

test("Fotoğraf: yükleme, kapak, kaldırılınca depodan silinme", secenek, async () => {
  const { p, al, cagir, env } = await kur(); const a = (await p("foto", form())).kimlik, b = (await p("foto", form())).kimlik; assert.equal(env.FOTO.m.size, 4); assert.equal(env.FOTO.m.get(`b/${a}.jpg`).o.httpMetadata.contentType, "image/jpeg");
  const { slug } = await p("urun", { ...URUN, fotolar: [a, b] }), s = (await al(`/urun/${slug}/`)).metin; assert.match(s, new RegExp(`og:image" content="https://tassifasi.com/foto/b/${a}.jpg`)); assert.match(s, /product__thumbs/); assert.match((await al("/koleksiyon/")).metin, new RegExp(`/foto/k/${a}.jpg`)); assert.match((await al("/")).metin, new RegExp(`cat__media has-photo"><img src="/foto/k/${a}`));
  const f = await al(`/foto/k/${a}.jpg`); assert.equal(f.durum, 200); assert.equal(f.tur, "image/jpeg"); assert.match(f.basliklar.get("Cache-Control"), /immutable/); for (const y of [`/foto/k/${"0".repeat(24)}.jpg`, "/foto/k/../b/x.jpg", `/foto/x/${a}.jpg`]) assert.equal((await al(y)).durum, 404, y);
  await p("urun", { ...URUN, slug, fotolar: [b] }); assert.deepEqual([...env.FOTO.m.keys()].sort(), [`b/${b}.jpg`, `k/${b}.jpg`]);
  assert.equal((await cagir("panel/foto", form(new Blob(["<svg onload=alert(1)>"])))).durum, 422); assert.equal((await cagir("panel/foto", {})).durum, 415); assert.equal(env.FOTO.m.size, 2);
  await p("urun-sil", { slug }); assert.equal(env.FOTO.m.size, 0);
});

test("Gizlenen ve silinen ürün siteden kalkar; stoğu olan silinmez, eski kayıtlarda adı durur", secenek, async () => {
  const { p, al, cagir } = await kur(), S = "ametist-kule", K = `urun:${S}`;
  await p("urunler", { urunler: [{ slug: S, kurus: 30000, gizli: true }] }); assert.equal((await al(`/urun/${S}/`)).durum, 404); assert.doesNotMatch((await al("/koleksiyon/")).metin, new RegExp(`data-slug="${S}"`)); assert.equal((await cagir("katalog")).urun[S].gizli, true);
  await p("urunler", { urunler: [{ slug: S, kurus: 30000, gizli: false }] }); assert.match((await al(`/urun/${S}/`)).metin, /300 ₺/);
  await p("sayim", { key: K, eski: null, adet: 1, deger: 9000, esik: 1 }); const r = await cagir("panel/urun-sil", { slug: S }); assert.equal(r.durum, 409); assert.match(r.hata, /stokta 1 adedi/);
  await p("sayim", { key: K, eski: 1, adet: 0, not: "kırıldı" }); await p("urun-sil", { slug: S }); assert.equal((await al(`/urun/${S}/`)).durum, 404); assert.equal((await cagir("katalog")).urun[S], undefined); assert.ok(!(await p("veri")).urunler.some((u) => u.slug === S));
  assert.equal((await p(`hareketler?key=${K}`)).hareketler[0].ad, "Ametist Kristal Kule"); assert.equal((await cagir("panel/sayim", { key: K, eski: null, adet: 1, deger: 1 })).durum, 422); assert.equal((await cagir("panel/urun-sil", { slug: S })).durum, 404);
  assert.equal((await p("urun", { ...URUN, ad: "Ametist Kule" })).slug, "ametist-kule-2"); // eski adres yeniden kullanılmaz
});

test("Veritabanı yanıt vermezse ana sayfa yine açılır; oturumsuz ürün işlemi yapılamaz", secenek, async () => {
  const { al, env, db } = await kur(); const kotu = { ...env.DB, prepare: () => { throw new Error("deneme: D1 kapalı"); } }, DB = env.DB, hata = console.error; console.error = () => {};
  try { env.DB = kotu; assert.equal((await al("/")).durum, 200); assert.equal((await al("/koleksiyon/")).durum, 503); assert.match((await al("/iletisim/")).metin, /Tüm koleksiyon/); } finally { env.DB = DB; console.error = hata; }
  db.exec("DELETE FROM sessions"); for (const y of ["urun", "urun-sil", "urunler", "foto", "kategori", "kategori-sil", "kategori-sira"]) assert.equal((await al(`/api/panel/${y}`, { method: "POST", headers: { Origin: "https://x.test", "Content-Type": "application/json" }, body: "{}" })).durum, 401, y);
});

test("Kategori: eklenir, ürünü olunca sitede görünür, adı ve sırası değişir", secenek, async () => {
  const { p, al, cagir } = await kur(), K = { ad: "Şifalı Küpeler", aciklama: "Küçük <taşlar>.", cizim: "kalp" }, adlar = (m) => [...m.matchAll(/class="chip" type="button" data-cat="([^"]+)"/g)].map((x) => x[1]);
  const { slug } = await p("kategori", K); assert.equal(slug, "sifali-kupeler"); assert.deepEqual((await p("veri")).kategoriler.at(-1), { slug, ad: K.ad, aciklama: K.aciklama, cizim: "kalp" });
  for (const y of ["/", "/koleksiyon/", "/iletisim/"]) assert.doesNotMatch((await al(y)).metin, /Küpeler/, y); // boş kategori görünmez
  const u = await p("urun", { ...URUN, kategori: slug });
  for (const y of ["/", "/koleksiyon/", "/tas-rehberi/", `/urun/${u.slug}/`, "/iletisim/", "/odeme/"]) assert.match((await al(y)).metin, /kategori=sifali-kupeler">Şifalı Küpeler<\/a>/, y);
  const ana = (await al("/")).metin; assert.match(ana, /Küçük &lt;taşlar&gt;\./); assert.match(ana, /<span class="cat__count">1 ürün<\/span>\s*<span class="cat__title">Şifalı Küpeler/); assert.match((await al(`/urun/${u.slug}/`)).metin, /"category":"Şifalı Küpeler"/);
  // Yeni ad adresi değiştirmez; sıra her yerde değişir
  await p("kategori", { ...K, slug, ad: "Küpeler & Halhallar" }); const once = adlar((await al("/koleksiyon/")).metin); assert.equal(once.at(-1), slug); assert.equal(once.length, 7);
  const yeni = [slug, ...once.slice(0, -1)]; await p("kategori-sira", { slugler: yeni }); assert.deepEqual(adlar((await al("/koleksiyon/")).metin), yeni); assert.match((await al("/iletisim/")).metin, /<ul data-kategoriler><li><a href="\/koleksiyon\/\?kategori=sifali-kupeler">Küpeler &amp; Halhallar<\/a><\/li><li><a [^>]+>Ham Taşlar/);
  // Bütün ürünleri gizlenen kategori siteden kalkar
  await p("urunler", { urunler: [{ slug: u.slug, kurus: null, gizli: true }] }); assert.doesNotMatch((await al("/")).metin + (await al("/iletisim/")).metin, /Küpeler/);
  for (const [g, d, h] of [[{ ad: " " }, 422, /adını/], [{ cizim: "x" }, 422, /Çizim/], [{ ad: "KOLYELER" }, 409, /zaten var/], [{ slug: "yok", ad: "Yeni" }, 404, /bulunamadı/]]) { const r = await cagir("panel/kategori", { ...K, ...g }); assert.equal(r.durum, d, JSON.stringify(g)); assert.match(r.hata, h); }
});

test("Kategori silme: boşsa silinir, doluysa ürünleri başka kategoriye taşınır", secenek, async () => {
  const { p, al, cagir, db } = await kur(), n = (k) => db.prepare("SELECT COUNT(*) n FROM products WHERE category = ? AND deleted_at IS NULL").get(k).n;
  const { slug } = await p("kategori", { ad: "Boş", cizim: "ham" }); await p("kategori-sil", { slug }); assert.equal((await cagir("panel/kategori-sil", { slug })).durum, 404);
  for (const hedef of [undefined, "yok", "setler"]) { const r = await cagir("panel/kategori-sil", { slug: "setler", hedef }); assert.equal(r.durum, 409, hedef); assert.match(r.hata, /ürün var/); } assert.equal(n("setler"), 4);
  await p("kategori-sil", { slug: "setler", hedef: "kolyeler" }); assert.equal(n("setler"), 0); assert.equal(n("kolyeler"), 7); assert.equal((await al("/urun/cakra-seti/")).durum, 200);
  assert.ok(!(await p("veri")).kategoriler.some((k) => k.slug === "setler")); await p("urun-sil", { slug: "cakra-seti" }); assert.match((await al("/")).metin, /href="\/koleksiyon\/">Taş setleri/);
  assert.equal((await cagir("panel/urun", { ...URUN, kategori: "setler" })).durum, 422);
});
