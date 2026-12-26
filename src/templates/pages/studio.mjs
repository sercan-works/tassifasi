import { html, raw } from "../../lib/html.mjs";
import { icon } from "../parts.mjs";
import { layout } from "../layout.mjs";
import { readFileSync } from "node:fs";
import { BICIMLER, GRUPLAR } from "../../assets/js/bicim.js";

const CAKRA = JSON.parse(readFileSync(new URL("../../data/cakra.json", import.meta.url), "utf8"));

const seg = (name, legend, options, checked) => html`<fieldset class="seg" data-seg="${name}">
  <legend>${legend}</legend>
  <div class="seg__row">${options.map(([v, label]) => html`<label><input type="radio" name="${name}" value="${v}"${String(v) === String(checked) ? raw(" checked") : ""}><span>${label}</span></label>`)}</div>
</fieldset>`;

const DISCLAIMER = "Eşleşmeler astroloji, numeroloji ve taş geleneğine dayanır; kaynaklar arasında farklılık gösterebilir. Tıbbi tavsiye değildir.";

/* ───────────── Bileklik Atölyesi ───────────── */
const step = (n, title, sub) => html`<li data-step="${n}"><b>${n}</b><span>${title}<small>${sub}</small></span></li>`;

/* Kesim seçici: yatay şerit; "Tüm kesimler" ile gruplu tam liste */
const cutPicker = html`<div class="cuts" data-cuts>
        <div class="cuts__head"><p><strong data-cut-name></strong> <span data-cut-size></span></p>
          <button type="button" class="link-btn" data-cut-all hidden>Hepsine uygula</button><button type="button" class="link-btn" data-cuts-toggle aria-expanded="false">${BICIMLER.length} kesim</button></div>
        <div class="cuts__list" role="radiogroup" aria-label="Taşın kesimi" data-cut-list>${Object.entries(GRUPLAR).map(([g, ad]) => html`<b>${ad}</b>${BICIMLER.filter((b) => b.grup === g).map((b) => html`<label><input type="radio" name="kesim" value="${b.slug}"${b.slug === "yuvarlak" ? raw(" checked") : ""}><span><i class="bead" data-cut-thumb="${b.slug}"></i>${b.ad}</span></label>`)}`)}</div>
      </div>`;
const TONES = [["beyaz", "Beyaz ve krem", "#F3EDE2"], ["siyah", "Siyah ve gri", "#26262B"], ["kahve", "Kahverengi", "#8A5A34"], ["kirmizi", "Kırmızı", "#A62E2A"], ["turuncu", "Turuncu", "#DC7A3E"], ["sari", "Sarı", "#E2B746"], ["yesil", "Yeşil", "#4E9A66"], ["mavi", "Mavi", "#4279B8"], ["mor", "Mor", "#8A62B6"], ["pembe", "Pembe", "#E59AAA"]];

/* Çakra rehberi: kısa test, yedi çakranın anlamı ve dengeleme önerileri */
function guide(ctx) {
  const all = ctx.tax.chakras;
  return html`<dialog class="guide" data-cakra aria-labelledby="rehber-t">
  <div class="guide__head"><h2 id="rehber-t">Çakra rehberi</h2><button type="button" class="icon-btn" data-cakra-close aria-label="Kapat">${icon("close")}</button></div>
  <div class="guide__tabs" role="group" aria-label="Bölümler"><button type="button" data-cakra-tab="test" aria-pressed="true">Kısa test</button>${all.map((c) => html`<button type="button" data-cakra-tab="${c.slug}" aria-pressed="false"><i style="--c:${c.color}"></i>${c.name.replace(" Çakra", "")}</button>`)}</div>
  <div class="guide__body">
    <form data-cakra-page="test" data-cakra-test onsubmit="return false">
      <p>Her cümle sana ne kadar uyuyor? 1 hiç, 5 tamamen. En düşük kalanlar, desteklemeyi deneyebileceğin çakralar.</p>
      ${all.map((c) => html`<fieldset class="ask"><legend><i style="--c:${c.color}"></i>${ctx.calc.chakras[c.slug].q}</legend><div>${[1, 2, 3, 4, 5].map((n) => html`<label><input type="radio" name="t-${c.slug}" value="${n}"><span>${n}</span></label>`)}</div></fieldset>`)}
      <div class="guide__result" data-cakra-result aria-live="polite"><p>Yedi cümleyi de işaretle, önerini görelim.</p></div>
    </form>
    ${all.map((c) => html`<article data-cakra-page="${c.slug}" hidden>
      <h3><i style="--c:${c.color}"></i>${c.name}</h3>
      <p class="guide__meta">${c.sanskrit}. ${c.place}. ${c.theme}.</p>
      <h4>Dengesi bozulunca</h4><p>Gelenekte şöyle anlatılır: ${CAKRA[c.slug].signs}</p>
      <h4>Dengelemek için</h4><ul>${CAKRA[c.slug].tips.map((t) => html`<li>${t}</li>`)}</ul>
      <p class="guide__say">“${CAKRA[c.slug].say}”</p>
      <h4>Eşlik eden taşlar</h4><div class="guide__stones" data-cakra-stones="${c.slug}"></div>
      <button type="button" class="btn btn--lg btn--block" data-cakra-make="${c.slug}">Bu çakra için bileklik diz</button>
    </article>`)}
    <p class="guide__note">Çakra bilgisi geleneksel inanışa dayanır, tıbbi ya da psikolojik tavsiye değildir. Seni zorlayan ve uzun süren bir sıkıntıda bir uzmana danış.</p>
  </div>
</dialog>`;
}

export function studioPage(ctx) {
  const card = (s) => html`<li class="pick" data-stone="${s.slug}" data-renk="${s.renk}">
      <button type="button" class="pick__pick" data-stone-pick="${s.slug}" aria-pressed="false"><span class="bead" data-thumb="${s.slug}" style="--b:${s.palette.base};--d:${s.palette.dark};--l:${s.palette.light}"></span><strong>${s.name}</strong><small data-stone-price hidden></small></button>
      <button type="button" class="pick__info" data-info="${s.slug}" aria-label="${s.name} hakkında bilgi" title="Bilgi">i</button></li>`;
  const content = html`<section class="studio" data-studio>
  <h1 class="sr-only">Bileklik Atölyesi</h1>
  <form class="studio__left" data-form onsubmit="return false">
    <section class="pane measure" id="olcu" aria-labelledby="olcu-t">
      <h2 id="olcu-t" class="sr-only">Ölçülerin</h2>
      <div class="wrist">
        <label for="bilek">Bilek</label>
        <button type="button" data-wrist="-0.5" aria-label="Yarım santim azalt">−</button><input id="bilek" name="bilek" type="range" min="12" max="22" step="0.5" value="16"><button type="button" data-wrist="0.5" aria-label="Yarım santim artır">+</button>
        <output for="bilek" data-wrist-out></output>
      </div>
      ${seg("mm", "Taş", [4, 6, 8, 10, 12].map((m) => [m, `${m} mm`]), 8)}
      <details class="more"><summary>Nasıl ölçerim, diğer ayarlar</summary>
        <p>Mezurayla bilek kemiğinin hemen üstünden, sıkmadan ölç. Mezuran yoksa bir ip sar, ucunu işaretle, cetvelle ölç.</p>
        ${seg("durus", "Bilekte duruş", [["tam", "Tam oturan"], ["rahat", "Rahat"], ["bol", "Bol"]], "rahat")}
        ${seg("ara", "Metal ara boncuk", [[0, "Yok"], [2, "2"], [4, "4"], [6, "6"]], 0)}
        <div data-metal hidden>${seg("metal", "Metal rengi", [["bakir", "Bakır"], ["altin", "Altın"], ["gumus", "Gümüş"]], "bakir")}</div>
      </details>
    </section>

    <section class="pane stones" aria-labelledby="taslar-t">
      <h2 id="taslar-t" class="sr-only">Doğal taşlar</h2>
      <div class="stones__head">${seg("mod", "Taşları süz", [["hepsi", "Tümü"], ["burc", "Burcum"], ["niyet", "Niyetim"], ["cakra", "Çakram"]], "hepsi")}
        <label class="find">${icon("search")}<span class="sr-only">Taş ara</span><input type="search" data-search placeholder="Ara" autocomplete="off"></label></div>
      <div class="advice" data-advice hidden>
        <label data-for="burc"><span class="sr-only">Burcun</span><select name="burc">${ctx.tax.zodiac.map((z) => html`<option value="${z.slug}">${z.name}</option>`)}</select></label>
        <label data-for="niyet"><span class="sr-only">Niyetin</span><select name="niyet">${ctx.tax.intentions.map((i) => html`<option value="${i.slug}">${i.name}</option>`)}</select></label>
        <label data-for="cakra"><span class="sr-only">Çakra</span><select name="cakra"><option value="yedi">7 çakra dengesi</option>${ctx.tax.chakras.map((c) => html`<option value="${c.slug}">${c.name}</option>`)}</select></label>
        <label><span class="sr-only">Dizilim</span><select name="dizilim"><option value="sirali">Tekrar eden</option><option value="gecisli">Gruplu</option><option value="simetrik">Simetrik</option><option value="serpme">Serpme</option></select></label>
        <button type="button" class="btn" data-auto>Diz</button>
        <p data-why></p>
      </div>
      <div class="stones__label" data-label hidden><p data-label-text></p><button type="button" class="link-btn" data-cakra-open>Çakra rehberi</button></div>
      ${cutPicker}
      <div class="tones" role="group" aria-label="Renge göre süz" data-tones>${TONES.map(([k, ad, c]) => html`<button type="button" data-tone="${k}" aria-pressed="false" aria-label="${ad}" title="${ad}"><i style="--c:${c}"></i></button>`)}</div>
      <ul class="stones__grid" data-palette>${ctx.beadStones.map(card)}</ul>
      <p class="stones__none" data-none hidden>Bu aramaya uyan taş yok. Aramayı ya da renk süzgecini temizle.</p>
    </section>
  </form>

  <section class="pane board" aria-label="Bilekliğin">
    <div class="board__bar"><p data-stats aria-live="polite"></p>
      <div class="tools">
        <button type="button" data-undo disabled>${icon("undo")}<span>Geri al</span></button>
        <button type="button" data-fill>${icon("plus")}<span>Boşları doldur</span></button>
        <button type="button" data-eraser aria-pressed="false">${icon("eraser")}<span>Silgi</span></button>
        <button type="button" data-empty>${icon("trash")}<span>Temizle</span></button>
      </div></div>
    <div class="board__stage" data-stage>
      <canvas data-canvas aria-label="Bilekliğin üç boyutlu görünümü. Boş yuvaya dokunarak taş koy, taşı sürükleyerek yerini değiştir." role="img"></canvas>
      <p class="studio__nogl" data-nogl hidden>Bu tarayıcı 3B görünümü açamadı. Tasarımını yine de “Boncuk sırası” listesinden yapabilirsin.</p>
      <div class="board__total" data-center><small data-center-label></small><strong data-center-value></strong><span data-center-note></span></div>
      <button class="studio__skip" type="button" data-skip hidden>Animasyonu geç</button>
      <button class="studio__view" type="button" data-view="egik">Eğik bak</button>
    </div>
    <div class="hint"><p data-hint aria-live="polite"></p>
      <div class="hint__tools" data-bead-tools hidden><button type="button" data-move="-1" aria-label="Seçili taşı bir geri al">${icon("left")}</button><button type="button" data-move="1" aria-label="Seçili taşı bir ileri al">${icon("right")}</button><button type="button" data-remove>Çıkar</button><button type="button" data-unselect>Bitti</button></div></div>
  </section>

  <aside class="pane summary" aria-labelledby="tasarim-t">
    <h2 id="tasarim-t">Tasarımın</h2>
    <dl class="tiles"><div><dt>Bilek</dt><dd data-t-wrist></dd></div><div><dt>Taş</dt><dd data-t-mm></dd></div><div><dt>Adet</dt><dd data-t-n></dd></div></dl>
    <ul class="lines" data-lines></ul>
    <p class="summary__empty" data-lines-empty>Henüz taş eklemedin. Bir taşa dokunarak başla.</p>
    <details class="more strip" data-strip-box><summary>Boncuk sırası</summary>
      <p>Taşı tutup yeni yerine sürükle ya da seçip ok tuşlarını kullan.</p><ol data-strip></ol></details>
    <p class="studio__care" data-care hidden></p>
    <div class="buy" data-buy>
      <p><span>Toplam</span><strong data-price></strong></p>
      <button class="btn btn--lg btn--block" type="button" data-cart disabled>${icon("bag")} Listeye ekle</button>
      <small data-price-note aria-live="polite"></small></div>
    <div class="summary__more">
      <a class="btn btn--ghost" data-wa href="#" target="_blank" rel="noopener">${icon("whatsapp")} WhatsApp'tan sor</a>
      <button class="link-btn" type="button" data-shot>Görseli indir</button>
      <button class="link-btn" type="button" data-link>Bağlantıyı kopyala</button>
    </div>
    <p class="summary__legal">${DISCLAIMER} <a href="/bilgilendirme/">Bilgilendirme ve gizlilik</a></p>
  </aside>

  <div class="studio__bar"><a href="#olcu" data-bar-size></a><p><small data-bar-label></small><strong data-bar-price></strong></p><button class="btn" type="button" data-cart disabled>Listeye ekle</button></div>
</section>
<dialog class="info" data-info-box aria-labelledby="bilgi-t"><button type="button" class="icon-btn" data-info-close aria-label="Kapat">${icon("close")}</button>
  <span class="bead" data-info-bead></span><h2 class="display" id="bilgi-t" data-info-name></h2><p data-info-text></p><p class="info__care" data-info-care></p>
  <button type="button" class="btn btn--lg btn--block" data-info-pick>Bu taşı ekle</button></dialog>
${guide(ctx)}
<script type="application/json" id="ts-cakra">${raw(JSON.stringify(Object.fromEntries(ctx.tax.chakras.map((c) => [c.slug, { name: c.name, stones: [...new Set([...ctx.calc.chakras[c.slug].stones, ...ctx.beadStones.filter((s) => ctx.beadInfo[s.slug].chakras.includes(c.slug)).map((s) => s.slug)])] }]))))}</script>
<script type="application/json" id="ts-info">${raw(JSON.stringify(Object.fromEntries(ctx.beadStones.map((s) => [s.slug, { text: ctx.beadInfo[s.slug].text, care: ctx.beadInfo[s.slug].care }]))).replace(/</g, "\\u003c"))}</script>`;
  return layout(ctx, {
    title: "Bileklik Atölyesi", path: "/atolye/", bodyClass: "is-studio", modules: ["atolye.js"], content, data3d: { ...ctx.data3d, stones: Object.fromEntries(ctx.beadStones.map(({ renk, line, ...s }) => [s.slug, s])) },
    steps: html`<ol class="stepper" aria-label="Adımlar">${step(1, "Ölçünü seç", "Bilek ve taş boyu")}${step(2, "Taşlarını diz", "Dokun ya da sürükle")}${step(3, "Listeye ekle", "Sana özel hazırlanır")}</ol>`,
    description: "Bilek ölçünü ve taş boyunu seç, doğal taşlarını istediğin kesimde tek tek diz. Bilekliğini üç boyutlu gör, fiyatını anında öğren.",
  });
}

/* ───────────── Taş Haritam ───────────── */
function wheel(ctx) {
  const P = (r, deg) => { const a = ((180 - deg) * Math.PI) / 180; return [(300 + Math.cos(a) * r).toFixed(1), (300 + Math.sin(a) * r).toFixed(1)]; };
  const tick = Array.from({ length: 72 }, (_, i) => { const [a, b] = P(236, i * 5), [c, d] = P(i % 6 ? 230 : 180, i * 5); return `M${a} ${b}L${c} ${d}`; }).join("");
  return html`<svg class="wheel" viewBox="0 0 600 600" role="img" aria-label="Doğum haritası çemberi" data-wheel>
    <circle cx="300" cy="300" r="286"/><circle cx="300" cy="300" r="236"/><circle cx="300" cy="300" r="180"/><path d="${tick}"/>
    ${ctx.tax.zodiac.map((z, i) => { const [x, y] = P(261, i * 30 + 15); return html`<text class="wheel__sign" data-sign="${z.slug}" x="${x}" y="${y}">${z.symbol}</text>`; })}
    ${[["rising", "Yükselen"], ["moon", "Ay"], ["sun", "Güneş"]].map(([k, label]) => html`<g class="wheel__body wheel__body--${k}" data-body="${k}" hidden><line x1="300" y1="300" x2="300" y2="300"/><circle r="${k === "sun" ? 17 : 13}"/><text>${label}</text></g>`)}
    <g class="wheel__core"><path d="M300 236 L334 262 L328 330 L300 366 L272 330 L266 262Z"/><path d="M300 236 L284 266 L300 366 M300 236 L316 266 L300 366 M266 262 L284 266 L316 266 L334 262"/></g>
  </svg>`;
}

export function chartPage(ctx) {
  const chakras = ctx.tax.chakras;
  const content = html`<section class="chart" data-dark-top>
  <div class="container chart__grid">
    <div class="chart__side">
      <h1 class="display chart__title">Hangi taş sana eşlik eder?</h1>
      <p class="chart__lead">Doğum anındaki gökyüzünü gerçekten hesaplıyoruz. Bilgilerin tarayıcından çıkmaz, hiçbir yere kaydedilmez.</p>
      <form class="chart__form" data-chart novalidate>
        <div class="fields">
          <label for="dogum">Doğum tarihi<input id="dogum" name="dogum" type="date" min="1920-01-01" required></label>
          <label for="saat">Doğum saati <small>varsa</small><input id="saat" name="saat" type="time"></label>
          <label for="sehir">Doğum yeri <small>yükselen için</small><select id="sehir" name="sehir"><option value="">Seçilmedi</option>${Object.keys(ctx.cities).map((c) => html`<option>${c}</option>`)}</select></label>
          <label for="isim">Adın <small>isim sayısı için</small><input id="isim" name="isim" type="text" autocomplete="name" maxlength="80"></label>
        </div>
        <fieldset class="picks"><legend>Bugünlerde neye ihtiyacın var? <small>en fazla iki</small></legend>
          <div>${ctx.tax.intentions.map((i) => html`<label><input type="checkbox" name="niyet" value="${i.slug}"><span>${i.name}</span></label>`)}</div></fieldset>
        <details class="mood"><summary>Yedi kısa soruyla derinleştir <small>isteğe bağlı</small></summary>
          <p>1 hiç, 5 tamamen. En düşük iki alan, taş tarifinde desteklenir.</p>
          ${chakras.map((c) => html`<fieldset style="--c:${c.color}"><legend>${ctx.calc.chakras[c.slug].q}</legend><div>${[1, 2, 3, 4, 5].map((n) => html`<label><input type="radio" name="c-${c.slug}" value="${n}"><span>${n}</span></label>`)}</div></fieldset>`)}
        </details>
        <p class="chart__error" data-error role="alert" hidden></p>
        <button class="btn btn--light btn--lg" type="submit">Taş haritamı çıkar ${icon("arrow")}</button>
      </form>
    </div>
    <div class="chart__wheel">${wheel(ctx)}<p data-sky aria-live="polite">Tarihini yaz, gökyüzün yerine otursun.</p></div>
  </div>
</section>
<section class="result" data-result hidden tabindex="-1" aria-labelledby="sonuc">
  <div class="container">
    <h2 class="display h2" id="sonuc" data-headline></h2>
    <div class="result__grid">
      <div class="result__stage"><canvas data-canvas aria-hidden="true"></canvas><p data-stats></p></div>
      <div><ol class="result__stones" data-stones></ol>
        <a class="btn btn--lg" data-open href="/atolye/">Atölyede kendime göre ayarla ${icon("arrow")}</a></div>
    </div>
    <h3 class="display result__how">Nasıl hesapladık?</h3>
    <dl class="facts" data-facts></dl>
    <p class="studio__note">${DISCLAIMER}</p>
  </div>
</section>
<script type="application/json" id="ts-tax">${raw(JSON.stringify({ cities: ctx.cities, intentions: Object.fromEntries(ctx.tax.intentions.map((i) => [i.slug, i.name])), chakras: Object.fromEntries(chakras.map((c) => [c.slug, c.name])) }))}</script>`;
  return layout(ctx, {
    title: "Taş Haritam", path: "/tas-haritam/", bodyClass: "is-chart on-dark", modules: ["harita.js"], content,
    description: "Güneş, Ay ve yükselen burcun, yaşam yolu sayın ve niyetinle sana eşlik edecek doğal taşları bul, bilekliğini üç boyutlu gör.",
  });
}
