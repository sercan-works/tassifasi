// Ürünler: liste, toplu fiyat, ekleme, düzenleme, silme ve fotoğraflar.
import { D, api, el, ikon, git, form, kart, tablo, dugme, baglanti, secim, alan, arama, bildir, dene, tutar, oku, okuSayi, sessiz, adet, yuzde, tlYuvarla, tl, tazele, kaydetCubugu } from "./ortak.js";
import { urunAnahtari, birimMaliyet, varsayilanEsik, marj } from "../maliyet.js";
import { fiyatAraci, yenile } from "./katalog.js";
import { duzelt } from "./stok.js";
import { CIZIM, kategoriPenceresi, kategoriSecenekleri } from "./kategori.js";

const EN_COK = 8;
const cizimAdresi = (cizim, taslar, slug) => `/cizim/${cizim}/${taslar.join("+")}/${slug || "yeni"}.svg`, fotoAdresi = (k) => `/foto/k/${k}.jpg`;
const kategoriAdi = (slug) => D.V.kategoriler.find((k) => k.slug === slug)?.ad || "", tasAdi = (slug) => D.V.taslar.find((t) => t.slug === slug)?.ad || slug;
const stokYazisi = (s) => (s ? el("b", { className: s.qty ? (s.qty <= s.threshold ? "az" : "") : "yok", textContent: s.qty ? adet(s.qty) : "Tükendi" }) : el("span", { className: "soluk", textContent: "sayılmıyor" }));

export function urunler(kategori = "") {
  let q = "";
  const r = D.V.urunler.map((u) => {
    const key = urunAnahtari(u.slug), s = D.V.stok[key], m = birimMaliyet(s), f = tutar("", u.kurus, `${u.ad} fiyatı`), g = el("input", { type: "checkbox", checked: !u.gizli, attrs: { "aria-label": `${u.ad} sitede görünsün` } }), k = el("td", { className: "sag" }), goster = () => { const v = sessiz(() => oku(f)); k.textContent = v && m != null ? yuzde(marj(v, m)) : "–"; };
    f.addEventListener("input", goster); goster();
    const resim = el("img", { src: u.fotolar[0] ? fotoAdresi(u.fotolar[0]) : cizimAdresi(u.cizim, u.taslar, u.slug), alt: "", loading: "lazy", width: 48, height: 48 });
    return { u, f, g, m, tr: el("tr", {}, el("td", {}, el("a", { className: "urun", href: `#urun/${u.slug}` }, resim, el("span", {}, u.ad, el("small", { textContent: [kategoriAdi(u.kategori), u.fotolar.length ? "" : "fotoğraf yok"].filter(Boolean).join(", ") })))), el("td", { className: "sag", textContent: m == null ? "–" : tlYuvarla(m) }), el("td", {}, f), k, el("td", { className: "sag" }, stokYazisi(s)), el("td", {}, g)) };
  });
  const suz = () => r.forEach(({ u, tr }) => { tr.hidden = !(!kategori || u.kategori === kategori) || !`${u.ad} ${u.taslar.map(tasAdi).join(" ")}`.toLocaleLowerCase("tr").includes(q); });
  const degisen = () => r.map(({ u, f, g }) => ({ slug: u.slug, kurus: oku(f), gizli: !g.checked, u })).filter((x) => x.kurus !== x.u.kurus || x.gizli !== x.u.gizli).map(({ u, ...x }) => x);
  suz();
  return {
    baslik: "Ürünler", eylem: baglanti("Ürün ekle", "urun-yeni", { ikon: "arti" }),
    icerik: [el("form", form(() => api("urunler", { urunler: degisen() }), yenile),
      kart({ baslik: `${adet(r.length)} ürün`, alt: "Fotoğraf ve bilgiler için ürüne tıkla. Fiyatı boş ürün sitede “Fiyat sorunuz” görünür.", eylem: fiyatAraci(() => r.map((x) => [x.f, x.m])), duz: true },
        el("div", { className: "suzgec suzgec--ic" }, secim({ "": "Tüm kategoriler", ...kategoriSecenekleri() }, kategori, { onchange: (e) => { kategori = e.target.value; suz(); }, attrs: { "aria-label": "Kategori" } }), arama("Ürün ya da taş ara", (v) => { q = v.toLocaleLowerCase("tr"); suz(); })),
        tablo(["Ürün", { ad: "Maliyet", sag: true }, "Satış fiyatı (₺)", { ad: "Marj", sag: true }, { ad: "Stok", sag: true }, "Sitede"], r.map((x) => x.tr), "Henüz ürün yok.")), kaydetCubugu())],
  };
}

/* ── Fotoğraf hazırlama: tarayıcıda küçültülür; konum gibi gizli bilgiler de böylece silinir ── */
async function kucult(b, oran) {
  const t = el("canvas", { width: Math.round(b.width * oran), height: Math.round(b.height * oran) }), c = t.getContext("2d");
  c.fillStyle = "#FCFAF5"; c.fillRect(0, 0, t.width, t.height); c.imageSmoothingQuality = "high"; c.drawImage(b, 0, 0, t.width, t.height);
  return new Promise((tamam, olmadi) => t.toBlob((x) => (x ? tamam(x) : olmadi(new Error("Fotoğraf hazırlanamadı."))), "image/jpeg", .84));
}
async function hazirla(dosya) {
  let b; try { b = await createImageBitmap(dosya, { imageOrientation: "from-image" }); } catch { throw new Error(`"${dosya.name}" açılamadı. JPG, PNG ya da WebP fotoğraf seç.`); }
  const kisa = Math.min(b.width, b.height), uzun = Math.max(b.width, b.height), buyuk = await kucult(b, Math.min(1, 1600 / uzun)), kucuk = await kucult(b, Math.min(1, 640 / kisa, 1600 / uzun)); b.close();
  return { buyuk, kucuk, src: URL.createObjectURL(kucuk), bulanik: kisa < 600 };
}

/* ── Ürün ekle / düzenle ── */
export function urunFormu(slug) {
  const u = slug ? D.V.urunler.find((x) => x.slug === slug) : null; if (slug && !u) throw new Error("Ürün bulunamadı.");
  let kayitli = slug || null, bekleyen = Promise.resolve(), cizimElle = !!u;
  const fotolar = (u?.fotolar || []).map((k) => ({ kimlik: k, src: fotoAdresi(k) })), taslar = [...(u?.taslar || [])], key = u && urunAnahtari(u.slug), s = u && D.V.stok[key], m = birimMaliyet(s);
  const g = {
    ad: el("input", { value: u?.ad || "", maxLength: 80, autocomplete: "off", placeholder: "Ametist Kolye" }), kategori: secim({ "": "Kategori seç", ...kategoriSecenekleri() }, u?.kategori || ""),
    boyut: el("input", { value: u?.boyut || "", maxLength: 60, autocomplete: "off", placeholder: "Yaklaşık 4 cm" }), etiket: el("input", { value: u?.etiket || "", maxLength: 24, autocomplete: "off", placeholder: "Yeni", attrs: { list: "etiketler" } }),
    aciklama: el("textarea", { value: u?.aciklama || "", rows: 4, maxLength: 1000 }), cizim: secim(CIZIM, u?.cizim || "yuvarlanmis"), fiyat: tutar("", u?.kurus), sitede: el("input", { type: "checkbox", checked: !u?.gizli }), oneCikan: el("input", { type: "checkbox", checked: !!u?.oneCikan }),
    adet: el("input", { inputMode: "numeric", autocomplete: "off" }), maliyet: tutar("", null),
  };

  /* Fotoğraflar */
  const izgara = el("div", { className: "fotolar" }), dosya = el("input", { type: "file", accept: "image/*", multiple: true, className: "sr-only", onchange: () => { ekle([...dosya.files]); dosya.value = ""; } });
  const ekle = (l) => { bekleyen = bekleyen.then(async () => {
    const yer = EN_COK - fotolar.length; if (l.length > yer) bildir(`En çok ${EN_COK} fotoğraf eklenebilir.`, true);
    for (const d of l.slice(0, yer)) { izgara.setAttribute("aria-busy", "true"); try { const f = await hazirla(d); fotolar.push(f); D.kirli = true; if (f.bulanik) bildir(`"${d.name}" küçük bir fotoğraf, sitede bulanık görünebilir.`, true); } catch (e) { bildir(e.message, true); } }
    izgara.removeAttribute("aria-busy"); fotoCiz();
  }); };
  const tasi = (i, yon) => { const [f] = fotolar.splice(i, 1); fotolar.splice(i + yon, 0, f); D.kirli = true; fotoCiz(); izgara.children[i + yon]?.querySelector("button:not(:disabled)")?.focus(); };
  const simgeli = (ad, simge, onclick, disabled) => el("button", { type: "button", className: "ikon-btn", title: ad, onclick, disabled, attrs: { "aria-label": ad } }, ikon(simge));
  const cizimAlani = alan("Fotoğraf yokken gösterilecek çizim", g.cizim);
  function fotoCiz() {
    izgara.replaceChildren(...fotolar.map((f, i) => el("figure", { className: "foto" }, el("img", { src: f.src, alt: `${i + 1}. fotoğraf` }), i === 0 && el("figcaption", { textContent: "Kapak" }), el("div", { className: "foto__is" }, simgeli("Öne al", "sol", () => tasi(i, -1), i === 0), simgeli("Arkaya al", "sag", () => tasi(i, 1), i === fotolar.length - 1), simgeli("Fotoğrafı kaldır", "kapat", () => { const [x] = fotolar.splice(i, 1); if (!x.kimlik) URL.revokeObjectURL(x.src); D.kirli = true; fotoCiz(); })))),
      ...(!fotolar.length && taslar.length ? [el("figure", { className: "foto foto--cizim" }, el("img", { src: cizimAdresi(g.cizim.value, taslar, slug), alt: "" }), el("figcaption", { textContent: "Çizim" }))] : []),
      ...(fotolar.length < EN_COK ? [el("label", { className: "foto foto--ekle" }, dosya, ikon("foto"), "Fotoğraf ekle")] : []));
    cizimAlani.hidden = fotolar.length > 0;
  }
  g.cizim.addEventListener("change", () => { cizimElle = true; fotoCiz(); });
  g.kategori.addEventListener("change", () => { if (!cizimElle) g.cizim.value = D.V.kategoriler.find((k) => k.slug === g.kategori.value)?.cizim || g.cizim.value; fotoCiz(); });

  const kategoriAlani = alan("Kategori", g.kategori); // Yeni kategori formdan çıkmadan eklenir, yazılanlar durur
  kategoriAlani.append(dugme("Yeni kategori", () => kategoriPenceresi(null, (yeni) => { g.kategori.append(el("option", { value: yeni, textContent: kategoriAdi(yeni) })); g.kategori.value = yeni; D.kirli = true; g.kategori.dispatchEvent(new Event("change")); g.kategori.focus(); }), { tur: "pbtn--duz pbtn--kucuk", ikon: "arti" }));

  /* Taşlar: ilki ana taş */
  const tasListe = el("div", { className: "secili" }), tasSec = secim({ "": "Taş ekle", ...Object.fromEntries([...D.V.taslar].sort((a, b) => a.ad.localeCompare(b.ad, "tr")).map((t) => [t.slug, t.ad])) }, "", { onchange: () => { if (tasSec.value && !taslar.includes(tasSec.value)) taslar.push(tasSec.value); tasSec.value = ""; tasCiz(); } });
  function tasCiz() { tasListe.replaceChildren(...taslar.map((t, i) => el("button", { type: "button", className: "cip", onclick: () => { taslar.splice(i, 1); D.kirli = true; tasCiz(); tasSec.focus(); }, attrs: { "aria-label": `${tasAdi(t)} taşını çıkar` } }, tasAdi(t), ikon("kapat")))); tasListe.hidden = !taslar.length; if (!fotolar.length) fotoCiz(); }

  const marjYaz = el("small"), marjGoster = () => { const v = sessiz(() => oku(g.fiyat)), b = u ? m : sessiz(() => oku(g.maliyet, true)); marjYaz.textContent = b == null ? "Boş bırakırsan sitede “Fiyat sorunuz” yazar." : `Maliyet ${tlYuvarla(b)}${v ? `, marj ${yuzde(marj(v, b))}` : ""}`; };
  const fiyatAlani = alan("Satış fiyatı (₺)", g.fiyat); fiyatAlani.append(marjYaz); g.fiyat.addEventListener("input", marjGoster); g.maliyet.addEventListener("input", marjGoster);
  const stokAc = (is) => () => (D.kirli ? bildir("Önce ürünü kaydet.", true) : is());

  const kaydet = async () => {
    const hata = (e, mesaj) => { e.focus(); throw new Error(mesaj); };
    if (g.ad.value.trim().length < 3) hata(g.ad, "Ürünün adını yaz."); if (!g.kategori.value) hata(g.kategori, "Kategori seç."); if (!taslar.length) hata(tasSec, "En az bir taş seç.");
    const kurus = oku(g.fiyat), n = !u && g.adet.value.trim() ? okuSayi(g.adet, "Eldeki adet") : 0, birim = n ? oku(g.maliyet, true) : null; if (n && birim == null) hata(g.maliyet, "Eldeki ürünün tanesinin maliyetini yaz.");
    await bekleyen; const yeni = fotolar.filter((f) => !f.kimlik);
    for (const [i, f] of yeni.entries()) { bildir(`Fotoğraf yükleniyor: ${i + 1} / ${yeni.length}`); const v = new FormData(); v.append("buyuk", f.buyuk, "b.jpg"); v.append("kucuk", f.kucuk, "k.jpg"); f.kimlik = (await api("foto", v)).kimlik; }
    kayitli = (await api("urun", { slug: kayitli, ad: g.ad.value, kategori: g.kategori.value, taslar, cizim: g.cizim.value, boyut: g.boyut.value, etiket: g.etiket.value, aciklama: g.aciklama.value, oneCikan: g.oneCikan.checked, gizli: !g.sitede.checked, kurus, fotolar: fotolar.map((f) => f.kimlik) })).slug;
    if (n) { const k = urunAnahtari(kayitli); await api("sayim", { key: k, eski: null, adet: n, deger: birim * n, esik: varsayilanEsik(k), not: "" }); }
  };
  const sil = dene(async () => {
    if (!confirm(`${u.ad} silinsin mi? Siteden kalkar, fotoğrafları da silinir ve geri alınamaz. Eski siparişler etkilenmez.`)) return;
    await api("urun-sil", { slug }); D.kirli = false; await tazele(); git("urunler"); bildir("Ürün silindi");
  });

  izgara.addEventListener("dragover", (e) => { e.preventDefault(); izgara.classList.add("is-ustunde"); }); izgara.addEventListener("dragleave", () => izgara.classList.remove("is-ustunde"));
  izgara.addEventListener("drop", (e) => { e.preventDefault(); izgara.classList.remove("is-ustunde"); ekle([...e.dataTransfer.files]); });
  tasCiz(); fotoCiz(); marjGoster();

  return {
    baslik: u ? u.ad : "Ürün ekle", geri: ["urunler", "Ürünler"],
    eylem: u && [!u.gizli && el("a", { className: "pbtn pbtn--bos", href: `/urun/${slug}/`, target: "_blank" }, ikon("dis"), "Sitede gör"), dugme("Ürünü sil", sil, { tur: "pbtn--tehlike" })],
    icerik: [el("datalist", { id: "etiketler" }, ["Yeni", "Çok sevilen", "Hediyelik", "Tek parça"].map((v) => el("option", { value: v }))), el("form", form(kaydet, () => git(`urun/${kayitli}`)), el("div", { className: "iki" },
      el("div", { className: "ust-uste" },
        kart({ baslik: "Fotoğraflar", alt: "İlk fotoğraf kapaktır. Site fotoğrafları kare gösterir; ürün ortada olsun." }, izgara, cizimAlani),
        kart({ baslik: "Ürün bilgisi" }, el("div", { className: "alanlar" }, alan("Ürün adı", g.ad, { genis: true }), kategoriAlani, alan("Boyut", g.boyut),
          el("div", { className: "alan alan--genis" }, el("label", { htmlFor: (tasSec.id = "urun-tas"), textContent: "Taşlar" }), tasListe, tasSec, el("small", { textContent: "İlk taş ana taştır. Sayfadaki çakra, niyet, burç ve bakım bilgisi taştan gelir; birden çok taş seçersen ürün set olarak görünür." })),
          alan("Açıklama", g.aciklama, { genis: true }), alan("Etiket", g.etiket, { yardim: "Fotoğrafın köşesinde yazar, isteğe bağlı." })))),
      el("div", { className: "ust-uste" },
        kart({ baslik: "Satış" }, el("div", { className: "alanlar alanlar--tek" }, fiyatAlani, el("label", { className: "onay" }, g.sitede, "Sitede görünsün"), el("label", { className: "onay" }, g.oneCikan, "Ana sayfada öne çıksın"))),
        u ? kart({ baslik: "Stok" }, s ? el("dl", { className: "ozet" }, [["Eldeki adet", stokYazisi(s)], ["Birim maliyet", m == null ? "–" : tlYuvarla(m)], ["Stok değeri", tl(s.value)]].map(([a, d]) => el("div", {}, el("dt", { textContent: a }), el("dd", {}, d)))) : el("p", { className: "soluk", textContent: "Bu ürünün stoğu sayılmıyor; sitede sınırsız satılır, kârı hesaplanmaz." }),
          el("div", { className: "eylemler" }, dugme(s ? "Düzelt" : "Açılış stoğu gir", stokAc(() => duzelt(s ? { key, ad: u.ad, ...s } : null, key)), { tur: "pbtn--bos pbtn--kucuk" }), baglanti("Mal alımı", "alim-yeni", { tur: "pbtn--bos pbtn--kucuk" })))
          : kart({ baslik: "Stok", alt: "İstersen boş bırak, sonra mal alımıyla girersin." }, el("div", { className: "alanlar alanlar--tek" }, alan("Eldeki adet", g.adet), alan("Tanesinin maliyeti (₺)", g.maliyet))))), kaydetCubugu(u ? "Kaydet" : "Ürünü kaydet"))],
  };
}
