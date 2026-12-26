// Genel bakış ve kâr raporu.
import { D, api, tl, el, git, kart, gosterge, tablo, iki, rozet, uyari, baglanti, dugme, cip, DURUM, KANAL, tarih, gunTarih, gunYaz, kar, belirsizNotu, adet, yuzde, tlYuvarla } from "./ortak.js";
import { sutunlar } from "./grafik.js";
import { marj } from "../maliyet.js";
import { kritikler, stokDegeri } from "./stok.js";

const AY = ["Oca", "Şub", "Mar", "Nis", "May", "Haz", "Tem", "Ağu", "Eyl", "Eki", "Kas", "Ara"];
const sayi = (d) => D.V.sayilar.find((s) => s.status === d)?.n || 0;

export async function ozet() {
  const o = await api("ozet"), V = D.V, k = kar(o.ay), g = o.gecenAy.ciro, fark = g ? Math.round(((o.ay.ciro - g) / g) * 100) : null, az = kritikler(), hazir = sayi("odendi") + sayi("hazirlaniyor"), bas = [];
  if (!V.acik) bas.push(uyari(V.eksik.length ? `Siteden satış kapalı. Açmak için Ayarlar'da doldur: ${V.eksik.join(", ")}. Boncuk ve ürün fiyatlarını da gir.` : "Bilgiler tamam. Fiyatları kontrol ettikten sonra Ayarlar'dan satışı açabilirsin.", baglanti("Ayarlara git", "ayarlar", { tur: "pbtn--bos" })));
  const toplam30 = o.gunler.reduce((a, x) => a + x.ciro, 0), n30 = o.gunler.reduce((a, x) => a + x.siparis, 0), durum = Object.fromEntries(o.durumlar.map((d) => [d.status, d.n])), enCok = Math.max(1, ...Object.values(durum));
  return {
    baslik: "Genel bakış", eylem: [baglanti("Mal alımı", "alim-yeni", { ikon: "arti", tur: "pbtn--bos" }), baglanti("Satış ekle", "satis-yeni", { ikon: "arti" })],
    icerik: [bas,
      el("section", { className: "kpiler", attrs: { "aria-label": "Özet" } },
        gosterge({ ad: "Bugünkü ciro", ikon: "ciro", deger: tl(o.bugun.ciro), alt: `Bugün ${o.bugun.yeni} yeni sipariş` }),
        gosterge({ ad: "Bu ayın cirosu", ikon: "grafik", deger: tl(o.ay.ciro), alt: fark == null ? "Geçen ay aynı dönemde satış yok" : [el("b", { className: fark >= 0 ? "arti" : "eksi", textContent: `${fark >= 0 ? "+" : ""}${yuzde(fark)}` }), " geçen ayın aynı dönemine göre"] }),
        gosterge({ ad: "Bu ayın brüt kârı", ikon: "rapor", deger: tl(k), alt: belirsizNotu(o.ay) || (o.ay.ciro ? `Marj ${yuzde(marj(o.ay.ciro, o.ay.maliyet))}, maliyet ${tl(o.ay.maliyet)}` : "Bu ay satış yok"), yol: "rapor" }),
        gosterge({ ad: "Ödeme bekleyen", ikon: "saat", deger: adet(sayi("bekliyor")), alt: "Havale onayı", uyari: sayi("bekliyor") > 0, yol: "siparisler/bekliyor" }),
        gosterge({ ad: "Kargoya hazırlanacak", ikon: "kargo", deger: adet(hazir), alt: "Ödemesi alınmış", yol: "kargo" }),
        gosterge({ ad: "Stok değeri", ikon: "kutu", deger: tl(stokDegeri()), alt: az.length ? `${az.length} kalem kritik eşikte` : "Alış maliyetiyle", uyari: az.length > 0, yol: az.length ? "stok/kritik" : "stok" })),
      el("div", { className: "iki" },
        kart({ baslik: "Son 30 gün ciro", alt: `Ödeme gününe göre, kargo hariç. Toplam ${tl(toplam30)}, ${n30} sipariş` },
          sutunlar(o.gunler.map((x) => ({ ad: `${+x.gun.slice(8)} ${AY[+x.gun.slice(5, 7) - 1]}`, uzun: gunTarih(x.gun), d: [x.ciro], ek: [["Sipariş", adet(x.siparis)]] })), ["Ciro"], "Son 30 günün günlük cirosu")),
        kart({ baslik: "Sipariş durumları", alt: "Son 30 günde açılan siparişler" }, el("div", { className: "cubuklar" }, Object.entries(DURUM).map(([d, ad]) => el("a", { href: `#siparisler/${d}` }, el("span", { textContent: ad }), el("i", {}, el("b", { style: `width:${((durum[d] || 0) / enCok) * 100}%` })), el("em", { textContent: durum[d] || 0 })))))),
      el("div", { className: "iki" },
        kart({ baslik: "Son siparişler", eylem: baglanti("Tümü", "siparisler", { tur: "pbtn--bos pbtn--kucuk" }), duz: true }, tablo(["Sipariş", "Müşteri", "Durum", { ad: "Tutar", sag: true }], o.sonSiparisler.map((s) => [iki(el("a", { href: `#siparis-${s.id}`, textContent: s.no }), tarih(s.created_at)), iki(s.name, [KANAL[s.channel], s.city].filter(Boolean).join(", ")), rozet(s.status), tl(s.total)]), "Henüz sipariş yok.")),
        el("div", { className: "ust-uste" },
          kart({ baslik: "Ödeme süresi dolanlar", alt: "Süresi geçen ya da 12 saat içinde dolacak" }, o.geciken.length ? el("ul", { className: "liste" }, o.geciken.map((s) => el("li", {}, el("span", {}, iki(el("a", { href: `#siparis-${s.id}`, textContent: `${s.no}, ${s.name}` }), s.due_at < Date.now() ? "Süresi geçti, stok bu siparişte bekliyor" : `Son: ${tarih(s.due_at)}`)), el("b", { textContent: tl(s.total) })))) : el("p", { className: "soluk", textContent: "Bekleyen yok." })),
          kart({ baslik: "Kritik stok", eylem: baglanti("Stok", "stok/kritik", { tur: "pbtn--bos pbtn--kucuk" }) }, az.length ? el("ul", { className: "liste" }, az.slice(0, 8).map((s) => el("li", {}, el("span", { textContent: s.ad }), el("b", { className: s.qty ? "az" : "yok", textContent: s.qty ? `${adet(s.qty)} adet` : "Tükendi" })))) : el("p", { className: "soluk", textContent: Object.keys(V.stok).length ? "Bütün kalemler eşiğin üzerinde." : "Henüz stok girilmedi. İlk mal alımını kaydedince burada izlersin." }))))],
  };
}

/* ── Kâr raporu ── */
const bugun = () => gunYaz(), ayBasi = (kay = 0) => { const [y, a] = bugun().split("-").map(Number); return new Date(Date.UTC(y, a - 1 + kay, 1)).toISOString().slice(0, 10); };
const DONEM = { ay: ["Bu ay", () => [ayBasi(), bugun()]], gecen: ["Geçen ay", () => [ayBasi(-1), new Date(Date.parse(ayBasi()) - 86400000).toISOString().slice(0, 10)]], uc: ["Son 3 ay", () => [ayBasi(-2), bugun()]], yil: ["Bu yıl", () => [`${bugun().slice(0, 4)}-01-01`, bugun()]] };

export async function rapor(arg = "ay") {
  const ozel = arg.match(/^(\d{4}-\d\d-\d\d)_(\d{4}-\d\d-\d\d)$/), donem = DONEM[arg] ? arg : ozel ? "" : "ay", [bas, son] = ozel ? ozel.slice(1) : DONEM[donem][1](), r = await api(`rapor?bas=${bas}&son=${son}`), t = r.toplam, k = kar(t), bilinen = t.ciro - t.belirsiz;
  const b = el("input", { type: "date", value: bas, max: bugun(), attrs: { "aria-label": "Başlangıç" } }), s = el("input", { type: "date", value: son, max: bugun(), attrs: { "aria-label": "Bitiş" } });
  const karHucre = (x) => { const bil = x.ciro - x.belirsiz; return bil ? iki(tl(bil - x.maliyet), yuzde(marj(bil, x.maliyet))) : el("span", { className: "soluk", textContent: "maliyet yok" }); };
  return {
    baslik: "Kâr raporu",
    icerik: [el("div", { className: "suzgec" }, cip(Object.fromEntries(Object.entries(DONEM).map(([x, [ad]]) => [x, ad])), donem, (x) => git(`rapor/${x}`)), el("div", { className: "suzgec__tarih" }, b, "–", s, dugme("Göster", () => b.value && s.value && git(`rapor/${b.value}_${s.value}`), { tur: "pbtn--bos" }))),
      el("section", { className: "kpiler" },
        gosterge({ ad: "Ciro", ikon: "ciro", deger: tl(t.ciro), alt: `${t.siparis} sipariş, kargo hariç` }),
        gosterge({ ad: "Satılan malın maliyeti", ikon: "kutu", deger: tl(t.maliyet), alt: "Stok ortalamasından" }),
        gosterge({ ad: "Brüt kâr", ikon: "rapor", deger: tl(k), alt: bilinen ? `Marj ${yuzde(marj(bilinen, t.maliyet))}` : "Satış yok" }),
        gosterge({ ad: "Mal alımı", ikon: "alim", deger: tl(r.alim.tutar), alt: `${r.alim.n} alım, ek masraflar dahil`, yol: "alimlar" }),
        gosterge({ ad: "Stok düzeltmeleri", ikon: "katman", deger: tl(r.stokFarki), alt: "Sayım farkı ve fire", uyari: r.stokFarki < 0 }),
        gosterge({ ad: "Eldeki stok", ikon: "kutu", deger: tl(stokDegeri()), alt: "Bugün, alış maliyetiyle", yol: "stok" })),
      t.belirsiz > 0 && uyari(`${belirsizNotu(t)}. Bu ürün ve taşların alımını ya da açılış stoğunu girersen sonraki satışlarda maliyet hesaplanır.`, baglanti("Stok gir", "stok", { tur: "pbtn--bos" })),
      kart({ baslik: "Son 12 ay ciro ve maliyet", alt: "Seçilen dönemden bağımsızdır" }, sutunlar(r.aylar.map((a) => ({ ad: AY[+a.ay.slice(5) - 1], uzun: `${AY[+a.ay.slice(5) - 1]} ${a.ay.slice(0, 4)}`, d: [a.ciro, a.maliyet], ek: [["Brüt kâr", tl(kar(a))]] })), ["Ciro", "Maliyet"], "Son 12 ayın cirosu ve satılan malın maliyeti")),
      el("div", { className: "iki" },
        kart({ baslik: "Ne satıldı", duz: true }, tablo(["Ürün", { ad: "Adet", sag: true }, { ad: "Ciro", sag: true }, { ad: "Maliyet", sag: true }, { ad: "Brüt kâr", sag: true }], r.urunler.map((x) => [x.ad, adet(x.adet), tl(x.ciro), x.ciro === x.belirsiz ? "–" : tl(x.maliyet), karHucre(x)]), "Bu dönemde satış yok.")),
        el("div", { className: "ust-uste" },
          kart({ baslik: "Harcanan taşlar", alt: "Bilekliklerde ve tek boncuk satışında", duz: true }, tablo(["Taş", { ad: "Adet", sag: true }, { ad: "Maliyet", sag: true }], r.taslar.map((x) => [x.ad, adet(x.adet), tlYuvarla(x.maliyet)]), "Bu dönemde stoktan taş çıkmadı.")),
          kart({ baslik: "Satış kanalları", duz: true }, tablo(["Kanal", { ad: "Sipariş", sag: true }, { ad: "Ciro", sag: true }], r.kanallar.map((x) => [KANAL[x.kanal] || x.kanal, adet(x.siparis), tl(x.ciro)]), "Bu dönemde satış yok."))))],
  };
}
