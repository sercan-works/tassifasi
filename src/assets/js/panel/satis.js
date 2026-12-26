// Siparişler, kargo, müşteriler ve panelden girilen satış.
import { D, api, tl, el, ikon, git, form, kart, tablo, iki, rozet, uyari, dugme, baglanti, cip, secim, alan, arama, bildir, dene, tutar, oku, okuSayi, sessiz, yaz, adet, yuzde, tlYuvarla, tarih, gunYaz, tazele, kaydetCubugu, DURUM, KANAL } from "./ortak.js";
import { tasarimCoz, bileklikFiyati, eksikAdi } from "../fiyat.js";
import { tasarimParcalari, parcaMaliyeti, urunAnahtari, marj } from "../maliyet.js";
import { kalemSecici, satisFiyati } from "./stok.js";

const SONRA = { bekliyor: ["odendi", "Ödeme geldi"], odendi: ["hazirlaniyor", "Hazırlamaya başla"], hazirlaniyor: ["kargoda", "Kargoya verdim"], kargoda: ["teslim", "Teslim edildi"] };
const gecikti = (o) => o.status === "bekliyor" && o.due_at < Date.now(), durumRozeti = (o) => rozet(gecikti(o) ? "gecikti" : o.status, gecikti(o) ? "Süresi geçti" : DURUM[o.status]);

export function siparisler(arg = "") {
  const [durum, q0 = ""] = DURUM[arg.split("/")[0]] ? arg.split("/") : ["", arg.replace(/^ara\//, "")], sayi = Object.fromEntries(D.V.sayilar.map((s) => [s.status, s.n])), kutu = el("div"); let sira = 0, q = decodeURIComponent(q0);
  const getir = async (once) => {
    const no = once ? sira : ++sira, { siparisler: l } = await api(`siparisler?${new URLSearchParams({ durum, ara: q, ...(once ? { once } : {}) })}`); if (no !== sira) return; if (!once) kutu.replaceChildren();
    kutu.append(tablo(["Sipariş", "Müşteri", "Ürünler", "Durum", "Kargo", { ad: "Tutar", sag: true }], l.map((o) => [iki(el("a", { href: `#siparis-${o.id}`, textContent: o.no }), tarih(o.created_at)), iki(o.name, [o.phone, o.city].filter(Boolean).join(", ")), iki(o.kalemler, o.channel !== "site" && KANAL[o.channel]), durumRozeti(o), o.tracking ? iki(o.carrier || "Kargo", o.tracking) : "–", tl(o.total)]), q ? "Aramana uyan sipariş yok." : "Burada sipariş yok."));
    if (l.length === 50) { const b = dugme("Daha eski siparişler", dene(async () => { b.remove(); await getir(l.at(-1).id); }), { tur: "pbtn--bos daha" }); kutu.append(b); }
  };
  dene(getir.bind(null, 0))();
  const toplam = Object.values(sayi).reduce((a, b) => a + b, 0);
  return { baslik: "Siparişler", eylem: baglanti("Satış ekle", "satis-yeni", { ikon: "arti" }), icerik: [kart({ duz: true }, el("div", { className: "suzgec suzgec--ic" }, cip({ "": ["Tümü", toplam], ...Object.fromEntries(Object.entries(DURUM).map(([k, t]) => [k, [t, sayi[k] || 0]])) }, durum, (k) => git(k ? `siparisler/${k}` : "siparisler")), arama("Sipariş no, ad, telefon, il", (v) => { q = v; dene(getir.bind(null, 0))(); }, q)), kutu)] };
}

const adresMetni = (o) => [o.name, o.address, [o.district, o.city].filter(Boolean).join(" / "), o.phone].filter(Boolean).join("\n");
/** Pakete konacak fiş: fiyat yazmaz. */
function fisYazdir(o) {
  const f = el("article", { className: "fis" }, el("header", {}, el("img", { src: "/assets/img/brand/wordmark.webp", alt: "Taş Şifası" }), el("div", {}, el("h1", { textContent: o.no }), tarih(o.created_at, false))), el("h2", { textContent: "Alıcı" }), el("p", { textContent: adresMetni(o) }), o.note && [el("h2", { textContent: "Not" }), el("p", { textContent: o.note })],
    el("table", {}, el("tbody", {}, o.kalemler.map((k) => el("tr", {}, el("td", { className: "fis__kutu" }, el("i")), el("td", {}, el("strong", { textContent: k.title }), k.detail && el("small", { textContent: k.detail })), el("td", { className: "sag", textContent: `${k.qty} adet` }))))));
  document.body.append(f); document.body.classList.add("yazdir"); addEventListener("afterprint", () => { f.remove(); document.body.classList.remove("yazdir"); }, { once: true }); print();
}

export async function detay(id) {
  const o = await api(`siparis/${id}`), yaz1 = async (g) => { await api(`siparis/${id}`, g); D.kirli = false; await tazele(); bildir("Kaydedildi"); git(`siparis-${id}`); }, kirlet = () => { D.kirli = true; };
  const tas = el("input", { value: o.carrier, maxLength: 40, oninput: kirlet }), tak = el("input", { value: o.tracking, maxLength: 60, oninput: kirlet }), not = el("textarea", { value: o.admin_note, rows: 3, maxLength: 1000, oninput: kirlet }), ek = () => ({ tasiyici: tas.value, takip: tak.value, not: not.value }), s = SONRA[o.status], elden = o.channel === "elden";
  const maliyet = o.kalemler.every((k) => k.cost != null) ? o.kalemler.reduce((a, k) => a + k.cost, 0) : null, tel = o.phone.replace(/\D/g, "").slice(-10), kapali = o.status === "iptal", iade = ["kargoda", "teslim"].includes(o.status);
  const stoga = el("input", { type: "checkbox", checked: true });
  const iptal = dene(async () => {
    const mesaj = `${o.no} ${iade ? "iade" : "iptal"} edilsin mi? ${stoga.checked ? "Ürünler stoğa geri eklenir." : "Ürünler stoğa dönmez, maliyeti kayıp yazılır."} Bu işlem geri alınamaz.${o.paid_at ? " Parayı müşteriye senin iade etmen gerekir." : ""}`;
    if (confirm(mesaj)) await yaz1({ durum: "iptal", stoga: stoga.checked, ...ek() });
  });
  const satir = (ad, d, sinif = "") => el("tr", { className: sinif }, el("td", { colSpan: 2, textContent: ad }), el("td", { colSpan: 2, className: "sag" }, d));
  return {
    baslik: o.no, geri: ["siparisler", "Siparişler"], eylem: [durumRozeti(o), dugme("Paketleme fişi", () => fisYazdir(o), { ikon: "yazici", tur: "pbtn--bos" })],
    icerik: [el("div", { className: "iki" },
      el("div", { className: "ust-uste" },
        kart({ baslik: "Ürünler", alt: `${KANAL[o.channel]}, ${tarih(o.created_at)}`, duz: true }, tablo(["Ürün", { ad: "Adet", sag: true }, { ad: "Birim", sag: true }, { ad: "Tutar", sag: true }], [
          ...o.kalemler.map((k) => [iki(k.title, [k.detail, k.kind === "bileklik" && [" ", el("a", { href: `/atolye/#${k.ref}`, target: "_blank", textContent: "Tasarımı atölyede aç" })]]), adet(k.qty), tl(k.unit), tl(k.unit * k.qty)]),
          satir("Ara toplam", tl(o.subtotal)), satir("Kargo", o.shipping ? tl(o.shipping) : "Ücretsiz"), satir("Toplam", tl(o.total), "toplam"),
          !kapali && satir("Maliyet", maliyet == null ? el("span", { className: "soluk", textContent: "Stoğu sayılmayan kalem var, hesaplanamadı" }) : tl(maliyet), "ic"), maliyet != null && !kapali && satir("Brüt kâr", `${tl(o.subtotal - maliyet)}${o.subtotal ? ` (${yuzde(marj(o.subtotal, maliyet))})` : ""}`, "ic")].filter(Boolean))),
        kart({ baslik: "Müşteri", eylem: o.address && el("button", { type: "button", className: "ikon-btn", title: "Adresi kopyala", onclick: dene(async () => { await navigator.clipboard.writeText(adresMetni(o)); bildir("Adres kopyalandı"); }), attrs: { "aria-label": "Adresi kopyala" } }, ikon("kopya")) }, el("p", { className: "adres", textContent: adresMetni(o) }), o.email && el("p", {}, el("a", { href: `mailto:${o.email}`, textContent: o.email })),
          el("div", { className: "eylemler" }, tel.length === 10 && el("a", { className: "pbtn pbtn--wa pbtn--kucuk", target: "_blank", rel: "noopener", href: `https://wa.me/90${tel}?text=${encodeURIComponent(`Merhaba ${o.name.split(" ")[0]}, ${o.no} numaralı Taş Şifası siparişin hakkında yazıyoruz. `)}`, textContent: "WhatsApp'tan yaz" }), baglanti("Diğer siparişleri", `siparisler/ara/${encodeURIComponent(tel || o.name)}`, { tur: "pbtn--bos pbtn--kucuk" }))),
        o.note && uyari(`Müşteri notu: ${o.note}`), o.contract && kart({}, el("details", {}, el("summary", { textContent: "Müşterinin onayladığı sözleşme" }), el("pre", { textContent: o.contract })))),
      el("div", { className: "ust-uste" }, kart({ baslik: "İşlemler" },
        kapali ? el("p", { className: "soluk", textContent: `Bu sipariş ${tarih(o.updated_at)} tarihinde kapatıldı.` }) : o.paid_at ? el("p", { className: "soluk", textContent: `Ödeme ${tarih(o.paid_at, false)} tarihinde alındı.` }) : el("p", { className: gecikti(o) ? "yok" : "soluk", textContent: gecikti(o) ? `Ödeme süresi ${tarih(o.due_at)} tarihinde doldu. Ürünler hâlâ bu siparişe ayrılmış durumda.` : `Son ödeme: ${tarih(o.due_at)}. Ürünler o zamana kadar ayrıldı.` }),
        el("div", { className: "alanlar alanlar--tek" }, !elden && alan("Kargo firması", tas), !elden && alan("Takip numarası", tak), alan("Kendine not (müşteri görmez)", not)),
        el("div", { className: "eylemler eylemler--tam" }, s && dugme(elden && o.status !== "bekliyor" ? "Teslim edildi" : s[1], dene(() => { const yeni = elden && o.status !== "bekliyor" ? "teslim" : s[0]; if (yeni === "kargoda" && !tak.value.trim()) { tak.focus(); throw new Error("Önce takip numarasını yaz."); } return yaz1({ durum: yeni, ...ek() }); }), { tur: "pbtn--lg" }), dugme("Bilgileri kaydet", dene(() => yaz1(ek())), { tur: "pbtn--bos" })),
        !kapali && el("div", { className: "iptal" }, el("label", { className: "onay" }, stoga, "Ürünler stoğa geri dönsün"), dugme(iade ? "İade alındı, siparişi kapat" : "Siparişi iptal et", iptal, { tur: "pbtn--tehlike" })))))],
  };
}

/* ── Kargo ── */
export async function kargo() {
  const { siparisler: l } = await api("kargo"), bekleyen = l.filter((o) => o.status !== "kargoda"), yolda = l.filter((o) => o.status === "kargoda"), firmalar = [...new Set([...l.map((o) => o.carrier).filter(Boolean), "Yurtiçi Kargo", "Aras Kargo", "MNG Kargo", "Sürat Kargo", "PTT Kargo"])];
  const isle = async (o, g, m) => { await api(`siparis/${o.id}`, g); await tazele(); bildir(m); git("kargo"); }, son = l.findLast((o) => o.carrier)?.carrier || "";
  return {
    baslik: "Kargo", icerik: [el("datalist", { id: "firmalar" }, firmalar.map((f) => el("option", { value: f }))),
      kart({ baslik: "Kargoya hazırlanacak", alt: "Ödemesi alınmış siparişler, en eski ödeme üstte", duz: true }, tablo(["Sipariş", "Alıcı", "Ürünler", "Durum", "Kargo bilgisi"], bekleyen.map((o) => {
        const f = el("input", { value: o.carrier || son, maxLength: 40, placeholder: "Firma", attrs: { list: "firmalar", "aria-label": "Kargo firması" } }), t = el("input", { value: o.tracking, maxLength: 60, placeholder: "Takip no", attrs: { "aria-label": "Takip numarası" } });
        return [iki(el("a", { href: `#siparis-${o.id}`, textContent: o.no }), `Ödeme ${tarih(o.paid_at, false)}`), iki(o.name, [o.district, o.city].filter(Boolean).join(" / ") || KANAL[o.channel]), o.kalemler, rozet(o.status), el("form", { className: "satirici", onsubmit: dene(async () => { if (!t.value.trim()) { t.focus(); throw new Error("Takip numarasını yaz."); } await isle(o, { durum: "kargoda", tasiyici: f.value, takip: t.value }, `${o.no} kargoya verildi`); }) }, f, t, el("button", { className: "pbtn pbtn--kucuk", textContent: "Kargoya verildi" }))];
      }), "Bekleyen gönderi yok.")),
      kart({ baslik: "Yolda", duz: true }, tablo(["Sipariş", "Alıcı", "Firma ve takip no", "Kargoya veriliş", ""], yolda.map((o) => [el("a", { href: `#siparis-${o.id}`, textContent: o.no }), iki(o.name, [o.district, o.city].filter(Boolean).join(" / ")), iki(o.carrier || "–", o.tracking), tarih(o.updated_at), dugme("Teslim edildi", dene(() => isle(o, { durum: "teslim" }, `${o.no} teslim edildi`)), { tur: "pbtn--bos pbtn--kucuk" })]), "Yolda gönderi yok."))],
  };
}

/* ── Müşteriler ── */
export function musteriler() {
  let q = "", sira = "son", no = 0; const kutu = el("div"), getir = dene(async () => {
    const n = ++no, { musteriler: l } = await api(`musteriler?${new URLSearchParams({ ara: q, sirala: sira })}`); if (n !== no) return;
    kutu.replaceChildren(tablo(["Müşteri", "İletişim", { ad: "Sipariş", sag: true }, { ad: "Ödenen toplam", sag: true }, "Son sipariş"], l.map((m) => [iki(el("a", { href: `#siparisler/ara/${encodeURIComponent(m.tel || m.ad)}`, textContent: m.ad }), m.il), iki(m.tel || "–", m.eposta), adet(m.siparis), tl(m.harcama), tarih(m.son, false)]), q ? "Aramana uyan müşteri yok." : "Henüz müşteri yok."));
  });
  getir(); return { baslik: "Müşteriler", icerik: [kart({ duz: true }, el("div", { className: "suzgec suzgec--ic" }, secim({ son: "Son sipariş", harcama: "Toplam harcama", siparis: "Sipariş sayısı" }, sira, { onchange: (e) => { sira = e.target.value; getir(); }, attrs: { "aria-label": "Sıralama" } }), arama("Ad, telefon, e-posta", (v) => { q = v; getir(); })), kutu), el("p", { className: "soluk", textContent: "Aynı telefon numarası tek müşteri sayılır." })] };
}

/* ── Satış ekle: WhatsApp, Instagram, elden ── */
const TASARIM = /(?:^|#)((?:mm=).+)$/;
export function satisYeni() {
  const istek = crypto.randomUUID(), satirlar = [], kutu = el("div", { className: "satirlar" }), ozet = el("dl", { className: "ozet" }), K = { ...D.V.K, stok: null };
  const g = { ad: el("input", { maxLength: 80, autocomplete: "off" }), tel: el("input", { type: "tel", maxLength: 24, autocomplete: "off" }), kanal: secim({ whatsapp: "WhatsApp", instagram: "Instagram", elden: "Elden" }, "whatsapp"), tarih: el("input", { type: "date", value: gunYaz(), max: gunYaz(), required: true }), durum: secim({ odendi: "Ödendi, hazırlanacak", teslim: "Ödendi ve teslim edildi", bekliyor: "Ödeme bekliyor" }, "odendi"), kargo: tutar("kargo", null), il: el("input", { maxLength: 30, autocomplete: "off" }), ilce: el("input", { maxLength: 40, autocomplete: "off" }), adres: el("textarea", { rows: 2, maxLength: 300 }), not: el("input", { maxLength: 1000 }) };
  /** Satırın kalemi: { gonder, parca, fiyat (önerilen), sorun } ya da null */
  function kalem(r) {
    if (r.sec.tur() === "bileklik") { const kod = r.link.value.trim().match(TASARIM)?.[1], t = kod && tasarimCoz(kod, K); if (!t) return null; const f = bileklikFiyati(t, K); return { gonder: { tur: "bileklik", tasarim: kod }, parca: tasarimParcalari(t), fiyat: f.kurus, sorun: f.kurus ? "" : `Fiyatı girilmemiş: ${f.eksik.map((e) => eksikAdi(e, (s) => D.V.taslar.find((x) => x.slug === s)?.ad)).join(", ")}` }; }
    const key = r.sec.deger(); if (!key) return null; const slug = key.startsWith("urun:") && key.slice(5); return { gonder: slug ? { tur: "urun", slug } : { tur: "boncuk", key }, parca: { [key]: 1 }, fiyat: satisFiyati(key), sorun: "" };
  }
  const isim = (key) => { const p = key.split(":"); return p[0] === "boncuk" ? D.V.taslar.find((t) => t.slug === p[1])?.ad : p[0] === "metal" ? "Ara boncuk" : D.V.urunler.find((u) => u.slug === p[1])?.ad; };
  function hesapla() {
    let ara = 0, mal = 0; const gerek = {}, sarf = +D.V.ayar.sarf || 0;
    for (const r of satirlar) {
      r.link.closest(".alan").hidden = r.sec.tur() !== "bileklik"; const k = kalem(r), n = sessiz(() => okuSayi(r.adet, "", { min: 1 }));
      if (k && !r.elle) r.fiyat.value = yaz(k.fiyat && Math.round(k.fiyat)); const f = sessiz(() => oku(r.fiyat, true)); if (!k || !n) { r.sonuc.textContent = r.sec.tur() === "bileklik" && r.link.value.trim() ? "Bağlantı okunamadı. Atölyede tasarımı tamamlayıp adresi yeniden kopyala." : ""; continue; }
      const b = parcaMaliyeti(k.parca, D.V.stok), m = b == null ? null : (b + (k.gonder.tur === "bileklik" ? sarf : 0)) * n; for (const [key, a] of Object.entries(k.parca)) gerek[key] = (gerek[key] || 0) + a * n;
      const eksik = Object.keys(k.parca).filter((key) => D.V.stok[key] && gerek[key] > D.V.stok[key].qty).map((key) => `${isim(key)}: stokta ${D.V.stok[key].qty}, gereken ${gerek[key]}`);
      r.sonuc.classList.toggle("yok", !!eksik.length); r.sonuc.textContent = eksik.length ? `Stok yetmiyor. ${eksik.join("; ")}` : [k.sorun, m == null ? "Stoğu sayılmayan kalem var, maliyet hesaplanamıyor" : `Maliyet ${tlYuvarla(m)}${f ? `, marj ${yuzde(marj(f * n, m))}` : ""}`].filter(Boolean).join(". "); if (f != null) ara += f * n; mal = mal == null || m == null ? null : mal + m;
    }
    const kargo = sessiz(() => oku(g.kargo)) || 0; ozet.replaceChildren(...[["Ara toplam", tl(ara)], ["Kargo", tl(kargo)], ["Toplam", tl(ara + kargo)], ...(mal == null || !ara ? [] : [["Tahmini brüt kâr", tlYuvarla(ara - mal)]])].map(([a, t]) => el("div", {}, el("dt", { textContent: a }), el("dd", { textContent: t }))));
  }
  function ekle() {
    const r = { sec: kalemSecici(null, { tasarim: true }), link: el("input", { autocomplete: "off", placeholder: "https://tassifasi.com/atolye/#mm=8…" }), adet: el("input", { inputMode: "numeric", value: 1, autocomplete: "off" }), fiyat: tutar("", null), sonuc: el("p", { className: "satir__sonuc" }), elle: false };
    r.fiyat.addEventListener("input", () => { r.elle = r.fiyat.value.trim() !== ""; });
    r.el = el("fieldset", { className: "satir" }, r.sec.el, alan("Müşterinin gönderdiği tasarım bağlantısı", r.link), el("div", { className: "satir__alanlar" }, alan("Adet", r.adet), alan("Satış fiyatı, tanesi (₺)", r.fiyat)), el("div", { className: "satir__alt" }, r.sonuc, dugme("Satırı sil", () => { if (satirlar.length === 1) return bildir("En az bir satır kalmalı.", true); satirlar.splice(satirlar.indexOf(r), 1); r.el.remove(); hesapla(); }, { tur: "pbtn--duz pbtn--kucuk" })));
    satirlar.push(r); kutu.append(r.el); hesapla();
  }
  ekle();
  const f = el("form", form(async () => {
    if (g.ad.value.trim().length < 2) { g.ad.focus(); throw new Error("Müşterinin adını yaz."); }
    const kalemler = satirlar.map((r) => { const k = kalem(r); if (!k) { const tasarim = r.sec.tur() === "bileklik"; (tasarim ? r.link : r.sec.el.querySelector("select:not([hidden])")).focus(); throw new Error(tasarim ? "Atölye bağlantısını yapıştır." : "Her satırda satılan ürünü seç."); } const birim = oku(r.fiyat, true); if (birim == null) { r.fiyat.focus(); throw new Error("Satış fiyatını yaz."); } return { ...k.gonder, adet: okuSayi(r.adet, "Adet", { min: 1 }), birim }; });
    return api("satis", { istek, kalemler, ...Object.fromEntries(["ad", "tel", "kanal", "tarih", "durum", "il", "ilce", "adres", "not"].map((k) => [k, g[k].value])), kargo: oku(g.kargo) || 0 });
  }, ({ id }) => git(`siparis-${id}`), { oninput: hesapla, onchange: hesapla }),
    kart({ baslik: "Satılanlar", alt: "Fiyatlar listenden gelir, değiştirebilirsin. Kaydedince stoktan düşer.", eylem: dugme("Satır ekle", ekle, { ikon: "arti", tur: "pbtn--bos" }) }, kutu),
    kart({ baslik: "Satış bilgisi" }, el("div", { className: "alanlar" }, alan("Müşteri", g.ad), alan("Telefon", g.tel), alan("Nereden geldi", g.kanal), alan("Satış tarihi", g.tarih), alan("Durum", g.durum), alan("Müşteriden alınan kargo ücreti (₺)", g.kargo), alan("İl", g.il), alan("İlçe", g.ilce), alan("Adres", g.adres, { genis: true }), alan("Kendine not", g.not, { genis: true }))), kart({}, ozet), kaydetCubugu("Satışı kaydet"));
  return { baslik: "Satış ekle", geri: ["siparisler", "Siparişler"], icerik: [f] };
}
