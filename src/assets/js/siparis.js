// Müşterinin sipariş sayfası. Anahtar adresin # kısmındadır; sunucu günlüklerine düşmez.
import { tl } from "./fiyat.js";
const root = document.querySelector("[data-order]"), token = location.hash.slice(1);
const el = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids.filter((k) => k != null)); return e; };
const DURUM = { bekliyor: ["Ödemeni bekliyoruz", "Ödemen hesaba geçince hazırlamaya başlarız."], odendi: ["Ödemen ulaştı", "Siparişini hazırlama sırasına aldık."], hazirlaniyor: ["Hazırlanıyor", "Taşların diziliyor ve paketleniyor."], kargoda: ["Kargoda", "Paketin yola çıktı."], teslim: ["Teslim edildi", "Güzel günlerde kullan."], iptal: ["İptal edildi", "Bu sipariş iptal edildi. Soruların için bize yazabilirsin."] };
const ADIM = ["bekliyor", "odendi", "hazirlaniyor", "kargoda", "teslim"];

function kopya(label, deger, goster = deger) {
  const b = el("button", "link-btn", "Kopyala"); b.type = "button"; b.setAttribute("aria-label", `${label} kopyala`);
  b.addEventListener("click", async () => { try { await navigator.clipboard.writeText(deger); b.textContent = "Kopyalandı"; setTimeout(() => { b.textContent = "Kopyala"; }, 1800); } catch { window.prompt(label, deger); } });
  return el("div", "", el("dt", "", label), el("dd", "", goster, b));
}
try {
  const r = await fetch("/api/siparis", { headers: { "X-Siparis": token } }), o = await r.json(); if (!r.ok) throw new Error(o.hata);
  const [bas, alt] = DURUM[o.durum], i = ADIM.indexOf(o.durum), parts = [el("p", "order__no", `Sipariş ${o.no}`), el("h1", "display store__title", bas), el("p", "lead", alt)];
  if (i >= 0) { const ol = el("ol", "order__steps"); ["Sipariş alındı", "Ödendi", "Hazırlanıyor", "Kargoda", "Teslim"].forEach((t, k) => { const li = el("li", k <= i ? "is-on" : "", t); if (k === i) li.setAttribute("aria-current", "step"); ol.append(li); }); parts.push(ol); }
  if (o.banka) {
    const wa = el("a", "btn btn--wa btn--lg", "Dekontu WhatsApp'tan gönder"); wa.target = "_blank"; wa.rel = "noopener"; wa.href = `https://wa.me/${window.TS.wa}?text=${encodeURIComponent(`Merhaba, ${o.no} numaralı siparişimin ödemesini yaptım (${tl(o.toplam)}). Dekontu ekliyorum.`)}`;
    parts.push(el("div", "bank", el("h2", "display", "Havale / EFT bilgileri"), el("dl", "", kopya("Tutar", (o.toplam / 100).toFixed(2).replace(".", ","), tl(o.toplam)), kopya("IBAN", o.banka.iban, o.banka.iban.replace(/(.{4})(?=.)/g, "$1 ")), kopya("Alıcı", o.banka.ad), o.banka.banka ? el("div", "", el("dt", "", "Banka"), el("dd", "", o.banka.banka)) : null, kopya("Açıklama", o.no)),
      el("p", "", `Açıklamaya yalnızca sipariş numaranı yaz. Son ödeme günü: ${new Date(o.son).toLocaleDateString("tr-TR", { day: "numeric", month: "long", weekday: "long" })}.`), wa));
  }
  if (o.takip) parts.push(el("div", "bank", el("h2", "display", "Kargo takibi"), el("dl", "", el("div", "", el("dt", "", "Firma"), el("dd", "", o.tasiyici || "-")), kopya("Takip no", o.takip))));
  const ul = el("ul", "order__items"); o.kalemler.forEach((k) => ul.append(el("li", "", el("div", "", el("strong", "", k.title), el("span", "", k.detail)), el("b", "", `${k.qty} × ${tl(k.unit)}`))));
  parts.push(el("h2", "display order__h", "Sipariş özeti"), ul, el("p", "order__total", `Kargo ${o.kargo ? tl(o.kargo) : "ücretsiz"}, toplam `, el("strong", "", tl(o.toplam))), el("p", "", `Teslimat: ${o.ad}, ${o.ilce} / ${o.il}`));
  const d = el("details", "order__doc", el("summary", "", "Satış sözleşmesi"), el("pre", "", o.sozlesme)); parts.push(d, el("p", "order__keep", "Bu sayfanın adresini sakla; siparişinin durumunu buradan izlersin. Adres sana özeldir, paylaşma."));
  root.replaceChildren(...parts);
} catch (e) { root.replaceChildren(el("h1", "display store__title", "Sipariş açılamadı"), el("p", "", e.message || "Bağlantını kontrol edip sayfayı yenile.")); }
