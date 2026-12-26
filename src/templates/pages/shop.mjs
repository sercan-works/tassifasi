import { html, emph, raw, money } from "../../lib/html.mjs";
import { icon, productCard, productTags, productStoneLabel, artUrl, stockNote, stoneArtUrl, waHref, chakraDots, sectionHead } from "../parts.mjs";
import { layout } from "../layout.mjs";

function select(name, label, options) {
  return html`<label class="select">
    <span class="sr-only">${label}</span>
    <select data-filter="${name}" aria-label="${label}">
      <option value="">${label}</option>
      ${options.map((o) => html`<option value="${o.slug}">${o.name}</option>`)}
    </select>
    ${icon("chevron")}
  </label>`;
}

export function collectionPage(ctx) {
  const counts = Object.fromEntries(ctx.tax.categories.map((c) => [c.slug, ctx.products.filter((p) => p.category === c.slug).length]));
  const content = html`<section class="page-hero page-hero--center">
  <div class="container">
    <p class="eyebrow">${icon("spark")}Koleksiyon</p>
    <h1 class="display page-hero__title">${emph("Doğal *taşlar*")}</h1>
    <p class="lead">Ham kristallerden bilekliklere, kulelerden niyet setlerine. Beğendiklerinizi listenize ekleyin, siparişinizi WhatsApp'tan tamamlayalım.</p>
  </div>
</section>
<section class="shop" data-shop>
  <div class="container">
    <div class="shop__bar">
      <div class="chips" role="group" aria-label="Kategori" data-cats>
        <button class="chip is-active" type="button" data-cat="" aria-pressed="true">Tümü <span>${ctx.products.length}</span></button>
        ${ctx.tax.categories.map((c) => html`<button class="chip" type="button" data-cat="${c.slug}" aria-pressed="false">${c.name} <span>${counts[c.slug]}</span></button>`)}
      </div>
      <div class="shop__tools">
        <label class="search">${icon("search")}<span class="sr-only">Ara</span><input type="search" placeholder="Taş ya da ürün ara…" data-filter="q" autocomplete="off"></label>
        ${select("niyet", "Tüm niyetler", ctx.tax.intentions)}
        ${select("cakra", "Tüm çakralar", ctx.tax.chakras)}
        ${select("burc", "Tüm burçlar", ctx.tax.zodiac)}
        ${select("tas", "Tüm taşlar", [...ctx.stones].sort((a, b) => a.name.localeCompare(b.name, "tr")))}
        <label class="select select--sort">
          <span class="sr-only">Sırala</span>
          <select data-sort aria-label="Sırala">
            <option value="">Önerilen sıralama</option>
            ${ctx.products.some((p) => p.price != null) ? html`<option value="price-asc">Fiyat: düşükten yükseğe</option>
            <option value="price-desc">Fiyat: yüksekten düşüğe</option>` : ""}
            <option value="name">İsim (A–Z)</option>
          </select>
          ${icon("chevron")}
        </label>
      </div>
      <div class="shop__status">
        <p><strong data-count>${ctx.products.length}</strong> ürün</p>
        <button class="link-btn" type="button" data-reset hidden>Filtreleri temizle ${icon("close")}</button>
      </div>
    </div>
    <div class="product-grid product-grid--shop" data-grid>${ctx.products.map((p, i) => productCard(ctx, p, { eager: i < 4 }))}</div>
    <div class="shop__empty" data-empty hidden>
      <p class="display">Bu seçime uygun ürün bulamadık.</p>
      <p>Aradığınız taşı WhatsApp'tan sorun; elimizde varsa hemen paylaşalım.</p>
      <div class="shop__empty-actions">
        <button class="btn btn--ghost" type="button" data-reset>Filtreleri temizle</button>
        <a class="btn btn--wa" href="${waHref(ctx, "Merhaba Taş Şifası, sitede bulamadığım bir taşı soracaktım: ")}" target="_blank" rel="noopener">${icon("whatsapp")} WhatsApp'tan sorun</a>
      </div>
    </div>
    <p class="shop__note">${icon("spark")} ${ctx.products.every((p) => p.images.length) ? "" : "Fotoğrafı olmayan ürünlerin görselleri temsilidir. "}Doğal taşların her biri eşsizdir; renk, desen ve boyut farklılık gösterebilir. Gönderilecek taşın gerçek fotoğrafını WhatsApp'tan isteyebilirsiniz.</p>
  </div>
</section>`;
  return layout(ctx, {
    title: "Koleksiyon",
    description: "Ametist, pembe kuvars, labradorit, sitrin ve daha fazlası: ham taşlar, yuvarlanmış taşlar, bileklikler, kolyeler, kule ve küreler, niyet setleri.",
    path: "/koleksiyon/",
    bodyClass: "is-shop",
    flip: true,
    content,
  });
}

export function productPage(ctx, p) {
  const t = productTags(ctx, p);
  const cat = ctx.catBySlug[p.category];
  const main = t.stones[0];
  const isSet = p.stones.length > 1, photo = p.images.length > 0, stock = stockNote(p), guide = (s) => !!ctx.stoneBySlug[s.slug];
  const related = ctx.products
    .filter((q) => q.slug !== p.slug)
    .map((q) => {
      const score = (q.stones.some((s) => p.stones.includes(s)) ? 3 : 0) + (q.category === p.category ? 2 : 0) + (q.featured ? 1 : 0);
      return [score, q];
    })
    .sort((a, b) => b[0] - a[0] || a[1]._order - b[1]._order)
    .slice(0, 4)
    .map(([, q]) => q);

  const askText = `Merhaba Taş Şifası, "${p.name}" hakkında bilgi almak istiyorum.\n${ctx.site.url}/urun/${p.slug}/`;
  const names = (list, map) => list.map((s) => map[s].name).join(", ");

  const content = html`<section class="product" data-product-page style="--tint:${main.palette.light}">
  <div class="container">
    <nav class="crumbs" aria-label="Sayfa yolu">
      <a href="/">Ana sayfa</a><span>/</span><a href="/koleksiyon/">Koleksiyon</a><span>/</span><a href="/koleksiyon/?kategori=${cat.slug}">${cat.name}</a><span>/</span><span aria-current="page">${p.name}</span>
    </nav>
    <div class="product__grid">
      <div class="product__media" data-product-media>
        <div class="product__stage${photo ? " has-photo" : ""}">
          <img src="${artUrl(p, true)}" alt="${p.name}${photo ? "" : " — temsili görsel"}" width="240" height="240" data-product-img>
        </div>
        ${p.images.length > 1 ? html`<div class="product__thumbs">${p.images.map((src, i) => html`<button type="button" class="${i === 0 ? "is-active" : ""}" data-thumb="${src}" aria-label="Görsel ${i + 1}"><img src="${p.thumbs[i]}" alt="" loading="lazy"></button>`)}</div>` : ""}
        <p class="product__media-note">${icon("spark")} ${photo ? "Doğal taşların her biri eşsizdir; renk ve desen farklılık gösterebilir." : "Görsel temsilidir. Gerçek ürün fotoğrafı için WhatsApp'tan yazın."}</p>
      </div>
      <div class="product__info">
        <p class="eyebrow">${icon("spark")}${productStoneLabel(ctx, p)}</p>
        <h1 class="display product__title">${p.name}</h1>
        <div class="product__price-row">
          <span class="product__price">${money(p.price)}</span>
          <span class="stock ${stock ? "stock--low" : ""}">${stock || "Stokta"}</span>
        </div>
        ${p.note ? html`<p class="product__note">${p.note}</p>` : ""}
        <dl class="product__facts">
          ${p.size ? html`<div><dt>Boyut</dt><dd>${p.size}</dd></div>` : ""}
          <div><dt>Çakra</dt><dd>${chakraDots(ctx, t.chakras)} ${names(t.chakras, ctx.chakraBySlug)}</dd></div>
          ${t.intentions.length ? html`<div><dt>Niyet</dt><dd>${names(t.intentions, ctx.intentionBySlug)}</dd></div>` : ""}
          ${t.zodiac.length ? html`<div><dt>Burç</dt><dd>${names(t.zodiac, ctx.zodiacBySlug)}</dd></div>` : ""}
        </dl>
        <div class="product__buy">
          <div class="qty" data-qty>
            <button type="button" data-qty-dec aria-label="Azalt">${icon("minus")}</button>
            <input type="number" value="1" min="1" max="20" inputmode="numeric" aria-label="Adet" data-qty-input>
            <button type="button" data-qty-inc aria-label="Arttır">${icon("plus")}</button>
          </div>
          <button class="btn btn--lg product__add" type="button" data-add data-with-qty data-slug="${p.slug}" data-name="${p.name}" data-price="${p.price ?? ""}" data-img="${artUrl(p)}"${p.qty === 0 ? raw(" disabled") : ""}>${icon("bag")} ${p.qty === 0 ? "Tükendi" : "Listeye ekle"}</button>
        </div>
        <a class="btn btn--wa btn--lg btn--block" href="${waHref(ctx, askText)}" target="_blank" rel="noopener">${icon("whatsapp")} WhatsApp'tan sor</a>

        <div class="accordion">
          <details open>
            <summary>${isSet ? "Setteki taşlar" : `${main.name} hakkında`}${icon("chevron")}</summary>
            <div class="accordion__body">
              ${t.stones.map((s) => html`<div class="about-stone">
                ${isSet ? html`<p class="about-stone__name"><img src="${stoneArtUrl(s)}" alt="" width="32" height="32"> <strong>${s.name}</strong>${s.line ? ` — ${s.line}` : ""}</p>` : ""}
                <p>${s.text}</p>
              </div>`)}
              ${!isSet && main.mineral ? html`<p class="muted">${main.mineral} · Mohs sertliği ${main.mohs} · Element: ${main.element}</p>` : ""}
              ${guide(main) ? html`<a class="link-arrow" href="/tas-rehberi/#${main.slug}">Taş rehberinde oku ${icon("arrow")}</a>` : ""}
            </div>
          </details>
          <details>
            <summary>Bakım${icon("chevron")}</summary>
            <div class="accordion__body">
              ${t.stones.map((s) => html`<p>${isSet ? html`<strong>${s.name}:</strong> ` : ""}${s.care}</p>`)}
              <a class="link-arrow" href="/tas-rehberi/#bakim">Arındırma ritüelleri ${icon("arrow")}</a>
            </div>
          </details>
          <details>
            <summary>Sipariş ve teslimat${icon("chevron")}</summary>
            <div class="accordion__body">
              <p>Ürünü listenize ekleyip “WhatsApp ile sipariş ver” butonuna dokunun ya da doğrudan bize yazın. WhatsApp siparişlerinde stok ve fiyatı teyit eder; ödeme ve kargo bilgilerini WhatsApp üzerinden paylaşırız.</p>
              <p>Doğal taşların her biri eşsizdir; renk, desen ve boyut görselden farklılık gösterebilir.</p>
            </div>
          </details>
        </div>
        <p class="product__disclaimer">Taşların anlamları geleneksel inanışlara dayanır; tıbbi tavsiye değildir ve tedavi yerine geçmez.</p>
      </div>
    </div>
  </div>
</section>
<section class="section section--tight">
  <div class="container">
    ${sectionHead({ eyebrow: "Bunlar da ilginizi çekebilir", title: emph("Benzer *taşlar*"), link: { href: "/koleksiyon/", label: "Koleksiyona dön" } })}
    <div class="product-grid" data-stagger>${related.map((q) => productCard(ctx, q))}</div>
  </div>
</section>`;

  const jsonld = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.name,
    description: p.note || p.name,
    image: p.images.length ? p.images.map((src) => ctx.site.url + src) : ctx.site.url + artUrl(p),
    category: cat.name,
    brand: { "@type": "Brand", name: ctx.site.name },
    ...(p.price ? { offers: { "@type": "Offer", price: p.price, priceCurrency: "TRY", availability: `https://schema.org/${p.qty === 0 ? "OutOfStock" : "InStock"}`, url: `${ctx.site.url}/urun/${p.slug}/` } } : {}),
  };
  return layout(ctx, {
    title: p.name,
    description: [p.note, main.line].filter(Boolean).join(" ").slice(0, 158) || undefined,
    image: p.images[0],
    path: `/urun/${p.slug}/`,
    bodyClass: "is-product",
    jsonld,
    content,
  });
}
