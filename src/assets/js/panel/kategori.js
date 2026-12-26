// Kategoriler: liste, sıralama, ekleme, düzenleme ve silme. Ekleme penceresi ürün formundan da açılır.
import { D, api, el, ikon, kart, tablo, dugme, secim, alan, iki, pencere, bildir, dene, tazele, adet } from "./ortak.js";
import { yenile } from "./katalog.js";

/* Fotoğrafı olmayan ürünün çizimi */
export const CIZIM = { ham: "Ham taş", yuvarlanmis: "Yuvarlanmış taş", bileklik: "Bileklik", kolye: "Kolye", kule: "Kule", kure: "Küre", kalp: "Kalp", cubuk: "Çubuk", set: "Set" };
export const kategoriSecenekleri = (haric) => Object.fromEntries(D.V.kategoriler.filter((k) => k.slug !== haric).map((k) => [k.slug, k.ad]));

/** Ekleme ve düzenleme penceresi. sonra(kısa ad): kaydedilip veri tazelendikten sonra çağrılır. */
export function kategoriPenceresi(k, sonra = yenile) {
  const ad = el("input", { value: k?.ad || "", maxLength: 40, autocomplete: "off", placeholder: "Küpeler" }), aciklama = el("input", { value: k?.aciklama || "", maxLength: 120, autocomplete: "off" }), cizim = secim(CIZIM, k?.cizim || "yuvarlanmis");
  pencere(k ? k.ad : "Kategori ekle", (kapat) => el("form", { className: "pencere__form", onsubmit: dene(async () => {
    if (ad.value.trim().length < 2) { ad.focus(); throw new Error("Kategorinin adını yaz."); }
    const { slug } = await api("kategori", { slug: k?.slug, ad: ad.value, aciklama: aciklama.value, cizim: cizim.value }); await tazele(); kapat(); bildir(k ? "Kaydedildi" : "Kategori eklendi"); sonra(slug);
  }) }, alan("Kategori adı", ad, { genis: true }), alan("Kısa açıklama", aciklama, { genis: true, yardim: "Ana sayfada adın altında yazar, isteğe bağlı." }), alan("Çizim", cizim, { genis: true, yardim: "Bu kategoriye eklediğin ürünün fotoğrafı yoksa bu çizim görünür." }),
  el("div", { className: "pencere__alt" }, el("button", { className: "pbtn", textContent: k ? "Kaydet" : "Kategoriyi ekle" }))));
  ad.focus();
}

function silPenceresi(k, n) {
  const hedef = secim({ "": "Kategori seç", ...kategoriSecenekleri(k.slug) }, ""), sil = async (kapat) => { await api("kategori-sil", { slug: k.slug, hedef: hedef.value }); await tazele(); kapat?.(); yenile(); bildir("Kategori silindi"); };
  if (!n) return confirm(`${k.ad} kategorisi silinsin mi?`) ? sil() : null;
  pencere(`${k.ad} silinsin mi?`, (kapat) => el("form", { className: "pencere__form", onsubmit: dene(async () => { if (!hedef.value) { hedef.focus(); throw new Error("Ürünlerin taşınacağı kategoriyi seç."); } await sil(kapat); }) },
    alan(`İçindeki ${adet(n)} ürün şuraya taşınsın`, hedef, { genis: true, yardim: "Ürünler silinmez, yalnız kategorileri değişir." }), el("div", { className: "pencere__alt" }, el("button", { className: "pbtn pbtn--tehlike", textContent: "Taşı ve sil" }))));
  hedef.focus();
}

export function kategoriler() {
  const l = D.V.kategoriler, kutu = el("div", { className: "kategoriler" }); let kuyruk = Promise.resolve();
  // Sıra ekranda hemen değişir; istekler üst üste binmesin diye sırayla gönderilir
  const tasi = (i, yon) => {
    l.splice(i + yon, 0, ...l.splice(i, 1)); ciz(); const tr = kutu.querySelectorAll("tbody tr")[i + yon]; (tr.querySelector(`[data-tasi="${yon}"]:enabled`) || tr.querySelector("[data-tasi]:enabled")).focus();
    const slugler = l.map((k) => k.slug); kuyruk = kuyruk.then(() => api("kategori-sira", { slugler })).then(() => bildir("Sıra kaydedildi"), (e) => bildir(e.message, true));
  };
  const ok = (k, i, yon) => { const ad = yon < 0 ? "Yukarı al" : "Aşağı al"; return el("button", { type: "button", className: "ikon-btn", title: ad, onclick: () => tasi(i, yon), disabled: yon < 0 ? !i : i === l.length - 1, data: { tasi: yon }, attrs: { "aria-label": `${k.ad}: ${ad.toLocaleLowerCase("tr")}` } }, ikon(yon < 0 ? "yukari" : "asagi")); };
  function ciz() {
    kutu.replaceChildren(tablo(["Kategori", "Ürün", ""], l.map((k, i) => {
      const u = D.V.urunler.filter((x) => x.kategori === k.slug), acik = u.some((x) => !x.gizli);
      return [iki(el("strong", { textContent: k.ad }), k.aciklama), iki(u.length ? el("a", { href: `#urunler/${k.slug}`, textContent: `${adet(u.length)} ürün` }) : "Boş", !acik && "sitede görünmüyor"),
        el("div", { className: "eylemler" }, ok(k, i, -1), ok(k, i, 1), dugme("Düzenle", () => kategoriPenceresi(k), { tur: "pbtn--bos pbtn--kucuk" }), dugme("Sil", dene(() => silPenceresi(k, u.length)), { tur: "pbtn--tehlike pbtn--kucuk" }))];
    }), "Henüz kategori yok."));
  }
  ciz();
  return { baslik: "Kategoriler", eylem: dugme("Kategori ekle", () => kategoriPenceresi(null), { ikon: "arti" }), icerik: [kart({ baslik: `${adet(l.length)} kategori`, alt: "Sitede bu sırayla görünür. Boş kategori sitede çıkmaz, içine ürün ekleyince görünür.", duz: true }, kutu)] };
}
