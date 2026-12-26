// Sütun grafik (SVG). Değerler kuruştur, eksi olamaz. Renkler panel.css'te: --seri-1, --seri-2.
import { el, svg, tablo, tl } from "./ortak.js";

const kisa = (k) => { const v = k / 100; return v >= 10000 ? `${(v / 1000).toLocaleString("tr-TR", { maximumFractionDigits: 1 })} B` : v.toLocaleString("tr-TR"); };
/** Eksen için 1-2-5 adımlı üst sınır ve çizgiler */
function eksen(enBuyuk) { const ham = Math.max(enBuyuk, 10000) / 4, us = 10 ** Math.floor(Math.log10(ham)), adim = [1, 2, 2.5, 5, 10].map((x) => x * us).find((x) => x >= ham); return Array.from({ length: Math.ceil(Math.max(enBuyuk, 10000) / adim) + 1 }, (_, i) => i * adim); }

/**
 * noktalar: [{ ad (eksen), uzun (ipucu başlığı), d: [seri değerleri], ek: [["Kâr", "…"]] }], seriler: ["Ciro", "Maliyet"]
 * Üzerine gelince ya da ok tuşlarıyla gezince ipucu; altında aynı verinin tablosu.
 */
export function sutunlar(noktalar, seriler, aciklama) {
  const Y = 240, ALT = 26, SOL = 52, SAG = 14, UST = 10, cizgiler = eksen(Math.max(...noktalar.flatMap((n) => n.d))), top = cizgiler.at(-1), y = (v) => UST + (Y - UST - ALT) * (1 - v / top);
  const ipucu = el("div", { className: "grafik__ipucu", hidden: true }), kutu = el("div", { className: "grafik__kutu", tabIndex: 0, attrs: { role: "img", "aria-label": aciklama } }); let secili = -1, G = 0;
  const goster = (i) => {
    secili = i; kutu.querySelectorAll(".grafik__bant").forEach((b, k) => b.classList.toggle("is-on", k === i)); ipucu.hidden = i < 0; if (i < 0) return; const n = noktalar[i], w = (G - SOL - SAG) / noktalar.length;
    ipucu.replaceChildren(el("strong", { textContent: n.uzun || n.ad }), ...seriler.map((s, k) => el("span", {}, el("i", { className: `seri-${k + 1}` }), s, el("b", { textContent: tl(n.d[k]) }))), ...(n.ek || []).map(([a, d]) => el("span", {}, el("i"), a, el("b", { textContent: d }))));
    const x = SOL + w * (i + .5), g = ipucu.offsetWidth; ipucu.style.left = `${Math.min(Math.max(x - g / 2, 0), G - g)}px`; ipucu.style.top = `${Math.max(y(Math.max(...n.d)) - ipucu.offsetHeight - 10, 0)}px`;
  };
  function ciz() {
    G = kutu.clientWidth; if (!G) return; const w = (G - SOL - SAG) / noktalar.length, k = seriler.length, kal = Math.max(2, Math.min(24, (w * .72 - (k - 1) * 2) / k)), her = Math.ceil(46 / w);
    const s = svg("svg", { width: G, height: Y, viewBox: `0 0 ${G} ${Y}` });
    cizgiler.forEach((c) => { const t = svg("text", { x: SOL - 8, y: y(c) + 4, class: "grafik__y" }); t.textContent = kisa(c); s.append(svg("line", { x1: SOL, x2: G, y1: y(c), y2: y(c), class: c ? "grafik__cizgi" : "grafik__taban" }), t); });
    noktalar.forEach((n, i) => {
      const x = SOL + w * i, ilk = x + (w - k * kal - (k - 1) * 2) / 2; s.append(svg("rect", { x, y: UST, width: w, height: Y - UST - ALT, class: "grafik__bant" }));
      n.d.forEach((v, j) => { if (!v) return; const h = Math.max(y(0) - y(v), 1.5), r = Math.min(4, h, kal / 2), a = ilk + j * (kal + 2), b = y(0); s.append(svg("path", { class: `seri-${j + 1}`, d: `M${a} ${b}V${b - h + r}q0 ${-r} ${r} ${-r}H${a + kal - r}q${r} 0 ${r} ${r}V${b}Z` })); });
      if ((noktalar.length - 1 - i) % her === 0) { const t = svg("text", { x: x + w / 2, y: Y - 7, class: "grafik__x" }); t.textContent = n.ad; s.append(t); }
    });
    kutu.replaceChildren(s, ipucu); goster(secili);
  }
  kutu.addEventListener("pointermove", (e) => { const i = Math.floor((e.clientX - kutu.getBoundingClientRect().left - SOL) / ((G - SOL - SAG) / noktalar.length)); if (i !== secili) goster(i >= 0 && i < noktalar.length ? i : -1); });
  kutu.addEventListener("pointerleave", () => goster(-1)); kutu.addEventListener("blur", () => goster(-1));
  kutu.addEventListener("keydown", (e) => { const y = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!y) return; e.preventDefault(); goster(Math.min(Math.max((secili < 0 ? noktalar.length : secili) + y, 0), noktalar.length - 1)); });
  new ResizeObserver(ciz).observe(kutu);
  const ekler = noktalar[0].ek?.map(([a]) => a) || [];
  return el("div", { className: "grafik" }, seriler.length > 1 && el("p", { className: "grafik__seriler" }, seriler.map((s, i) => el("span", {}, el("i", { className: `seri-${i + 1}` }), s))), kutu,
    el("details", {}, el("summary", { textContent: "Tablo olarak gör" }), tablo(["Dönem", ...[...seriler, ...ekler].map((ad) => ({ ad, sag: true }))], [...noktalar].reverse().map((n) => [n.uzun || n.ad, ...n.d.map(tl), ...(n.ek || []).map(([, d]) => d)]))));
}
