// Bileklik Atölyesi: form ↔ dizi ↔ 3B sahne.
import { BraceletStage } from "./3d/bracelet.js";
import { stoneThumbs } from "./3d/stones.js";
import { beadCount, beadWeight, arrange, julian, sunLongitude, signOf } from "./calc.js";

const { stones, calc, signs } = JSON.parse(document.getElementById("ts-3d").textContent);
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = $("[data-studio]"), form = $("[data-form]");
const byCode = Object.fromEntries(Object.values(stones).map((s) => [s.code, s.slug]));
const nf = (x, d = 1) => x.toLocaleString("tr-TR", { minimumFractionDigits: d, maximumFractionDigits: d });
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

let uid = 0, beads = [], history = [], selected = null, seed = 1, custom = null, size = null, edited = false;
const val = (n) => form.elements[n].value;
const set = (n, v) => { const el = $$(`[name="${n}"]`, form).find((e) => e.type === "range" || e.value === String(v)); if (!el) return; if (el.type === "range") el.value = v; else el.checked = true; };
const make = (slug) => ({ id: ++uid, stone: slug });

/* ── Sahne (WebGL yoksa liste yine çalışır) ── */
let stage = null;
try {
  stage = new BraceletStage({
    canvas: $("[data-canvas]"), stones, reduced,
    onSelect: (id) => { selected = id; dock(); strip(); },
    onBusy: (b) => { $("[data-skip]").hidden = !b; },
  });
  window.__stage = stage;
} catch (e) { console.warn(e); $("[data-nogl]").hidden = false; }

/* ── Tarif ── */
function parts() {
  const m = val("mod");
  if (m === "tarif" && custom) return custom;
  const list = m === "niyet" ? calc.intentions[val("niyet")] : calc.zodiac[val("burc")].stones;
  const w = list.length === 2 ? [.6, .4] : [.5, .3, .2];
  return list.map((stone, i) => ({ stone, share: w[i] }));
}
const measure = () => beadCount({ wrist: val("bilek") * 10, mm: +val("mm"), fit: val("durus"), spacers: +val("ara") });

function apply({ rethread = false, remember = true } = {}) {
  size = measure();
  stage?.configure({ n: size.n, mm: +val("mm"), spacers: +val("ara"), metal: val("metal"), faceted: val("yuzey") === "kesme" });
  if (beads.length > size.n) beads = beads.slice(0, size.n);
  if (!beads.some((b) => b.id === selected)) selected = null;
  stage?.setBeads(beads, { rethread });
  ui(); if (remember) save();
}
function auto(rethread = true) {
  size = measure(); edited = false; history = [];
  beads = arrange(parts(), size.n, val("dizilim"), seed).map(make);
  selected = null; apply({ rethread });
}
function push() { history.push(beads.map((b) => ({ ...b }))); if (history.length > 60) history.shift(); edited = true; }

/** Ölçü değişince elle yapılmış dizi korunur: eksik yer aynı örüntüyle uzar. */
function resizeBeads() {
  const wasFull = size && beads.length === size.n; size = measure();
  if (val("mod") !== "kendim" && !edited) return auto(true);
  if (wasFull && beads.length && beads.length < size.n) { const base = beads.map((b) => b.stone); while (beads.length < size.n) beads.push(make(base[beads.length % base.length])); }
  apply({ rethread: true });
}

/* ── Arayüz ── */
function ui() {
  const mode = val("mod");
  $$("[data-for]").forEach((el) => { el.hidden = !el.dataset.for.split(" ").includes(mode); });
  $("[data-metal]").hidden = val("ara") === "0";
  $("[data-wrist-out]").textContent = `${nf(+val("bilek"))} cm`;
  const g = beads.reduce((a, b) => a + beadWeight(+val("mm"), stones[b.stone].density), 0), left = size.n - beads.length;
  $("[data-stats]").textContent = left ? `${beads.length} / ${size.n} boncuk, ${left} yer boş` : `${size.n} boncuk, iç çevre ${nf(size.inner / 10)} cm, yaklaşık ${nf(g, 0)} g`;
  if (mode !== "kendim") {
    const P = parts();
    $("[data-why]").textContent = mode === "burc" ? calc.zodiac[val("burc")].why : mode === "tarif" ? "Taş haritandan gelen kişisel tarif." : "Bu niyete gelenekte en çok yakıştırılan taşlar.";
    $("[data-recipe]").replaceChildren(...P.map((p) => { const li = document.createElement("li"), i = document.createElement("i"); i.className = "bead"; paint(i, p.stone); li.append(i, stones[p.stone].name); return li; }));
  }
  const soft = [...new Set(beads.map((b) => b.stone))].filter((s) => stones[s].soft).map((s) => stones[s].name), care = $("[data-care]");
  care.hidden = !soft.length; care.textContent = soft.length ? `${soft.join(", ")} yumuşak ya da suya duyarlıdır: duşta ve denizde çıkar, sert taşlara sürtmesinden kaçın.` : "";
  $("[data-undo]").disabled = !history.length;
  dock(); strip(); share();
}
function dock() {
  const own = val("mod") === "kendim", i = beads.findIndex((b) => b.id === selected), full = size && beads.length >= size.n;
  $("[data-dock]").hidden = !own && i < 0; root.classList.toggle("has-dock", own || i >= 0);
  $("[data-dock-tools]").hidden = i < 0;
  stage?.cover($("[data-dock]").offsetHeight);
  $("[data-dock-text]").textContent = i >= 0 ? `${i + 1}. boncuk: ${stones[beads[i].stone].name}. Yerine koymak için bir taş seç.` : full ? "Bileklik doldu. Değiştirmek için bir boncuğa dokun." : "Bir taşa dokun, ipe takılsın.";
  $$("[data-stone-pick]").forEach((b) => { b.disabled = i < 0 && full; });
}
function strip() {
  const ol = $("[data-strip]");
  ol.replaceChildren(...beads.map((b, i) => { const li = document.createElement("li"), bt = document.createElement("button"); bt.type = "button"; bt.className = "bead"; paint(bt, b.stone); bt.title = `${i + 1}. ${stones[b.stone].name}`; bt.setAttribute("aria-label", bt.title); bt.setAttribute("aria-pressed", String(b.id === selected)); bt.dataset.id = b.id; li.append(bt); return li; }));
}
let thumbs = {};
function paint(el, slug) { const p = stones[slug].palette; el.style.cssText = `--b:${p.base};--d:${p.dark};--l:${p.light}`; if (thumbs[slug]) { el.style.backgroundImage = `url(${thumbs[slug]})`; el.classList.add("has-img"); } }

/* ── Adres: tasarım bağlantıda taşınır ── */
const encode = () => new URLSearchParams({ mm: val("mm"), b: val("bilek"), u: val("durus"), a: val("ara"), m: val("metal"), y: val("yuzey"), d: beads.map((b) => stones[b.stone].code).join("") }).toString();
let saveT; function save() { clearTimeout(saveT); saveT = setTimeout(() => window.history.replaceState(null, "", `${location.pathname}#${encode()}`), 300); }
function share() {
  const count = {}; beads.forEach((b) => { count[b.stone] = (count[b.stone] || 0) + 1; });
  const list = Object.entries(count).sort((a, b) => b[1] - a[1]).map(([s, n]) => `• ${n} adet ${stones[s].name}`).join("\n");
  const label = (n) => $(`[name="${n}"]:checked + span`, form).textContent;
  const text = `Merhaba Taş Şifası, atölyede bir bileklik tasarladım:\n${list}\nBoncuk: ${val("mm")} mm, ${label("yuzey")}\nBilek: ${nf(+val("bilek"))} cm (${label("durus")})${val("ara") !== "0" ? `\nAra boncuk: ${val("ara")} adet ${label("metal")}` : ""}\nTasarım: ${location.origin}${location.pathname}#${encode()}`;
  $("[data-wa]").href = `https://wa.me/${window.TS.wa}?text=${encodeURIComponent(text)}`;
}

/* ── Olaylar ── */
form.addEventListener("change", (e) => {
  const n = e.target.name;
  if (n === "mod") { if (val("mod") === "kendim") { push(); beads = []; selected = null; apply({ rethread: true }); } else auto(); }
  else if (["burc", "niyet", "dizilim"].includes(n)) { if (n === "dizilim" && val("dizilim") === "serpme") seed++; auto(); }
  else if (n === "bilek" || n === "mm" || n === "durus" || n === "ara") resizeBeads();
  else apply();
});
form.elements.bilek.addEventListener("input", () => { $("[data-wrist-out]").textContent = `${nf(+val("bilek"))} cm`; });
$("[data-palette]").addEventListener("click", (e) => {
  const slug = e.target.closest("[data-stone-pick]")?.dataset.stonePick; if (!slug) return;
  const i = beads.findIndex((b) => b.id === selected);
  if (i < 0 && beads.length >= size.n) return;
  push(); if (i >= 0) beads[i] = { ...beads[i], stone: slug }; else beads = [...beads, make(slug)];
  apply();
});
$("[data-strip]").addEventListener("click", (e) => { const id = +e.target.dataset.id; if (!id) return; selected = selected === id ? null : id; stage?.select(selected, true); dock(); strip(); $(`[data-strip] [data-id="${id}"]`)?.focus(); });
$("[data-dock-tools]").addEventListener("click", (e) => {
  const b = e.target.closest("button"), i = beads.findIndex((x) => x.id === selected); if (!b || i < 0) return;
  if ("unselect" in b.dataset) { selected = null; stage?.select(null, true); dock(); strip(); return; }
  push();
  if ("remove" in b.dataset) { beads = beads.filter((_, k) => k !== i); set("mod", "kendim"); }
  else { const j = (i + +b.dataset.move + beads.length) % beads.length; beads = [...beads];[beads[i], beads[j]] = [beads[j], beads[i]]; }
  apply();
});
$("[data-fill]").addEventListener("click", () => {
  if (beads.length >= size.n) return; push();
  const base = beads.length ? beads.map((b) => b.stone) : arrange(parts(), size.n); beads = [...beads];
  while (beads.length < size.n) beads.push(make(base[beads.length % base.length])); apply();
});
$("[data-empty]").addEventListener("click", () => { push(); beads = []; apply({ rethread: true }); });
$("[data-undo]").addEventListener("click", () => { const h = history.pop(); if (!h) return; beads = h.slice(0, size.n); if (beads.length < size.n) set("mod", "kendim"); apply(); });
$("[data-rethread]").addEventListener("click", () => { selected = null; apply({ rethread: true }); if (innerWidth < 961) $("[data-stage]").scrollIntoView({ behavior: "smooth", block: "start" }); });
$("[data-skip]").addEventListener("click", () => stage.finish());
$$("[data-view]").forEach((b) => b.addEventListener("click", () => stage?.view(b.dataset.view)));
$("[data-shot]").addEventListener("click", () => {
  if (!stage) return; stage.finish();
  const c = stage.snapshot(), x = c.getContext("2d"), logo = new Image();
  logo.onload = () => { x.drawImage(logo, 60, 56, 250, 250 * logo.height / logo.width); c.toBlob((b) => { const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = "tas-sifasi-bileklik.png"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }); };
  logo.src = "/assets/img/brand/wordmark.webp";
});
$("[data-link]").addEventListener("click", async (e) => {
  const url = `${location.origin}${location.pathname}#${encode()}`, b = e.currentTarget, old = "Bağlantıyı kopyala";
  try { await navigator.clipboard.writeText(url); b.textContent = "Kopyalandı"; } catch { window.prompt("Bağlantı:", url); }
  setTimeout(() => { b.textContent = old; }, 1800);
});

/* ── Açılış ── */
const q = new URLSearchParams(location.search), h = new URLSearchParams(location.hash.slice(1));
if (h.get("d")) {
  [["mm", "mm"], ["bilek", "b"], ["durus", "u"], ["ara", "a"], ["metal", "m"], ["yuzey", "y"]].forEach(([n, k]) => h.has(k) && set(n, h.get(k)));
  set("mod", "kendim"); size = measure();
  beads = (h.get("d").match(/../g) || []).map((c) => byCode[c]).filter(Boolean).slice(0, size.n).map(make); apply({ rethread: true });
} else {
  if (q.get("tarif")) {
    const list = q.get("tarif").split(",").map((x) => x.split(":")).map(([c, w]) => ({ stone: byCode[c], share: +w })).filter((p) => p.stone && p.share > 0);
    if (list.length) { custom = list; const row = $('[data-seg="mod"] .seg__row'), l = row.firstElementChild.cloneNode(true); l.firstElementChild.value = "tarif"; l.lastElementChild.textContent = "Haritam"; row.prepend(l); set("mod", "tarif"); }
  } else set("burc", signs[q.get("burc")] ? q.get("burc") : signOf(sunLongitude(julian(Date.now())))); // varsayılan: içinde bulunduğumuz burç
  auto();
}
// Paletteki küçük görseller gerçek 3B boncuktan çizilir
if (stage) requestIdleCallbackSafe(() => { thumbs = stoneThumbs(Object.values(stones)); $$("[data-thumb]").forEach((el) => paint(el, el.dataset.thumb)); ui(); });
function requestIdleCallbackSafe(f) { (window.requestIdleCallback || ((g) => setTimeout(g, 200)))(f, { timeout: 900 }); }
