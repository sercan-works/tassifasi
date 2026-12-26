// Satış fiyatları (ürün ve boncuk) ve ayarlar.
import { D, api, el, form, kart, tablo, uyari, dugme, baglanti, arama, bildir, dene, tutar, oku, sessiz, yaz, adet, yuzde, tlYuvarla, kaydetCubugu } from "./ortak.js";
import { MM } from "../fiyat.js";
import { BICIMLER } from "../bicim.js";
import { urunAnahtari, boncukAnahtari, birimMaliyet, marj, onerilenFiyat } from "../maliyet.js";

const maliyet = (key) => birimMaliyet(D.V.stok[key]), yenile = () => dispatchEvent(new HashChangeEvent("hashchange"));
/** "Maliyetin katı" aracı: yalnız boş alanları doldurur. alanlar(): [input, maliyet] listesi */
function fiyatAraci(alanlar) {
  const kat = el("input", { value: "3", inputMode: "decimal", attrs: { "aria-label": "Maliyetin kaç katı" } });
  return el("div", { className: "arac" }, el("span", { textContent: "Boş satış fiyatlarını maliyetin" }), kat, el("span", { textContent: "katıyla" }), dugme("Doldur", () => {
    const k = +kat.value.replace(",", "."); if (!(k >= 1 && k <= 50)) { kat.focus(); return bildir("1 ile 50 arasında bir kat yaz.", true); }
    const l = alanlar().filter(([i, m]) => m && !i.value.trim()); l.forEach(([i, m]) => { i.value = yaz(onerilenFiyat(m, k)); i.dispatchEvent(new Event("input", { bubbles: true })); });
    bildir(l.length ? `${l.length} fiyat dolduruldu, 50 kuruşa yuvarlandı. Kaydetmeyi unutma.` : "Maliyeti belli, fiyatı boş alan yok.", !l.length);
  }, { tur: "pbtn--bos" }));
}

export function urunler() {
  const r = D.V.urunler.map((u) => {
    const key = urunAnahtari(u.slug), m = maliyet(key), s = D.V.stok[key], f = tutar("", u.kurus, `${u.ad} fiyatı`), g = el("input", { type: "checkbox", checked: !u.gizli, attrs: { "aria-label": `${u.ad} sitede görünsün` } }), k = el("td", { className: "sag" }), goster = () => { const v = sessiz(() => oku(f)); k.textContent = v && m != null ? yuzde(marj(v, m)) : "–"; };
    f.addEventListener("input", goster); goster();
    return { u, f, g, m, tr: el("tr", {}, el("td", {}, el("a", { href: `/urun/${u.slug}/`, target: "_blank", textContent: u.ad })), el("td", { className: "sag", textContent: m == null ? "–" : tlYuvarla(m) }), el("td", {}, f), k, el("td", { className: "sag" }, s ? el("b", { className: s.qty ? (s.qty <= s.threshold ? "az" : "") : "yok", textContent: s.qty ? adet(s.qty) : "Tükendi" }) : el("span", { className: "soluk", textContent: "sayılmıyor" })), el("td", {}, g)) };
  });
  return {
    baslik: "Ürünler", eylem: baglanti("Mal alımı", "alim-yeni", { ikon: "arti", tur: "pbtn--bos" }),
    icerik: [el("form", form(() => api("urunler", { urunler: r.map(({ u, f, g }) => ({ slug: u.slug, kurus: oku(f), gizli: !g.checked })) }), yenile),
      kart({ alt: "Fiyatı boş ürün sitede “Fiyat sorunuz” görünür. Maliyet ve stok, mal alımından ve açılış stoğundan gelir.", baslik: "Satış fiyatları", eylem: fiyatAraci(() => r.map((x) => [x.f, x.m])), duz: true }, tablo(["Ürün", { ad: "Maliyet", sag: true }, "Satış fiyatı (₺)", { ad: "Marj", sag: true }, { ad: "Stok", sag: true }, "Sitede"], r.map((x) => x.tr))), kaydetCubugu())],
  };
}

export function boncuk() {
  const V = D.V, fiyat = V.K.boncuk, hucre = {}, maliyetler = {}; let q = "", stokta = false;
  const satirlar = V.taslar.map((t) => ({ t, tr: el("tr", {}, el("th", { scope: "row", textContent: t.ad }), MM.map((mm) => {
    const k = `${t.slug}|${mm}`, i = (hucre[k] = tutar("", fiyat[t.slug]?.[mm], `${t.ad} ${mm} mm fiyatı`)), m = (maliyetler[k] = maliyet(boncukAnahtari(t.slug, "yuvarlak", mm))); if (m == null) return el("td", {}, i);
    const n = el("small"), goster = () => { const v = sessiz(() => oku(i)); n.textContent = `maliyet ${tlYuvarla(m)}${v ? `, ${yuzde(marj(v, m))}` : ""}`; }; i.addEventListener("input", goster); goster(); return el("td", {}, i, n);
  })) }));
  const suz = () => satirlar.forEach(({ t, tr }) => { tr.hidden = !t.ad.toLocaleLowerCase("tr").includes(q) || (stokta && !MM.some((mm) => maliyetler[`${t.slug}|${mm}`] != null)); });
  const doldur = MM.map((mm) => { const i = tutar("", null, `${mm} mm için toplu fiyat`); i.placeholder = "hepsi"; return el("td", {}, i, dugme("Uygula", dene(() => { const k = oku(i); if (!k) throw new Error("Önce toplu fiyatı yaz."); let n = 0; for (const { t, tr } of satirlar) { const h = hucre[`${t.slug}|${mm}`]; if (!tr.hidden && !h.value.trim()) { h.value = yaz(k); h.dispatchEvent(new Event("input", { bubbles: true })); n++; } } bildir(`${n} boş alan dolduruldu. Kaydetmeyi unutma.`); }), { tur: "pbtn--duz pbtn--kucuk" })); });
  return {
    baslik: "Boncuk fiyatları", icerik: [el("form", form(async () => { const fiyatlar = {}; for (const t of V.taslar) for (const mm of MM) { const k = oku(hucre[`${t.slug}|${mm}`]); if (k !== (fiyat[t.slug]?.[mm] ?? null)) (fiyatlar[t.slug] ||= {})[mm] = k; } await api("boncuk", { fiyatlar }); }, yenile),
      kart({ baslik: "Yuvarlak boncuk, tanesi (₺)", alt: "Öteki kesimlerin farkı Ayarlar’dadır. Boş bıraktığın taş ve çap atölyede satışa kapalı olur. Bileklik fiyatına işçilik ve ara boncuk ayrıca eklenir.", eylem: fiyatAraci(() => Object.keys(hucre).map((k) => [hucre[k], maliyetler[k]])), duz: true },
        el("div", { className: "suzgec suzgec--ic" }, el("label", { className: "onay" }, el("input", { type: "checkbox", onchange: (e) => { stokta = e.target.checked; suz(); } }), "Yalnız alımı girilenler"), arama("Taş ara", (v) => { q = v.toLocaleLowerCase("tr"); suz(); })),
        el("div", { className: "tbl tbl--fiyat" }, el("table", {}, el("thead", {}, el("tr", {}, el("th", { textContent: "Taş" }), MM.map((m) => el("th", { textContent: `${m} mm` })))), el("tbody", {}, el("tr", { className: "toplu" }, el("th", { textContent: "Boşları doldur" }), doldur), satirlar.map((s) => s.tr))))), kaydetCubugu())],
  };
}

export function ayarlar() {
  const a = D.V.ayar, G = [
    ["Havale hesabı", [["hesap_ad", "Hesap sahibi"], ["iban", "IBAN"], ["banka", "Banka (isteğe bağlı)"], ["odeme_gun", "Ödeme süresi (gün)", "sayi"]]],
    ["Satıcı bilgileri", [["satici_ad", "Ad soyad ya da unvan"], ["satici_adres", "Adres"], ["satici_tel", "Telefon"], ["satici_eposta", "E-posta"], ["satici_vergi", "Vergi bilgisi (varsa)"]], "Bu bilgiler satış sözleşmesinde müşteriye görünür."],
    ["Sipariş bildirimi", [["bildirim", "Yeni siparişte haber gidecek e-posta"]], "Boşsa e-posta gönderilmez. Adres değişirse yenisinin önce Cloudflare'de doğrulanması gerekir."],
    ["Kargo", [["kargo", "Kargo ücreti (₺)", "kurus"], ["limit", "Ücretsiz kargo alt sınırı (₺, boşsa yok)", "kurus"], ["kargo_gun", "Kargoya verme süresi (iş günü)", "sayi"]]],
    ["Atölye", [["iscilik", "Bileklik başına işçilik (₺)", "kurus"], ["sarf", "Bileklik başına sarf maliyeti (₺)", "kurus"], ["metal_bakir", "Bakır ara boncuk, adet (₺)", "kurus"], ["metal_altin", "Altın renk ara boncuk, adet (₺)", "kurus"], ["metal_gumus", "Gümüş renk ara boncuk, adet (₺)", "kurus"]], "İşçilik satış fiyatına eklenir. Sarf (ip, kutu, kart) müşteriye görünmez, yalnız maliyete eklenir. Fiyatı boş metal rengi atölyede seçilemez."],
    ["Kesim farkları (%)", BICIMLER.filter((b) => b.slug !== "yuvarlak").map((b) => [b.slug === "kesme" ? "kesme" : `kesim_${b.slug}`, b.ad, "yuzde"]), "Yuvarlak boncuk fiyatına göre fark. 20 yazarsan %20 pahalı, -40 yazarsan %40 ucuz olur; aynı fiyatsa 0 yaz. Boş bıraktığın kesim, satış açıkken atölyede seçilemez."]];
  const I = {}, acik = el("input", { type: "checkbox", id: "acik", checked: a.acik === "1" });
  const topla = () => { const g = { acik: acik.checked }; for (const [, l] of G) for (const [k, , t] of l) { const i = I[k]; if (t === "kurus") g[k] = oku(i, k === "kargo"); else if (t === "sayi") { if (!/^\d{1,3}$/.test(i.value.trim())) { i.focus(); throw new Error("Tam sayı yaz."); } g[k] = +i.value; } else if (t === "yuzde") { const v = i.value.trim().replace(/^%|%$/g, ""); if (v && !/^-?\d{1,3}$/.test(v)) { i.focus(); throw new Error("Yüzde farkını tam sayı yaz. Örnek: 20 ya da -40"); } g[k] = v ? +v : null; } else g[k] = i.value; } return g; };
  return {
    baslik: "Ayarlar", icerik: [el("form", form(() => api("ayarlar", topla()), yenile), el("label", { className: "onay onay--buyuk" }, acik, el("span", {}, el("strong", { textContent: "Siteden satış açık" }), el("small", { textContent: "Kapalıyken müşteriler listeyi WhatsApp'tan gönderir." }))),
      G.map(([t, l, alt]) => kart({ baslik: t, alt }, el("div", { className: `alanlar${l[0][2] === "yuzde" ? " alanlar--dar" : ""}` }, l.map(([k, ad, tur]) => el("div", { className: "alan" }, el("label", { htmlFor: `a-${k}`, textContent: ad }), (I[k] = el("input", { id: `a-${k}`, autocomplete: "off", value: tur === "kurus" ? (k === "kargo" && a[k] === "0" ? "0" : yaz(+a[k])) : a[k], inputMode: tur === "kurus" ? "decimal" : tur === "sayi" ? "numeric" : "text", placeholder: tur === "yuzde" ? "kapalı" : "" }))))),
        l[0][0] === "bildirim" && dugme("Deneme e-postası gönder", dene(async () => { if (I.bildirim.value.trim() !== D.V.ayar.bildirim) throw new Error("Önce adresi kaydet."); await api("deneme-eposta", {}); bildir("Deneme e-postası gönderildi. Gelmediyse spam klasörüne bak."); }), { tur: "pbtn--bos" }))), kaydetCubugu())],
  };
}
