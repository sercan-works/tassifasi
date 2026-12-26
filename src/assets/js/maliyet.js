// Stok anahtarları, alım maliyeti ve kâr. Panel (gösterim) ve Worker (kayıt) aynı kodu kullanır. Tutarlar kuruştur.
export const urunAnahtari = (slug) => `urun:${slug}`;
export const boncukAnahtari = (tas, kesim, mm) => `boncuk:${tas}:${kesim}:${mm}`;
export const metalAnahtari = (metal) => `metal:${metal}`;
export function anahtarCoz(key) {
  const p = String(key).split(":");
  if (p[0] === "urun" && p.length === 2) return { tur: "urun", slug: p[1] };
  if (p[0] === "metal" && p.length === 2) return { tur: "metal", metal: p[1] };
  if (p[0] === "boncuk" && p.length === 4) return { tur: "boncuk", tas: p[1], kesim: p[2], mm: +p[3] };
  return null;
}
/** Yeni stok kartının kritik eşiği: boncuk diziyle, ürün taneyle tükenir. */
export const varsayilanEsik = (key) => (key.startsWith("urun:") ? 1 : 20);
/** 38–40 cm'lik standart dizide kaç boncuk olur (en: ip boyunca yarım uzunluk, bicim.js). */
export const dizideKac = (mm, en = 1) => Math.max(1, Math.floor(390 / (mm * en)));

/** Çözülmüş bir tasarımın harcadığı stok: anahtar → adet. */
export function tasarimParcalari(t) {
  const p = {}; t.taslar.forEach((s, i) => { const k = boncukAnahtari(s, t.kesimler[i], t.mm); p[k] = (p[k] || 0) + 1; });
  if (t.ara) p[metalAnahtari(t.metal)] = t.ara; return p;
}

/** Ek masrafı (kargo, gümrük) satırlara tutarlarıyla orantılı böler; kuruş kaybolmaz. Tutarların hepsi 0 ise eşit böler. */
export function masrafDagit(tutarlar, ek) {
  const top = tutarlar.reduce((a, b) => a + b, 0), ham = tutarlar.map((t) => (top ? (ek * t) / top : ek / tutarlar.length)), pay = ham.map(Math.floor);
  const kalan = ek - pay.reduce((a, b) => a + b, 0), sira = ham.map((h, i) => [h - pay[i], i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]);
  for (let i = 0; i < kalan; i++) pay[sira[i][1]]++;
  return pay;
}

/** Birim maliyet (küsuratlı kuruş); stok kartı yoksa null. Stok bitince son bilinen maliyet geçerlidir. */
export const birimMaliyet = (s) => (!s ? null : s.qty ? s.value / s.qty : s.unit_cost || null);
/** Parçaların toplam maliyeti; birinin bile maliyeti bilinmiyorsa null. */
export function parcaMaliyeti(parca, stok) { let t = 0; for (const [k, n] of Object.entries(parca)) { const b = birimMaliyet(stok[k]); if (b == null) return null; t += b * n; } return t; }
/** Kâr marjı: satışın yüzde kaçı kâr. */
export const marj = (satis, maliyet) => (satis > 0 && maliyet != null ? Math.round(((satis - maliyet) / satis) * 100) : null);
/** Maliyetin katından satış fiyatı, 50 kuruşa yukarı yuvarlanır. */
export const onerilenFiyat = (maliyet, kat) => Math.ceil((maliyet * kat) / 50 - 1e-9) * 50;
