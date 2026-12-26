// Fiyat hesabı: tarayıcı (gösterim) ve Worker (kesin tutar) aynı kodu kullanır. Tutarlar kuruştur.
import { fitOf, FITS, EN_COK } from "./calc.js";
import { BICIM, BICIM_KODU } from "./bicim.js";
import { boncukAnahtari, tasarimParcalari, anahtarCoz } from "./maliyet.js";

export const MM = [4, 6, 8, 10, 12];
export const METALLER = { bakir: "Bakır", altin: "Altın", gumus: "Gümüş" };
export const tl = (kurus) => (kurus / 100).toLocaleString("tr-TR", { minimumFractionDigits: kurus % 100 ? 2 : 0, maximumFractionDigits: 2 }) + " ₺";

/**
 * Bağlantıdaki tasarımı denetler. K: /api/katalog yanıtı. → { mm, bilek, durus, ara, metal, taslar, kesimler } ya da null
 * d: her boncuk için iki harfli taş kodu; s: her boncuk için kesim harfi (tek harf: hepsi aynı kesim).
 * Eski bağlantılarda s yerine y=duz|kesme vardır.
 */
export function tasarimCoz(kod, K) {
  if (typeof kod !== "string" || kod.length > 900) return null;
  const q = new URLSearchParams(kod), t = { mm: +q.get("mm"), bilek: +q.get("b"), durus: q.get("u"), ara: +q.get("a"), metal: q.get("m") };
  if (!MM.includes(t.mm) || !(t.bilek >= 12 && t.bilek <= 22) || t.bilek * 2 % 1 || !Object.hasOwn(FITS, t.durus) || ![0, 2, 4, 6].includes(t.ara) || !Object.hasOwn(METALLER, t.metal)) return null;
  const kodlar = (q.get("d") || "").match(/../g) || []; if (!kodlar.length || kodlar.length > EN_COK) return null;
  t.taslar = kodlar.map((c) => (Object.hasOwn(K.kodlar, c) ? K.kodlar[c] : null));
  t.kesimler = kesimCoz(q, kodlar.length);
  if (t.taslar.includes(null) || !t.kesimler || t.kesimler.includes(null)) return null;
  return fitOf(t.kesimler, { wrist: t.bilek * 10, mm: t.mm, fit: t.durus, spacers: t.ara }).tamam ? t : null;
}
/** Bağlantıdaki kesimler, n boncuk için; uzunluk tutmuyorsa null, tanınmayan harf listede null. */
export function kesimCoz(q, n) {
  const s = q.get("s") || (q.get("y") === "kesme" ? "k" : "y"); if (s.length !== 1 && s.length !== n) return null;
  return Array.from({ length: n }, (_, i) => { const h = s.length === 1 ? s : s[i]; return Object.hasOwn(BICIM_KODU, h) ? BICIM_KODU[h] : null; });
}

/** Kesimin fiyat farkı (%). Yuvarlakta 0; panelde boş bırakılan kesim satışa kapalıdır (null). */
export const kesimFarki = (kesim, K) => (kesim === "yuvarlak" ? 0 : K.ayar.kesim?.[kesim] ?? null);
/** Bir boncuğun kuruş fiyatı; fiyatı ya da kesim farkı girilmemişse, ya da stoğu bittiyse null. K.stok yalnız sayılan kalemleri taşır. */
export function boncukFiyati(tas, kesim, mm, K) { const k = K.boncuk[tas]?.[mm], f = kesimFarki(kesim, K); return k && f != null && K.stok?.[boncukAnahtari(tas, kesim, mm)] !== 0 ? (k * (100 + f)) / 100 : null; }

/** Bileklik = boncuklar (kesim farkıyla) + metal ara boncuklar + işçilik; üst TL'ye yuvarlanır. eksik: fiyatı girilmemiş ya da stoğu yetmeyen kalemler. */
export function bileklikFiyati(t, K) {
  const eksik = new Set(); let yuzde = 0; // toplam tam sayıyla yapılır: kuruş × yüzde
  t.taslar.forEach((s, i) => { const k = K.boncuk[s]?.[t.mm], f = kesimFarki(t.kesimler[i], K); if (!k) eksik.add(s); if (f == null) eksik.add(`kesim:${t.kesimler[i]}`); if (k && f != null) yuzde += k * (100 + f); });
  const metal = t.ara ? K.ayar.metal[t.metal] : 0; if (t.ara && !metal) eksik.add(`metal:${t.metal}`);
  if (K.stok) for (const [k, n] of Object.entries(tasarimParcalari(t))) if (K.stok[k] < n) eksik.add(`stok:${K.stok[k]}:${k}`);
  if (eksik.size) return { kurus: null, eksik: [...eksik] };
  return { kurus: Math.ceil((yuzde / 100 + t.ara * metal + K.ayar.iscilik) / 100) * 100, eksik: [] };
}
/** Eksik kalemin müşteriye görünen adı. ad: taş slug → isim */
export function eksikAdi(e, ad) {
  if (e.startsWith("stok:")) { const [, n, ...k] = e.split(":"), p = anahtarCoz(k.join(":")), isim = p.tur === "metal" ? "metal ara boncuk" : `${ad(p.tas) || p.tas}${p.kesim === "yuvarlak" ? "" : ` ${BICIM[p.kesim].ad.toLocaleLowerCase("tr")}`}`; return +n ? `${isim} (stokta ${n} adet)` : `${isim} (tükendi)`; }
  return e.startsWith("kesim:") ? `${BICIM[e.slice(6)].ad.toLocaleLowerCase("tr")} kesim` : e.startsWith("metal:") ? "metal ara boncuk" : ad(e) || e;
}

export const kargoUcreti = (ara, ayar) => (ayar.limit && ara >= ayar.limit ? 0 : ayar.kargo || 0);
