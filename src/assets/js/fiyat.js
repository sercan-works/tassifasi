// Fiyat hesabı: tarayıcı (gösterim) ve Worker (kesin tutar) aynı kodu kullanır. Tutarlar kuruştur.
import { beadCount, FITS } from "./calc.js";

export const MM = [4, 6, 8, 10, 12];
export const METALLER = { bakir: "Bakır", altin: "Altın", gumus: "Gümüş" };
export const tl = (kurus) => (kurus / 100).toLocaleString("tr-TR", { minimumFractionDigits: kurus % 100 ? 2 : 0, maximumFractionDigits: 2 }) + " ₺";

/** Bağlantıdaki tasarımı denetler. K: /api/katalog yanıtı. → { mm, bilek, durus, ara, metal, yuzey, taslar } ya da null */
export function tasarimCoz(kod, K) {
  if (typeof kod !== "string" || kod.length > 400) return null;
  const q = new URLSearchParams(kod), t = { mm: +q.get("mm"), bilek: +q.get("b"), durus: q.get("u"), ara: +q.get("a"), metal: q.get("m"), yuzey: q.get("y") };
  if (!MM.includes(t.mm) || !(t.bilek >= 12 && t.bilek <= 22) || t.bilek * 2 % 1 || !Object.hasOwn(FITS, t.durus) || ![0, 2, 4, 6].includes(t.ara) || !Object.hasOwn(METALLER, t.metal) || !["duz", "kesme"].includes(t.yuzey)) return null;
  const kodlar = (q.get("d") || "").match(/../g) || [];
  t.taslar = kodlar.map((c) => (Object.hasOwn(K.kodlar, c) ? K.kodlar[c] : null));
  if (t.taslar.includes(null) || t.taslar.length !== beadCount({ wrist: t.bilek * 10, mm: t.mm, fit: t.durus, spacers: t.ara }).n) return null;
  return t;
}

/** Bileklik = boncuklar (kesme farkıyla) + metal ara boncuklar + işçilik; üst TL'ye yuvarlanır. eksik: fiyatı girilmemiş kalemler. */
export function bileklikFiyati(t, K) {
  const eksik = new Set(); let boncuk = 0;
  for (const s of t.taslar) { const k = K.boncuk[s]?.[t.mm]; if (k) boncuk += k; else eksik.add(s); }
  const metal = t.ara ? K.ayar.metal[t.metal] : 0; if (t.ara && !metal) eksik.add(`metal:${t.metal}`);
  if (eksik.size) return { kurus: null, eksik: [...eksik] };
  return { kurus: Math.ceil((boncuk * (100 + (t.yuzey === "kesme" ? K.ayar.kesme : 0)) / 100 + t.ara * metal + K.ayar.iscilik) / 100) * 100, eksik: [] };
}

export const kargoUcreti = (ara, ayar) => (ayar.limit && ara >= ayar.limit ? 0 : ayar.kargo || 0);
