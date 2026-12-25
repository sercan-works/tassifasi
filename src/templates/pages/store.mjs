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

export function adminPage(ctx) {
  return html`<!doctype html>
<html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Panel | ${ctx.site.name}</title><meta name="robots" content="noindex, nofollow"><link rel="icon" href="/favicon.ico">
<link rel="stylesheet" href="/assets/css/site.css?v=${ctx.version}"><link rel="stylesheet" href="/assets/css/magaza.css?v=${ctx.version}"></head>
<body class="panel">
<header class="panel__top"><img src="/assets/img/brand/wordmark.webp" alt="${ctx.site.name}" width="516" height="141">
  <nav aria-label="Panel" data-nav hidden><button type="button" data-tab="siparisler">Siparişler</button><button type="button" data-tab="boncuk">Boncuk fiyatları</button><button type="button" data-tab="urunler">Ürünler</button><button type="button" data-tab="ayarlar">Ayarlar</button></nav>
  <button type="button" class="link-btn" data-logout hidden>Çıkış</button></header>
<main data-main></main>
<p class="panel__toast" role="status" data-toast hidden></p>
<script type="module" src="/assets/js/panel.js?v=${ctx.version}"></script>
</body></html>`;
}
