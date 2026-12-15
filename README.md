# Taş Şifası — tassifasi.com

Doğal taşlar ve kristaller için vitrin sitesi. Siparişler şimdilik **WhatsApp** üzerinden alınır:
ziyaretçi ürünleri “Sipariş listem”e ekler, liste tek dokunuşla hazır bir WhatsApp mesajına dönüşür.

- **Bağımlılık yok.** Yalnızca Node.js (20+) ile derlenir; npm paketi kurulmaz.
- **Animasyonlar:** GSAP 3.15 (ScrollTrigger, SplitText, DrawSVG, Flip), `src/assets/vendor/gsap` içinde.
- **Yayın:** `npm run deploy` siteyi derleyip `gh-pages` dalına gönderir; GitHub Pages bu daldan yayın yapar.
  Alan adı (tassifasi.com) Cloudflare DNS'ten GitHub Pages'e yönlendirilmiştir.

## Çalıştırma

```bash
npm run dev     # derler, http://localhost:4321 adresinde açar, değişiklikleri izler
npm run build   # yalnızca dist/ klasörünü üretir
npm run deploy  # derler ve canlıya alır (gh-pages dalı)
```

## Klasörler

```
src/
  data/
    site.json        İletişim: WhatsApp, Instagram, şehir, site adresi
    products.json    Ürünler (ad, taş, kategori, fiyat, boyut, rozet, stok, açıklama)
    stones.json      Taş rehberi (anlamı, çakra, burç, niyet, bakım, illüstrasyon renkleri)
    taxonomy.json    Kategoriler, niyetler, çakralar, burçlar
  templates/         Sayfa şablonları (JS şablon dizgeleri)
  lib/art.mjs        Ürün illüstrasyonu üreteci (gerçek fotoğraf yokken kullanılır)
  lib/emblem.mjs     Ana sayfadaki animasyonlu amblem
  assets/            CSS, JS, fontlar, logo dosyaları, GSAP
build.mjs            Derleyici + geliştirme sunucusu
deploy.mjs           Yayın betiği (dist/ → gh-pages dalı)
```

## Sık yapılan değişiklikler

**Fiyat / stok / ürün eklemek:** `src/data/products.json`.

```json
{ "slug": "ametist-bileklik", "name": "Ametist Bileklik · 8 mm", "stone": "ametist",
  "category": "bileklikler", "art": "bileklik", "price": 420, "size": "8 mm boncuk",
  "badge": "Yeni", "featured": true, "stock": "var", "note": "Kısa açıklama" }
```

- `price: null` yazarsanız “Fiyat sorunuz” görünür.
- `stock`: `"var"` ya da `"az"` (“Son birkaç adet” rozeti).
- `featured: true` olanlar ana sayfadaki “Öne çıkan taşlar”da çıkar.
- Set ürünlerde `stone` yerine `"stones": ["ametist", "pembe-kuvars"]` kullanılır.
- `art`: `ham`, `kule`, `yuvarlanmis`, `bileklik`, `kolye`, `kure`, `kalp`, `cubuk`, `set`.

**Gerçek ürün fotoğrafı eklemek:** fotoğrafı `src/assets/img/urunler/` içine koyun (kare, en az 1000 px,
`.webp` önerilir) ve ürüne ekleyin:

```json
"images": ["/assets/img/urunler/ametist-bileklik-1.webp", "/assets/img/urunler/ametist-bileklik-2.webp"]
```

Fotoğraf varsa illüstrasyonun yerine geçer, “görsel temsilidir” notu kalkar; birden çok fotoğrafta küçük görseller çıkar.

**Telefon, Instagram, adres:** `src/data/site.json`.

## Yayın

1. Değişikliği kaydedin ve kaynak kodu gönderin: `git commit -am "…" && git push`
2. Canlıya alın: `npm run deploy` (GitHub Pages yaklaşık 1 dakikada günceller).

İsterseniz her push'ta otomatik yayın için GitHub Actions eklenebilir; bunun için GitHub CLI oturumuna
`workflow` yetkisi gerekir: `gh auth refresh -h github.com -s workflow`.

DNS (Cloudflare, `tassifasi.com` bölgesi): kök alan adı GitHub Pages IP'lerine (A/AAAA), `www` ise
`sercan-works.github.io` adresine (CNAME) yönlenir. Kayıtlar “DNS only” (gri bulut) durumdadır; HTTPS
sertifikasını GitHub verir.

## E-ticarete geçiş için notlar

- Ürün verisi tek kaynaktan (`products.json`) geliyor; derleme ayrıca `/data/products.json` üretir.
  Sepet (sipariş listesi) açılırken güncel ad/fiyatı bu adresten okur. Bir API'ye geçildiğinde yalnızca
  bu adres değiştirilebilir.
- Sipariş listesi tarayıcıda `localStorage` (`tassifasi:list:v1`) içinde `{slug, name, price, img, qty}` olarak tutulur;
  ödeme adımı eklendiğinde aynı yapı sepet olarak kullanılabilir.
- Ürün adresleri kalıcıdır: `/urun/<slug>/`. Yeni sistemde aynı adresleri korumak SEO için önemlidir.
- E-ticarete geçerken mesafeli satış sözleşmesi, ön bilgilendirme formu, iade koşulları ve KVKK metinleri eklenmelidir.

## İçerik hakkında

Taş anlamları, çakra ve burç eşleşmeleri geleneksel inanışlara dayanır; sitede tıbbi iddia bulunmaz ve her
sayfada bu yönde bir uyarı vardır. Yeni metin yazarken “tedavi eder / iyileştirir” gibi ifadelerden kaçının.
