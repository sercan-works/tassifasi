import { html, raw, esc, money } from "../lib/html.mjs";

export const icon = (name, cls = "icon") => raw(`<svg class="${cls}" aria-hidden="true"><use href="#i-${name}"/></svg>`);

const WA_PATH = "M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z";

export const SPRITE = raw(`<svg width="0" height="0" style="position:absolute" aria-hidden="true">
<symbol id="i-arrow" viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></symbol>
<symbol id="i-close" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></symbol>
<symbol id="i-menu" viewBox="0 0 24 24"><path d="M4 8h16M4 16h11"/></symbol>
<symbol id="i-bag" viewBox="0 0 24 24"><path d="M5.5 8.5h13l-1.2 11.2a1.5 1.5 0 0 1-1.5 1.3H8.2a1.5 1.5 0 0 1-1.5-1.3L5.5 8.5Z"/><path d="M9 10V7a3 3 0 0 1 6 0v3"/></symbol>
<symbol id="i-plus" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></symbol>
<symbol id="i-undo" viewBox="0 0 24 24"><path d="M8.5 5 4.5 9l4 4"/><path d="M4.5 9H14a5.5 5.5 0 0 1 0 11h-3"/></symbol>
<symbol id="i-eraser" viewBox="0 0 24 24"><path d="m4.5 14.5 9-9a1.5 1.5 0 0 1 2.1 0l4 4a1.5 1.5 0 0 1 0 2.1L12 19.2H8.5l-4-3.3a1 1 0 0 1 0-1.4Z"/><path d="m9.5 9.5 6 6M12 19.2h8"/></symbol>
<symbol id="i-left" viewBox="0 0 24 24"><path d="m14.5 6-6 6 6 6"/></symbol>
<symbol id="i-right" viewBox="0 0 24 24"><path d="m9.5 6 6 6-6 6"/></symbol>
<symbol id="i-minus" viewBox="0 0 24 24"><path d="M5 12h14"/></symbol>
<symbol id="i-search" viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/></symbol>
<symbol id="i-pin" viewBox="0 0 24 24"><path d="M12 21s-6.5-5.8-6.5-11a6.5 6.5 0 0 1 13 0c0 5.2-6.5 11-6.5 11Z"/><circle cx="12" cy="10" r="2.4"/></symbol>
<symbol id="i-instagram" viewBox="0 0 24 24"><rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="3.8"/><circle cx="17.2" cy="6.8" r=".6" fill="currentColor"/></symbol>
<symbol id="i-whatsapp" viewBox="0 0 24 24"><path fill="currentColor" stroke="none" d="${WA_PATH}"/></symbol>
<symbol id="i-spark" viewBox="0 0 24 24"><path fill="currentColor" stroke="none" d="M12 1.5 14.3 9.7 22.5 12l-8.2 2.3L12 22.5l-2.3-8.2L1.5 12l8.2-2.3Z"/></symbol>
<symbol id="i-check" viewBox="0 0 24 24"><path d="m5 12.5 4.5 4.5L19 7.5"/></symbol>
<symbol id="i-trash" viewBox="0 0 24 24"><path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l.9 12.2a1.5 1.5 0 0 0 1.5 1.3h6.2a1.5 1.5 0 0 0 1.5-1.3L17.5 7"/></symbol>
<symbol id="i-moon" viewBox="0 0 24 24"><path d="M19.5 14.6A7.8 7.8 0 1 1 9.4 4.5a6.3 6.3 0 0 0 10.1 10.1Z"/></symbol>
<symbol id="i-smoke" viewBox="0 0 24 24"><path d="M9 21v-3M12 21v-6M15 21v-3"/><path d="M12 13c-2-1.6-2-3.4 0-5s2-3.4 0-5"/><path d="M8 11c-1.3-1-1.3-2.2 0-3.2M16 11c1.3-1 1.3-2.2 0-3.2"/></symbol>
<symbol id="i-leaf" viewBox="0 0 24 24"><path d="M5 19c0-8.3 5.7-14 14-14 0 8.3-5.7 14-14 14Z"/><path d="m5 19 8-8"/></symbol>
<symbol id="i-bowl" viewBox="0 0 24 24"><path d="M3.5 12.5h17a8.5 8.5 0 0 1-17 0Z"/><path d="M8 7.5c1.2-1.2 2.6-1.2 4 0s2.8 1.2 4 0"/><path d="M9 21h6"/></symbol>
<symbol id="i-drop" viewBox="0 0 24 24"><path d="M12 3.5s6 6.4 6 10.6a6 6 0 0 1-12 0c0-4.2 6-10.6 6-10.6Z"/></symbol>
<symbol id="i-chat" viewBox="0 0 24 24"><path d="M20 12a7.5 7.5 0 0 1-10.9 6.7L4.5 20l1.3-4.2A7.5 7.5 0 1 1 20 12Z"/></symbol>
<symbol id="i-gift" viewBox="0 0 24 24"><rect x="4" y="9" width="16" height="11" rx="1.5"/><path d="M3 9h18M12 9v11M12 9c-1.5-3.5-5.5-4-5.5-1.5S10 9 12 9Zm0 0c1.5-3.5 5.5-4 5.5-1.5S14 9 12 9Z"/></symbol>
<symbol id="i-hand" viewBox="0 0 24 24"><path d="M7 11V5.5a1.5 1.5 0 0 1 3 0V10m0-.5V4a1.5 1.5 0 0 1 3 0v6m0-5a1.5 1.5 0 0 1 3 0v6m0-3.5a1.5 1.5 0 0 1 3 0V15a6 6 0 0 1-6 6h-1.2a6 6 0 0 1-4.6-2.2L4 15.5a1.6 1.6 0 0 1 2.4-2.1L7 14"/></symbol>
<symbol id="i-chevron" viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></symbol>
<symbol id="i-phone" viewBox="0 0 24 24"><path d="M6.6 3.5h2.6l1.5 4.2-2 1.5a11 11 0 0 0 6.1 6.1l1.5-2 4.2 1.5v2.6a2 2 0 0 1-2.1 2A16.5 16.5 0 0 1 4.6 5.6a2 2 0 0 1 2-2.1Z"/></symbol>
<symbol id="i-sliders" viewBox="0 0 24 24"><path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/></symbol>
</svg>`);

/** Ürün: { slug, name, stones: [taş], category, art, images: [büyük], thumbs: [küçük], price, qty (null: stoğu sayılmıyor), … } */
export const cizimUrl = ({ art, stones, slug }) => `/cizim/${art}/${stones.join("+")}/${slug}.svg`;
export const artUrl = (p, big) => (big ? p.images : p.thumbs)[0] || cizimUrl(p);
/** Az kalan ya da biten ürünün rozeti; stok bolsa ya da sayılmıyorsa boş. */
export const stockNote = (p) => (p.qty === 0 ? "Tükendi" : p.qty != null && p.qty <= 3 ? `Son ${p.qty} adet` : "");
export const stoneArtUrl = (s) => `/assets/art/tas-${s.slug}.svg`;

export function productStoneLabel(ctx, p) {
  const cat = ctx.catBySlug[p.category];
  if (p.stones.length > 1) return `Set · ${p.stones.length} taş`;
  return `${ctx.beadInfo[p.stones[0]].name} · ${cat.name}`;
}

/** Ürünün bağlı olduğu taş(lar)ın etiketleri: niyet, çakra ve burç birleşimi. Yalnız atölyede olan taşların niyeti ve burcu yoktur. */
export function productTags(ctx, p) {
  const list = p.stones.map((s) => ctx.beadInfo[s]);
  const uniq = (k) => [...new Set(list.flatMap((s) => s[k] || []))];
  return { stones: list, intentions: uniq("intentions"), chakras: uniq("chakras"), zodiac: uniq("zodiac") };
}

export function productCard(ctx, p, { eager = false } = {}) {
  const t = productTags(ctx, p);
  const tint = t.stones[0].palette.light, stock = stockNote(p);
  return html`<article class="card" data-product data-slug="${p.slug}" data-cat="${p.category}" data-niyet="${t.intentions.join(" ")}" data-cakra="${t.chakras.join(" ")}" data-burc="${t.zodiac.join(" ")}" data-tas="${t.stones.map((s) => s.slug).join(" ")}" data-price="${p.price ?? ""}" data-name="${p.name.toLocaleLowerCase("tr")}" data-order="${p._order}">
  <a class="card__media${p.images.length ? " has-photo" : ""}" href="/urun/${p.slug}/" style="--tint:${tint}" tabindex="-1" aria-hidden="true">
    <img src="${artUrl(p)}" alt="" width="240" height="240" ${eager ? "" : raw('loading="lazy"')} decoding="async">
    ${p.badge ? html`<span class="badge">${p.badge}</span>` : ""}
    ${stock ? html`<span class="badge badge--soft">${stock}</span>` : ""}
  </a>
  <div class="card__body">
    <p class="card__meta">${productStoneLabel(ctx, p)}</p>
    <h3 class="card__title"><a href="/urun/${p.slug}/">${p.name}</a></h3>
    <div class="card__row">
      <span class="price">${money(p.price)}</span>
      <button class="card__add" type="button" data-add data-slug="${p.slug}" data-name="${p.name}" data-price="${p.price ?? ""}" data-img="${artUrl(p)}" aria-label="${p.name} — listeye ekle"${p.qty === 0 ? raw(" disabled") : ""}>${icon("plus")}<span>${p.qty === 0 ? "Tükendi" : "Listeye ekle"}</span></button>
    </div>
  </div>
</article>`;
}

export function stoneChip(ctx, s) {
  return html`<a class="stone-chip" href="/tas-rehberi/#${s.slug}"><img src="${stoneArtUrl(s)}" alt="" width="40" height="40" loading="lazy"><span>${s.name}</span></a>`;
}

export function chakraDots(ctx, slugs) {
  return slugs.map((c) => {
    const ch = ctx.chakraBySlug[c];
    return html`<span class="chakra-dot" style="--c:${ch.color}" title="${ch.name}"></span>`;
  });
}

export function sectionHead({ eyebrow, title, lead, link }) {
  return html`<div class="section-head">
  <div>
    ${eyebrow ? html`<p class="eyebrow">${icon("spark")}${eyebrow}</p>` : ""}
    <h2 class="display h2" data-reveal>${title}</h2>
  </div>
  ${lead ? html`<p class="lead section-head__lead" data-reveal>${lead}</p>` : ""}
  ${link ? html`<a class="link-arrow" href="${link.href}">${link.label} ${icon("arrow")}</a>` : ""}
</div>`;
}

export const waHref = (ctx, text) => `https://wa.me/${ctx.site.whatsapp}?text=${encodeURIComponent(text)}`;
export const igHref = (ctx) => `https://instagram.com/${ctx.site.instagram}`;
export { esc };
