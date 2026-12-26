// Şablonların ortak verisi. Derleyici (build.mjs) ve Worker (worker/sayfa.js) aynı kodu kullanır; dosya okumaz.

const by = (list) => Object.fromEntries(list.map((x) => [x.slug, x]));

/** Atölyedeki renk süzgeci: taşın ana renginden bulunur, veride "renk" varsa o geçerlidir. */
function tone(hex, given) {
  if (given) return given;
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255), M = Math.max(r, g, b), m = Math.min(r, g, b), l = (M + m) / 2, d = M - m;
  const s = d / (1 - Math.abs(2 * l - 1) || 1), h = !d ? 0 : M === r ? (((g - b) / d) * 60 + 360) % 360 : M === g ? (b - r) / d * 60 + 120 : (r - g) / d * 60 + 240;
  if (l > .84 || (l > .74 && s < .3)) return "beyaz"; if (l < .17 || s < .1) return "siyah";
  if (h < 12 || h >= 345) return l > .6 ? "pembe" : "kirmizi"; if (h < 40) return l < .5 && s < .62 ? "kahve" : "turuncu"; if (h < 66) return l < .45 && s < .4 ? "kahve" : "sari";
  if (h < 172) return "yesil"; if (h < 245) return "mavi"; if (h < 292) return "mor"; return "pembe";
}

/** v: { site, tax, stones, extra, calc, cities } JSON verisi. extra: yalnız atölyede olan taşlar (rehberde sayfası yok). */
export function kurCtx({ site, tax: t, stones, extra, calc, cities }, version) {
  // Burç simgeleri telefonlarda emoji olarak çizilmesin: metin sunumu seçicisi (U+FE0E).
  const tax = { ...t, zodiac: t.zodiac.map((z) => ({ ...z, symbol: z.symbol + "\uFE0E" })) };
  const { beads, _not, ...rules } = calc;
  const bead = (s, b) => ({ renk: tone(s.palette.base, b.renk), slug: s.slug, name: s.name, line: s.line, palette: s.palette, palettes: s.palettes, code: b.code, kind: b.kind, density: b.density, soft: b.soft, look: b.look });
  const guideBeads = stones.filter((s) => beads[s.slug]).map((s) => bead(s, beads[s.slug]));
  return {
    site, tax, stones, calc, cities, version,
    categories: [], stoneBySlug: by(stones), chakraBySlug: by(tax.chakras), intentionBySlug: by(tax.intentions), zodiacBySlug: by(tax.zodiac),
    guideBeads, beadStones: [...guideBeads, ...extra.map((s) => bead(s, s))], beadInfo: by([...stones, ...extra]),
    // Ana sayfa ve Taş Haritam yalnız rehberdeki taşları kullanır; atölyeye hepsi gider
    data3d: { stones: by(guideBeads), calc: rules, signs: Object.fromEntries(tax.zodiac.map((z) => [z.slug, z.name])) },
  };
}

/** Ürünler ve kategoriler panelden gelir (D1); yalnız Worker'ın ürettiği sayfalarda vardır. Ürünü olmayan kategori sitede görünmez. */
export function urunlerle(ctx, products, kategoriler) {
  const categories = kategoriler.map((c) => ({ ...c, products: products.filter((p) => p.category === c.slug) })).filter((c) => c.products.length);
  return { ...ctx, products, categories, productBySlug: by(products), catBySlug: by(categories) };
}

/* Fotoğrafı olmayan ürünün çizimi (lib/art.mjs) */
export const CIZIMLER = { ham: "Ham taş", yuvarlanmis: "Yuvarlanmış taş", bileklik: "Bileklik", kolye: "Kolye", kule: "Kule", kure: "Küre", kalp: "Kalp", cubuk: "Çubuk", set: "Set" };

/* Cloudflare _headers yalnız dosyalara uygulanır; Worker aynı başlıkları kendisi ekler. */
export const GUVENLIK = { "X-Content-Type-Options": "nosniff", "Referrer-Policy": "strict-origin-when-cross-origin", "X-Frame-Options": "SAMEORIGIN", "Permissions-Policy": "camera=(), microphone=(), geolocation=()" };
