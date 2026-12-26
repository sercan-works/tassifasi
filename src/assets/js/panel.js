// Yönetim paneli. Bütün metinler textContent ile yazılır; müşteri girdisi HTML olarak yorumlanmaz.
import { MM, tl } from "./fiyat.js";
import { BICIMLER } from "./bicim.js";
const $ = (s) => document.querySelector(s), main = $("[data-main]");
const el = (tag, props = {}, ...kids) => { const { data, attrs, ...p } = props, e = Object.assign(document.createElement(tag), p); Object.assign(e.dataset, data); for (const [k, v] of Object.entries(attrs || {})) e.setAttribute(k, v); e.append(...kids.flat().filter((k) => k != null && k !== false)); return e; };
const DURUM = { bekliyor: "Ödeme bekliyor", odendi: "Ödendi", hazirlaniyor: "Hazırlanıyor", kargoda: "Kargoda", teslim: "Teslim edildi", iptal: "İptal" };
const SONRA = { bekliyor: ["odendi", "Ödeme geldi"], odendi: ["hazirlaniyor", "Hazırlamaya başla"], hazirlaniyor: ["kargoda", "Kargoya verdim"], kargoda: ["teslim", "Teslim edildi"] };
let V = null, tab = "siparisler", filtre = "", kirli = false;

async function api(yol, veri) {
  const r = await fetch(`/api/panel/${yol}`, veri === undefined ? {} : { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(veri) }), j = await r.json().catch(() => ({ hata: "Sunucuya ulaşılamadı." }));
  if (r.status === 401 && yol !== "giris") girisEkrani(); if (!r.ok) throw new Error(j.hata); return j;
}
let tt; function bildir(m, hata) { const t = $("[data-toast]"); t.textContent = m; t.hidden = false; t.classList.toggle("is-err", !!hata); clearTimeout(tt); tt = setTimeout(() => { t.hidden = true; }, hata ? 7000 : 2600); }
const dene = (f) => async (e) => { e?.preventDefault?.(); const b = e?.submitter || e?.currentTarget; if (b?.tagName === "BUTTON") b.disabled = true; try { await f(e); } catch (x) { bildir(x.message, true); } finally { if (b?.tagName === "BUTTON") b.disabled = false; } };

/* Tutar alanı: "12,5" ⇄ 1250 kuruş */
const yaz = (k) => (k ? (k / 100).toLocaleString("tr-TR", { useGrouping: false, minimumFractionDigits: k % 100 ? 2 : 0 }) : "");
function oku(input, sifirOlur) { const s = input.value.trim().replace(/\s|₺/g, ""); if (!s) return null; const n = /^\d{1,7}([.,]\d{1,2})?$/.test(s) ? Math.round(+s.replace(",", ".") * 100) : NaN; if (Number.isNaN(n) || (!n && !sifirOlur)) { input.focus(); throw new Error(`"${input.value}" geçerli bir tutar değil. Örnek: 12,50`); } return n; }
const tutar = (name, k, label) => el("input", { name, value: yaz(k), inputMode: "decimal", autocomplete: "off", attrs: { "aria-label": label } });

function girisEkrani() {
  $("[data-nav]").hidden = $("[data-logout]").hidden = true; const i = el("input", { type: "password", id: "sifre", autocomplete: "current-password", required: true });
  main.replaceChildren(el("form", { className: "login", onsubmit: dene(async () => { await api("giris", { sifre: i.value.trim() }); await basla(); }) }, el("h1", { className: "display", textContent: "Panel girişi" }), el("div", { className: "f" }, el("label", { htmlFor: "sifre", textContent: "Şifre" }), i), el("button", { className: "btn btn--lg", textContent: "Giriş yap" }))); i.focus();
}
async function basla() { V = await api("veri"); $("[data-nav]").hidden = $("[data-logout]").hidden = false; const s = location.hash.match(/^#siparis-(\d{1,9})$/); if (s) { history.replaceState(null, "", location.pathname); try { return await detay(+s[1]); } catch (e) { bildir(e.message, true); } } ciz(); }
function ciz() { kirli = false; document.querySelectorAll("[data-tab]").forEach((b) => b.toggleAttribute("aria-current", b.dataset.tab === tab)); ({ siparisler, boncuk, urunler, ayarlar })[tab](); }
const baslik = (t, alt) => el("div", { className: "panel__head" }, el("h1", { className: "display", textContent: t }), alt && el("p", { textContent: alt }));
const kaydet = (f) => ({ onsubmit: dene(async (e) => { await f(e.target); kirli = false; V = await api("veri"); bildir("Kaydedildi"); ciz(); }), oninput: () => { kirli = true; } });
const cubuk = () => el("div", { className: "panel__save" }, el("button", { className: "btn btn--lg", textContent: "Kaydet" }));

/* ── Siparişler ── */
async function siparisler() {
  const sayi = Object.fromEntries(V.sayilar.map((s) => [s.status, s.n])), ust = [baslik("Siparişler")];
  if (!V.acik) ust.push(el("div", { className: "notice" }, el("p", { textContent: V.eksik.length ? `Siteden satış kapalı. Açmak için Ayarlar'da doldur: ${V.eksik.join(", ")}. Boncuk ve ürün fiyatlarını da gir.` : "Bilgiler tamam. Fiyatları kontrol ettikten sonra Ayarlar'dan satışı açabilirsin." }), el("button", { type: "button", className: "btn", textContent: "Ayarlara git", onclick: () => { tab = "ayarlar"; ciz(); } })));
  const f = el("div", { className: "chips" }, [["", "Tümü"], ...Object.entries(DURUM)].map(([k, t]) => el("button", { type: "button", className: `chip${k === filtre ? " is-active" : ""}`, textContent: k ? `${t} ${sayi[k] || 0}` : t, onclick: () => { filtre = k; siparisler(); } })));
  const kutu = el("div", { className: "rows" }); main.replaceChildren(...ust, f, kutu);
  const getir = async (once) => {
    const { siparisler: l } = await api(`siparisler?durum=${filtre}${once ? `&once=${once}` : ""}`); if (tab !== "siparisler") return; kutu.querySelector(".more")?.remove();
    if (!l.length && !once) kutu.append(el("p", { className: "muted", textContent: "Burada sipariş yok." }));
    l.forEach((o) => kutu.append(el("button", { type: "button", className: "row", onclick: dene(() => detay(o.id)) }, el("b", { textContent: o.no }), el("span", { textContent: `${o.name}, ${o.city}` }), el("span", { textContent: new Date(o.created_at).toLocaleString("tr-TR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) }), el("strong", { textContent: tl(o.total) }), el("em", { className: `st st--${o.status}`, textContent: o.status === "bekliyor" && o.due_at < Date.now() ? "Süresi geçti" : DURUM[o.status] }))));
    if (l.length === 50) kutu.append(el("button", { type: "button", className: "btn btn--ghost more", textContent: "Daha eski siparişler", onclick: dene(() => getir(l.at(-1).id)) }));
  };
  try { await getir(); } catch (e) { bildir(e.message, true); }
}
async function detay(id) {
  const o = await api(`siparis/${id}`), git = async (g) => { await api(`siparis/${id}`, g); V = await api("veri"); bildir("Kaydedildi"); await detay(id); };
  const tas = el("input", { id: "tasiyici", value: o.carrier, maxLength: 40 }), tak = el("input", { id: "takip", value: o.tracking, maxLength: 60 }), not = el("textarea", { id: "anot", value: o.admin_note, rows: 3, maxLength: 1000 }), ek = () => ({ tasiyici: tas.value, takip: tak.value, not: not.value }), s = SONRA[o.status];
  const alan = (l, i) => el("div", { className: "f" }, el("label", { htmlFor: i.id, textContent: l }), i), tel = `90${o.phone.replace(/\D/g, "").slice(-10)}`;
  main.replaceChildren(el("button", { type: "button", className: "link-btn", textContent: "← Siparişler", onclick: ciz }), baslik(`${o.no}, ${DURUM[o.status].toLocaleLowerCase("tr")}`, new Date(o.created_at).toLocaleString("tr-TR", { dateStyle: "long", timeStyle: "short" })),
    el("div", { className: "od" },
      el("div", {}, el("ul", { className: "order__items" }, o.kalemler.map((k) => el("li", {}, el("div", {}, el("strong", { textContent: k.title }), el("span", { textContent: k.detail }), k.kind === "bileklik" && el("a", { href: `/atolye/#${k.ref}`, target: "_blank", textContent: "Tasarımı atölyede aç" })), el("b", { textContent: `${k.qty} × ${tl(k.unit)}` })))),
        el("p", { className: "order__total" }, `Ara toplam ${tl(o.subtotal)}, kargo ${o.shipping ? tl(o.shipping) : "ücretsiz"}, toplam `, el("strong", { textContent: tl(o.total) })),
        el("details", { className: "order__doc" }, el("summary", { textContent: "Müşterinin onayladığı sözleşme" }), el("pre", { textContent: o.contract }))),
      el("div", {}, el("h2", { className: "display", textContent: "Müşteri" }), el("p", {}, el("strong", { textContent: o.name }), el("br"), `${o.address}`, el("br"), `${o.district} / ${o.city}`, el("br"), o.phone, el("br"), o.email), o.note && el("p", { className: "notice", textContent: `Müşteri notu: ${o.note}` }),
        el("a", { className: "btn btn--wa", target: "_blank", rel: "noopener", href: `https://wa.me/${tel}?text=${encodeURIComponent(`Merhaba ${o.name.split(" ")[0]}, ${o.no} numaralı Taş Şifası siparişin hakkında yazıyoruz. `)}`, textContent: "WhatsApp'tan yaz" }),
        alan("Kargo firması", tas), alan("Takip numarası", tak), alan("Kendine not (müşteri görmez)", not),
        el("div", { className: "od__act" }, s && el("button", { type: "button", className: "btn btn--lg", textContent: s[1], onclick: dene(() => { if (s[0] === "kargoda" && !tak.value.trim()) throw new Error("Önce takip numarasını yaz."); return git({ durum: s[0], ...ek() }); }) }), el("button", { type: "button", className: "btn btn--ghost", textContent: "Bilgileri kaydet", onclick: dene(() => git(ek())) }),
          !["iptal", "teslim"].includes(o.status) && el("button", { type: "button", className: "link-btn", textContent: "Siparişi iptal et", onclick: dene(async () => { if (confirm(`${o.no} iptal edilsin mi? Ürün stoğu geri eklenir, bu işlem geri alınamaz.${o.status === "bekliyor" ? "" : " Ödemeyi müşteriye senin iade etmen gerekir."}`)) await git({ durum: "iptal", ...ek() }); }) }))))); scrollTo(0, 0);
}

/* ── Boncuk fiyatları ── */
function boncuk() {
  const hucre = {}, satir = (t) => el("tr", {}, el("th", { scope: "row", textContent: t.ad }), MM.map((mm) => el("td", {}, (hucre[`${t.slug}|${mm}`] = tutar("", V.boncuk[t.slug]?.[mm], `${t.ad} ${mm} mm fiyatı`)))));
  const doldur = MM.map((mm) => { const i = tutar("", null, `${mm} mm için toplu fiyat`); i.placeholder = "hepsi"; return el("td", {}, i, el("button", { type: "button", className: "link-btn", textContent: "Uygula", onclick: dene(() => { const k = oku(i); if (!k) throw new Error("Önce toplu fiyatı yaz."); V.taslar.forEach((t) => { const h = hucre[`${t.slug}|${mm}`]; if (!h.value.trim()) h.value = yaz(k); }); kirli = true; bildir(`${mm} mm sütunundaki boş alanlar dolduruldu. Kaydetmeyi unutma.`); }) })); });
  main.replaceChildren(baslik("Boncuk fiyatları", "Yuvarlak boncuğun ₺ fiyatı; öteki kesimlerin farkı Ayarlar’dadır. Boş bıraktığın taş ve çap atölyede satışa kapalı olur. Bileklik fiyatına işçilik ve ara boncuk ayrıca eklenir (Ayarlar)."),
    el("form", kaydet(async () => { const fiyatlar = {}; for (const t of V.taslar) for (const mm of MM) { const k = oku(hucre[`${t.slug}|${mm}`]); if (k !== (V.boncuk[t.slug]?.[mm] ?? null)) (fiyatlar[t.slug] ||= {})[mm] = k; } await api("boncuk", { fiyatlar }); }),
      el("div", { className: "tbl" }, el("table", {}, el("thead", {}, el("tr", {}, el("th", { textContent: "Taş" }), MM.map((m) => el("th", { textContent: `${m} mm` })))), el("tbody", {}, el("tr", { className: "bulk" }, el("th", { textContent: "Boşları doldur" }), doldur), V.taslar.map(satir)))), cubuk()));
}

/* ── Ürünler ── */
function urunler() {
  const r = V.urunler.map((u) => ({ u, f: tutar("", u.kurus, `${u.ad} fiyatı`), s: el("input", { value: u.stok ?? "", inputMode: "numeric", placeholder: "sayma", attrs: { "aria-label": `${u.ad} stoğu` } }), g: el("input", { type: "checkbox", checked: !u.gizli, attrs: { "aria-label": `${u.ad} sitede görünsün` } }) }));
  main.replaceChildren(baslik("Ürünler", "Fiyatı boş ürün “Fiyat sorunuz” olarak görünür. Stoğu boş bırakırsan adet sayılmaz; 0 yazarsan “Tükendi” olur."),
    el("form", kaydet(() => api("urunler", { urunler: r.map(({ u, f, s, g }) => { const t = s.value.trim(); if (t && !/^\d{1,5}$/.test(t)) { s.focus(); throw new Error(`${u.ad}: stok tam sayı olmalı.`); } return { slug: u.slug, kurus: oku(f), stok: t ? +t : null, gizli: !g.checked }; }) })),
      el("div", { className: "tbl" }, el("table", {}, el("thead", {}, el("tr", {}, ["Ürün", "Fiyat (₺)", "Stok", "Sitede"].map((t) => el("th", { textContent: t })))), el("tbody", {}, r.map(({ u, f, s, g }) => el("tr", {}, el("th", { scope: "row" }, el("a", { href: `/urun/${u.slug}/`, target: "_blank", textContent: u.ad })), el("td", {}, f), el("td", {}, s), el("td", {}, g)))))), cubuk()));
}

/* ── Ayarlar ── */
function ayarlar() {
  const a = V.ayar, G = [
    ["Havale hesabı", [["hesap_ad", "Hesap sahibi"], ["iban", "IBAN"], ["banka", "Banka (isteğe bağlı)"], ["odeme_gun", "Ödeme süresi (gün)", "sayi"]]],
    ["Satıcı bilgileri", [["satici_ad", "Ad soyad ya da unvan"], ["satici_adres", "Adres"], ["satici_tel", "Telefon"], ["satici_eposta", "E-posta"], ["satici_vergi", "Vergi bilgisi (varsa)"]], "Bu bilgiler satış sözleşmesinde müşteriye görünür."],
    ["Sipariş bildirimi", [["bildirim", "Yeni siparişte haber gidecek e-posta"]], "Boşsa e-posta gönderilmez. Adres değişirse yenisinin önce Cloudflare'de doğrulanması gerekir."],
    ["Kargo", [["kargo", "Kargo ücreti (₺)", "kurus"], ["limit", "Ücretsiz kargo alt sınırı (₺, boşsa yok)", "kurus"], ["kargo_gun", "Kargoya verme süresi (iş günü)", "sayi"]]],
    ["Atölye", [["iscilik", "Bileklik başına işçilik (₺)", "kurus"], ["metal_bakir", "Bakır ara boncuk, adet (₺)", "kurus"], ["metal_altin", "Altın renk ara boncuk, adet (₺)", "kurus"], ["metal_gumus", "Gümüş renk ara boncuk, adet (₺)", "kurus"]], "Fiyatı boş metal rengi atölyede seçilemez."],
    ["Kesim farkları (%)", BICIMLER.filter((b) => b.slug !== "yuvarlak").map((b) => [b.slug === "kesme" ? "kesme" : `kesim_${b.slug}`, b.ad, "yuzde"]), "Yuvarlak boncuk fiyatına göre fark. 20 yazarsan %20 pahalı, -40 yazarsan %40 ucuz olur; aynı fiyatsa 0 yaz. Boş bıraktığın kesim, satış açıkken atölyede seçilemez."]];
  const I = {}, acik = el("input", { type: "checkbox", id: "acik", checked: a.acik === "1" });
  main.replaceChildren(baslik("Ayarlar"), el("form", { className: "set", ...kaydet(async () => { const g = { acik: acik.checked }; for (const [, l] of G) for (const [k, , t] of l) { const i = I[k]; if (t === "kurus") g[k] = oku(i, k === "kargo"); else if (t === "sayi") { if (!/^\d{1,3}$/.test(i.value.trim())) { i.focus(); throw new Error("Tam sayı yaz."); } g[k] = +i.value; } else if (t === "yuzde") { const v = i.value.trim().replace(/^%|%$/g, ""); if (v && !/^-?\d{1,3}$/.test(v)) { i.focus(); throw new Error("Yüzde farkını tam sayı yaz. Örnek: 20 ya da -40"); } g[k] = v ? +v : null; } else g[k] = i.value; } await api("ayarlar", g); }) },
    el("label", { className: "check set__open" }, acik, el("span", {}, el("strong", { textContent: "Siteden satış açık" }), el("br"), "Kapalıyken müşteriler listeyi WhatsApp'tan gönderir.")),
    G.map(([t, l, alt]) => el("fieldset", {}, el("legend", { className: "display", textContent: t }), alt && el("p", { className: "muted", textContent: alt }), l.map(([k, ad, tur]) => el("div", { className: "f" }, el("label", { htmlFor: `a-${k}`, textContent: ad }), (I[k] = el("input", { id: `a-${k}`, autocomplete: "off", value: tur === "kurus" ? (k === "kargo" && a[k] === "0" ? "0" : yaz(+a[k])) : a[k], inputMode: tur === "kurus" ? "decimal" : tur === "sayi" ? "numeric" : "text", placeholder: tur === "yuzde" ? "kapalı" : "" })))),
      l[0][0] === "bildirim" && el("button", { type: "button", className: "btn btn--ghost", textContent: "Deneme e-postası gönder", onclick: dene(async () => { if (I.bildirim.value.trim() !== V.ayar.bildirim) throw new Error("Önce adresi kaydet."); await api("deneme-eposta", {}); bildir("Deneme e-postası gönderildi. Gelmediyse spam klasörüne bak."); }) }))), cubuk()));
}

$("[data-nav]").addEventListener("click", (e) => { const b = e.target.closest("[data-tab]"); if (!b || (kirli && !confirm("Kaydetmediğin değişiklikler var. Çıkılsın mı?"))) return; tab = b.dataset.tab; ciz(); });
$("[data-logout]").addEventListener("click", dene(async () => { await api("cikis", {}); girisEkrani(); }));
addEventListener("beforeunload", (e) => { if (kirli) e.preventDefault(); });
basla().catch((e) => { if (!main.childElementCount) { girisEkrani(); bildir(e.message, true); } });
