// Bileklik Atölyesi: form ↔ dizi ↔ 3B sahne.
import { BraceletStage } from "./3d/bracelet.js";
import { stoneThumbs } from "./3d/stones.js";
import { beadCount, beadWeight, arrange, julian, sunLongitude, signOf } from "./calc.js";

import { tasarimCoz, bileklikFiyati, tl } from "./fiyat.js";

const { stones, calc, signs } = JSON.parse(document.getElementById("ts-3d").textContent);
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = $("[data-studio]"), form = $("[data-form]");
const byCode = Object.fromEntries(Object.values(stones).map((s) => [s.code, s.slug]));
const nf = (x, d = 1) => x.toLocaleString("tr-TR", { minimumFractionDigits: d, maximumFractionDigits: d });
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

let uid = 0, beads = [], mix = [], history = [], snap = null, selected = null, seed = 1, custom = null, size = null, edited = false;
const val = (n) => form.elements[n].value;
const set = (n, v) => { const el = $$(`[name="${n}"]`, form).find((e) => e.type === "range" || e.value === String(v)); if (!el) return; if (el.type === "range") el.value = v; else el.checked = true; };
const make = (slug) => ({ id: ++uid, stone: slug });

/* ── Sahne (WebGL yoksa liste yine çalışır) ── */
let stage = null;
try {
  stage = new BraceletStage({
    canvas: $("[data-canvas]"), stones, reduced,
    onSelect: (id) => { selected = id; dock(); strip(); },
    onReorderStart: () => { push(); if (selected) { selected = null; dock(); } },
    onReorder: (id, to) => move(beads.findIndex((b) => b.id === id), to),
    onReorderEnd: () => ui(),
    onBusy: (b) => { $("[data-skip]").hidden = !b; },
  });
  window.__stage = stage;
} catch (e) { console.warn(e); $("[data-nogl]").hidden = false; }

/* ── Taş karışımı ──
   mix: [{ stone, share, rep }]. "Tekrar eden" dizilimde rep (örüntüdeki adet), ötekilerde share (pay) kullanılır. */
// Satış açıkken seçili çapta fiyatı girilmemiş taş önerilmez ve eklenemez
let shop = null;
const onSale = (slug) => !shop?.acik || !!shop.boncuk[slug]?.[val("mm")];
const saleOnly = (list) => { const l = list.filter((p) => onSale(p.stone)); return l.length ? l : list; };
const rows = (all) => { const list = saleOnly(all); const min = Math.min(...list.map((p) => p.share)); return list.map((p) => ({ ...p, rep: Math.min(3, Math.max(1, Math.round(p.share / min))) })); };
function suggested() {
  const m = val("mod");
  if (m === "tarif" && custom) return rows(custom);
  const list = m === "niyet" ? calc.intentions[val("niyet")] : calc.zodiac[val("burc")].stones;
  return rows(list.map((stone, i) => ({ stone, share: i ? 1 : 2 })));
}
const countOf = (list, slug) => list.reduce((a, s) => a + (s === slug), 0);
const build = (m = mix) => arrange(m, size.n, val("dizilim"), seed);
const own = () => val("mod") === "kendim";
const measure = () => beadCount({ wrist: val("bilek") * 10, mm: +val("mm"), fit: val("durus"), spacers: +val("ara") });

function apply({ rethread = false, remember = true } = {}) {
  size = measure();
  stage?.configure({ n: size.n, mm: +val("mm"), spacers: +val("ara"), metal: val("metal"), faceted: val("yuzey") === "kesme" });
  if (beads.length > size.n) beads = beads.slice(0, size.n);
  if (!beads.some((b) => b.id === selected)) selected = null;
  stage?.setBeads(beads, { rethread });
  snap = { beads: beads.map((b) => ({ ...b })), mix: mix.map((p) => ({ ...p })), edited, mod: val("mod"), dizilim: val("dizilim"), burc: val("burc"), niyet: val("niyet") };
  ui(); if (remember) save();
}
/** Diziyi karışımdan baştan kurar. fresh: burcun/niyetin önerdiği karışıma döner. */
function auto({ fresh = true, rethread = true } = {}) {
  size = measure(); edited = false; mix = fresh || !mix.length ? suggested() : saleOnly(mix);
  place(build()); selected = null; apply({ rethread });
}
/** Yeni taş sırasını mevcut boncukların üstüne yazar; değişmeyen boncuk yerinde kalır. */
function place(list) { beads = list.map((stone, i) => (beads[i] ? { ...beads[i], stone } : make(stone))); }
/** Geri alma: her değişiklikten önce, en son uygulanan durum saklanır. */
function push() { if (snap) history.push(snap); if (history.length > 60) history.shift(); }

function move(from, to) {
  if (from < 0 || to === from) return;
  const a = [...beads];
  if (beads.length === size.n && Math.abs(from - to) === beads.length - 1) [a[from], a[to]] = [a[to], a[from]]; // halkada uçlar komşudur
  else a.splice(to, 0, ...a.splice(from, 1));
  beads = a; edited = true; apply();
}
function removeStone(slug) {
  push(); mix = mix.filter((p) => p.stone !== slug);
  if (own()) beads = beads.filter((b) => b.stone !== slug);
  else if (!edited) return auto({ fresh: false, rethread: false });
  else { // elle kurulan sıra bozulmasın: yalnız boşalan yerler kalan taşlarla dolar
    const rest = mix.length ? mix.map((p) => p.stone) : [...new Set(beads.map((b) => b.stone))].filter((x) => x !== slug); let k = 0;
    beads = beads.map((b) => (b.stone === slug ? { ...b, stone: rest[k++ % rest.length] } : b));
  }
  apply();
}
/** Bir taşın adedini değiştirir. Toplam sabit olduğundan payı en çok olan taştan alır, en az olana verir. */
function stepped(slug, dir) {
  if (val("dizilim") === "sirali") {
    const next = mix.map((p) => (p.stone === slug ? { ...p, rep: p.rep + dir } : p)), r = next.find((p) => p.stone === slug).rep;
    return r >= 1 && r <= 6 ? next : null;
  }
  const now = build(), n = (x) => countOf(now, x), others = mix.filter((p) => p.stone !== slug).sort((a, b) => (n(b.stone) - n(a.stone)) * dir);
  if (!others.length) return null;
  for (let k = 1; k <= 3; k++) { // simetrikte adetler çift çift değişir
    const next = mix.map((p) => ({ ...p, share: n(p.stone) + (p.stone === slug ? dir * k : p.stone === others[0].stone ? -dir * k : 0) }));
    if (next.some((p) => p.share < 1)) return null;
    const out = build(next); if ((countOf(out, slug) - n(slug)) * dir > 0 && next.every((p) => countOf(out, p.stone))) return next;
  }
  return null;
}

/** Ölçü değişince elle yapılmış dizi korunur: eksik yer aynı örüntüyle uzar. */
function resizeBeads() {
  const wasFull = size && beads.length === size.n; size = measure();
  if (!own() && !edited) return auto({ fresh: false });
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
    $("[data-why]").textContent = mode === "burc" ? calc.zodiac[val("burc")].why : mode === "tarif" ? "Taş haritandan gelen kişisel tarif." : "Bu niyete gelenekte en çok yakıştırılan taşlar.";
  }
  const soft = [...new Set(beads.map((b) => b.stone))].filter((s) => stones[s].soft).map((s) => stones[s].name), care = $("[data-care]");
  care.hidden = !soft.length; care.textContent = soft.length ? `${soft.join(", ")} yumuşak ya da suya duyarlıdır: duşta ve denizde çıkar, sert taşlara sürtmesinden kaçın.` : "";
  $("[data-undo]").disabled = !history.length;
  dock(); mixUI(); strip(); share(); price();
}
function price() {
  const full = beads.length === size.n, t = shop && full ? tasarimCoz(encode(), shop) : null, f = t ? bileklikFiyati(t, shop) : null, out = $("[data-price]"), note = $("[data-price-note]");
  out.textContent = !full ? "—" : f?.kurus ? tl(f.kurus) : "Fiyat sorunuz";
  note.textContent = !full ? "Fiyat için ipi tamamla." : f?.kurus ? `${size.n} boncuk, işçilik dâhil. Ölçüne göre hazırlanır.` : shop?.acik && f ? `Bu ölçüde satışta değil: ${f.eksik.map((s) => stones[s]?.name || "metal ara boncuk").join(", ")}.` : "Listeye ekle, WhatsApp'tan fiyatını söyleyelim.";
  $("[data-cart]").disabled = !full;
}
function dock() {
  const mine = own(), i = beads.findIndex((b) => b.id === selected), full = size && beads.length >= size.n;
  $("[data-dock]").hidden = !mine && i < 0; root.classList.toggle("has-dock", mine || i >= 0);
  $("[data-dock-tools]").hidden = i < 0;
  stage?.cover($("[data-dock]").offsetHeight);
  $("[data-dock-text]").textContent = i >= 0 ? `${i + 1}. boncuk: ${stones[beads[i].stone].name}. Yerine koymak için bir taş seç.` : full ? "Bileklik doldu. Değiştirmek için bir boncuğa dokun." : "Bir taşa dokun, ipe takılsın.";
  $$("[data-stone-pick]").forEach((b) => { b.disabled = (i < 0 && full) || !onSale(b.dataset.stonePick); b.title = onSale(b.dataset.stonePick) ? "" : "Bu çapta satışta değil"; });
}
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
function mixUI() {
  const seq = beads.map((b) => b.stone), used = [...new Set([...(own() ? [] : mix.map((p) => p.stone)), ...seq])].filter((s) => seq.includes(s) || mix.some((p) => p.stone === s));
  const free = !own() && !edited, rep = val("dizilim") === "sirali", focus = document.activeElement?.closest?.("[data-mix] button")?.dataset;
  $("[data-mix]").replaceChildren(...used.map((slug, i) => {
    const name = stones[slug].name, ic = el("i", { className: "bead" }), tools = el("div", { className: "mix__tools" }); paint(ic, slug);
    const btn = (act, text, label, off) => { const b = el("button", { type: "button", textContent: text, disabled: off, title: label }); b.setAttribute("aria-label", label); Object.assign(b.dataset, { act, slug }); return b; };
    if (free) {
      const p = mix.find((x) => x.stone === slug);
      if (used.length > 1) tools.append(btn("up", "↑", `${name} taşını öne al`, i === 0), btn("down", "↓", `${name} taşını arkaya al`, i === used.length - 1));
      tools.append(btn("less", "−", `${name} azalt`, !stepped(slug, -1)), el("output", { textContent: rep ? p.rep : countOf(seq, slug) }), btn("more", "+", `${name} artır`, !stepped(slug, 1)));
    }
    const out = btn("out", "Çıkar", `${name} taşını çıkar`, !own() && used.length < 2); out.className = "mix__out"; tools.append(out);
    return el("li", {}, ic, el("div", {}, name, el("small", { textContent: `${countOf(seq, slug)} boncuk` })), tools);
  }));
  if (focus) $(`[data-mix] [data-act="${focus.act}"][data-slug="${focus.slug}"]`)?.focus();
  const len = mix.reduce((a, p) => a + p.rep, 0), over = size.n % len;
  $("[data-mix-note]").textContent = own() ? (beads.length ? "" : "Henüz taş takmadın.") : edited ? "Sıra artık senin elinde. Başka taş koymak için bileklikte bir boncuğa dokun."
    : rep ? `Sayılar bir tekrardaki adet. Örüntü ${Math.floor(size.n / len)} kez dönüyor${over ? `, ${over} boncuk artıyor` : ", tam oturuyor"}.` : `Toplam ${size.n} boncuk sabit; birini artırınca öteki azalır.`;
  $("[data-reset]").hidden = own() || !edited; $(".mix__add").hidden = own() || edited;
  $("[data-add-list]").replaceChildren(...Object.values(stones).filter((s) => !used.includes(s.slug) && onSale(s.slug)).map((s) => { const i = el("i", { className: "bead" }), b = el("button", { type: "button" }, i, s.name); paint(i, s.slug); b.dataset.mixAdd = s.slug; return b; }));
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
  if (n === "mod") { push(); if (own()) { beads = []; selected = null; apply({ rethread: true }); } else auto(); }
  else if (n === "burc" || n === "niyet") { push(); auto(); }
  else if (n === "dizilim") { push(); if (val(n) === "serpme") seed++; auto({ fresh: false }); }
  else if (n === "bilek" || n === "mm" || n === "durus" || n === "ara") resizeBeads();
  else apply();
});
form.elements.bilek.addEventListener("input", () => { $("[data-wrist-out]").textContent = `${nf(+val("bilek"))} cm`; });
$("[data-palette]").addEventListener("click", (e) => {
  const slug = e.target.closest("[data-stone-pick]")?.dataset.stonePick; if (!slug) return;
  const i = beads.findIndex((b) => b.id === selected);
  if (i < 0 && beads.length >= size.n) return;
  push(); if (i >= 0) { beads = [...beads]; beads[i] = { ...beads[i], stone: slug }; edited = true; } else beads = [...beads, make(slug)];
  apply();
});
$("[data-strip]").addEventListener("click", (e) => { const id = +e.target.dataset.id; if (!id) return; selected = selected === id ? null : id; stage?.select(selected, true); dock(); strip(); $(`[data-strip] [data-id="${id}"]`)?.focus(); });
$("[data-mix]").addEventListener("click", (e) => {
  const b = e.target.closest("button"); if (!b) return; const { act, slug } = b.dataset, i = mix.findIndex((p) => p.stone === slug);
  if (act === "out") return removeStone(slug);
  let next = null;
  if (act === "up" || act === "down") { next = [...mix]; const j = i + (act === "up" ? -1 : 1); [next[i], next[j]] = [next[j], next[i]]; } else next = stepped(slug, act === "more" ? 1 : -1);
  if (next) { push(); mix = next; auto({ fresh: false, rethread: false }); }
});
$("[data-add-open]").addEventListener("click", (e) => { const l = $("[data-add-list]"); l.hidden = !l.hidden; e.currentTarget.setAttribute("aria-expanded", String(!l.hidden)); e.currentTarget.textContent = l.hidden ? "Taş ekle" : "Kapat"; });
$("[data-add-list]").addEventListener("click", (e) => {
  const slug = e.target.closest("[data-mix-add]")?.dataset.mixAdd; if (!slug) return; push();
  const avg = mix.reduce((a, p) => a + p.share, 0) / (mix.length || 1) || 1; mix = [...mix, { stone: slug, share: avg, rep: 1 }]; auto({ fresh: false, rethread: false });
});
$("[data-reset]").addEventListener("click", () => { push(); if (!mix.length) mix = suggested(); auto({ fresh: false, rethread: false }); });

/* Listede sürükleyerek sıralama: fare, kalem ve dokunma */
(() => {
  const ol = $("[data-strip]"); let d = null, dragged = false;
  const slot = (x, y) => { let best = 0, min = Infinity; d.boxes.forEach((r, i) => { const q = (r.x - x) ** 2 + (r.y - y) ** 2; if (q < min) { min = q; best = i; } }); return best; };
  ol.addEventListener("pointerdown", (e) => { const li = e.target.closest("li"); dragged = false; if (!li || e.button) return; const items = [...ol.children]; d = { li, items, from: items.indexOf(li), to: items.indexOf(li), x: e.clientX, y: e.clientY, sy: scrollY, pid: e.pointerId, on: false, boxes: items.map((n) => { const r = n.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }) }; });
  addEventListener("pointermove", (e) => {
    if (!d || e.pointerId !== d.pid) return; const dx = e.clientX - d.x, dy = e.clientY - d.y + scrollY - d.sy;
    if (!d.on) { if (Math.hypot(dx, dy) < 6) return; d.on = true; d.li.classList.add("sorting"); }
    e.preventDefault(); d.li.style.transform = `translate(${dx}px, ${dy}px)`; d.to = slot(e.clientX, e.clientY + scrollY - d.sy);
    d.items.forEach((n, i) => { if (n === d.li) return; const j = i > d.from && i <= d.to ? i - 1 : i < d.from && i >= d.to ? i + 1 : i; n.style.transition = "transform .18s"; n.style.transform = j === i ? "" : `translate(${d.boxes[j].x - d.boxes[i].x}px, ${d.boxes[j].y - d.boxes[i].y}px)`; });
  });
  const end = (e) => { if (!d || e.pointerId !== d.pid) return; const s = d; d = null; if (!s.on) return; dragged = true; setTimeout(() => { dragged = false; }); if (e.type === "pointerup" && s.to !== s.from) { push(); const a = [...beads]; a.splice(s.to, 0, ...a.splice(s.from, 1)); beads = a; edited = true; apply(); } else strip(); };
  addEventListener("pointerup", end); addEventListener("pointercancel", end);
  ol.addEventListener("click", (e) => { if (dragged) { e.stopImmediatePropagation(); e.preventDefault(); } }, true);
  // Klavye: seçili boncuk ok tuşlarıyla taşınır
  ol.addEventListener("keydown", (e) => { const k = { ArrowLeft: -1, ArrowRight: 1 }[e.key], id = +e.target.dataset.id; if (!k || !id) return; e.preventDefault(); const i = beads.findIndex((b) => b.id === id); push(); move(i, (i + k + beads.length) % beads.length); $(`[data-strip] [data-id="${id}"]`)?.focus(); });
})();
$("[data-dock-tools]").addEventListener("click", (e) => {
  const b = e.target.closest("button"), i = beads.findIndex((x) => x.id === selected); if (!b || i < 0) return;
  if ("unselect" in b.dataset) { selected = null; stage?.select(null, true); dock(); strip(); return; }
  push();
  if ("remove" in b.dataset) { beads = beads.filter((_, k) => k !== i); set("mod", "kendim"); }
  else return move(i, (i + +b.dataset.move + beads.length) % beads.length);
  apply();
});
$("[data-fill]").addEventListener("click", () => {
  if (beads.length >= size.n) return; push();
  const base = beads.length ? beads.map((b) => b.stone) : suggested().map((p) => p.stone); beads = [...beads];
  while (beads.length < size.n) beads.push(make(base[beads.length % base.length])); apply();
});
$("[data-empty]").addEventListener("click", () => { push(); beads = []; apply({ rethread: true }); });
$("[data-undo]").addEventListener("click", () => { const h = history.pop(); if (!h) return; ["mod", "dizilim", "burc", "niyet"].forEach((n) => set(n, h[n])); mix = h.mix; edited = h.edited; beads = h.beads.slice(0, size.n); if (beads.length < size.n) { if (own()) apply(); else auto({ fresh: false, rethread: false }); } else apply(); });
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

$("[data-cart]").addEventListener("click", () => {
  const kod = encode(), t = shop && tasarimCoz(kod, shop), f = t && bileklikFiyati(t, shop); let img = "/assets/img/brand/emblem.webp", h = 0;
  if (stage) { stage.finish(); img = stage.snapshot(220, 220).toDataURL("image/jpeg", .82); }
  for (const c of kod) h = (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0;
  document.dispatchEvent(new CustomEvent("ts:add-item", { detail: { slug: `bileklik-${h.toString(36)}`, name: `Tasarımım, ${val("mm")} mm bileklik`, price: f?.kurus ? f.kurus / 100 : null, img, tasarim: kod } }));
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
// Katalog geç gelirse açılış beklemez; gelince satışta olmayan çap ve taşlar elenir
window.TSShop?.then((K) => {
  if (!K) return; shop = K;
  if (K.acik) {
    $$('[name="mm"]', form).forEach((r) => { r.disabled = !Object.values(K.boncuk).some((b) => b[r.value]); });
    const mm = $('[name="mm"]:checked', form), ok = $$('[name="mm"]', form).filter((r) => !r.disabled);
    if (mm.disabled && ok.length) { ok.sort((a, b) => Math.abs(a.value - mm.value) - Math.abs(b.value - mm.value))[0].checked = true; if (own()) resizeBeads(); else auto(); }
    else if (!own() && !edited && mix.some((p) => !onSale(p.stone))) auto();
    ["bakir", "altin", "gumus"].forEach((m) => { $(`[name="metal"][value="${m}"]`, form).disabled = !K.ayar.metal[m]; });
    if ($('[name="metal"]:checked', form).disabled) { const m = $('[name="metal"]:not(:disabled)', form); if (m) m.checked = true; else $$('[name="ara"]', form).forEach((r) => { r.disabled = r.value !== "0"; }); }
  }
  ui();
});
