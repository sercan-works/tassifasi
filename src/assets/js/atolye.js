// Bileklik Atölyesi: yuvalı halka. Taşa dokun → sıradaki boş yuvaya oturur; yuvaya dokun → taş oraya gelir.
import { BraceletStage } from "./3d/bracelet.js";
import { ThumbMaker } from "./3d/stones.js";
import { beadCount, fitOf, fitSlots, beadWeight, arrange, julian, sunLongitude, signOf } from "./calc.js";
import { BICIM, olculer } from "./bicim.js";
import { tasarimCoz, bileklikFiyati, boncukFiyati, kesimFarki, kesimCoz, eksikAdi, tl } from "./fiyat.js";

const { stones, calc, signs } = JSON.parse(document.getElementById("ts-3d").textContent), INFO = JSON.parse(document.getElementById("ts-info").textContent), CAKRA = JSON.parse(document.getElementById("ts-cakra").textContent);
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = $("[data-studio]"), form = $("[data-form]");
const byCode = Object.fromEntries(Object.values(stones).map((s) => [s.code, s.slug]));
const nf = (x, d = 1) => x.toLocaleString("tr-TR", { minimumFractionDigits: 0, maximumFractionDigits: d });
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

/* slots: her yuvada { id, stone, shape } ya da null. cursor: elle seçilen boş yuva (-1: ilk boş yuva). selected: seçili taşın id'si.
   brush: paletten son seçilen taş. yuva: boş yuvaların kesimi; yeni taş bu kesimle gelir. Kesim seçici (name="kesim")
   bir taş seçiliyken o taşın, değilken yuvaların kesimini gösterir. */
let uid = 0, slots = [], size = null, cursor = -1, selected = null, brush = null, eraser = false, history = [], seed = 1, custom = null, shop = null, yuva = "yuvarlak", renk = "";
const val = (n) => form.elements[n].value;
const set = (n, v) => { const f = form.elements[n]; if (f instanceof RadioNodeList) { const r = [...f].find((e) => e.value === String(v)); if (r) r.checked = true; } else f.value = v; };
const make = (stone, shape = yuva) => ({ id: ++uid, stone, shape });
const measures = () => ({ wrist: val("bilek") * 10, mm: +val("mm"), fit: val("durus"), spacers: +val("ara") });
const uniform = (shape = yuva) => beadCount({ ...measures(), sekil: shape }).n; // bütün bileklik bu kesimdeyken kaç taş gerekir
const filled = () => slots.filter(Boolean), full = () => slots.every(Boolean);
const cutOnSale = (shape) => !shop?.acik || kesimFarki(shape, shop) != null;
const priceOf = (slug, shape = val("kesim")) => shop && boncukFiyati(slug, shape, val("mm"), shop);
const onSale = (slug, shape = val("kesim")) => !shop?.acik || !!priceOf(slug, shape); // satış açıkken bu çapta ve kesimde fiyatı girilmemiş taş eklenemez
const next = () => (cursor >= 0 && !slots[cursor] ? cursor : slots.indexOf(null));
/** Boş yuva sayısını kalan boşluğa uydurur. yer: hiç boş yuva yoksa yenisi hangi taştan sonra açılsın. */
const refit = (yer) => { slots = fitSlots(slots, { ...measures(), bos: yuva, yer }); };
/** Boş yuva kalmadığı hâlde ölçü taşıyorsa sondan taş çıkarır; keep bu taşlara dokunmaz. */
function trim(keep = () => false) { while (slots.length > 6 && full()) { const f = fitOf(slots.map((b) => b.shape), measures()); if (f.tamam || f.fark < 0) return; const i = slots.findLastIndex((b) => !keep(b)); if (i < 0) return; slots = slots.filter((_, k) => k !== i); } }

/* ── Sahne (WebGL yoksa liste yine çalışır) ── */
let stage = null;
try {
  stage = new BraceletStage({
    canvas: $("[data-canvas]"), stones, reduced, slots: true, autorotate: false,
    onSelect: (id) => { if (eraser && id != null) { stage.select(null, true); return erase(slots.findIndex((b) => b?.id === id)); } selected = id; if (id != null) cursor = -1; ui(); },
    onSlot: tapSlot,
    onReorderStart: () => { push(); selected = null; stage.select(null, true); },
    onReorder: (id, to) => move(slots.findIndex((b) => b?.id === id), to),
    onReorderEnd: () => ui(),
    onBusy: (b) => { $("[data-skip]").hidden = !b; $("[data-center]").classList.toggle("is-off", b); },
  });
  window.__stage = stage;
} catch (e) { console.warn(e); $("[data-nogl]").hidden = false; $("[data-strip-box]").open = true; }

/* ── Değişiklikler ── */
function apply({ rethread = false } = {}) {
  const kesimler = slots.map((b) => b?.shape || yuva); size = fitOf(kesimler, measures());
  stage?.configure({ kesimler, mm: +val("mm"), spacers: +val("ara"), metal: val("metal"), bos: yuva });
  if (!slots.some((b) => b?.id === selected)) selected = null;
  if (cursor >= slots.length || slots[cursor]) cursor = -1;
  stage?.setBeads(slots, { rethread }); ui(); save();
}
const olcuKey = () => JSON.stringify(measures());
function push() { history.push({ slots: [...slots], yuva, olcu: olcuKey() }); if (history.length > 60) history.shift(); }
function undo() { const h = history.pop(); if (!h) return; slots = h.slots; yuva = h.yuva; selected = null; cursor = -1; if (h.olcu !== olcuKey()) resize(); else apply(); }
function put(i, stone, shape = yuva) { if (i < 0) return; push(); const eski = slots[i]; slots = [...slots]; slots[i] = eski ? { ...eski, stone, shape } : make(stone, shape); cursor = -1; if (eski?.shape !== shape) refit(i); apply(); }
function erase(i) { if (i < 0 || !slots[i]) return; push(); slots = [...slots]; slots[i] = null; refit(i); apply(); }
function move(from, to) {
  if (from < 0 || to === from) return; const a = [...slots];
  if (Math.abs(from - to) === a.length - 1) [a[from], a[to]] = [a[to], a[from]]; // halkada uçlar komşudur
  else a.splice(to, 0, ...a.splice(from, 1));
  slots = a; apply();
}
function tapSlot(i) {
  if (eraser) return; selected = null; stage?.select(null, true);
  if (brush && onSale(brush, yuva)) put(i, brush); else { cursor = cursor === i ? -1 : i; ui(); }
}
function pick(slug) {
  if (!onSale(slug)) return; brush = slug; if (eraser) eraser = false;
  const i = slots.findIndex((b) => b?.id === selected);
  if (i >= 0) put(i, slug, val("kesim")); else if (next() >= 0) put(next(), slug); else ui();
}
/** Kesim seçildi: seçili taş varsa onun, yoksa bundan sonra konacak taşların kesimi değişir. */
function cut(shape) {
  if (!cutOnSale(shape)) return; const i = slots.findIndex((b) => b?.id === selected);
  if (i >= 0) { if (slots[i].shape !== shape) put(i, slots[i].stone, shape); return; }
  yuva = shape; cursor = -1; refit(); apply();
}
/** Bütün taşları seçili kesime çevirir; dolu bileklik aynı sırayla yeni ölçüsünü alır. */
function cutAll() {
  const shape = val("kesim"), was = full(), base = filled(); if (!base.length) return; push(); selected = null; stage?.select(null, true); yuva = shape;
  if (was) slots = Array.from({ length: uniform() }, (_, i) => (base[i] ? { ...base[i], shape } : make(base[i % base.length].stone)));
  else { slots = slots.map((b) => b && { ...b, shape }); refit(); trim(); }
  apply();
}
/** Baştan kesintisiz konan taşların en kısa örüntüsünü boş yuvalarda sürdürür; araya elle konan taşa dokunmaz. */
function fillRest() {
  const gap = slots.indexOf(null), lead = slots.slice(0, Math.max(gap, 0)), base = lead.length ? lead : filled(); if (!base.length && brush) base.push({ stone: brush, shape: yuva });
  if (!base.length || gap < 0) return; push(); const same = (a, b) => a.stone === b.stone && a.shape === b.shape, old = new Set(filled());
  let p = base.length; for (let q = 1; q < base.length; q++) if (base.every((s, i) => same(s, base[i % q]))) { p = q; break; }
  for (let i; (i = slots.indexOf(null)) >= 0;) { const { stone, shape } = base[i % p]; slots = [...slots]; slots[i] = make(stone, shape); refit(i); }
  trim((b) => old.has(b)); cursor = -1; apply();
}
/** Ölçü değişince dizi korunur: dolu bileklik aynı örüntüyle uzar, boş yuvalar önce eksilir. */
function resize() {
  if (slots.length && full()) { const base = slots, at = (i) => base[i % base.length]; slots = Array.from({ length: beadCount({ ...measures(), sekil: (i) => at(i).shape }).n }, (_, i) => base[i] || make(at(i).stone, at(i).shape)); }
  else { refit(); trim(); }
  cursor = -1; apply();
}

/* ── Öneri: burç, niyet, taş haritası ── */
function advised() {
  const m = val("mod"); if (m === "hepsi") return null;
  if (m === "tarif") return custom;
  if (m === "cakra") return chakraMix(val("cakra") === "yedi" ? null : val("cakra") === "test" ? tested : [val("cakra")]);
  return (m === "niyet" ? calc.intentions[val("niyet")] : calc.zodiac[val("burc")].stones).map((stone, i) => ({ stone, share: i ? 1 : 2 }));
}
/** keys: çakralar (null: yedisi birden, kökten taca birer taş). only: dizilecek taşlar; ötekiler yalnızca önerilir. */
let tested = [];
function chakraMix(keys) {
  if (!keys) { const used = new Set(); return Object.values(CAKRA).map((c) => { const s = c.stones.find((x) => onSale(x) && !used.has(x)) || c.stones[0]; used.add(s); return { stone: s, share: 1 }; }).filter((p, i, a) => a.findIndex((x) => x.stone === p.stone) === i); }
  const out = [], take = keys.length > 1 ? 1 : 2;
  for (const k of keys) { let n = 0; for (const s of CAKRA[k].stones) { const only = onSale(s) && n < take; if (only) n++; const old = out.find((p) => p.stone === s); if (old) old.extra &&= !only; else out.push({ stone: s, share: 1, extra: !only }); } }
  return out;
}
function autoFill(keepHistory = true) {
  const list = advised()?.filter((p) => onSale(p.stone, yuva) && !p.extra); if (!list?.length) return; if (keepHistory) push();
  const min = Math.min(...list.map((p) => p.share)), parts = list.map((p) => ({ ...p, rep: Math.min(3, Math.max(1, Math.round(p.share / min))) }));
  if (val("dizilim") === "serpme") seed++;
  slots = arrange(parts, uniform(), val("dizilim"), seed).map((stone) => make(stone)); selected = null; cursor = -1; eraser = false; apply({ rethread: true });
}

/* ── Arayüz ── */
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids.filter(Boolean)); return e; };
/* Taş görselleri gerçek 3B boncuktan, gerektikçe çizilir; gelene dek renkli CSS boncuk görünür. */
let maker = null; const queue = new Map();
function paint(e, slug, shape = "yuvarlak") {
  const p = stones[slug].palette; e.style.cssText = `--b:${p.base};--d:${p.dark};--l:${p.light}`; const ok = maker?.has(slug, shape);
  if (ok) e.style.backgroundImage = `url(${maker.get(stones[slug], shape)})`; e.classList.toggle("has-img", !!ok); queue.delete(e); if (!ok && stage) { if (!queue.size) requestAnimationFrame(draw); queue.set(e, [slug, shape]); }
}
function draw() {
  if (!maker) { if (!queue.size) return; maker = new ThumbMaker(); }
  const t = performance.now(); for (const [e, [slug, shape]] of queue) { queue.delete(e); if (e.isConnected) { maker.get(stones[slug], shape); paint(e, slug, shape); } if (performance.now() - t > 9) break; }
  if (queue.size) requestAnimationFrame(draw);
}
const bead = (slug, shape) => { const i = el("i", { className: "bead" }); paint(i, slug, shape); return i; };
/** Aynı taş ve kesimden kaçar tane var → [{ stone, shape, n }] */
const counts = () => { const c = new Map(); filled().forEach(({ stone, shape }) => { const k = `${stone}|${shape}`; if (!c.has(k)) c.set(k, { stone, shape, n: 0 }); c.get(k).n++; }); return [...c.values()]; };
const cutName = (shape) => BICIM[shape].ad.toLocaleLowerCase("tr"), fullName = (b) => (b.shape === "yuvarlak" ? stones[b.stone].name : `${stones[b.stone].name}, ${cutName(b.shape)}`);

function ui() {
  const n = slots.length, have = filled().length, left = n - have, i = slots.findIndex((b) => b?.id === selected), mm = +val("mm"), wrist = `${nf(+val("bilek"))} cm`;
  set("kesim", i >= 0 ? slots[i].shape : yuva);
  stage?.mark(eraser || selected != null ? -1 : next());
  root.dataset.step = !have ? 1 : left ? 2 : 3;
  $$(".stepper [data-step]").forEach((s) => s.toggleAttribute("aria-current", s.dataset.step === root.dataset.step));
  $("[data-metal]").hidden = val("ara") === "0";
  $("[data-wrist-out]").textContent = $("[data-t-wrist]").textContent = wrist; $("[data-t-mm]").textContent = `${mm} mm`; $("[data-t-n]").textContent = n;
  $("[data-stats]").replaceChildren(el("strong", { textContent: have }), ` / ${n}`, el("span", { textContent: " taş" }));
  $("[data-undo]").disabled = !history.length; $("[data-fill]").disabled = !left || !(have || brush); $("[data-empty]").disabled = $("[data-eraser]").disabled = !have; if (!have) eraser = false;
  $("[data-eraser]").setAttribute("aria-pressed", String(eraser)); root.classList.toggle("is-erasing", eraser);
  $("[data-bead-tools]").hidden = i < 0;
  $("[data-hint]").textContent = i >= 0 ? `${i + 1}. taş: ${fullName(slots[i])}. Değiştirmek için başka bir taş ya da kesim seç.`
    : eraser ? "Silgi açık. Çıkarmak istediğin taşlara dokun." : !left && !size.tamam ? `Bileklik ${nf(Math.abs(size.fark) / 10)} cm ${size.fark > 0 ? "bol kaldı. Bir taş çıkar ya da daha kısa bir kesim seç." : "dar kaldı. Bir taş ekle ya da daha uzun bir kesim seç."}`
    : !left ? "Bilekliğin tamam. Yerini değiştirmek için bir taşı sürükle, değiştirmek için dokun."
    : brush && have ? `${stones[brush].name}, ${cutName(yuva)} seçili. Boş bir yuvaya dokunursan oraya gelir; “Boşları doldur” sıranı tekrarlar.` : cursor >= 0 ? "Bu yuvaya koymak için bir taş seç." : "Bir taşa dokun, işaretli yuvaya otursun. Sürükleyip istediğin yuvaya da bırakabilirsin.";
  lines(); strip(); palette(); price(have, left, n); share();
  const soft = [...new Set(filled().map((b) => stones[b.stone]).filter((s) => s.soft).map((s) => s.name))], care = $("[data-care]"), sark = filled().some((b) => BICIM[b.shape].dur === "sark");
  care.textContent = [soft.length ? `${soft.join(", ")} yumuşak ya da suya duyarlıdır: duşta ve denizde çıkar, sert taşlara sürtmesinden kaçın.` : "", sark ? "Sarkan kesimler kola ve kazağa takılabilir; günlük kullanımda aralarına yuvarlak ya da rondel koy." : ""].filter(Boolean).join(" "); care.hidden = !care.textContent;
}
function palette() {
  const m = val("mod"), rec = advised()?.map((p) => p.stone), q = $("[data-search]").value.trim().toLocaleLowerCase("tr"), used = new Set(filled().map((b) => b.stone)); let seen = 0;
  $("[data-advice]").hidden = m === "hepsi"; $$("[data-advice] [data-for]").forEach((e) => { e.hidden = e.dataset.for !== m; });
  $("[data-why]").textContent = m === "burc" ? calc.zodiac[val("burc")].why : m === "tarif" ? "Taş haritandan gelen kişisel tarif." : m === "niyet" ? "Bu niyete gelenekte en çok yakıştırılan taşlar." : m === "cakra" ? "Dengeleme önerileri ve kısa test çakra rehberinde." : "";
  order(rec); const names = { burc: () => `Yeşil taşlar ${signs[val("burc")]} burcuna uygun.`, niyet: () => `Yeşil taşlar “${form.elements.niyet.selectedOptions[0].textContent}” niyetine uygun.`, tarif: () => "Yeşil taşlar haritandan geldi.",
    cakra: () => (val("cakra") === "yedi" ? "Kökten taca, her çakra için bir taş." : val("cakra") === "test" ? `Yeşiller ${tested.map((k) => CAKRA[k].name).join(" ve ")} için.` : `Yeşiller ${CAKRA[val("cakra")].name} için.`) };
  cuts();
  $("[data-label]").hidden = !rec; $("[data-cakra-open]").hidden = m !== "cakra"; if (rec) $("[data-label-text]").textContent = names[m]();
  cards.forEach((li) => {
    const s = li.dataset.stone, k = priceOf(s), ok = onSale(s), b = $("[data-stone-pick]", li), p = $("[data-stone-price]", li);
    li.hidden = !!((q && !stones[s].name.toLocaleLowerCase("tr").includes(q)) || (renk && li.dataset.renk !== renk)); const t = $("[data-thumb]", li); if (!li.hidden && t.dataset.kesim !== val("kesim")) { t.dataset.kesim = val("kesim"); paint(t, s, val("kesim")); } if (!li.hidden) seen++;
    b.disabled = !ok; b.setAttribute("aria-pressed", String(brush === s)); li.classList.toggle("is-used", used.has(s));
    p.hidden = !k && ok; p.textContent = k ? tl(k) : ok ? "" : cutOnSale(val("kesim")) ? `${val("mm")} mm yok` : "bu kesim yok";
  });
  $("[data-none]").hidden = seen > 0;
}
/** Kesim seçici: görseller elindeki taşla çizilir. */
function cuts() {
  const k = val("kesim"), stone = slots.find((b) => b?.id === selected)?.stone || brush || "ametist";
  $("[data-cut-name]").textContent = BICIM[k].ad; $("[data-cut-size]").textContent = olculer(k, +val("mm"));
  const all = $("[data-cut-all]"); all.hidden = !filled().some((b) => b.shape !== k);
  $$("[data-cut-thumb]").forEach((e) => { const key = `${stone}|${e.dataset.cutThumb}`; if (e.dataset.key !== key) { e.dataset.key = key; paint(e, stone, e.dataset.cutThumb); } });
}
const cutBox = $("[data-cuts]");
function openCuts(on) { root.classList.toggle("is-cuts", on); const b = $("[data-cuts-toggle]"); b.setAttribute("aria-expanded", String(on)); b.textContent = on ? "Taşlara dön" : `${Object.keys(BICIM).length} kesim`; if (on) $("[data-cut-list]").scrollTo(0, 0); else { showCut(); if (cutBox.getBoundingClientRect().top < 0) $(".stones").scrollIntoView({ block: "start" }); } }
function showCut() { const l = $('[name="kesim"]:checked', form).closest("label"), ul = $("[data-cut-list]"); if (!root.classList.contains("is-cuts")) ul.scrollTo({ left: l.offsetLeft - ul.clientWidth / 2 + l.offsetWidth / 2, behavior: reduced ? "auto" : "smooth" }); }
function lines() {
  const out = counts().map(({ stone, shape, n }) => {
    const k = priceOf(stone, shape), x = el("button", { type: "button", textContent: "Çıkar" }); x.dataset.out = `${stone}|${shape}`; x.setAttribute("aria-label", `${fullName({ stone, shape })} taşlarının hepsini çıkar`);
    return el("li", {}, bead(stone, shape), el("span", {}, stones[stone].name, el("small", { textContent: shape === "yuvarlak" ? ` ×${n}` : ` ${cutName(shape)}\u00a0×${n}` })), k ? el("b", { textContent: tl(Math.round(k * n)) }) : null, x);
  });
  const a = shop?.ayar, extra = (t, k) => out.push(el("li", { className: "is-extra" }, el("span", { textContent: t }), el("b", { textContent: tl(k) })));
  if (out.length && a) { const ara = +val("ara"); if (ara && a.metal[val("metal")]) extra(`Ara boncuk ×${ara}`, ara * a.metal[val("metal")]); if (a.iscilik && Object.keys(shop.boncuk).length) extra("İşçilik", a.iscilik); }
  $("[data-lines]").replaceChildren(...out); $("[data-lines-empty]").hidden = !!out.length;
}
/** Önerilen taşlar başta, ötekiler altında; öneri kapalıyken özgün sıra. */
const cards = $$("[data-stone]"); let orderKey = "";
function order(rec) {
  const key = rec ? rec.join() : ""; if (key === orderKey) return; orderKey = key;
  const ul = $("[data-palette]"), at = (li) => rec.indexOf(li.dataset.stone);
  if (rec) ul.append(...cards.filter((li) => at(li) >= 0).sort((x, y) => at(x) - at(y)), ...cards.filter((li) => at(li) < 0)); else ul.append(...cards);
  cards.forEach((li) => li.classList.toggle("is-rec", !!rec && at(li) >= 0)); ul.scrollTo(0, 0);
}
/** Eksik bileklikte o ana kadarki tutar; hiç fiyat yoksa null. */
function total() {
  if (!shop || !filled().length) return null;
  return bileklikFiyati({ mm: +val("mm"), ara: +val("ara"), metal: val("metal"), taslar: filled().map((b) => b.stone), kesimler: filled().map((b) => b.shape) }, shop);
}
function price(have, left, n) {
  const f = total(), k = f?.kurus, g = filled().reduce((a, b) => a + beadWeight(+val("mm"), stones[b.stone].density, b.shape), 0), missing = f && shop.acik ? f.eksik.map((e) => eksikAdi(e, (s) => stones[s]?.name)) : [], off = !left && !size.tamam;
  const text = k ? tl(k) : have ? "Fiyat sorunuz" : shop?.acik ? tl(0) : "—";
  $("[data-price]").textContent = $("[data-bar-price]").textContent = text; $("[data-bar-label]").textContent = left ? `${left} boş yuva` : "Toplam";
  $("[data-bar-size]").textContent = `${nf(+val("bilek"))} cm · ${val("mm")} mm`;
  $("[data-center-label]").textContent = k ? "Toplam" : "Bilekliğin"; $("[data-center-value]").textContent = k ? tl(k) : left ? `${have} / ${n}` : "Tamam";
  $("[data-center-note]").textContent = left ? `${left} boş yuva` : `iç çevre ${nf(size.inner / 10)} cm, yaklaşık ${nf(g, 0)} g`;
  $("[data-price-note]").textContent = left ? `${left} boş yuva kaldı.` : off ? "Ölçü tutmuyor, önce taş sayısını düzelt." : missing.length ? `Bu ölçüde satışta değil: ${missing.join(", ")}.` : k ? "Sana özel, seçtiğin sırayla dizilir." : "Listeye ekle, WhatsApp'tan fiyatını söyleyelim.";
  $$("[data-cart]").forEach((b) => { b.disabled = !!left || off || !!missing.length; });
}
function strip() {
  $("[data-strip]").replaceChildren(...slots.map((b, i) => {
    const bt = el("button", { type: "button", className: b ? "bead" : "bead bead--empty" }), t = `${i + 1}. ${b ? fullName(b) : "boş yuva"}`; if (b) { paint(bt, b.stone, b.shape); bt.dataset.id = b.id; }
    bt.dataset.slot = i; bt.title = t; bt.setAttribute("aria-label", t); bt.setAttribute("aria-pressed", String(b ? b.id === selected : !eraser && selected == null && i === next())); return el("li", {}, bt);
  }));
}

/* ── Adres: tasarım bağlantıda taşınır; boş yuva ".." ── */
const cutCode = () => { const k = slots.map((b) => BICIM[b?.shape || yuva].kod).join(""); return /^(.)\1*$/.test(k) ? k[0] : k; };
const encode = () => new URLSearchParams({ mm: val("mm"), b: val("bilek"), u: val("durus"), a: val("ara"), m: val("metal"), s: cutCode(), d: slots.map((b) => (b ? stones[b.stone].code : "..")).join("") }).toString();
let saveT; function save() { clearTimeout(saveT); saveT = setTimeout(() => window.history.replaceState(null, "", `${location.pathname}${filled().length ? `#${encode()}` : ""}`), 300); }
function share() {
  const label = (n) => $(`[name="${n}"]:checked + span`, form).textContent, list = counts().sort((a, b) => b.n - a.n).map((c) => `• ${c.n} adet ${fullName(c)}`).join("\n");
  const text = `Merhaba ${window.TS.name}, atölyede bir bileklik tasarladım:\n${list}\nTaş: ${val("mm")} mm\nBilek: ${nf(+val("bilek"))} cm (${label("durus")})${val("ara") !== "0" ? `\nAra boncuk: ${val("ara")} adet ${label("metal")}` : ""}\nTasarım: ${location.origin}${location.pathname}#${encode()}`;
  $("[data-wa]").href = `https://wa.me/${window.TS.wa}?text=${encodeURIComponent(filled().length ? text : `Merhaba ${window.TS.name}, bileklik tasarımı hakkında bilgi almak istiyorum.`)}`;
}

/* ── Olaylar ── */
form.addEventListener("change", (e) => {
  const n = e.target.name; if (!n) return;
  if (["bilek", "mm", "durus", "ara"].includes(n)) resize(); else if (n === "kesim") { cut(e.target.value); showCut(); } else if (n === "metal") apply(); else ui();
});
form.elements.bilek.addEventListener("input", () => { $("[data-wrist-out]").textContent = `${nf(+val("bilek"))} cm`; });
$$("[data-wrist]").forEach((b) => b.addEventListener("click", () => { form.elements.bilek.value = +val("bilek") + +b.dataset.wrist; resize(); }));
$("[data-search]").addEventListener("input", palette);
$("[data-auto]").addEventListener("click", () => { autoFill(); showStage(); });
$("[data-undo]").addEventListener("click", undo);
$("[data-cut-all]").addEventListener("click", cutAll);
$("[data-cuts-toggle]").addEventListener("click", () => openCuts(!root.classList.contains("is-cuts")));
cutBox.addEventListener("click", (e) => { if (e.target.name === "kesim" && e.detail > 0) openCuts(false); }); // klavyeyle gezinirken liste açık kalır
$("[data-tones]").addEventListener("click", (e) => { const b = e.target.closest("[data-tone]"); if (!b) return; renk = renk === b.dataset.tone ? "" : b.dataset.tone; $$("[data-tone]").forEach((x) => x.setAttribute("aria-pressed", String(x.dataset.tone === renk))); palette(); $("[data-palette]").scrollTo(0, 0); });
$("[data-fill]").addEventListener("click", fillRest);
$("[data-eraser]").addEventListener("click", () => { eraser = !eraser; selected = null; cursor = -1; stage?.select(null, true); ui(); });
$("[data-empty]").addEventListener("click", () => { push(); slots = Array(uniform()).fill(null); brush = null; apply(); });
$("[data-lines]").addEventListener("click", (e) => { const s = e.target.dataset.out; if (!s) return; push(); slots = slots.map((b) => (b && `${b.stone}|${b.shape}` === s ? null : b)); refit(); apply(); });
$("[data-bead-tools]").addEventListener("click", (e) => {
  const b = e.target.closest("button"), i = slots.findIndex((x) => x?.id === selected); if (!b || i < 0) return;
  if ("unselect" in b.dataset) { selected = null; stage?.select(null, true); return ui(); }
  if ("remove" in b.dataset) return erase(i);
  push(); move(i, (i + +b.dataset.move + slots.length) % slots.length);
});
$("[data-strip]").addEventListener("click", (e) => {
  const i = +e.target.dataset.slot, b = slots[i]; if (Number.isNaN(i)) return;
  if (!b) tapSlot(i); else if (eraser) erase(i); else { selected = selected === b.id ? null : b.id; cursor = -1; stage?.select(selected, true); ui(); }
  $(`[data-strip] [data-slot="${i}"]`)?.focus();
});
function showStage() { if (innerWidth < 1180) $(".board").scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" }); }

/* Paletten bilekliğe sürükleme. Parmakla: liste kendi yönünde kayar, öbür yöne çekince taş kalkar. */
(() => {
  const ul = $("[data-palette]"), area = $("[data-stage]"); let d = null, dragged = false;
  const at = (e) => { const r = area.getBoundingClientRect(); return e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom; };
  ul.addEventListener("pointerdown", (e) => { const b = e.target.closest("[data-stone-pick]"); dragged = false; if (b && !b.disabled && !e.button) d = { slug: b.dataset.stonePick, x: e.clientX, y: e.clientY, pid: e.pointerId, ghost: null }; });
  addEventListener("pointermove", (e) => {
    if (!d || e.pointerId !== d.pid) return;
    if (!d.ghost) { if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 8) return; d.ghost = bead(d.slug, val("kesim")); d.ghost.classList.add("dragging"); document.body.append(d.ghost); root.classList.add("is-dragging"); getSelection()?.removeAllRanges(); }
    d.ghost.style.left = `${e.clientX}px`; d.ghost.style.top = `${e.clientY}px`; if (stage) stage.hover = at(e) ? stage.slotAt(e.clientX, e.clientY) : -1;
  });
  const end = (e) => {
    if (!d || e.pointerId !== d.pid) return; const s = d; d = null; if (stage) stage.hover = -1; if (!s.ghost) return; s.ghost.remove(); root.classList.remove("is-dragging"); if (e.type !== "pointerup") return;
    dragged = true; setTimeout(() => { dragged = false; });
    if (at(e)) { brush = s.slug; eraser = false; selected = null; stage?.select(null, true); const i = stage ? stage.slotAt(e.clientX, e.clientY) : -1; put(i >= 0 ? i : next(), s.slug); }
  };
  addEventListener("pointerup", end); addEventListener("pointercancel", end); ul.addEventListener("dragstart", (e) => e.preventDefault());
  ul.addEventListener("click", (e) => {
    if (dragged) return; const p = e.target.closest("[data-stone-pick]"), i = e.target.closest("[data-info]");
    if (p) pick(p.dataset.stonePick); else if (i) info(i.dataset.info);
  });
})();
/* ── Çakra rehberi ── */
const guideBox = $("[data-cakra]");
function guideTab(k) {
  $$("[data-cakra-tab]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.cakraTab === k))); $$("[data-cakra-page]").forEach((p) => { p.hidden = p.dataset.cakraPage !== k; });
  $(`[data-cakra-tab="${k}"]`).scrollIntoView({ block: "nearest", inline: "center" }); $(".guide__body").scrollTop = 0;
  const box = $(`[data-cakra-stones="${k}"]`); box?.replaceChildren(...CAKRA[k].stones.map((s) => { const b = el("button", { type: "button", disabled: !onSale(s, yuva), title: onSale(s, yuva) ? "" : "Bu boyda yok" }, bead(s), stones[s].name); b.dataset.cakraAdd = s; b.setAttribute("aria-label", `${stones[s].name} ekle`); return b; }));
}
function makeFor(k) { guideBox.close(); set("mod", "cakra"); set("cakra", k); autoFill(); showStage(); }
function testResult() {
  const v = Object.keys(CAKRA).map((k) => [k, +(form2.elements[`t-${k}`].value || 0)]), left = v.filter((x) => !x[1]).length, out = $("[data-cakra-result]");
  if (left) { out.replaceChildren(el("p", { textContent: left === 7 ? "Yedi cümleyi de işaretle, önerini görelim." : `${left} cümle kaldı.` })); return; }
  tested = v.filter((x) => x[1] <= 3).sort((a, b) => a[1] - b[1]).slice(0, 2).map((x) => x[0]); const sel = form.elements.cakra; let o = $('[value="test"]', sel);
  if (!tested.length) { o?.remove(); const b = el("button", { type: "button", className: "btn btn--block", textContent: "7 çakra bilekliği diz" }); b.dataset.cakraMake = "yedi"; out.replaceChildren(el("p", { textContent: "Yanıtların dengeli görünüyor. Bu dengeyi korumak için yedi çakranın taşlarını bir arada kullanabilirsin." }), b); return ui(); }
  if (!o) { o = el("option", { value: "test", textContent: "Test sonucum" }); sel.prepend(o); }
  const links = tested.map((k) => { const b = el("button", { type: "button", className: "btn btn--ghost", textContent: `${CAKRA[k].name} önerileri` }); b.dataset.cakraTab = k; return b; }), go = el("button", { type: "button", className: "btn btn--block", textContent: "Bana göre bileklik diz" }); go.dataset.cakraMake = "test";
  out.replaceChildren(el("p", {}, "Desteklemeyi deneyebileceğin: ", el("strong", { textContent: tested.map((k) => CAKRA[k].name).join(" ve ") })), el("div", { className: "guide__links" }, ...links), go); ui();
}
const form2 = $("[data-cakra-test]"); form2.addEventListener("change", testResult);
$("[data-cakra-open]").addEventListener("click", () => { guideBox.showModal(); guideTab(CAKRA[val("cakra")] ? val("cakra") : "test"); });
$("[data-cakra-close]").addEventListener("click", () => guideBox.close());
guideBox.addEventListener("click", (e) => {
  if (e.target === guideBox) return guideBox.close(); const d = e.target.closest("button")?.dataset; if (!d) return;
  if (d.cakraTab) guideTab(d.cakraTab); else if (d.cakraMake) makeFor(d.cakraMake); else if (d.cakraAdd) { guideBox.close(); pick(d.cakraAdd); }
});

const box = $("[data-info-box]");
function info(slug) {
  const i = $("[data-info-bead]"); paint(i, slug, val("kesim")); $("[data-info-name]").textContent = stones[slug].name; $("[data-info-text]").textContent = INFO[slug].text; $("[data-info-care]").textContent = INFO[slug].care;
  const b = $("[data-info-pick]"); b.dataset.infoPick = slug; b.disabled = !onSale(slug); b.textContent = onSale(slug) ? "Bu taşı ekle" : "Bu boyda yok"; box.showModal();
}
$("[data-info-close]").addEventListener("click", () => box.close());
box.addEventListener("click", (e) => { if (e.target === box) box.close(); });
$("[data-info-pick]").addEventListener("click", (e) => { box.close(); pick(e.currentTarget.dataset.infoPick); });

$("[data-skip]").addEventListener("click", () => stage.finish());
$("[data-view]").addEventListener("click", (e) => { const b = e.currentTarget, v = b.dataset.view; stage?.view(v); $("[data-center]").classList.toggle("is-tilted", v !== "ust"); b.dataset.view = v === "ust" ? "egik" : "ust"; b.textContent = v === "ust" ? "Eğik bak" : "Üstten bak"; });
$("[data-shot]").addEventListener("click", () => {
  if (!stage) return; stage.finish();
  const c = stage.snapshot(), x = c.getContext("2d"), logo = new Image();
  logo.onload = () => { x.drawImage(logo, 60, 56, 250, 250 * logo.height / logo.width); c.toBlob((b) => { const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = "tasname-bileklik.png"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }); };
  logo.src = "/assets/img/brand/yazi-tasname.webp";
});
$("[data-link]").addEventListener("click", async (e) => {
  const url = `${location.origin}${location.pathname}#${encode()}`, b = e.currentTarget, old = "Bağlantıyı kopyala";
  try { await navigator.clipboard.writeText(url); b.textContent = "Kopyalandı"; } catch { window.prompt("Bağlantı:", url); }
  setTimeout(() => { b.textContent = old; }, 1800);
});

$$("[data-cart]").forEach((btn) => btn.addEventListener("click", () => {
  const kod = encode(), t = shop && tasarimCoz(kod, shop), f = t && bileklikFiyati(t, shop); let img = "/assets/img/brand/emblem.webp", h = 0;
  if (stage) { stage.finish(); img = stage.snapshot(220, 220).toDataURL("image/jpeg", .82); }
  for (const c of kod) h = (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0;
  document.dispatchEvent(new CustomEvent("ts:add-item", { detail: { slug: `bileklik-${h.toString(36)}`, name: `Tasarımım, ${val("mm")} mm bileklik`, price: f?.kurus ? f.kurus / 100 : null, img, tasarim: kod } }));
}));

/* ── Açılış ── */
const q = new URLSearchParams(location.search);
function open() {
  const h = new URLSearchParams(location.hash.slice(1));
  if (h.get("d")) {
    [["mm", "mm"], ["bilek", "b"], ["durus", "u"], ["ara", "a"], ["metal", "m"]].forEach(([n, k]) => h.has(k) && set(n, h.get(k)));
    const codes = h.get("d").match(/../g) || [], shapes = kesimCoz(h, codes.length) || codes.map(() => "yuvarlak"); slots = codes.slice(0, 220).map((c, i) => (byCode[c] ? make(byCode[c], shapes[i] || "yuvarlak") : null));
    yuva = shapes[slots.indexOf(null)] || slots.at(-1)?.shape || "yuvarlak"; refit(); trim(); apply({ rethread: full() }); showCut(); return;
  }
  if (BICIM[q.get("kesim")] && cutOnSale(q.get("kesim"))) yuva = q.get("kesim");
  slots = Array(uniform()).fill(null); set("burc", signOf(sunLongitude(julian(Date.now())))); // varsayılan: içinde bulunduğumuz burç
  if (q.get("tarif")) {
    const list = q.get("tarif").split(",").map((x) => x.split(":")).map(([c, w]) => ({ stone: byCode[c], share: +w })).filter((p) => p.stone && p.share > 0);
    if (list.length) { custom = list; const row = $('[data-seg="mod"] .seg__row'), l = row.firstElementChild.cloneNode(true); l.firstElementChild.value = "tarif"; l.lastElementChild.textContent = "Haritam"; row.append(l); set("mod", "tarif"); set("dizilim", "simetrik"); }
  } else if (signs[q.get("burc")]) { set("mod", "burc"); set("burc", q.get("burc")); }
  else if (calc.intentions[q.get("niyet")]) { set("mod", "niyet"); set("niyet", q.get("niyet")); }
  else if (CAKRA[q.get("cakra")] || q.get("cakra") === "yedi") { set("mod", "cakra"); set("cakra", q.get("cakra")); }
  if (val("mod") === "hepsi") apply(); else autoFill(false);
}
// Fiyatlar kısa sürede gelirse açılış onlarla yapılır; gecikirse beklenmez
let opened = false; const start = () => { if (!opened) { opened = true; open(); } };
setTimeout(start, 700);
Promise.resolve(window.TSShop).then((K) => {
  if (K) {
    shop = K;
    if (K.acik) {
      const mms = $$('[name="mm"]', form); mms.forEach((r) => { r.disabled = !Object.values(K.boncuk).some((b) => b[r.value]); });
      const now = mms.find((r) => r.checked), ok = mms.filter((r) => !r.disabled).sort((a, b) => Math.abs(a.value - now.value) - Math.abs(b.value - now.value)); if (now.disabled && ok.length) ok[0].checked = true;
      $$('[name="kesim"]', form).forEach((r) => { r.disabled = !cutOnSale(r.value); });
      ["bakir", "altin", "gumus"].forEach((m) => { $(`[name="metal"][value="${m}"]`, form).disabled = !K.ayar.metal[m]; });
      if ($('[name="metal"]:checked', form).disabled) { const m = $('[name="metal"]:not(:disabled)', form); if (m) m.checked = true; else $$('[name="ara"]', form).forEach((r) => { r.disabled = r.value !== "0"; }); }
    }
    if (opened) resize();
  }
  start();
}, start);
