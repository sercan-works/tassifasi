import { html, raw } from "../../lib/html.mjs";
import { icon } from "../parts.mjs";
import { layout } from "../layout.mjs";

const field = (id, label, attrs, cls = "") => html`<div class="f ${cls}"><label for="${id}">${label}</label><input id="${id}" name="${id}" ${raw(attrs)}><p class="f__err" data-err="${id}" id="${id}-err" hidden></p></div>`;

export function checkoutPage(ctx) {
  const content = html`<section class="store"><div class="container">
  <h1 class="display store__title">Siparişi tamamla</h1>
  <p class="store__empty" data-empty hidden></p>
  <form class="pay" data-pay novalidate hidden>
    <div>
      <h2 class="display">Teslimat</h2>
      <div class="pay__fields">
        ${field("ad", "Ad soyad", 'autocomplete="name" maxlength="80" required', "f--wide")}
        ${field("tel", "Cep telefonu", 'type="tel" autocomplete="tel" inputmode="tel" maxlength="24" placeholder="05xx xxx xx xx" required')}
        ${field("eposta", "E-posta", 'type="email" autocomplete="email" maxlength="120" required')}
        <div class="f"><label for="il">İl</label><select id="il" name="il" autocomplete="address-level1" required><option value="">Seç</option>${Object.keys(ctx.cities).map((c) => html`<option>${c}</option>`)}</select><p class="f__err" data-err="il" hidden></p></div>
        ${field("ilce", "İlçe", 'autocomplete="address-level2" maxlength="40" required')}
        <div class="f f--wide"><label for="adres">Açık adres</label><textarea id="adres" name="adres" rows="3" maxlength="300" autocomplete="street-address" required></textarea><p class="f__err" data-err="adres" hidden></p></div>
        <div class="f f--wide"><label for="not">Sipariş notu <small>isteğe bağlı</small></label><textarea id="not" name="not" rows="2" maxlength="400"></textarea></div>
      </div>
      <h2 class="display">Ödeme</h2>
      <p>Havale ya da EFT ile ödersin. Hesap bilgileri siparişten hemen sonra ekrana gelir; ödemen ulaşınca hazırlamaya başlarız.</p>
    </div>
    <aside class="sum">
      <h2 class="display">Sipariş özeti</h2>
      <ul data-items></ul>
      <dl><div><dt>Ara toplam</dt><dd data-ara></dd></div><div><dt>Kargo</dt><dd data-kargo></dd></div><div class="sum__total"><dt>Toplam</dt><dd data-toplam></dd></div></dl>
      <p class="sum__free" data-limit></p>
      <button class="link-btn" type="button" data-contract-open>Ön bilgilendirme ve satış sözleşmesini oku</button>
      <label class="check"><input type="checkbox" id="onay" name="onay"><span>Ön bilgilendirme formunu ve mesafeli satış sözleşmesini okudum, kabul ediyorum.</span></label>
      <p class="f__err" data-err="onay" hidden></p>
      <p class="sum__kvkk">Bilgilerini nasıl kullandığımız: <a href="/bilgilendirme/#kisisel-veriler" target="_blank">kişisel veriler</a>.</p>
      <p class="f__err" role="alert" data-form-err hidden></p>
      <button class="btn btn--lg btn--block" type="submit" data-submit>Siparişi onayla</button>
      <p class="sum__kvkk">Onayladığında ödeme yükümlülüğün doğar.</p>
    </aside>
  </form>
</div></section>
<dialog class="doc" data-contract><div class="doc__head"><h2 class="display">Satış sözleşmesi</h2><button class="icon-btn" type="button" data-contract-close aria-label="Kapat">${icon("close")}</button></div><pre data-contract-text></pre></dialog>`;
  return layout(ctx, { title: "Siparişi tamamla", path: "/odeme/", bodyClass: "is-store", noindex: true, styles: ["magaza.css"], scripts: ["odeme.js"], content });
}

export function orderPage(ctx) {
  const content = html`<section class="store"><div class="container order" data-order><p data-loading>Siparişin yükleniyor…</p></div></section>`;
  return layout(ctx, { title: "Siparişin", path: "/siparis/", bodyClass: "is-store", noindex: true, styles: ["magaza.css"], scripts: ["siparis.js"], content });
}

/* Panel simgeleri: 24'lük kutu, çizgi */
const SIMGE = {
  ev: '<path d="M3 11 12 4l9 7"/><path d="M5 10v10h14V10"/>', rapor: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>', grafik: '<path d="m3 17 6-6 4 4 8-9"/><path d="M15 6h6v6"/>', ciro: '<circle cx="12" cy="12" r="9"/><path d="M10 7v10c3.5 0 6-1.6 6-4.5M8 11.5l6-2.5M8 14.5l6-2.5"/>',
  siparis: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3Z"/><path d="M9 8h6M9 12h6"/>', kargo: '<path d="M3 6h11v10H3zM14 9h4l3 3v4h-7"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="18" r="2"/>', kisiler: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.9-3.4 3.4-5 6.5-5s5.6 1.6 6.5 5M16 4.5a3.5 3.5 0 0 1 0 7M18 15c2 .6 3 2.2 3.5 5"/>',
  kutu: '<path d="M3 7.5 12 3l9 4.5v9L12 21l-9-4.5v-9Z"/><path d="M3 7.5 12 12l9-4.5M12 12v9"/>', alim: '<path d="M12 3v11M7.5 9.5 12 14l4.5-4.5"/><path d="M4 15v5h16v-5"/>', katman: '<path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 13 9 5 9-5"/>', boncuk: '<circle cx="12" cy="5.5" r="2.5"/><circle cx="18" cy="10" r="2.5"/><circle cx="15.5" cy="17" r="2.5"/><circle cx="8.5" cy="17" r="2.5"/><circle cx="6" cy="10" r="2.5"/>',
  ayar: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>', dis: '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>', cikis: '<path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10"/>', menu: '<path d="M4 7h16M4 12h16M4 17h16"/>', arti: '<path d="M12 5v14M5 12h14"/>', geri: '<path d="M19 12H5M11 6l-6 6 6 6"/>', sol: '<path d="m14 6-6 6 6 6"/>', sag: '<path d="m10 6 6 6-6 6"/>', yukari: '<path d="m6 14 6-6 6 6"/>', asagi: '<path d="m6 10 6 6 6-6"/>', klasor: '<path d="M3 6h6l2 2.5h10V19H3V6Z"/>', foto: '<path d="M4 7h3.5L9 4.5h6L16.5 7H20v12H4V7Z"/><circle cx="12" cy="13" r="3.5"/>',
  kapat: '<path d="M6 6l12 12M18 6 6 18"/>', uyari: '<path d="M12 3 2 20h20L12 3Z"/><path d="M12 10v4M12 17h.01"/>', saat: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', kopya: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>', yazici: '<path d="M7 9V3h10v6M7 17H4v-7h16v7h-3"/><path d="M7 14h10v7H7z"/>',
};
const MENU = [["", [["", "ev", "Genel bakış"], ["rapor", "rapor", "Kâr raporu"]]], ["Satış", [["siparisler", "siparis", "Siparişler", "Ödeme bekleyen"], ["kargo", "kargo", "Kargo", "Kargoya hazırlanacak"], ["musteriler", "kisiler", "Müşteriler"]]], ["Stok", [["stok", "kutu", "Stok", "Kritik kalem"], ["alimlar", "alim", "Mal alımı"]]], ["Katalog", [["urunler", "katman", "Ürünler"], ["kategoriler", "klasor", "Kategoriler"], ["boncuk", "boncuk", "Boncuk fiyatları"]]], ["Site", [["ayarlar", "ayar", "Ayarlar"]]]];

export function adminPage(ctx) {
  const simge = (ad) => html`<svg class="icon" aria-hidden="true"><use href="#p-${ad}"/></svg>`;
  return html`<!doctype html>
<html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Panel | ${ctx.site.name}</title><meta name="robots" content="noindex, nofollow"><link rel="icon" href="/favicon.ico">
<link rel="stylesheet" href="/assets/css/site.css?v=${ctx.version}"><link rel="stylesheet" href="/assets/css/panel.css?v=${ctx.version}"></head>
<body class="panel">
<svg xmlns="http://www.w3.org/2000/svg" hidden aria-hidden="true">${Object.entries(SIMGE).map(([ad, d]) => html`<symbol id="p-${ad}" viewBox="0 0 24 24">${raw(d)}</symbol>`)}</svg>
<form class="giris" data-giris hidden><img src="/assets/img/brand/yazi-tasname.webp" alt="${ctx.site.name}" width="572" height="145"><div class="alan"><label for="sifre">Panel şifresi</label><input type="password" id="sifre" autocomplete="current-password" required></div><button class="pbtn pbtn--lg">Giriş yap</button></form>
<div class="kabuk" data-kabuk hidden>
  <aside class="yan" id="menu">
    <a class="yan__marka" href="#"><img src="/assets/img/brand/yazi-tasname.webp" alt="${ctx.site.name}" width="572" height="145"><span>Panel</span></a>
    <nav aria-label="Panel" data-nav>${MENU.map(([grup, ogeler]) => html`${grup ? html`<p>${grup}</p>` : ""}${ogeler.map(([yol, ad, metin, sayac]) => html`<a href="#${yol}">${simge(ad)}${metin}${sayac ? html`<span data-sayac="${yol}" title="${sayac}" hidden></span>` : ""}</a>`)}`)}</nav>
    <div class="yan__alt"><a href="/" target="_blank">${simge("dis")}Siteyi gör</a><button type="button" data-cikis>${simge("cikis")}Çıkış</button></div>
  </aside>
  <div class="perde" data-perde></div>
  <div class="govde">
    <header class="ust"><button type="button" class="ikon-btn ust__menu" data-menu aria-label="Menü" aria-controls="menu" aria-expanded="false">${simge("menu")}</button><div class="ust__ad"><span data-geri></span><h1 data-baslik></h1></div><div class="ust__eylem" data-eylem></div></header>
    <main data-main></main>
  </div>
</div>
<p class="bildirim" role="status" data-toast hidden></p>
<script type="module" src="/assets/js/panel.js?v=${ctx.version}"></script>
</body></html>`;
}
