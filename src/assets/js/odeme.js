// Sipariş tamamlama. Tutar burada yalnız gösterilir; kesin hesabı sunucu yapar.
import { tasarimCoz, bileklikFiyati, kargoUcreti, tl } from "./fiyat.js";

const KEY = "tassifasi:list:v1", $ = (s) => document.querySelector(s), form = $("[data-pay]");
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const istek = crypto.randomUUID();
let liste = [], toplam = 0;

const govde = (ek) => JSON.stringify({ sepet: liste.map((i) => (i.tasarim ? { tasarim: i.tasarim, adet: i.qty } : { slug: i.slug, adet: i.qty })), musteri: Object.fromEntries(["ad", "tel", "eposta", "il", "ilce", "adres", "not"].map((k) => [k, form.elements[k].value])), ...ek });
const gonder = async (ek) => { const r = await fetch("/api/siparis", { method: "POST", headers: { "Content-Type": "application/json" }, body: govde(ek) }); return { ok: r.ok, ...(await r.json().catch(() => ({ hata: "Bağlantı kurulamadı. Yeniden dene." }))) }; };

function bos(text, href, label) { form.hidden = true; const e = $("[data-empty]"); e.hidden = false; const a = el("a", "btn", label); a.href = href; e.replaceChildren(el("span", "", text), a); }

async function ozet() {
  let K = null; try { const r = await fetch("/api/katalog"); if (r.ok) K = await r.json(); } catch { /* aşağıda ele alınır */ }
  try { liste = JSON.parse(localStorage.getItem(KEY) || "[]"); } catch { liste = []; }
  if (!Array.isArray(liste) || !liste.length) return bos("Listen boş.", "/koleksiyon/", "Koleksiyona git");
  if (!K?.acik) return bos("Şu an siteden sipariş alamıyoruz. Listeni WhatsApp'tan gönderebilirsin.", "/koleksiyon/", "Listeme dön");
  let ara = 0, eksik = null;
  $("[data-items]").replaceChildren(...liste.map((i) => {
    const t = i.tasarim && tasarimCoz(i.tasarim, K), u = K.urun[i.slug], k = i.tasarim ? (t ? bileklikFiyati(t, K).kurus : null) : u && !u.gizli && (u.stok == null || u.stok >= i.qty) ? u.kurus : null;
    if (k) ara += k * i.qty; else eksik ||= i.name;
    const li = el("li"), img = el("img"); img.src = i.img; img.alt = ""; const d = el("div"); d.append(el("strong", "", i.name), el("span", "", `${i.qty} adet`)); li.append(img, d, el("b", "", k ? tl(k * i.qty) : "Satışta değil")); return li;
  }));
  if (eksik) return bos(`${eksik} şu an bu adette satışta değil. Listeni açıp düzenle.`, "/koleksiyon/", "Koleksiyona dön");
  const kargo = kargoUcreti(ara, K.ayar); toplam = ara + kargo;
  $("[data-ara]").textContent = tl(ara); $("[data-kargo]").textContent = kargo ? tl(kargo) : "Ücretsiz"; $("[data-toplam]").textContent = tl(toplam);
  $("[data-limit]").textContent = kargo && K.ayar.limit ? `${tl(K.ayar.limit - ara)} daha eklersen kargo ücretsiz.` : ""; form.hidden = false;
}

function hatalar(alanlar = {}) {
  document.querySelectorAll("[data-err]").forEach((p) => { const m = alanlar[p.dataset.err]; p.hidden = !m; p.textContent = m || ""; form.elements[p.dataset.err]?.setAttribute("aria-invalid", String(!!m)); });
  form.elements[Object.keys(alanlar)[0]]?.focus();
}
form.addEventListener("submit", async (e) => {
  e.preventDefault(); const b = $("[data-submit]"), err = $("[data-form-err]"); if (b.disabled) return; b.disabled = true; err.hidden = true; hatalar();
  try {
    const r = await gonder({ istek, onay: form.elements.onay.checked, beklenen: toplam });
    if (r.token) { localStorage.removeItem(KEY); location.href = `/siparis/#${r.token}`; return; }
    hatalar(r.alanlar); err.textContent = r.hata; err.hidden = false; if (r.yenile) await ozet();
  } catch { err.textContent = "Bağlantı kurulamadı. İnternetini kontrol edip yeniden dene; sipariş iki kez açılmaz."; err.hidden = false; }
  b.disabled = false;
});
$("[data-contract-open]").addEventListener("click", async () => {
  const p = $("[data-contract-text]"); p.textContent = "Yükleniyor…"; $("[data-contract]").showModal();
  try { const r = await gonder({ onizle: true }); p.textContent = r.sozlesme || r.hata; } catch { p.textContent = "Sözleşme yüklenemedi. Yeniden dene."; }
});
$("[data-contract-close]").addEventListener("click", () => $("[data-contract]").close());
ozet();
