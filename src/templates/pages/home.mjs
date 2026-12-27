import { html, emph, raw } from "../../lib/html.mjs";
import { emblemSVG } from "../../lib/emblem.mjs";
import { icon, productCard, sectionHead, artUrl, stoneArtUrl, waHref, igHref } from "../parts.mjs";
import { layout } from "../layout.mjs";
import { BICIMLER } from "../../assets/js/bicim.js";

const pad = (n) => String(n).padStart(2, "0");

function hero(ctx) {
  return html`<section class="hero3d" data-hero3d data-dark-top aria-label="Giriş">
  <div class="hero3d__stage">
    <canvas class="hero3d__canvas" aria-hidden="true"></canvas>
    <div class="hero3d__flat" aria-hidden="true">${raw(emblemSVG())}</div>
    <div class="container hero3d__wrap">
      <div class="hero3d__copy hero3d__copy--a">
        <h1 class="display hero3d__title">Doğanın sessiz güzelliği, avucunuzda.</h1>
        <p class="hero3d__lead">Doğum haritana ve niyetine göre taşlarını bul, bilekliğini boncuk boncuk kendin tasarla.</p>
        <div class="hero3d__actions">
          <a class="btn btn--light btn--lg" href="/tas-haritam/">Taşımı bul ${icon("arrow")}</a>
          <a class="btn btn--glass btn--lg" href="/atolye/">Bileklik tasarla</a>
        </div>
      </div>
      <div class="hero3d__copy hero3d__copy--b">
        <h2 class="display hero3d__title hero3d__title--b">${ctx.beadStones.length} taş, tek bir bileklik.</h2>
        <p class="hero3d__lead">Boncuk çapını ve bilek ölçünü yaz; kaç taş gerektiğini hesaplayıp gözünün önünde ipe dizelim.</p>
        <div class="hero3d__actions">
          <a class="btn btn--light btn--lg" href="/atolye/">Atölyeye gir ${icon("arrow")}</a>
        </div>
      </div>
    </div>
  </div>
</section>`;
}

function paths(ctx) {
  const row = ["ametist", "pembe-kuvars", "kaplan-gozu", "malahit", "lapis-lazuli", "labradorit", "florit", "karneol"].map((s) => ctx.data3d.stones[s]);
  return html`<section class="section paths" id="tasini-bul">
  <div class="container">
    <h2 class="display h2 paths__title" data-reveal>Taşını nasıl bulalım?</h2>
    <div class="paths__grid">
      <form class="path path--night" action="/tas-haritam/" method="get">
        <h3 class="display">Sen söyle, biz önerelim</h3>
        <p>Güneş burcun, Ay burcun, yükselenin, yaşam yolu sayın ve niyetin tek bir taş tarifinde birleşir.</p>
        <label class="path__field" for="home-dogum">Doğum tarihin
          <input id="home-dogum" type="date" name="dogum" min="1920-01-01" required></label>
        <button class="btn btn--light btn--lg" type="submit">Haritamı çıkar ${icon("arrow")}</button>
      </form>
      <div class="path path--sand">
        <h3 class="display">Kendin tasarla</h3>
        <p>${ctx.beadStones.length} doğal taş, ${BICIMLER.length} kesim, beş boncuk çapı. Seçtiğin her taş ipe takılır, istediğini değiştirirsin.</p>
        <ul class="path__beads" aria-hidden="true">${row.map((s) => html`<li data-thumb="${s.slug}" style="--b:${s.palette.base};--d:${s.palette.dark};--l:${s.palette.light}"></li>`)}</ul>
        <a class="btn btn--lg" href="/atolye/">Atölyeye gir ${icon("arrow")}</a>
      </div>
    </div>
  </div>
</section>`;
}

function marquee(ctx) {
  const names = ctx.stones.map((s) => s.name);
  const row = names.map((n) => html`<span class="marquee__item">${n}${icon("spark")}</span>`);
  return html`<div class="marquee" aria-hidden="true"><div class="marquee__track" data-marquee>${row}${row}</div></div>`;
}

/** Kategorinin kapağı: fotoğraflı ürünün fotoğrafı (önce öne çıkanlar). Fotoğraf yoksa kategoriye yakışan ve taşı önceki kapaklarda geçmeyen ürünün çizimi. */
function kapak(c, gecen) {
  const puan = (p) => (p.featured ? 1 : 0) + (p.images.length ? 8 : (p.art === c.art ? 4 : 0) + (gecen.has(p.stones[0]) ? 0 : 2));
  const p = c.products.reduce((a, b) => (puan(b) > puan(a) ? b : a)); gecen.add(p.stones[0]); return p;
}

function categories(ctx) {
  if (!ctx.categories.length) return "";
  const gecen = new Set();
  return html`<section class="section" id="koleksiyon">
  <div class="container">
    ${sectionHead({ eyebrow: "Koleksiyon", title: emph("Her niyete bir *taş*"), link: { href: "/koleksiyon/", label: "Tüm koleksiyon" } })}
    <div class="cat-grid" data-stagger>
      ${ctx.categories.map((c) => {
        const p = kapak(c, gecen);
        return html`<a class="cat" href="/koleksiyon/?kategori=${c.slug}" style="--tint:${ctx.beadInfo[p.stones[0]].palette.light}">
          <span class="cat__media${p.images.length ? " has-photo" : ""}"><img src="${artUrl(p)}" alt="" width="240" height="240" loading="lazy"></span>
          <span class="cat__body">
            <span class="cat__count">${c.products.length} ürün</span>
            <span class="cat__title">${c.name}</span>
            <span class="cat__line">${c.line}</span>
          </span>
          <span class="cat__go">${icon("arrow")}</span>
        </a>`;
      })}
    </div>
  </div>
</section>`;
}

function intents(ctx) {
  return html`<section class="section intents" id="niyetler">
  <div class="container intents__grid" data-tabs>
    <div class="intents__side">
      <p class="eyebrow">${icon("spark")}Niyetine göre seç</p>
      <h2 class="display h2" data-reveal>${emph("Bugün neye *ihtiyacın* var?")}</h2>
      <div class="intents__list" role="tablist" aria-label="Niyetler">
        ${ctx.tax.intentions.map((it, i) => html`<button class="intent-tab" type="button" role="tab" id="tab-${it.slug}" aria-controls="panel-${it.slug}" aria-selected="${i === 0 ? "true" : "false"}" tabindex="${i === 0 ? "0" : "-1"}" data-tab>
          <span class="intent-tab__num">${pad(i + 1)}</span><span class="intent-tab__name">${it.name}</span>${icon("arrow")}
        </button>`)}
      </div>
    </div>
    <div class="intents__panels">
      ${ctx.tax.intentions.map((it, i) => {
        const stones = ctx.stones.filter((s) => s.intentions.includes(it.slug)).slice(0, 6);
        return html`<div class="intent-panel" role="tabpanel" id="panel-${it.slug}" aria-labelledby="tab-${it.slug}" data-panel ${i === 0 ? "" : raw("hidden")}>
          <p class="intent-panel__title display">${it.name}</p>
          <p class="intent-panel__line">${it.line}</p>
          <div class="intent-panel__stones">
            ${stones.map((s) => html`<a class="mini-stone" href="/tas-rehberi/#${s.slug}" style="--tint:${s.palette.light}">
              <img src="${stoneArtUrl(s)}" alt="" width="240" height="240" loading="lazy">
              <span class="mini-stone__name">${s.name}</span>
              <span class="mini-stone__line">${s.line}</span>
            </a>`)}
          </div>
          <a class="btn" href="/koleksiyon/?niyet=${it.slug}">Bu niyetin taşları ${icon("arrow")}</a>
        </div>`;
      })}
    </div>
  </div>
</section>`;
}

function featured(ctx) {
  const list = ctx.products.filter((p) => p.featured).slice(0, 8); if (!list.length) return "";
  return html`<section class="section section--tight">
  <div class="container">
    ${sectionHead({ eyebrow: "Seçkimiz", title: emph("Öne çıkan *taşlar*"), link: { href: "/koleksiyon/", label: "Tümünü gör" } })}
    <div class="product-grid" data-stagger>${list.map((p) => productCard(ctx, p))}</div>
  </div>
</section>`;
}

function chakras(ctx) {
  return html`<section class="chakras" id="cakralar" data-chakras>
  <div class="chakras__sky" aria-hidden="true" data-sky></div>
  <div class="container chakras__head">
    <p class="eyebrow eyebrow--light">${icon("spark")}Yedi enerji merkezi</p>
    <h2 class="display h2" data-reveal>${emph("Çakralar ve *taşları*")}</h2>
    <p class="lead" data-reveal>Kadim gelenekte bedende yedi enerji merkezi olduğuna inanılır. Her birinin kendine ait bir rengi ve ona eşlik eden taşları vardır.</p>
  </div>
  <div class="chakras__stage" data-chakras-stage>
  <div class="chakras__viewport" data-chakras-viewport>
    <div class="chakras__track" data-chakras-track>
      ${ctx.tax.chakras.map((ch, i) => {
        const stones = ctx.stones.filter((s) => s.chakras.includes(ch.slug)).slice(0, 4);
        return html`<article class="chakra" style="--c:${ch.color}" data-chakra>
          <div class="chakra__top"><span class="chakra__num">${pad(i + 1)}</span><span class="chakra__orb" aria-hidden="true"></span></div>
          <p class="chakra__sk">${ch.sanskrit}</p>
          <h3 class="chakra__name display">${ch.name}</h3>
          <p class="chakra__place">${ch.place}</p>
          <p class="chakra__theme">${ch.theme}</p>
          <ul class="chakra__stones">
            ${stones.map((s) => html`<li><a href="/tas-rehberi/#${s.slug}"><img src="${stoneArtUrl(s)}" alt="" width="240" height="240" loading="lazy">${s.name}</a></li>`)}
          </ul>
        </article>`;
      })}
    </div>
  </div>
  <div class="container chakras__foot">
    <div class="chakras__progress" aria-hidden="true"><span data-chakras-progress></span></div>
    ${ctx.productBySlug["cakra-seti"] ? html`<a class="link-arrow link-arrow--light" href="/urun/cakra-seti/">7 Çakra Taş Seti ${icon("arrow")}</a>` : html`<a class="link-arrow link-arrow--light" href="/koleksiyon/${ctx.catBySlug.setler ? "?kategori=setler" : ""}">Taş setleri ${icon("arrow")}</a>`}
  </div>
  </div>
</section>`;
}

function zodiac(ctx) {
  return html`<section class="section zodiac" id="burclar">
  <div class="container">
    ${sectionHead({ eyebrow: "Burç taşları", title: emph("Burcunun *taşı* hangisi?"), lead: "Burcunu seç; gelenekte ona eşlik ettiğine inanılan taşları görelim." })}
    <div class="zodiac__grid" data-tabs>
      <div class="zodiac__wheel" role="tablist" aria-label="Burçlar">
        <div class="zodiac__center" aria-hidden="true"><span data-zodiac-symbol>${ctx.tax.zodiac[0].symbol}</span></div>
        ${ctx.tax.zodiac.map((z, i) => html`<button class="zodiac__sign" type="button" role="tab" id="ztab-${z.slug}" aria-controls="zpanel-${z.slug}" aria-selected="${i === 0 ? "true" : "false"}" tabindex="${i === 0 ? "0" : "-1"}" style="--i:${i}" data-tab data-symbol="${z.symbol}">
          <span class="zodiac__glyph" aria-hidden="true">${z.symbol}</span><span class="zodiac__label">${z.name}</span>
        </button>`)}
      </div>
      <div class="zodiac__panels">
        ${ctx.tax.zodiac.map((z, i) => {
          const stones = ctx.stones.filter((s) => s.zodiac.includes(z.slug));
          return html`<div class="zodiac__panel" role="tabpanel" id="zpanel-${z.slug}" aria-labelledby="ztab-${z.slug}" data-panel ${i === 0 ? "" : raw("hidden")}>
            <p class="zodiac__dates">${z.dates}</p>
            <h3 class="display zodiac__name">${z.name} <span aria-hidden="true">${z.symbol}</span></h3>
            <ul class="zodiac__stones">
              ${stones.map((s) => html`<li><a class="z-stone" href="/tas-rehberi/#${s.slug}" style="--tint:${s.palette.light}">
                <img src="${stoneArtUrl(s)}" alt="" width="240" height="240" loading="lazy">
                <span><strong>${s.name}</strong><small>${s.line}</small></span>
              </a></li>`)}
            </ul>
            <a class="btn zodiac__cta" href="/atolye/?burc=${z.slug}">${z.name} bilekliği diz ${icon("arrow")}</a>
            <a class="link-arrow" href="/koleksiyon/?burc=${z.slug}">${z.name} burcuna uygun ürünler ${icon("arrow")}</a>
          </div>`;
        })}
      </div>
    </div>
  </div>
</section>`;
}

function steps(ctx) {
  const items = [
    { icon: "bag", title: "Taşını seç", text: "Koleksiyondan beğendiklerini “Listeye ekle” ile sipariş listene koy." },
    { icon: "whatsapp", title: "WhatsApp'tan gönder", text: "Listen tek dokunuşla hazır bir mesaja dönüşür. Stok ve fiyatı hemen teyit ederiz." },
    { icon: "gift", title: "Kapına gelsin", text: "Ödeme ve kargo bilgilerini paylaşır, taşlarını özenle paketleyip yola çıkarırız." },
  ];
  return html`<section class="section steps" data-steps>
  <div class="container">
    ${sectionHead({ eyebrow: "Kolay sipariş", title: emph("Üç adımda *kapınızda*") })}
    <div class="steps__grid">
      <svg class="steps__line" viewBox="0 0 1000 40" preserveAspectRatio="none" aria-hidden="true"><path d="M60 20 C 250 -10, 330 50, 500 20 S 760 -10, 940 20"/></svg>
      ${items.map((s, i) => html`<div class="step" data-step>
        <span class="step__icon">${icon(s.icon)}<span class="step__num">${i + 1}</span></span>
        <h3 class="step__title display">${s.title}</h3>
        <p>${s.text}</p>
      </div>`)}
    </div>
    <div class="steps__cta">
      <button class="btn btn--lg" type="button" data-list-open>${icon("bag")} Listemi aç</button>
      <a class="btn btn--ghost btn--lg" href="${waHref(ctx, `Merhaba ${ctx.site.name}, sipariş vermek istiyorum.`)}" target="_blank" rel="noopener">${icon("whatsapp")} Doğrudan yazın</a>
    </div>
  </div>
</section>`;
}

export const RITUALS = [
  { icon: "moon", title: "Ay ışığı", text: "Dolunay gecesi taşlarınızı pencere önünde bir gece dinlendirin. En sevilen ve en nazik arındırma yöntemidir." },
  { icon: "smoke", title: "Tütsü", text: "Adaçayı ya da palo santo dumanından taşınızı birkaç kez geçirin; niyetinizi içinizden tekrarlayın." },
  { icon: "leaf", title: "Toprak", text: "Sert taşları bir gece toprağa ya da saksıya gömerek doğaya geri bağlayın." },
  { icon: "bowl", title: "Ses", text: "Tibet çanağı ya da ince bir çan sesiyle taşlarınızın etrafında birkaç tur atın." },
];

function care() {
  return html`<section class="section care">
  <div class="container">
    ${sectionHead({ eyebrow: "Taş bakımı", title: emph("Taşınızla küçük *ritüeller*"), link: { href: "/tas-rehberi/#bakim", label: "Bakım rehberi" } })}
    <div class="care__grid" data-stagger>
      ${RITUALS.map((r) => html`<article class="ritual">
        <span class="ritual__icon">${icon(r.icon)}</span>
        <h3 class="ritual__title display">${r.title}</h3>
        <p>${r.text}</p>
      </article>`)}
    </div>
    <p class="care__note">${icon("drop")} Selenit, malahit ve hematit gibi taşlar suya dayanıksızdır; bu taşları suyla arındırmayın.</p>
  </div>
</section>`;
}

function quote(ctx) {
  return html`<section class="section quote">
  <div class="container">
    ${icon("spark", "quote__mark")}
    <blockquote class="quote__text display" data-quote>Her taş, dünyanın binlerce yıllık sabrını taşır. Biz yalnızca onu, ona en çok ihtiyaç duyan ellere ulaştırırız.</blockquote>
    <p class="quote__author">${ctx.site.name}</p>
  </div>
</section>`;
}

function instagram(ctx) {
  // Fotoğraflı ürünler önce, sonra öne çıkanlar
  const rank = (p) => (p.images.length ? 2 : 0) + (p.featured ? 1 : 0), picks = [...ctx.products].sort((a, b) => rank(b) - rank(a)).slice(0, 4);
  return html`<section class="section ig-band">
  <div class="container ig-band__inner">
    <div class="ig-band__text">
      <p class="eyebrow">${icon("instagram")}@${ctx.site.instagram}</p>
      <h2 class="display h2" data-reveal>${emph("Yeni gelen taşlar önce *Instagram*'da")}</h2>
      <p class="lead">Yeni gelen taşları, ritüel önerilerini ve kampanyaları ilk orada paylaşıyoruz.</p>
      <a class="btn btn--lg" href="${igHref(ctx)}" target="_blank" rel="noopener">${icon("instagram")} Takip edin</a>
    </div>
    <div class="ig-band__tiles" data-stagger>
      ${picks.map((p) => html`<a class="ig-tile${p.images.length ? " has-photo" : ""}" href="/urun/${p.slug}/" style="--tint:${ctx.beadInfo[p.stones[0]].palette.light}"><img src="${artUrl(p)}" alt="${p.name}" width="240" height="240" loading="lazy"></a>`)}
    </div>
  </div>
</section>`;
}

export function homePage(ctx) {
  const jsonld = {
    "@context": "https://schema.org",
    "@type": "Store",
    name: ctx.site.name,
    description: ctx.site.description,
    url: ctx.site.url,
    image: `${ctx.site.url}/assets/img/brand/og-tasname.jpg`,
    logo: `${ctx.site.url}/assets/img/brand/icon-512.png`,
    telephone: `+${ctx.site.whatsapp}`,
    address: { "@type": "PostalAddress", addressLocality: ctx.site.city, addressRegion: ctx.site.region, addressCountry: "TR" },
    sameAs: [`https://instagram.com/${ctx.site.instagram}`],
  };
  return layout(ctx, {
    path: "/",
    bodyClass: "is-home on-dark",
    modules: ["3d/hero.js"],
    jsonld,
    content: html`${hero(ctx)}${marquee(ctx)}${paths(ctx)}${categories(ctx)}${intents(ctx)}${featured(ctx)}${chakras(ctx)}${zodiac(ctx)}${steps(ctx)}${care()}${quote(ctx)}${instagram(ctx)}`,
  });
}
