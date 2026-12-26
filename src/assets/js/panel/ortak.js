// Panelin ortak parçaları. Bütün metinler textContent ile yazılır; müşteri girdisi HTML olarak yorumlanmaz.
import { tl } from "../fiyat.js";

/** Oturumun durumu. V: /api/panel/veri yanıtı (ayarlar, fiyatlar, stok); kirli: kaydedilmemiş form var. */
export const D = { V: null, kirli: false, girisEkrani: () => {}, sayac: () => {} };
export const $ = (s, k = document) => k.querySelector(s);
export const el = (tag, props = {}, ...kids) => { const { data, attrs, ...p } = props, e = Object.assign(document.createElement(tag), p); Object.assign(e.dataset, data); for (const [k, v] of Object.entries(attrs || {})) e.setAttribute(k, v); e.append(...kids.flat(2).filter((k) => k != null && k !== false && k !== "")); return e; };
const SVG = "http://www.w3.org/2000/svg";
export const svg = (tag, attrs = {}, ...kids) => { const e = document.createElementNS(SVG, tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); e.append(...kids); return e; };
export const ikon = (ad) => svg("svg", { class: "icon", "aria-hidden": "true" }, svg("use", { href: `#p-${ad}` }));

export const DURUM = { bekliyor: "Ödeme bekliyor", odendi: "Ödendi", hazirlaniyor: "Hazırlanıyor", kargoda: "Kargoda", teslim: "Teslim edildi", iptal: "İptal" };
export const KANAL = { site: "Site", whatsapp: "WhatsApp", instagram: "Instagram", elden: "Elden" };
export const HAREKET = { acilis: "Açılış stoğu", alis: "Mal alımı", alis_iptal: "Alım silindi", satis: "Satış", iade: "İptal / iade", fire: "Fire", sayim: "Düzeltme" };

export async function api(yol, veri) {
  const r = await fetch(`/api/panel/${yol}`, veri === undefined ? {} : veri instanceof FormData ? { method: "POST", body: veri } : { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(veri) }), j = await r.json().catch(() => ({ hata: "Sunucuya ulaşılamadı." }));
  if (r.status === 401 && yol !== "giris") D.girisEkrani(); if (!r.ok) throw new Error(j.hata); return j;
}
export async function tazele() { D.V = await api("veri"); D.sayac(); }

let tt; export function bildir(m, hata) { const t = $("[data-toast]"); t.textContent = m; t.hidden = false; t.classList.toggle("is-err", !!hata); clearTimeout(tt); tt = setTimeout(() => { t.hidden = true; }, hata ? 8000 : 2600); }
/** Olay işleyicisi: çalışırken düğmeyi kilitler, hatayı bildirime yazar. */
export const dene = (f) => async (e) => { e?.preventDefault?.(); const b = e?.submitter || e?.currentTarget, kilit = b?.tagName === "BUTTON"; if (kilit) b.disabled = true; try { await f(e); } catch (x) { bildir(x.message, true); } finally { if (kilit) b.disabled = false; } };
export const git = (yol) => { if (location.hash === `#${yol}`) dispatchEvent(new HashChangeEvent("hashchange")); else location.hash = yol; };

/* ── Sayılar ── */
export const yaz = (k) => (k ? (k / 100).toLocaleString("tr-TR", { useGrouping: false, minimumFractionDigits: k % 100 ? 2 : 0 }) : "");
let sessizde = false; const odakla = (i) => { if (!sessizde) i.focus(); };
/** Tutar alanı: "12,5" → 1250 kuruş; boşsa null. */
export function oku(input, sifirOlur) { const s = input.value.trim().replace(/\s|₺/g, ""); if (!s) return null; const n = /^\d{1,7}([.,]\d{1,2})?$/.test(s) ? Math.round(+s.replace(",", ".") * 100) : NaN; if (Number.isNaN(n) || (!n && !sifirOlur)) { odakla(input); throw new Error(`"${input.value}" geçerli bir tutar değil. Örnek: 12,50`); } return n; }
export function okuSayi(input, ad, { min = 0, bos } = {}) { const s = input.value.trim(); if (!s && bos !== undefined) return bos; if (!/^\d{1,7}$/.test(s) || +s < min) { odakla(input); throw new Error(`${ad}: ${min ? `en az ${min} olan ` : ""}bir tam sayı yaz.`); } return +s; }
/** Yazarken hesap göstermek için: hata vermez, okunamayanı null sayar. */
export const sessiz = (f) => { sessizde = true; try { return f(); } catch { return null; } finally { sessizde = false; } };
export const tutar = (name, k, label) => el("input", { name, value: yaz(k), inputMode: "decimal", autocomplete: "off", attrs: label ? { "aria-label": label } : {} });
/** Birim maliyet kuruşun altında kalabilir: 2,08 ₺ ama 208,33 kuruş. */
export const tlYuvarla = (k) => tl(Math.round(k));
export const adet = (n) => n.toLocaleString("tr-TR");
export const yuzde = (n) => (n == null ? "" : `%${n.toLocaleString("tr-TR")}`.replace("%-", "-%"));
export const gunYaz = (ms = Date.now()) => new Date(ms + 3 * 3600000).toISOString().slice(0, 10);
export const tarih = (ms, saat = true) => new Date(ms).toLocaleString("tr-TR", { timeZone: "Europe/Istanbul", day: "numeric", month: "short", ...(new Date(ms).getFullYear() === new Date().getFullYear() ? {} : { year: "numeric" }), ...(saat ? { hour: "2-digit", minute: "2-digit" } : {}) });
export const gunTarih = (gun) => new Date(`${gun}T12:00:00Z`).toLocaleDateString("tr-TR", { day: "numeric", month: "short", year: "numeric" });

/* ── Bileşenler ── */
export const dugme = (metin, onclick, { ikon: i, tur = "", ...p } = {}) => el("button", { type: "button", className: `pbtn ${tur}`, onclick, ...p }, i && ikon(i), metin);
export const baglanti = (metin, yol, { ikon: i, tur = "" } = {}) => el("a", { className: `pbtn ${tur}`, href: `#${yol}` }, i && ikon(i), metin);
export const rozet = (durum, metin = DURUM[durum]) => el("span", { className: `st st--${durum}`, textContent: metin });
export const kart = ({ baslik, alt, eylem, duz, sinif = "" }, ...ic) => el("section", { className: `kart${duz ? " kart--duz" : ""} ${sinif}` }, (baslik || eylem) && el("div", { className: "kart__bas" }, el("div", {}, baslik && el("h2", { textContent: baslik }), alt && el("p", { textContent: alt })), eylem), ic);
export const gosterge = ({ ad, deger, alt, ikon: i, uyari, yol }) => el(yol ? "a" : "div", { className: `kpi${uyari ? " kpi--uyari" : ""}`, ...(yol ? { href: `#${yol}` } : {}) }, el("span", { className: "kpi__ad" }, i && ikon(i), ad), el("span", { className: "kpi__deger", textContent: deger }), alt && el("span", { className: "kpi__alt" }, alt));
/** sutunlar: ["Ad", { ad: "Tutar", sag: true }]; satir: hücre dizisi ya da hazır <tr>. */
export function tablo(sutunlar, satirlar, bos = "Kayıt yok.") {
  const s = sutunlar.map((c) => (typeof c === "string" ? { ad: c } : c));
  return el("div", { className: "tbl" }, el("table", {}, el("thead", {}, el("tr", {}, s.map((c) => el("th", { scope: "col", className: c.sag ? "sag" : "", textContent: c.ad })))),
    el("tbody", {}, satirlar.length ? satirlar.map((r) => (r instanceof Node ? r : el("tr", {}, r.map((h, i) => el("td", { className: s[i].sag ? "sag" : "" }, h))))) : el("tr", {}, el("td", { colSpan: s.length, className: "bos", textContent: bos })))));
}
export const iki = (ust, alt) => [ust, alt && el("small", {}, alt)];
export const alan = (ad, giris, { yardim, genis } = {}) => { giris.id ||= `a${Math.random().toString(36).slice(2, 9)}`; return el("div", { className: `alan${genis ? " alan--genis" : ""}` }, el("label", { htmlFor: giris.id, textContent: ad }), giris, yardim && el("small", { textContent: yardim })); };
export const secim = (secenekler, deger, p = {}) => { const s = el("select", p, Object.entries(secenekler).map(([k, t]) => el("option", { value: k, textContent: t }))); if (deger != null) s.value = deger; return s; };
export const cip = (secenekler, secili, sec) => el("div", { className: "cipler" }, Object.entries(secenekler).map(([k, t]) => el("button", { type: "button", className: `cip${k === secili ? " is-active" : ""}`, onclick: () => sec(k), attrs: { "aria-pressed": String(k === secili) } }, Array.isArray(t) ? [t[0], el("span", { textContent: t[1] })] : t)));
export const uyari = (metin, eylem, tur = "") => el("div", { className: `uyari ${tur}` }, ikon("uyari"), el("p", { textContent: metin }), eylem);
export const kaydetCubugu = (metin = "Kaydet", ek) => el("div", { className: "kaydet" }, ek, el("button", { className: "pbtn pbtn--lg", textContent: metin }));
/** Form: değişince "kirli" olur; kaydedince veri tazelenir ve sonra() çağrılır. */
export const form = (kaydet, sonra, p = {}) => ({ ...p, onsubmit: dene(async (e) => { const y = await kaydet(e.target); D.kirli = false; await tazele(); bildir("Kaydedildi"); await sonra(y); }), oninput: (e) => { D.kirli = true; p.oninput?.(e); } });
/** Üst üste yazmada yalnız son isteğin sonucunu gösterir. */
export function arama(yer, ara, deger = "") { let t; return el("input", { type: "search", placeholder: yer, value: deger, attrs: { "aria-label": yer }, oninput: (e) => { clearTimeout(t); t = setTimeout(() => ara(e.target.value.trim()), 300); } }); }
/** Pencere (dialog) içinde form. */
export function pencere(baslik, icerik) { const d = el("dialog", { className: "pencere", onclose: () => d.remove() }, el("div", { className: "pencere__bas" }, el("h2", { textContent: baslik }), el("button", { type: "button", className: "ikon-btn", onclick: () => d.close(), attrs: { "aria-label": "Kapat" } }, ikon("kapat"))), icerik(() => d.close())); document.body.append(d); d.showModal(); return d; }
/** İki ucu verilen dönem için kâr satırı; maliyeti bilinmeyen satış varsa söyler. */
export const kar = (t) => t.ciro - t.belirsiz - t.maliyet;
export const belirsizNotu = (t) => (t.belirsiz ? `${tl(t.belirsiz)} satışın maliyeti bilinmiyor, kâra katılmadı` : null);
export { tl };
