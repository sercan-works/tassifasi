import { html, raw } from "../lib/html.mjs";
import { SPRITE, icon, waHref, igHref } from "./parts.mjs";

const NAV = [
  { href: "/atolye/", label: "Bileklik Atölyesi" },
  { href: "/tas-haritam/", label: "Taş Haritam" },
  { href: "/koleksiyon/", label: "Koleksiyon" },
  { href: "/tas-rehberi/", label: "Taş Rehberi" },
  { href: "/hakkimizda/", label: "Hikâyemiz" },
  { href: "/iletisim/", label: "İletişim" },
];

/** steps: verilirse sayfa menüsüz açılır; ortada menü yerine bu içerik durur (atölye). */
function header(ctx, path, steps) {
  return html`<header class="site-header" data-header>
  <div class="container site-header__inner">
    <a class="brand" href="/" aria-label="${ctx.site.name} — ana sayfa">
      <img class="brand__emblem" src="/assets/img/brand/emblem.webp" alt="" width="463" height="419">
      <img class="brand__word" src="/assets/img/brand/yazi-tasname.webp" alt="${ctx.site.name}" width="572" height="145">
    </a>
    ${steps || html`<nav class="nav" aria-label="Ana menü">
      ${NAV.map((n) => html`<a class="nav__link${path.startsWith(n.href) ? " is-active" : ""}" href="${n.href}"${path.startsWith(n.href) ? raw(' aria-current="page"') : ""}>${n.label}</a>`)}
    </nav>`}
    <div class="site-header__actions">
      ${steps ? "" : html`<a class="icon-btn hide-sm" href="${igHref(ctx)}" target="_blank" rel="noopener" aria-label="Instagram">${icon("instagram")}</a>
      <a class="icon-btn hide-sm" href="${waHref(ctx, `Merhaba ${ctx.site.name}, `)}" target="_blank" rel="noopener" aria-label="WhatsApp">${icon("whatsapp")}</a>`}
      <button class="list-btn" type="button" data-list-open aria-controls="list-drawer" aria-label="Sipariş listem">
        ${icon("bag")}<span class="list-btn__label">Listem</span><span class="list-btn__count" data-list-count hidden>0</span>
      </button>
      ${steps ? "" : html`<button class="icon-btn menu-btn" type="button" data-menu-open aria-controls="mobile-menu" aria-label="Menüyü aç">${icon("menu")}</button>`}
    </div>
  </div>
</header>`;
}

function mobileMenu(ctx) {
  return html`<div class="mobile-menu" id="mobile-menu" aria-hidden="true" role="dialog" aria-modal="true" aria-label="Menü">
  <div class="mobile-menu__top">
    <img src="/assets/img/brand/yazi-tasname.webp" alt="${ctx.site.name}" width="572" height="145" class="mobile-menu__word">
    <button class="icon-btn" type="button" data-menu-close aria-label="Menüyü kapat">${icon("close")}</button>
  </div>
  <nav class="mobile-menu__nav" aria-label="Mobil menü">
    <a href="/">Ana sayfa</a>
    ${NAV.map((n) => html`<a href="${n.href}">${n.label}</a>`)}
  </nav>
  <div class="mobile-menu__foot">
    <a class="btn btn--wa btn--block" href="${waHref(ctx, `Merhaba ${ctx.site.name}, `)}" target="_blank" rel="noopener">${icon("whatsapp")} WhatsApp'tan yazın</a>
    <a class="btn btn--ghost btn--block" href="${igHref(ctx)}" target="_blank" rel="noopener">${icon("instagram")} @${ctx.site.instagram}</a>
  </div>
</div>`;
}

function drawer() {
  return html`<aside class="drawer" id="list-drawer" aria-hidden="true">
  <div class="drawer__overlay" data-list-close></div>
  <div class="drawer__panel" role="dialog" aria-modal="true" aria-labelledby="list-title">
    <div class="drawer__head">
      <div>
        <p class="eyebrow">${icon("spark")}Sipariş listem</p>
        <h2 id="list-title" class="display">Seçtiğiniz taşlar</h2>
      </div>
      <button class="icon-btn" type="button" data-list-close aria-label="Listeyi kapat">${icon("close")}</button>
    </div>
    <div class="drawer__body" data-list-body></div>
    <div class="drawer__foot" data-list-foot hidden>
      <div class="drawer__total"><span>Ara toplam</span><strong data-list-total>0 ₺</strong></div>
      <p class="drawer__note" data-list-note></p>
      <a class="btn btn--block btn--lg" data-list-pay href="/odeme/" hidden>Siparişi tamamla ${icon("arrow")}</a>
      <a class="btn btn--wa btn--block btn--lg" data-list-send href="#" target="_blank" rel="noopener">${icon("whatsapp")} WhatsApp ile sipariş ver</a>
      <button class="link-btn" type="button" data-list-clear>Listeyi temizle</button>
    </div>
  </div>
</aside>`;
}

/** Alt menüdeki kategoriler. Statik sayfalarda boş derlenir, Worker sunarken doldurur (worker/sayfa.js). */
export const kategoriListesi = (l) => html`<ul data-kategoriler>${l.length ? l.map((c) => html`<li><a href="/koleksiyon/?kategori=${c.slug}">${c.name}</a></li>`) : html`<li><a href="/koleksiyon/">Tüm koleksiyon</a></li>`}</ul>`;

function footer(ctx) {
  const year = new Date().getFullYear();
  return html`<footer class="site-footer">
  <div class="container">
    <div class="site-footer__grid">
      <div class="site-footer__brand">
        <img src="/assets/img/brand/logo-tasname.webp" alt="${ctx.site.name} — ${ctx.site.tagline}" width="532" height="648" loading="lazy" class="site-footer__logo">
        <p>${ctx.site.description}</p>
      </div>
      <div>
        <h3 class="site-footer__title">Koleksiyon</h3>
        ${kategoriListesi(ctx.categories)}
      </div>
      <div>
        <h3 class="site-footer__title">Keşfet</h3>
        <ul>
          <li><a href="/atolye/">Bileklik Atölyesi</a></li>
          <li><a href="/tas-haritam/">Taş Haritam</a></li>
          <li><a href="/tas-rehberi/">Taş Rehberi</a></li>
          <li><a href="/tas-rehberi/#cakralar">Çakralar ve taşları</a></li>
          <li><a href="/#burclar">Burç taşları</a></li>
          <li><a href="/tas-rehberi/#bakim">Taş bakımı</a></li>
          <li><a href="/hakkimizda/">Hikâyemiz</a></li>
          <li><a href="/iletisim/#sss">Sıkça sorulanlar</a></li>
        </ul>
      </div>
      <div>
        <h3 class="site-footer__title">İletişim</h3>
        <ul class="site-footer__contact">
          <li><a href="${waHref(ctx, `Merhaba ${ctx.site.name}, `)}" target="_blank" rel="noopener">${icon("whatsapp")} ${ctx.site.phoneDisplay}</a></li>
          <li><a href="${igHref(ctx)}" target="_blank" rel="noopener">${icon("instagram")} @${ctx.site.instagram}</a></li>
          <li><span>${icon("pin")} ${ctx.site.city} / ${ctx.site.region}</span></li>
        </ul>
      </div>
    </div>
    <p class="site-footer__disclaimer">Sitemizdeki bilgiler doğal taşlarla ilgili geleneksel inanış ve kültürel aktarımlara dayanır; tıbbi tavsiye değildir ve hiçbir tedavinin yerine geçmez.</p>
    <div class="site-footer__bottom">
      <span>© ${year} ${ctx.site.name}. Tüm hakları saklıdır.</span>
      <a href="/bilgilendirme/">Bilgilendirme &amp; Gizlilik</a>
    </div>
  </div>
</footer>`;
}

export function layout(ctx, { title, description, image, path, bodyClass = "", content, jsonld, flip = false, noindex = false, modules = [], scripts = [], styles = [], steps = null, data3d = ctx.data3d }) {
  const fullTitle = title ? `${title} | ${ctx.site.name}` : `${ctx.site.name} — ${ctx.site.tagline}`;
  const desc = description || ctx.site.description;
  const url = ctx.site.url + path;
  return html`<!doctype html>
<html lang="tr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${fullTitle}</title>
<meta name="description" content="${desc}">
${noindex ? raw('<meta name="robots" content="noindex">') : ""}
<link rel="canonical" href="${url}">
<meta name="theme-color" content="#F7F3EA">
<meta property="og:site_name" content="${ctx.site.name}">
<meta property="og:locale" content="tr_TR">
<meta property="og:type" content="website">
<meta property="og:title" content="${fullTitle}">
<meta property="og:description" content="${desc}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${ctx.site.url}${image || "/assets/img/brand/og-tasname.jpg"}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/favicon.ico" sizes="any">
<link rel="icon" href="/assets/img/brand/icon-192.png" type="image/png">
<link rel="apple-touch-icon" href="/assets/img/brand/icon-180.png">
<link rel="manifest" href="/site.webmanifest">
<link rel="preload" href="/assets/fonts/poppins-latin-600.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/assets/fonts/poppins-latin-400.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/css/site.css?v=${ctx.version}">
${modules.length ? html`<link rel="stylesheet" href="/assets/css/3d.css?v=${ctx.version}">
<link rel="modulepreload" href="/assets/vendor/three/three-0.188.0.min.js">` : ""}
${styles.map((s) => html`<link rel="stylesheet" href="/assets/css/${s}?v=${ctx.version}">`)}
<script>
  (function (d) {
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      d.documentElement.classList.add("motion");
      setTimeout(function () { if (!window.__motionReady) d.documentElement.classList.remove("motion"); }, 2500);
    }
  })(document);
</script>
${jsonld ? raw(`<script type="application/ld+json">${JSON.stringify(jsonld).replace(/</g, "\\u003c")}</script>`) : ""}
</head>
<body class="${bodyClass}">
${SPRITE}
<a class="skip-link" href="#main">İçeriğe geç</a>
${header(ctx, path, steps)}
<main id="main">
${content}
</main>
${steps ? "" : html`${footer(ctx)}
<a class="wa-float" href="${waHref(ctx, `Merhaba ${ctx.site.name}, `)}" target="_blank" rel="noopener" aria-label="WhatsApp'tan yazın">${icon("whatsapp")}</a>
${mobileMenu(ctx)}`}
${drawer()}
<div class="toasts" data-toasts aria-live="polite"></div>
<script>window.TS = ${raw(JSON.stringify({ wa: ctx.site.whatsapp, name: ctx.site.name, url: ctx.site.url }))};</script>
<script src="/assets/vendor/gsap/gsap.min.js" defer></script>
<script src="/assets/vendor/gsap/ScrollTrigger.min.js" defer></script>
<script src="/assets/vendor/gsap/SplitText.min.js" defer></script>
<script src="/assets/vendor/gsap/DrawSVGPlugin.min.js" defer></script>
${flip ? raw('<script src="/assets/vendor/gsap/Flip.min.js" defer></script>') : ""}
<script src="/assets/js/site.js?v=${ctx.version}" defer></script>
<script src="/assets/js/motion.js?v=${ctx.version}" defer></script>
${modules.length ? raw(`<script type="application/json" id="ts-3d">${JSON.stringify(data3d).replace(/</g, "\\u003c")}</script>`) : ""}
${[...modules, ...scripts].map((m) => html`<script type="module" src="/assets/js/${m}?v=${ctx.version}"></script>`)}
</body>
</html>`;
}
