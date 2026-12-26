// Stok, stok hareketleri ve mal alımı.
import { D, api, tl, el, ikon, git, form, kart, gosterge, tablo, iki, uyari, dugme, baglanti, cip, secim, alan, arama, pencere, bildir, dene, tutar, oku, okuSayi, sessiz, yaz, adet, yuzde, tlYuvarla, tarih, gunTarih, gunYaz, tazele, kaydetCubugu, HAREKET } from "./ortak.js";
import { MM, METALLER, boncukFiyati } from "../fiyat.js";
import { BICIMLER, BICIM } from "../bicim.js";
import { boncukAnahtari, metalAnahtari, urunAnahtari, anahtarCoz, birimMaliyet, masrafDagit, dizideKac, varsayilanEsik, marj } from "../maliyet.js";

const sirala = (a, b) => a.localeCompare(b, "tr");
/** Stok anahtarının adı (sunucudaki kalemAdi ile aynı). */
export function kalemAdi(key) { const p = anahtarCoz(key); return p.tur === "urun" ? D.V.urunler.find((u) => u.slug === p.slug)?.ad || p.slug : p.tur === "metal" ? `${METALLER[p.metal]} ara boncuk` : `${D.V.taslar.find((t) => t.slug === p.tas)?.ad || p.tas} ${p.mm} mm${p.kesim === "yuvarlak" ? "" : `, ${BICIM[p.kesim].ad.toLocaleLowerCase("tr")}`}`; }
/** Satış fiyatı, stoktan bağımsız; yoksa null. */
export function satisFiyati(key) { const p = anahtarCoz(key), K = { ...D.V.K, stok: null }; return p.tur === "urun" ? K.urun[p.slug]?.kurus ?? null : p.tur === "metal" ? K.ayar.metal[p.metal] || null : boncukFiyati(p.tas, p.kesim, p.mm, K); }
export const stokListesi = () => Object.entries(D.V.stok).map(([key, s]) => ({ key, ad: kalemAdi(key), ...s })).sort((a, b) => sirala(a.ad, b.ad));
export const kritikler = () => stokListesi().filter((s) => s.qty <= s.threshold).sort((a, b) => a.qty - b.qty);
export const stokDegeri = () => Object.values(D.V.stok).reduce((a, s) => a + s.value, 0);

/** Boncuk / ürün / ara boncuk seçici. deger(): stok anahtarı ya da null. tasarim: satışta "Atölye tasarımı" da seçilebilir. */
export function kalemSecici(degisti, { tasarim } = {}) {
  const kesimler = Object.fromEntries(BICIMLER.map((b) => [b.slug, b.ad]));
  const tur = secim({ ...(tasarim ? { urun: "Ürün", bileklik: "Atölye tasarımı" } : {}), boncuk: "Boncuk", urun: "Ürün", metal: "Ara boncuk" }, tasarim ? "urun" : "boncuk", { attrs: { "aria-label": "Tür" } });
  const tas = secim({ "": "Taş seç", ...Object.fromEntries([...D.V.taslar].sort((a, b) => sirala(a.ad, b.ad)).map((t) => [t.slug, t.ad])) }, "", { attrs: { "aria-label": "Taş" } });
  const mm = secim(Object.fromEntries(MM.map((m) => [m, `${m} mm`])), 8, { attrs: { "aria-label": "Çap" } }), kesim = secim(kesimler, "yuvarlak", { attrs: { "aria-label": "Kesim" } });
  const urun = secim({ "": "Ürün seç", ...Object.fromEntries([...D.V.urunler].sort((a, b) => sirala(a.ad, b.ad)).map((u) => [u.slug, u.ad])) }, "", { attrs: { "aria-label": "Ürün" } }), metal = secim(METALLER, "bakir", { attrs: { "aria-label": "Renk" } });
  const goster = () => { tas.hidden = mm.hidden = kesim.hidden = tur.value !== "boncuk"; urun.hidden = tur.value !== "urun"; metal.hidden = tur.value !== "metal"; };
  const deger = () => (tur.value === "urun" ? urun.value && urunAnahtari(urun.value) : tur.value === "metal" ? metalAnahtari(metal.value) : tur.value === "boncuk" && tas.value && boncukAnahtari(tas.value, kesim.value, +mm.value)) || null;
  goster(); const e = el("div", { className: "kalem", onchange: () => { goster(); degisti?.(deger()); } }, tur, tas, mm, kesim, urun, metal); return { el: e, deger, tur: () => tur.value };
}

/* ── Stok ── */
const TUR = { "": "Tümü", boncuk: "Boncuk", urun: "Ürün", metal: "Ara boncuk", kritik: "Kritik" };
export function stok(arg = "") {
  let q = "", key = null; const hepsi = stokListesi(), az = kritikler(), satis = hepsi.reduce((a, s) => a + (satisFiyati(s.key) || 0) * s.qty, 0), fiyatsiz = hepsi.filter((s) => s.qty && !satisFiyati(s.key)).length;
  const govde = el("div"), hareket = el("div");
  const goster = () => {
    const ara = q.toLocaleLowerCase("tr"), l = hepsi.filter((s) => (arg === "kritik" ? s.qty <= s.threshold : s.key.startsWith(arg)) && s.ad.toLocaleLowerCase("tr").includes(ara));
    govde.replaceChildren(tablo(["Kalem", { ad: "Stok", sag: true }, { ad: "Birim maliyet", sag: true }, { ad: "Satış fiyatı", sag: true }, { ad: "Marj", sag: true }, { ad: "Stok değeri", sag: true }, ""], l.map((s) => {
      const b = birimMaliyet(s), f = satisFiyati(s.key);
      return [s.ad, iki(el("b", { className: s.qty ? (s.qty <= s.threshold ? "az" : "") : "yok", textContent: s.qty ? adet(s.qty) : "Tükendi" }), `eşik ${adet(s.threshold)}`), b == null ? "–" : tlYuvarla(b), f ? tlYuvarla(f) : el("span", { className: "soluk", textContent: "fiyat yok" }), f && b != null ? yuzde(marj(f, b)) : "–", tl(s.value),
        el("div", { className: "eylemler" }, dugme("Düzelt", () => duzelt(s), { tur: "pbtn--bos pbtn--kucuk" }), el("button", { type: "button", className: "ikon-btn", title: "Hareketleri göster", onclick: () => { key = s.key; hareketler(); hareket.scrollIntoView({ behavior: "smooth", block: "start" }); }, attrs: { "aria-label": `${s.ad} hareketleri` } }, ikon("saat")))];
    }), hepsi.length ? "Bu süzgece uyan kalem yok." : "Henüz stok yok. Mal alımı kaydet ya da elindeki malı açılış stoğu olarak gir."));
  };
  const hareketler = dene(async () => {
    const kutu = el("div"), getir = async (once) => {
      const { hareketler: l } = await api(`hareketler?${new URLSearchParams({ ...(key ? { key } : {}), ...(once ? { once } : {}) })}`);
      kutu.append(tablo(["Zaman", "Kalem", "Sebep", { ad: "Adet", sag: true }, { ad: "Tutar", sag: true }, "Not"], l.map((m) => [tarih(m.created_at), m.ad, m.order_id ? iki(HAREKET[m.reason], el("a", { href: `#siparis-${m.order_id}`, textContent: m.no })) : m.purchase_id ? iki(HAREKET[m.reason], el("a", { href: `#alim-${m.purchase_id}`, textContent: "Alımı aç" })) : HAREKET[m.reason], el("b", { className: m.delta < 0 ? "eksi" : "arti", textContent: `${m.delta > 0 ? "+" : ""}${adet(m.delta)}` }), `${m.value > 0 ? "+" : ""}${tl(m.value)}`, m.note]), "Hareket yok."));
      if (l.length === 60) { const b = dugme("Daha eski hareketler", dene(async () => { b.remove(); await getir(l.at(-1).id); }), { tur: "pbtn--bos daha" }); kutu.append(b); }
    };
    await getir(); hareket.replaceChildren(kart({ baslik: "Stok hareketleri", alt: key ? kalemAdi(key) : "Bütün kalemler, en yeni üstte", eylem: key && dugme("Tümünü göster", () => { key = null; hareketler(); }, { tur: "pbtn--bos pbtn--kucuk" }), duz: true }, kutu));
  });
  goster(); hareketler();
  return {
    baslik: "Stok", eylem: [dugme("Açılış stoğu gir", () => duzelt(null), { tur: "pbtn--bos", ikon: "arti" }), baglanti("Mal alımı", "alim-yeni", { ikon: "arti" })],
    icerik: [el("section", { className: "kpiler" }, gosterge({ ad: "Stok değeri", ikon: "kutu", deger: tl(stokDegeri()), alt: "Alış maliyetiyle" }), gosterge({ ad: "Satış karşılığı", ikon: "ciro", deger: tlYuvarla(satis), alt: fiyatsiz ? `${fiyatsiz} kalemin satış fiyatı yok` : "Şimdiki fiyatlarla, işçilik hariç" }), gosterge({ ad: "Kritik stok", ikon: "uyari", deger: adet(az.length), alt: "Eşikte ya da altında", uyari: az.length > 0, yol: "stok/kritik" })),
      kart({ duz: true }, el("div", { className: "suzgec suzgec--ic" }, cip(Object.fromEntries(Object.entries(TUR).map(([k, t]) => [k, k === "kritik" ? [t, az.length] : t])), arg, (k) => git(k ? `stok/${k}` : "stok")), arama("Stokta ara", (v) => { q = v; goster(); })), govde),
      el("p", { className: "soluk", textContent: "Satış, stoğu kendiliğinden düşürür; iptal geri yükler. Burada kartı olmayan taş ve ürünlerin adedi sayılmaz ve maliyeti hesaplanmaz." }), hareket],
  };
}

/** Sayım, maliyet düzeltmesi ve açılış stoğu. s yoksa yeni kart açılır; hazir verilirse kalem sorulmaz. */
export function duzelt(s, hazir) {
  const b = birimMaliyet(s), sec = s || hazir ? null : kalemSecici((k) => { if (k) esik.value = varsayilanEsik(k); }), sayi = el("input", { inputMode: "numeric", value: s ? s.qty : "", autocomplete: "off" }), maliyet = tutar("maliyet", null), esik = el("input", { inputMode: "numeric", value: s ? s.threshold : hazir ? varsayilanEsik(hazir) : 20, autocomplete: "off" }), not = el("input", { maxLength: 200, placeholder: s ? "sayım, kırık, yanlış giriş" : "isteğe bağlı" });
  if (b != null) maliyet.placeholder = `${(b / 100).toLocaleString("tr-TR", { maximumFractionDigits: 2 })} (aynı kalsın)`;
  const d = pencere(s ? s.ad : hazir ? `Açılış stoğu: ${kalemAdi(hazir)}` : "Açılış stoğu", (kapat) => el("form", {
    className: "pencere__form", onsubmit: dene(async () => {
      const key = s ? s.key : hazir || sec.deger(); if (!key) throw new Error("Kalemi seç."); if (!s && D.V.stok[key]) throw new Error("Bu kalemin stok kartı zaten var. Listeden Düzelt'e bas.");
      const n = okuSayi(sayi, "Adet"), m = oku(maliyet, true); if (!s && n && m == null) { maliyet.focus(); throw new Error("Birim maliyeti yaz."); }
      await api("sayim", { key, eski: s ? s.qty : null, adet: n, deger: m == null || !n ? null : m * n, esik: okuSayi(esik, "Kritik eşik"), not: not.value }); kapat(); await tazele(); bildir("Kaydedildi"); git(location.hash.slice(1));
    }),
  }, sec && el("div", { className: "alan alan--genis" }, el("label", { textContent: "Kalem" }), sec.el), alan(s ? "Sayılan adet" : "Eldeki adet", sayi), alan("Birim maliyet (₺)", maliyet, { yardim: s ? "Boş bırakırsan ortalama maliyet değişmez." : "Bir boncuğun ya da ürünün sana maliyeti." }), alan("Kritik eşik", esik, { yardim: "Stok bu sayıya inince uyarır." }), alan(s ? "Sebep" : "Not", not),
    el("div", { className: "pencere__alt" }, s && !s.qty && dugme("Stok takibini bırak", dene(async () => { if (!confirm(`${s.ad} artık sayılmasın mı? Fiyatı varsa stok sınırı olmadan satışa açılır.`)) return; await api("stok-birak", { key: s.key }); kapat(); await tazele(); git(location.hash.slice(1)); }), { tur: "pbtn--tehlike" }), el("button", { className: "pbtn", textContent: "Kaydet" }))));
  (sec ? $ilk(sec.el) : sayi).focus(); return d;
}
const $ilk = (e) => e.querySelector("select:not([hidden])");

/* ── Mal alımı ── */
export async function alimlar() {
  const kutu = el("div"), getir = async (once) => {
    const { alimlar: l } = await api(`alimlar${once ? `?once=${once}` : ""}`);
    kutu.append(tablo(["Tarih", "Tedarikçi", "Alınanlar", { ad: "Ek masraf", sag: true }, { ad: "Toplam", sag: true }], l.map((a) => [iki(el("a", { href: `#alim-${a.id}`, textContent: gunTarih(a.day) }), a.cancelled_at && "silindi"), a.supplier || "–", a.mallar.slice(0, 3).join("; ") + (a.mallar.length > 3 ? ` ve ${a.mallar.length - 3} kalem daha` : ""), a.extra ? tl(a.extra) : "–", a.cancelled_at ? el("s", { textContent: tl(a.total) }) : tl(a.total)]), "Henüz mal alımı yok."));
    if (l.length === 50) { const b = dugme("Daha eski alımlar", dene(async () => { b.remove(); await getir(l.at(-1).id); }), { tur: "pbtn--bos daha" }); kutu.append(b); }
  };
  await getir(); return { baslik: "Mal alımı", eylem: baglanti("Yeni alım", "alim-yeni", { ikon: "arti" }), icerik: [kart({ duz: true }, kutu)] };
}

export function alimYeni() {
  const istek = crypto.randomUUID(), satirlar = [], kutu = el("div", { className: "satirlar" }), ozet = el("dl", { className: "ozet" });
  const gun = el("input", { type: "date", value: gunYaz(), max: gunYaz(), required: true }), ted = el("input", { maxLength: 80, autocomplete: "off" }), ek = tutar("ek", null), not = el("input", { maxLength: 500 });
  const oku1 = (r) => { const paket = okuSayi(r.miktar, "Miktar", { min: 1 }), ici = r.birim.value === "dizi" ? okuSayi(r.ici, "Dizideki boncuk", { min: 1 }) : 1; return { key: r.sec.deger(), paket, ici, tutar: oku(r.tutar, true) }; };
  function hesapla() {
    const l = satirlar.map((r) => sessiz(() => oku1(r))), tamam = l.map((x) => x && x.tutar != null), mal = l.reduce((a, x, i) => a + (tamam[i] ? x.tutar : 0), 0), e = sessiz(() => oku(ek)) || 0, sec = l.filter((_, i) => tamam[i]), pay = sec.length ? masrafDagit(sec.map((x) => x.tutar), e) : [];
    let j = 0; satirlar.forEach((r, i) => {
      r.ici.closest(".alan").hidden = r.birim.value !== "dizi"; if (!tamam[i]) { r.sonuc.textContent = ""; return; }
      const x = l[i], n = x.paket * x.ici, b = (x.tutar + pay[j++]) / n, f = x.key && satisFiyati(x.key); r.sonuc.replaceChildren(`${adet(n)} adet, tanesi `, el("b", { textContent: tlYuvarla(b) }), e ? " (masraf payıyla)" : "", f ? `. Satış ${tlYuvarla(f)}, marj ${yuzde(marj(f, b))}` : "");
    });
    ozet.replaceChildren(...[["Mal tutarı", mal], ["Ek masraf", e], ["Toplam ödenen", mal + e]].map(([a, t]) => el("div", {}, el("dt", { textContent: a }), el("dd", { textContent: tl(t) }))));
  }
  function ekle() {
    const r = { birim: secim({ dizi: "dizi", adet: "adet" }, "dizi"), miktar: el("input", { inputMode: "numeric", value: 1, autocomplete: "off" }), ici: el("input", { inputMode: "numeric", value: dizideKac(8), autocomplete: "off" }), fiyat: tutar("", null), tutar: tutar("", null), sonuc: el("p", { className: "satir__sonuc" }) };
    let iciElle = false; r.ici.addEventListener("input", () => { iciElle = true; });
    r.sec = kalemSecici((k) => { const p = k && anahtarCoz(k), b = !p || p.tur === "boncuk"; if (p && !b && r.birim.value === "dizi") r.birim.value = "adet"; if (p && b && !iciElle) r.ici.value = dizideKac(p.mm, BICIM[p.kesim].en); });
    // Birim fiyat tutarı doldurur; tutar elle yazılırsa birim fiyat ona uyar
    const carp = () => { const f = sessiz(() => oku(r.fiyat, true)), m = sessiz(() => okuSayi(r.miktar, "", { min: 1 })); if (f != null && m) r.tutar.value = yaz(f * m) || "0"; };
    r.fiyat.addEventListener("input", carp); r.miktar.addEventListener("input", carp); r.tutar.addEventListener("input", () => { r.fiyat.value = ""; });
    r.el = el("fieldset", { className: "satir" }, r.sec.el, el("div", { className: "satir__alanlar" }, alan("Miktar", r.miktar), alan("Birim", r.birim), alan("Dizide kaç boncuk", r.ici), alan("Birim fiyat (₺)", r.fiyat), alan("Tutar (₺)", r.tutar)), el("div", { className: "satir__alt" }, r.sonuc, dugme("Satırı sil", () => { if (satirlar.length === 1) return bildir("En az bir satır kalmalı.", true); satirlar.splice(satirlar.indexOf(r), 1); r.el.remove(); hesapla(); }, { tur: "pbtn--duz pbtn--kucuk" })));
    satirlar.push(r); kutu.append(r.el); hesapla(); return r;
  }
  ekle();
  const f = el("form", form(async () => {
    const l = satirlar.map((r) => { const x = oku1(r); if (!x.key) { $ilk(r.sec.el).focus(); throw new Error("Her satırda alınan malı seç."); } if (x.tutar == null) { r.tutar.focus(); throw new Error("Tutarı yaz. Bedelsiz geldiyse 0 yaz."); } return x; });
    return api("alim", { istek, gun: gun.value, tedarikci: ted.value, ek: oku(ek) || 0, not: not.value, satirlar: l });
  }, ({ id }) => git(`alim-${id}`), { oninput: hesapla, onchange: hesapla }),
    kart({ baslik: "Alım bilgisi" }, el("div", { className: "alanlar" }, alan("Tarih", gun), alan("Tedarikçi", ted), alan("Ek masraf (₺)", ek, { yardim: "Kargo, gümrük, komisyon. Tutarlarına göre satırlara bölünüp maliyete eklenir." }), alan("Not", not))),
    kart({ baslik: "Alınan mallar", alt: "Ödediğin tutarı KDV dahil yaz. Dizi alıyorsan boncuk sayısı çapa göre önerilir, sayıp düzeltebilirsin.", eylem: dugme("Satır ekle", () => { const r = ekle(); $ilk(r.sec.el).focus(); }, { ikon: "arti", tur: "pbtn--bos" }) }, kutu), kart({}, ozet), kaydetCubugu("Alımı kaydet, stoğa ekle"));
  hesapla(); return { baslik: "Yeni mal alımı", geri: ["alimlar", "Mal alımı"], icerik: [f] };
}

export async function alimDetay(id) {
  const a = await api(`alim/${id}`);
  return {
    baslik: `${a.supplier || "Mal alımı"}, ${gunTarih(a.day)}`, geri: ["alimlar", "Mal alımı"],
    eylem: !a.cancelled_at && dugme("Alımı sil", dene(async () => { if (!confirm("Bu alım silinsin mi? Eklediği adet ve maliyet stoktan çıkar.")) return; await api(`alim/${id}/sil`, {}); await tazele(); bildir("Alım silindi"); git("alimlar"); }), { tur: "pbtn--tehlike" }),
    icerik: [a.cancelled_at && uyari(`Bu alım ${tarih(a.cancelled_at)} tarihinde silindi; stoktan çıkarıldı.`), a.note && el("p", { textContent: `Not: ${a.note}` }),
      kart({ duz: true }, tablo(["Mal", { ad: "Miktar", sag: true }, { ad: "Tutar", sag: true }, { ad: "Masraf payı", sag: true }, { ad: "Birim maliyet", sag: true }], a.satirlar.map((s) => [s.ad, iki(`${adet(s.qty)} adet`, s.per > 1 && `${adet(s.packs)} dizi × ${adet(s.per)}`), tl(s.amount), tl(s.cost - s.amount), el("b", { textContent: tlYuvarla(s.cost / s.qty) })]))),
      kart({}, el("dl", { className: "ozet" }, [["Mal tutarı", a.goods], ["Ek masraf", a.extra], ["Toplam ödenen", a.total]].map(([ad, t]) => el("div", {}, el("dt", { textContent: ad }), el("dd", { textContent: tl(t) })))))],
  };
}
