// Satıcıya giden bildirim e-postaları. Telefon ve açık adres e-postaya konmaz; panelde durur.
import { tl } from "../src/assets/js/fiyat.js";
const from = { email: "siparis@tassifasi.com", name: "Taş Şifası" };
const k = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const sablon = (baslik, ic, link, dugme) => `<!doctype html><html lang="tr"><body style="margin:0;padding:24px;background:#f6f1e9;font:16px/1.5 Arial,sans-serif;color:#2b2622"><div style="max-width:520px;margin:auto;background:#fff;border-radius:12px;padding:24px"><h1 style="margin:0 0 12px;font-size:20px">${k(baslik)}</h1>${ic}<p style="margin:24px 0 0"><a href="${k(link)}" style="display:inline-block;padding:12px 20px;border-radius:8px;background:#2b2622;color:#fff;text-decoration:none">${dugme}</a></p></div></body></html>`;

export function siparisEpostasi({ no, m, sepet, link }) {
  const kargo = sepet.kargo ? tl(sepet.kargo) : "ücretsiz", kim = `${m.ad}, ${m.ilce} / ${m.il}`;
  const satir = sepet.kalemler.map((x) => ({ ad: `${x.qty} × ${x.title}`, detay: x.detail, tutar: tl(x.unit * x.qty) }));
  return {
    from, subject: `Yeni sipariş ${no}: ${tl(sepet.toplam)}`,
    text: [`Yeni sipariş ${no}`, kim, "", ...satir.map((s) => `${s.ad}: ${s.tutar}${s.detay ? `\n  ${s.detay}` : ""}`), "", `Kargo: ${kargo}`, `Toplam: ${tl(sepet.toplam)}`, ...(m.not ? ["", `Müşteri notu: ${m.not}`] : []), "", "Durum: havale/EFT bekleniyor.", `Panelde aç: ${link}`].join("\n"),
    html: sablon(`Yeni sipariş ${no}`, `<p style="margin:0 0 16px">${k(kim)}</p><table style="width:100%;border-collapse:collapse">${satir.map((s) => `<tr><td style="padding:8px 0;border-top:1px solid #e8dfd2">${k(s.ad)}${s.detay ? `<br><small style="color:#6d635a">${k(s.detay)}</small>` : ""}</td><td style="padding:8px 0;border-top:1px solid #e8dfd2;text-align:right;vertical-align:top;white-space:nowrap">${k(s.tutar)}</td></tr>`).join("")}<tr><td style="padding:8px 0;border-top:1px solid #e8dfd2">Kargo</td><td style="padding:8px 0;border-top:1px solid #e8dfd2;text-align:right">${k(kargo)}</td></tr><tr><td style="padding:8px 0;border-top:1px solid #e8dfd2"><b>Toplam</b></td><td style="padding:8px 0;border-top:1px solid #e8dfd2;text-align:right"><b>${k(tl(sepet.toplam))}</b></td></tr></table>${m.not ? `<p style="margin:16px 0 0"><b>Müşteri notu:</b> ${k(m.not)}</p>` : ""}<p style="margin:16px 0 0">Durum: havale/EFT bekleniyor.</p>`, link, "Siparişi panelde aç"),
  };
}

export const denemeEpostasi = (kok) => ({
  from, subject: "Deneme: sipariş bildirimi çalışıyor",
  text: `Bu bir denemedir. Yeni sipariş geldiğinde haber bu adrese gelecek.\nPanel: ${kok}/panel/`,
  html: sablon("Sipariş bildirimi çalışıyor", `<p style="margin:0">Bu bir denemedir. Yeni sipariş geldiğinde haber bu adrese gelecek.</p>`, `${kok}/panel/`, "Paneli aç"),
});
