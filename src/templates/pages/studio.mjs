import { html, raw } from "../../lib/html.mjs";
import { icon } from "../parts.mjs";
import { layout } from "../layout.mjs";

const seg = (name, legend, options, checked) => html`<fieldset class="seg" data-seg="${name}">
  <legend>${legend}</legend>
  <div class="seg__row">${options.map(([v, label]) => html`<label><input type="radio" name="${name}" value="${v}"${String(v) === String(checked) ? raw(" checked") : ""}><span>${label}</span></label>`)}</div>
</fieldset>`;

const DISCLAIMER = "Eşleşmeler astroloji, numeroloji ve taş geleneğine dayanır; kaynaklar arasında farklılık gösterebilir. Tıbbi tavsiye değildir.";

/* ───────────── Bileklik Atölyesi ───────────── */
export function studioPage(ctx) {
  const content = html`<section class="studio" data-studio>
  <h1 class="sr-only">Bileklik Atölyesi</h1>
  <div class="studio__stage" data-stage>
    <canvas data-canvas aria-label="Bilekliğin üç boyutlu görünümü. Sürükleyerek döndürün, bir boncuğa dokunarak seçin." role="img"></canvas>
    <p class="studio__nogl" data-nogl hidden>Bu tarayıcı 3B görünümü açamadı. Tasarımını yine de aşağıdaki listeden yapabilirsin.</p>
    <div class="studio__top">
      <p class="studio__stats" data-stats aria-live="polite"></p>
      <div class="studio__views" role="group" aria-label="Görünüm">
        <button type="button" data-view="ust">Üstten</button><button type="button" data-view="egik">Eğik</button><button type="button" data-view="yan">Yandan</button>
      </div>
    </div>
    <button class="studio__skip" type="button" data-skip hidden>Animasyonu geç</button>
    <div class="dock" data-dock hidden>
      <div class="dock__head"><p data-dock-text></p><div class="dock__tools" data-dock-tools>
        <button type="button" data-move="-1" aria-label="Seçili boncuğu sola taşı">←</button><button type="button" data-move="1" aria-label="Seçili boncuğu sağa taşı">→</button><button type="button" data-remove>Çıkar</button><button type="button" data-unselect>Bitti</button></div></div>
      <div class="dock__stones" data-palette role="group" aria-label="Taşlar">
        ${ctx.beadStones.map((s) => html`<button type="button" class="dock__stone" data-stone-pick="${s.slug}"><span class="bead" data-thumb="${s.slug}" style="--b:${s.palette.base};--d:${s.palette.dark};--l:${s.palette.light}"></span>${s.name}</button>`)}
      </div>
    </div>
  </div>
  <div class="studio__panel">
    <form data-form onsubmit="return false">
      ${seg("mod", "Taşları kim seçsin?", [["burc", "Burcum"], ["niyet", "Niyetim"], ["kendim", "Ben"]], "burc")}
      <div data-for="burc" class="signs" role="radiogroup" aria-label="Burç">
        ${ctx.tax.zodiac.map((z) => html`<label><input type="radio" name="burc" value="${z.slug}"${z.slug === "yengec" ? raw(" checked") : ""}><span><b aria-hidden="true">${z.symbol}</b>${z.name}</span></label>`)}
      </div>
      <div data-for="niyet" hidden>${seg("niyet", "Niyetin", ctx.tax.intentions.map((i) => [i.slug, i.name]), "huzur")}</div>
      <p data-for="burc niyet tarif" class="why" data-why></p>
      <div data-for="kendim" class="own" hidden>
        <p>Taşlar sahnenin altında. Dokunduğun taş ipe takılır; ipteki bir boncuğa dokunursan onu değiştirebilirsin.</p>
        <div class="own__row"><button class="btn btn--ghost" type="button" data-fill>Kalanını örüntüyle doldur</button><button class="btn btn--ghost" type="button" data-empty>Baştan başla</button></div>
      </div>

      <section class="mix" aria-labelledby="mix-t">
        <h2 id="mix-t">Kullanılan taşlar</h2>
        <ol data-mix></ol>
        <p class="mix__note" data-mix-note></p>
        <div class="mix__add" data-for="burc niyet tarif"><button type="button" class="btn btn--ghost" data-add-open aria-expanded="false" aria-controls="mix-ekle">Taş ekle</button>
          <div id="mix-ekle" data-add-list hidden></div></div>
      </section>
      <div data-for="burc niyet tarif">${seg("dizilim", "Dizilim", [["sirali", "Tekrar eden"], ["gecisli", "Gruplu"], ["simetrik", "Simetrik"], ["serpme", "Serpme"]], "sirali")}</div>
      <section class="strip"><h2>Boncuk sırası</h2>
        <p>Boncuğu tutup yeni yerine sürükle. Bilekliğin üzerinde de sürükleyebilirsin.</p>
        <ol data-strip></ol>
        <button type="button" class="btn btn--ghost" data-reset hidden>Elle yaptığım sırayı bırak, düzene dön</button></section>

      <div class="wrist">
        <label for="bilek">Bilek ölçün</label><output for="bilek" data-wrist-out></output>
        <input id="bilek" name="bilek" type="range" min="12" max="22" step="0.5" value="16">
        <p>Mezurayla bilek kemiğinin hemen üstünden, sıkmadan ölç.</p>
      </div>
      ${seg("mm", "Boncuk çapı", [4, 6, 8, 10, 12].map((m) => [m, `${m} mm`]), 8)}
      ${seg("durus", "Bilekte duruş", [["tam", "Tam oturan"], ["rahat", "Rahat"], ["bol", "Bol"]], "rahat")}
      ${seg("ara", "Metal ara boncuk", [[0, "Yok"], [2, "2"], [4, "4"], [6, "6"]], 0)}
      <div data-metal hidden>${seg("metal", "Metal rengi", [["bakir", "Bakır"], ["altin", "Altın"], ["gumus", "Gümüş"]], "bakir")}</div>
      ${seg("yuzey", "Taş yüzeyi", [["duz", "Pürüzsüz"], ["kesme", "Kesme"]], "duz")}

      <p class="studio__care" data-care hidden></p>
    </form>
    <div class="buy" data-buy><p><strong data-price>Fiyat sorunuz</strong><small data-price-note></small></p>
      <button class="btn btn--lg" type="button" data-cart>${icon("bag")} Listeye ekle</button></div>
    <div class="studio__actions">
      <button class="btn btn--lg" type="button" data-rethread>Yeniden diz</button>
      <button class="btn btn--ghost btn--lg" type="button" data-undo disabled>Geri al</button>
      <a class="btn btn--ghost btn--lg" data-wa href="#" target="_blank" rel="noopener">${icon("whatsapp")} WhatsApp'tan sor</a>
      <button class="btn btn--ghost btn--lg" type="button" data-shot>Görseli indir</button>
      <button class="btn btn--ghost btn--lg" type="button" data-link>Bağlantıyı kopyala</button>
    </div>
    <p class="studio__note">${DISCLAIMER}</p>
  </div>
</section>`;
  return layout(ctx, {
    title: "Bileklik Atölyesi", path: "/atolye/", bodyClass: "is-studio", modules: ["atolye.js"], content,
    description: "Bilek ölçünü ve boncuk çapını gir; doğal taş bilekliğini burcuna, niyetine göre ya da kendi seçiminle üç boyutlu olarak diz.",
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
