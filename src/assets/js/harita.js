// Taş Haritam: doğum bilgisi → gökyüzü çemberi → taş tarifi → bileklik.
import { BraceletStage } from "./3d/bracelet.js";
import { sky, recipe, beadCount, arrange } from "./calc.js";

const { stones, calc, signs } = JSON.parse(document.getElementById("ts-3d").textContent);
const tax = JSON.parse(document.getElementById("ts-tax").textContent);
const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
const form = $("[data-chart]"), gsap = window.gsap, reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const f = form.elements, now = new Date();
f.dogum.max = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

function read() {
  const [y, m, d] = (f.dogum.value || "").split("-").map(Number);
  const ok = y >= 1920 && f.dogum.value <= f.dogum.max;
  const input = { name: f.isim.value.trim(), intentions: $$('[name="niyet"]:checked').map((c) => c.value), chakras: {} };
  if (ok) Object.assign(input, { y, m, d });
  if (f.saat.value) input.time = f.saat.value.split(":").map(Number);
  if (f.sehir.value) input.coords = tax.cities[f.sehir.value];
  for (const k of Object.keys(calc.chakras)) { const v = $(`[name="c-${k}"]:checked`); if (v) input.chakras[k] = +v.value; }
  return input;
}

/* ── Çember ── */
const angles = {};
function put(k, body, r) {
  const g = $(`[data-body="${k}"]`); g.toggleAttribute("hidden", !body); if (!body) { delete angles[k]; return; }
  const st = (angles[k] ||= { a: reduced ? body.lon : body.lon - 140 });
  const to = st.a + (((body.lon - st.a) % 360) + 540) % 360 - 180;
  const draw = () => {
    const t = ((180 - st.a) * Math.PI) / 180, x = 300 + Math.cos(t) * r, y = 300 + Math.sin(t) * r, [line, c, txt] = g.children;
    line.setAttribute("x2", 300 + Math.cos(t) * 236); line.setAttribute("y2", 300 + Math.sin(t) * 236); line.setAttribute("x1", 300 + Math.cos(t) * 84); line.setAttribute("y1", 300 + Math.sin(t) * 84);
    c.setAttribute("cx", x); c.setAttribute("cy", y); txt.setAttribute("x", x); txt.setAttribute("y", y + 34);
  };
  gsap.to(st, { a: to, duration: reduced ? 0 : 1.6, ease: "power3.out", overwrite: true, onUpdate: draw, onComplete: draw });
}
function live() {
  const i = read(), out = $("[data-sky]");
  if (!i.y) { ["sun", "moon", "rising"].forEach((k) => put(k, null)); return; }
  const s = sky(i); put("sun", s.sun, 208); put("moon", s.moon.sure ? s.moon : null, 150); put("rising", s.rising, 112);
  $$(".wheel__sign").forEach((t) => t.classList.toggle("is-on", t.dataset.sign === s.sun.sign));
  const say = [`Güneş ${signs[s.sun.sign]}`]; if (s.moon.sure) say.push(`Ay ${signs[s.moon.sign]}`); if (s.rising) say.push(`yükselen ${signs[s.rising.sign]}`);
  let note = "";
  if (!s.sun.sure) note = " Güneş o gün burç değiştirmiş; doğum saatin sonucu değiştirebilir.";
  else if (!s.moon.sure) note = " Ay o gün burç değiştirmiş; doğum saatini yazarsan netleşir.";
  else if (!s.rising) note = " Yükselen için doğum saati ve yeri gerekir.";
  out.textContent = `${say.join(", ")}.${note}`;
}
form.addEventListener("input", (e) => {
  if (e.target.name === "niyet" && $$('[name="niyet"]:checked').length > 2) e.target.checked = false;
  if (["dogum", "saat", "sehir"].includes(e.target.name)) live();
});

/* ── Sonuç ── */
const KEYS = { sun: "Güneş burcun", moon: "Ay burcun", rising: "Yükselenin", path: "Yaşam yolu sayın", name: "İsim sayın", month: "Doğum ayın", weekday: "Doğduğun gün", intention: "Niyetin", chakra: "Desteklenecek çakra" };
function explain(x) {
  if (["sun", "moon", "rising"].includes(x.key)) { const z = calc.zodiac[x.detail]; return [signs[x.detail], x.key === "sun" ? z.why : `${z.element} elementi, yöneticisi ${z.ruler}.`]; }
  if (x.key === "path" || x.key === "name") { const n = calc.numbers[x.detail]; return [`${x.detail}, ${n.title}`, n.text]; }
  if (x.key === "month") return [new Date(2024, x.detail - 1, 1).toLocaleDateString("tr-TR", { month: "long" }), calc.months[x.detail - 1].note];
  if (x.key === "weekday") return [calc.weekdays[x.detail].day, `Gelenekte ${calc.weekdays[x.detail].planet} günü sayılır.`];
  if (x.key === "intention") return [tax.intentions[x.detail], ""];
  return [tax.chakras[x.detail], "Yanıtlarında en düşük kalan alanlardan biri."];
}
const bead = (slug) => { const i = el("i", "bead"), p = stones[slug].palette; i.style.cssText = `--b:${p.base};--d:${p.dark};--l:${p.light}`; return i; };

let stage = null, uid = 0;
form.addEventListener("submit", (e) => {
  e.preventDefault();
  const input = read(), err = $("[data-error]");
  if (!input.y) { err.hidden = false; err.textContent = "Geçerli bir doğum tarihi yaz (1920 ve sonrası)."; f.dogum.focus(); return; }
  err.hidden = true;
  const { chart, facts, top } = recipe(input, calc);
  const res = $("[data-result]"); res.hidden = false;
  const first = input.name.split(/\s+/)[0];
  $("[data-headline]").textContent = `${first ? `${first}, ` : ""}${first ? "ana" : "Ana"} taşın ${stones[top[0].stone].name}.`;
  $("[data-stones]").replaceChildren(...top.map((t) => {
    const li = el("li"), s = stones[t.stone], body = el("div"), pct = Math.round(t.share * 100), bar = el("span", "bar"); bar.style.setProperty("--w", `${pct}%`); bar.style.setProperty("--b", s.palette.base);
    const h = el("h3", "display", s.name); h.append(el("small", "", `%${pct}`));
    const why = [...new Set(t.reasons.sort((a, b) => b.pts - a.pts).map((r) => KEYS[r.key].toLocaleLowerCase("tr")))].join(", ");
    body.append(h, bar, el("p", "", s.line), el("p", "why", `Öneren: ${why}`)); li.append(bead(t.stone), body); return li;
  }));
  $("[data-facts]").replaceChildren(...facts.map((x) => {
    const d = el("div"), [head, text] = explain(x), dd = el("dd"), st = el("span", "facts__stones"); x.stones.forEach((s) => { const w = el("span"); w.append(bead(s), stones[s].name); st.append(w); });
    dd.append(el("strong", "", head)); if (text) dd.append(el("p", "", text)); dd.append(st); d.append(el("dt", "", KEYS[x.key]), dd); return d;
  }));
  if (!chart.moon.sure) $("[data-facts]").append(Object.assign(el("div", "facts__missing"), { textContent: "Ay burcun hesaba katılmadı: o gün Ay burç değiştirmiş, doğum saati gerekiyor." }));
  $("[data-open]").href = `/atolye/?tarif=${top.map((t) => `${stones[t.stone].code}:${Math.round(t.share * 100)}`).join(",")}`;

  const size = beadCount({ wrist: 160, mm: 8 });
  $("[data-stats]").textContent = `Örnek ölçü: 16 cm bilek, 8 mm boncuk, ${size.n} taş`;
  try {
    stage ||= new BraceletStage({ canvas: $("[data-result] [data-canvas]"), stones, reduced });
    stage.resize(); stage.configure({ n: size.n, mm: 8 });
    stage.setBeads(arrange(top, size.n).map((stone) => ({ id: ++uid, stone })), { rethread: true });
  } catch (x) { console.warn(x); $(".result__stage").hidden = true; }
  window.ScrollTrigger?.refresh();
  res.focus({ preventScroll: true }); res.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
});

const pre = new URLSearchParams(location.search).get("dogum");
if (pre && /^\d{4}-\d\d-\d\d$/.test(pre)) { f.dogum.value = pre; window.history.replaceState(null, "", location.pathname); }
live();
