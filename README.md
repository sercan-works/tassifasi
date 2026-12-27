# Taşname — tasname.com

Doğal taşlar ve kristaller için mağaza sitesi. Satış anahtarı kapalıyken siparişler **WhatsApp** üzerinden alınır:
ziyaretçi ürünleri “Sipariş listem”e ekler, liste tek dokunuşla hazır bir WhatsApp mesajına dönüşür.

- **Bağımlılık yok.** Yalnızca Node.js (20+) ile derlenir; npm paketi kurulmaz.
- **Animasyonlar:** GSAP 3.15 (ScrollTrigger, SplitText, DrawSVG, Flip), `src/assets/vendor/gsap` içinde.
- **Yayın:** Cloudflare Workers (statik dosyalar + Worker), D1 veritabanı ve R2 fotoğraf deposu. Repo Cloudflare'e bağlıdır: `main` dalına her push'ta
  Cloudflare `node build.mjs` ile siteyi derler ve `npx wrangler deploy` ile `tassifasi` Worker'ına yayınlar.

## Çalıştırma

```bash
npm run dev     # derler, Worker'ı yerel veritabanıyla http://localhost:8787 adresinde açar, değişiklikleri izler
npm run build   # yalnızca dist/ klasörünü üretir (ürün gösteren sayfalar burada değildir, onları Worker üretir)
npm test        # hesaplar, kesim ölçüleri, JS sözdizimi, mağaza ve stok (mağaza testleri Node 22.5+ ister, eskisinde atlanır)
```

## Klasörler

```
src/
  data/
    site.json        İletişim: WhatsApp, Instagram, şehir, site adresi
    stones.json      Taş rehberi (anlamı, çakra, burç, niyet, bakım, illüstrasyon renkleri)
    taxonomy.json    Niyetler, çakralar, burçlar
    calc.json        Burç/sayı/niyet eşleşmeleri, rehberdeki taşların atölye ayarları
    atolye-taslari.json  Yalnız atölyede kullanılan taşlar (rehber sayfası yok)
  templates/         Sayfa şablonları (JS şablon dizgeleri); hem derleyici hem Worker kullanır
  lib/ctx.mjs        Şablonların ortak verisi
  lib/art.mjs        Ürün çizimi üreteci (fotoğraf yokken kullanılır)
  lib/emblem.mjs     Ana sayfadaki animasyonlu amblem
  assets/            CSS, JS, fontlar, logo dosyaları, GSAP
build.mjs            Derleyici (sabit sayfalar ve dosyalar)
worker/              Ürün gösteren sayfalar, mağaza ve panel API'si
migrations/          Veritabanı şeması
wrangler.jsonc       Worker ayarları (hangi yolların Worker'a gittiği, D1, R2, 404 sayfası, sondaki /)
```

## Sık yapılan değişiklikler

**Ürün, fotoğraf, fiyat, stok:** Panel → Ürünler. Kaydedilen değişiklik sitede hemen görünür, yayın gerekmez.

- “Ürün ekle”: ad, kategori, taş(lar), boyut, açıklama, etiket, fiyat ve en çok 8 fotoğraf. İlk fotoğraf kapaktır.
- Ürünün adresi (`/urun/…/`) ilk addan türer ve ad değişse de aynı kalır. Silinen ürünün adresi yeniden kullanılmaz.
- Çakra, niyet, burç ve bakım bilgisi seçilen taştan gelir (`stones.json`, `atolye-taslari.json`). Birden çok taş seçilen ürün set sayılır.
- Fotoğrafı olmayan ürün, seçilen çizimle görünür. Fiyatı boş ürün “Fiyat sorunuz” yazar.

**Kategoriler:** Panel → Kategoriler. Eklenir, adı ve kısa açıklaması değişir, oklarla sıralanır. Ürün formundaki “Yeni kategori” de aynı pencereyi açar.

- İçinde sitede görünen ürün olmayan kategori sitede çıkmaz.
- Kategorinin bağlantısı (`/koleksiyon/?kategori=…`) ilk addan türer, ad değişse de aynı kalır.
- Dolu kategori silinirken ürünleri seçilen başka bir kategoriye taşınır.
- Ana sayfadaki kapak, kategorideki öne çıkan fotoğraflı üründür; fotoğraf yoksa bir ürünün çizimidir.

**Telefon, Instagram, adres:** `src/data/site.json`.

## 3B sayfalar ve hesaplar

- **`/atolye/`** Bileklik Atölyesi, **`/tas-haritam/`** kişisel taş tarifi, ana sayfa girişi: three.js 0.188 (`src/assets/vendor/three`, tek dosyaya küçültülmüş).
- Bütün hesaplar tarayıcıda yapılır (`src/assets/js/calc.js`); doğum bilgisi hiçbir yere gönderilmez. `npm test` ile sınanır.
- **Hangi burca, sayıya, niyete hangi taş?** Hepsi `src/data/calc.json` içinde; ilk sıradaki taş ana taştır. `weights` puan ağırlıkları, `beads` atölyede kullanılabilen taşlardır (`code` paylaşılan bağlantılarda geçer, değiştirmeyin).
- Taş dokuları `src/assets/js/3d/stones.js` içindeki gölgelendiriciyle üretilir; renkler `stones.json` ve `atolye-taslari.json` paletlerinden gelir.
- **Kesimler:** 25 kesimin adı, ölçüsü ve bağlantı kodu `src/assets/js/bicim.js` tablosunda, 3B geometrisi `src/assets/js/3d/bicim-geo.js` içindedir. Kaç boncuk sığdığı bu tablodan hesaplanır; ikisi uyuşmazsa `npm test` hata verir. `kod` paylaşılan bağlantılarda geçer, değiştirmeyin.
- **Atölyeye taş eklemek:** `atolye-taslari.json` içine bir kayıt. `code` iki harfli ve benzersiz olmalı; `kind` doku türü, `palette` renkler, `density` ağırlık içindir. Panelde fiyat satırı kendiliğinden açılır.

## Yayın

Değişikliği `main` dalına göndermeniz yeterli: `git commit -am "…" && git push`.
Cloudflare → Workers & Pages → **tassifasi** → Deployments ekranında derleme 1–2 dakikada tamamlanır.

- Worker: `tassifasi` (alan adları: `tasname.com`, `www.tasname.com`; `www` adresi kök alan adına 301 ile yönlenir; eski `tassifasi.com` da aynı sayfaya 301 ile yönlenir).
  Alan adları Cloudflare panelinde Worker'a bağlı (Settings → Domains & Routes), `wrangler.jsonc` içinde değil;
  `www` yönlendirmesi alan adının Redirect Rules bölümünde. Önizleme adresi: `tassifasi.sercantas1026.workers.dev`.
- Dağıtım: Workers Builds. Derleme komutu `node build.mjs`, dağıtım komutu `npx wrangler deploy`, dal `main`.
- Önbellek ve güvenlik başlıkları derleme sırasında `dist/_headers` dosyasına yazılır (`build.mjs`).
- Bulunamayan adreslerde `404.html` 404 durum koduyla döner; `/koleksiyon` gibi adresler `/koleksiyon/` adresine yönlenir.

## Mağaza

- Sabit sayfalar `dist/`ten gelir. Ana sayfa, `/koleksiyon/`, `/urun/*`, `/tas-rehberi/`, site haritası ve `/data/products.json` her istekte `worker/sayfa.js` içinde, aynı şablonlarla üretilir. Öteki sabit sayfaların alt menüsündeki kategorileri de Worker yazar. `/api/*` `worker/index.js`'ten gelir.
- Veriler D1 veritabanında (`migrations/`), tutarlar kuruştur. Ürün fotoğrafları R2'de (`tassifasi-urunler`): tarayıcı her fotoğrafı iki boy JPEG'e çevirip yükler (`b/` ürün sayfası, `k/` kart), site `/foto/…` adresinden sunar.
- **Panel:** `/panel/`. Genel bakış, kâr raporu, siparişler, kargo, müşteriler, stok, mal alımı, ürünler, kategoriler, boncuk fiyatları, ayarlar.
  Arayüz `src/assets/js/panel.js` ve `src/assets/js/panel/`, stil `src/assets/css/panel.css`, sunucu `worker/` (`index.js` yollar ve siparişler, `stok.js` stok ve alım, `urun.js` ürün, fotoğraf ve kategori, `rapor.js` listeler ve raporlar).
- **Satış anahtarı:** Panel → Ayarlar → “Siteden satış açık”. Kapalıyken site WhatsApp listesiyle çalışır. IBAN, satıcı bilgileri ve kargo ücreti dolmadan açılmaz.
- Bileklik fiyatı `src/assets/js/fiyat.js` içindedir; tarayıcı ve sunucu aynı kodu kullanır, kesin tutarı sunucu hesaplar.
- Boncuk fiyatı yuvarlak kesim içindir; öteki kesimler Ayarlar → “Kesim farkları (%)” ile hesaplanır. Farkı boş kesim satışa kapalıdır.
- Fiyatı boş taş/çap atölyede satışa kapalıdır. Stok kartı olmayan ürün ve taş sayılmaz, sınırsız satılır.
- Ödeme havale/EFT'dir; panelden “Ödeme geldi” ile onaylanır.
- Yeni siparişte satıcıya e-posta gider (`worker/eposta.js`, gönderen `siparis@tasname.com`). Alıcı panelden ayarlanır, Cloudflare'de doğrulanmış olmalıdır. Müşteriye e-posta gönderilmez.
- Panel şifresi veritabanında yalnız SHA-256 özetiyle durur (`settings.panel_hash`); bu yüzden uzun ve rastgele olmalıdır.
- Şema değişikliği yayınla gelmez: önce `npx wrangler d1 migrations apply tassifasi --remote`.

### Stok, maliyet ve kâr

- **Mal alımı** stoğu artırır ve maliyeti belirler. Boncuk dizi olarak girilebilir (dizi × dizideki boncuk). Kargo, gümrük gibi ek masraf satırlara tutarları oranında bölünür.
- **Birim maliyet** ağırlıklı ortalamadır: stok değeri / stok adedi (`src/assets/js/maliyet.js`). Alış fiyatı değişince ortalama kendiliğinden kayar; geçmiş satışların maliyeti değişmez.
- **Satış** (siteden ya da panelde “Satış ekle”) stoktan düşer; bileklikte her boncuk ve ara boncuk ayrı düşer. Yetmeyen stokla sipariş açılmaz. Site siparişi ödeme beklerken de stoğu ayırır.
- **İptal ve iade** stoğu eski değeriyle geri yükler; “Ürünler stoğa geri dönsün” kapatılırsa mal kayıp sayılır.
- **Ciro**, ödemesi gelen ve iptal edilmeyen siparişlerin ürün tutarıdır; ödeme gününe yazılır, kargo ücreti girmez. **Brüt kâr** = ciro − satılan malın maliyeti (bileklikte Ayarlar'daki sarf dahil). Genel giderler ve ödenen kargo hesapta yoktur.
- Alımı ya da açılış stoğu girilmemiş malın maliyeti bilinmez; bu satışlar kâra katılmaz, raporda ayrıca yazılır.
- Stoktaki her değişiklik `stock_moves` tablosuna yazılır, `stock` güncel bakiyedir. İkisini elle değiştirmeyin; düzeltme panelde Stok → “Düzelt”.

## İçerik hakkında

Taş anlamları, çakra ve burç eşleşmeleri geleneksel inanışlara dayanır; sitede tıbbi iddia bulunmaz ve her
sayfada bu yönde bir uyarı vardır. Yeni metin yazarken “tedavi eder / iyileştirir” gibi ifadelerden kaçının.
