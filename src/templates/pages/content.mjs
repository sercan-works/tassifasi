import { html, emph, raw } from "../../lib/html.mjs";
import { icon, stoneArtUrl, waHref, igHref, chakraDots, sectionHead } from "../parts.mjs";
import { layout } from "../layout.mjs";
import { RITUALS } from "./home.mjs";

/* ───────────── Taş Rehberi ───────────── */
export function guidePage(ctx) {
  const names = (list, map) => list.map((s) => map[s].name).join(", ");
  const fragile = ctx.stones.filter((s) => /suya|suda/i.test(s.care) && /sokmayın|bekletmeyin/i.test(s.care));
  const content = html`<section class="page-hero page-hero--center">
  <div class="container">
    <p class="eyebrow">${icon("spark")}Taş Rehberi</p>
    <h1 class="display page-hero__title">${emph("Her taşın bir *hikâyesi* var")}</h1>
    <p class="lead">${ctx.stones.length} doğal taşın rengi, mineral yapısı, eşlik ettiği çakralar ve burçlar, gelenekteki anlamları ve bakım önerileri.</p>
  </div>
</section>
<section class="guide" data-guide>
  <div class="container">
    <div class="guide__bar">
      <div class="chips" role="group" aria-label="Çakraya göre süz" data-guide-chips>
        <button class="chip is-active" type="button" data-chakra="" aria-pressed="true">Tümü</button>
        ${ctx.tax.chakras.map((c) => html`<button class="chip" type="button" data-chakra="${c.slug}" aria-pressed="false"><span class="chakra-dot" style="--c:${c.color}"></span>${c.name}</button>`)}
      </div>
      <label class="search">${icon("search")}<span class="sr-only">Taş ara</span><input type="search" placeholder="Taş ara…" data-guide-q autocomplete="off"></label>
    </div>
    <div class="stone-grid" data-guide-grid>
      ${ctx.stones.map((s) => {
        const count = ctx.products.filter((p) => p.stones.includes(s.slug)).length;
        return html`<article class="stone" id="${s.slug}" data-stone data-cakra="${s.chakras.join(" ")}" data-name="${s.name.toLocaleLowerCase("tr")} ${s.mineral.toLocaleLowerCase("tr")}" style="--tint:${s.palette.light}">
          <div class="stone__media"><img src="${stoneArtUrl(s)}" alt="${s.name}" width="240" height="240" loading="lazy"></div>
          <div class="stone__body">
            <p class="stone__mineral">${s.mineral} · Mohs ${s.mohs}</p>
            <h2 class="stone__name display">${s.name}</h2>
            <p class="stone__line">${s.line}</p>
            <p class="stone__text">${s.text}</p>
            <dl class="stone__facts">
              <div><dt>Çakra</dt><dd>${chakraDots(ctx, s.chakras)} ${names(s.chakras, ctx.chakraBySlug)}</dd></div>
              <div><dt>Burç</dt><dd>${names(s.zodiac, ctx.zodiacBySlug)}</dd></div>
              <div><dt>Niyet</dt><dd>${names(s.intentions, ctx.intentionBySlug)}</dd></div>
              <div><dt>Element</dt><dd>${s.element}</dd></div>
            </dl>
            <p class="stone__care">${icon("drop")}<span>${s.care}</span></p>
            ${count ? html`<a class="link-arrow" href="/koleksiyon/?tas=${s.slug}">Bu taştan ürünler (${count}) ${icon("arrow")}</a>` : ""}
          </div>
        </article>`;
      })}
    </div>
    <p class="shop__empty" data-guide-empty hidden>Bu aramaya uygun taş bulamadık.</p>
  </div>
</section>

<section class="section chakra-table" id="cakralar">
  <div class="container">
    ${sectionHead({ eyebrow: "Yedi enerji merkezi", title: emph("Çakralar ve *taşları*"), lead: "Kadim gelenekte bedende yedi enerji merkezi olduğuna inanılır. Her birinin rengi, temsil ettiği temalar ve ona eşlik eden taşlar vardır." })}
    <ol class="chakra-list" data-stagger>
      ${ctx.tax.chakras.map((c) => html`<li class="chakra-row" style="--c:${c.color}">
        <span class="chakra-row__orb" aria-hidden="true"></span>
        <div class="chakra-row__name"><strong class="display">${c.name}</strong><span>${c.sanskrit} · ${c.place}</span></div>
        <p class="chakra-row__theme">${c.theme}</p>
        <p class="chakra-row__stones">${ctx.stones.filter((s) => s.chakras.includes(c.slug)).map((s, i, a) => html`<a href="#${s.slug}">${s.name}</a>${i < a.length - 1 ? ", " : ""}`)}</p>
      </li>`)}
    </ol>
  </div>
</section>

<section class="section care" id="bakim">
  <div class="container">
    ${sectionHead({ eyebrow: "Taş bakımı", title: emph("Taşınızı nasıl *arındırırsınız*?"), lead: "Gelenekte taşların zamanla yüklendiği ve ara ara dinlendirilmesi gerektiğine inanılır. İşte en sevilen yöntemler." })}
    <div class="care__grid" data-stagger>
      ${RITUALS.map((r) => html`<article class="ritual"><span class="ritual__icon">${icon(r.icon)}</span><h3 class="ritual__title display">${r.title}</h3><p>${r.text}</p></article>`)}
    </div>
    <div class="callout">
      <span class="callout__icon">${icon("drop")}</span>
      <div>
        <p class="callout__title">Suya dayanıksız taşlar</p>
        <p>${fragile.map((s) => s.name).join(", ")} gibi taşları suda bekletmeyin; kuru ve yumuşak bir bezle silmeniz yeterlidir. Ametist, pembe kuvars ve sitrin gibi renkli taşlar uzun süre güneşte kalırsa solabilir.</p>
      </div>
    </div>
    <p class="disclaimer-box">${icon("spark")} Bu rehberdeki bilgiler doğal taşlarla ilgili geleneksel inanış ve kültürel aktarımlara dayanır. Tıbbi tavsiye değildir ve hiçbir tedavinin yerine geçmez; sağlığınızla ilgili konularda mutlaka bir hekime danışın.</p>
  </div>
</section>`;
  return layout(ctx, {
    title: "Taş Rehberi",
    description: "Ametist, pembe kuvars, sitrin, labradorit, ay taşı ve daha fazlası: doğal taşların anlamları, çakra ve burç eşleşmeleri, bakım ve arındırma önerileri.",
    path: "/tas-rehberi/",
    bodyClass: "is-guide",
    flip: true,
    content,
  });
}

/* ───────────── Hikâyemiz ───────────── */
export function aboutPage(ctx) {
  const values = [
    { icon: "leaf", title: "Doğallık", text: "Doğal taşlarla çalışırız; her ürünün sayfasında taşın türünü ve özelliklerini açıkça yazarız." },
    { icon: "hand", title: "Özen", text: "Taşlarımızı tek tek elden geçirir, renklerine ve dokularına bakarak seçeriz." },
    { icon: "gift", title: "Niyet", text: "Her siparişi, alıcısına iyi dileklerle, kendimize hazırlıyormuş gibi paketleriz." },
    { icon: "chat", title: "Dürüstlük", text: "Taşların geleneksel anlamlarını aktarırız; hiçbir tıbbi iddiada bulunmayız." },
  ];
  const content = html`<section class="page-hero about-hero">
  <div class="container about-hero__grid">
    <div>
      <p class="eyebrow">${icon("spark")}Hikâyemiz</p>
      <h1 class="display page-hero__title">${emph("Marmara'nın kıyısından, *taşların* sessiz diline")}</h1>
      <p class="lead">${ctx.site.name}, doğal taşlara duyulan merak ve sevgiyle ${ctx.site.city}'da doğdu.</p>
    </div>
    <div class="about-hero__logo" data-float><img src="/assets/img/brand/logo-tasname.webp" alt="${ctx.site.name} logosu" width="532" height="648"></div>
  </div>
</section>
<section class="section section--tight">
  <div class="container prose" data-reveal>
    <p class="prose__lead display">Her taşın, milyonlarca yıl süren bir oluşum hikâyesi var. Biz bu hikâyeyi, onu taşıyacak kişiye özenle ulaştırmayı seviyoruz.</p>
    <p>Bir ametistin morunda, bir labradoritin içinden geçen mavi ışıkta ya da avuç içine sığan bir pembe kuvarsta insanı durduran bir şey var. ${ctx.site.name} bu duygudan doğdu: doğanın en sabırlı eserlerini, onlara ihtiyaç duyan ellere ulaştırmak.</p>
    <p>Taşlarımızı tek tek elden geçirir, renklerine, dokularına ve üzerimizde bıraktıkları hisse bakarak seçeriz. Her taşın gelenekte hangi niyetlere eşlik ettiğini, nasıl bakılması gerektiğini anlatır; siparişinizi niyetle paketleriz.</p>
    <p>Doğal taşların hiçbiri bir diğerinin aynısı değildir. Size ulaşan taş, yalnızca size ait olan tek bir parçadır.</p>
  </div>
</section>
<section class="section values">
  <div class="container">
    ${sectionHead({ eyebrow: "Neye inanıyoruz", title: emph("Dört *değer*") })}
    <div class="care__grid" data-stagger>
      ${values.map((v) => html`<article class="ritual"><span class="ritual__icon">${icon(v.icon)}</span><h3 class="ritual__title display">${v.title}</h3><p>${v.text}</p></article>`)}
    </div>
  </div>
</section>
<section class="section cta-band">
  <div class="container cta-band__inner">
    <h2 class="display h2" data-reveal>${emph("Size eşlik edecek *taşı* birlikte seçelim")}</h2>
    <p class="lead">Hangi taşın size uygun olduğundan emin değil misiniz? Bize yazın, niyetinizi dinleyip önerelim.</p>
    <div class="cta-band__actions">
      <a class="btn btn--wa btn--lg" href="${waHref(ctx, `Merhaba ${ctx.site.name}, bana uygun bir taş önerebilir misiniz?`)}" target="_blank" rel="noopener">${icon("whatsapp")} WhatsApp'tan yazın</a>
      <a class="btn btn--ghost btn--lg" href="/koleksiyon/">Koleksiyonu gör ${icon("arrow")}</a>
    </div>
  </div>
</section>`;
  return layout(ctx, { title: "Hikâyemiz", description: `${ctx.site.name}, doğal taşlara duyulan sevgiyle ${ctx.site.city}'da doğdu. Taşlarımızı tek tek seçer, niyetle paketleriz.`, path: "/hakkimizda/", bodyClass: "is-about", content });
}

/* ───────────── İletişim + SSS ───────────── */
export const FAQ = (ctx) => [
  { q: "Nasıl sipariş verebilirim?", a: `Beğendiğiniz ürünleri “Listeye ekle” ile sipariş listenize ekleyin, ardından listeyi açın. Fiyatı belli ürünlerde siparişi siteden tamamlayabilirsiniz. “WhatsApp ile sipariş ver” derseniz listeniz hazır bir mesaja dönüşür; stok, fiyat, ödeme ve kargo detaylarını WhatsApp üzerinden birlikte netleştiririz. Dilerseniz doğrudan ${ctx.site.phoneDisplay} numarasına da yazabilirsiniz.` },
  { q: "Taşlarınız doğal mı?", a: "Evet, doğal taşlarla çalışıyoruz. Her ürünün sayfasında taşın türünü ve mineral bilgisini paylaşıyoruz; merak ettiğiniz her şeyi WhatsApp'tan sorabilirsiniz." },
  { q: "Gelen taş görseldekinin aynısı mı olacak?", a: "Doğal taşların her biri eşsizdir; renk, desen ve boyut farklılık gösterebilir. Sitemizdeki görseller temsilidir. Size gönderilecek taşın gerçek fotoğrafını görmek isterseniz WhatsApp'tan isteyebilirsiniz." },
  { q: "Ödeme ve kargo nasıl oluyor?", a: "Siteden verilen siparişlerde ödeme havale/EFT ile yapılır; hesap bilgileri ve kargo ücreti sipariş ekranında görünür. WhatsApp siparişlerinde ödeme ve kargo seçeneklerini yazışırken paylaşıyoruz." },
  { q: "Bileklik ölçümü nasıl seçerim?", a: "Bileğinizi mezura ya da iple, bilek kemiğinin hemen üstünden sıkmadan ölçün. Bileklik Atölyesi'nde bu ölçüyü olduğu gibi girin; payı duruş seçeneğine göre biz ekliyoruz." },
  { q: "Taşımı nasıl arındırırım?", a: "Ay ışığı, tütsü, toprak ve ses en sevilen geleneksel yöntemlerdir. Bazı taşlar suya dayanıksızdır; ayrıntılar için Taş Rehberi'ndeki bakım bölümüne göz atın." },
  { q: "Hediye olarak gönderebilir misiniz?", a: "Hediye notu ya da paketleme isteğinizi siparişinizi verirken WhatsApp mesajınızda belirtmeniz yeterli." },
  { q: "Taşlar hastalıkları iyileştirir mi?", a: "Hayır. Doğal taşların anlamları geleneksel inanış ve kültürel aktarımlara dayanır; tıbbi tavsiye değildir ve tedavinin yerine geçmez. Sağlığınızla ilgili konularda mutlaka bir hekime danışın." },
];

export function contactPage(ctx) {
  const mapQ = encodeURIComponent(`${ctx.site.city}, ${ctx.site.region}`);
  const faq = FAQ(ctx);
  const content = html`<section class="page-hero page-hero--center">
  <div class="container">
    <p class="eyebrow">${icon("spark")}İletişim</p>
    <h1 class="display page-hero__title">${emph("Bize *yazın*")}</h1>
    <p class="lead">Sipariş, taş önerisi ya da merak ettiğiniz her şey için WhatsApp'tan ulaşabilirsiniz. Mesajlarınıza en kısa sürede dönüyoruz.</p>
  </div>
</section>
<section class="section section--tight">
  <div class="container">
    <div class="contact-cards" data-stagger>
      <a class="contact-card contact-card--wa" href="${waHref(ctx, `Merhaba ${ctx.site.name}, `)}" target="_blank" rel="noopener">
        <span class="contact-card__icon">${icon("whatsapp")}</span>
        <span class="contact-card__label">WhatsApp</span>
        <strong class="contact-card__value">${ctx.site.phoneDisplay}</strong>
        <span class="contact-card__go">Sohbeti başlat ${icon("arrow")}</span>
      </a>
      <a class="contact-card" href="${igHref(ctx)}" target="_blank" rel="noopener">
        <span class="contact-card__icon">${icon("instagram")}</span>
        <span class="contact-card__label">Instagram</span>
        <strong class="contact-card__value">@${ctx.site.instagram}</strong>
        <span class="contact-card__go">Profile git ${icon("arrow")}</span>
      </a>
      <a class="contact-card" href="https://www.google.com/maps/search/?api=1&amp;query=${mapQ}" target="_blank" rel="noopener">
        <span class="contact-card__icon">${icon("pin")}</span>
        <span class="contact-card__label">Konum</span>
        <strong class="contact-card__value">${ctx.site.city} / ${ctx.site.region}</strong>
        <span class="contact-card__go">Haritada aç ${icon("arrow")}</span>
      </a>
    </div>

    <div class="contact-grid">
      <form class="compose" data-compose novalidate>
        <h2 class="display compose__title">Mesajınızı hazırlayalım</h2>
        <p class="muted">Formu doldurun, mesajınız WhatsApp'ta hazır olarak açılsın. Bilgileriniz sitemizde saklanmaz.</p>
        <label class="field"><span>Adınız</span><input name="ad" type="text" autocomplete="name" required placeholder="Adınız Soyadınız"></label>
        <label class="field"><span>Konu</span>
          <span class="select select--field"><select name="konu">
            <option>Ürün hakkında soru</option>
            <option>Sipariş vermek istiyorum</option>
            <option>Taş önerisi istiyorum</option>
            <option>Toptan / iş birliği</option>
            <option>Diğer</option>
          </select>${icon("chevron")}</span>
        </label>
        <label class="field"><span>Mesajınız</span><textarea name="mesaj" rows="5" required placeholder="Merak ettiğiniz taşı ya da niyetinizi yazın…"></textarea></label>
        <p class="field-error" data-compose-error hidden>Lütfen adınızı ve mesajınızı yazın.</p>
        <button class="btn btn--wa btn--lg btn--block" type="submit">${icon("whatsapp")} WhatsApp'ta aç</button>
      </form>
      <div class="map">
        <iframe title="${ctx.site.city}, ${ctx.site.region} haritası" src="https://www.google.com/maps?q=${mapQ}&amp;output=embed" loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe>
        <p class="map__caption">${icon("pin")} ${ctx.site.city} / ${ctx.site.region}</p>
      </div>
    </div>
  </div>
</section>
<section class="section faq" id="sss">
  <div class="container faq__grid">
    <div>
      <p class="eyebrow">${icon("spark")}Sıkça sorulanlar</p>
      <h2 class="display h2" data-reveal>${emph("Aklınıza *takılanlar*")}</h2>
      <p class="lead">Cevabını bulamadığınız bir soru mu var? WhatsApp'tan yazmanız yeterli.</p>
    </div>
    <div class="accordion accordion--faq">
      ${faq.map((f, i) => html`<details ${i === 0 ? raw("open") : ""}><summary>${f.q}${icon("chevron")}</summary><div class="accordion__body"><p>${f.a}</p></div></details>`)}
    </div>
  </div>
</section>`;
  const jsonld = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };
  return layout(ctx, { title: "İletişim", description: `WhatsApp: ${ctx.site.phoneDisplay} · Instagram: @${ctx.site.instagram} · ${ctx.site.city} / ${ctx.site.region}. Sipariş ve taş önerisi için bize yazın.`, path: "/iletisim/", bodyClass: "is-contact", jsonld, content });
}

/* ───────────── Bilgilendirme ───────────── */
export function infoPage(ctx) {
  const content = html`<section class="page-hero page-hero--center">
  <div class="container">
    <p class="eyebrow">${icon("spark")}Bilgilendirme</p>
    <h1 class="display page-hero__title">${emph("Bilgilendirme & *Gizlilik*")}</h1>
  </div>
</section>
<section class="section section--tight">
  <div class="container prose">
    <h2 class="display">Sağlık beyanı</h2>
    <p>Sitemizde yer alan taş anlamları, çakra ve burç eşleşmeleri doğal taşlarla ilgili geleneksel inanış ve kültürel aktarımlara dayanır. Bu bilgiler tıbbi tavsiye değildir; hiçbir hastalığın teşhis, tedavi ya da önlenmesine yönelik değildir ve tıbbi tedavinin yerine geçmez. Sağlığınızla ilgili konularda mutlaka bir hekime danışın.</p>
    <h2 class="display">Ürün görselleri ve fiyatlar</h2>
    <p>Doğal taşların her biri eşsizdir; renk, desen ve boyut ürün görselinden farklılık gösterebilir. Sitedeki görseller temsilidir. WhatsApp üzerinden verilen siparişlerde fiyat ve stok, sipariş onaylanırken teyit edilir. Siteden verilen siparişlerde sipariş özetindeki tutar geçerlidir.</p>
    <h2 class="display">Kişisel verileriniz</h2>
    <p id="kisisel-veriler"><strong>Siteden sipariş verdiğinizde</strong> ad soyad, telefon, e-posta, teslimat adresi ve sipariş içeriğiniz; sözleşmenin kurulması ve yerine getirilmesi ile yasal yükümlülükler için veri sorumlusu olarak ${ctx.site.name} tarafından işlenir. Bilgileriniz Cloudflare altyapısındaki veritabanımızda (yurt dışındaki sunucularda da bulunabilir) saklanır; teslimat için kargo firmasıyla, yasal zorunluluk hâlinde yetkili kurumlarla paylaşılır, pazarlama için kullanılmaz ve satılmaz. Kötüye kullanımı önlemek için IP adresinizin geri döndürülemeyecek biçimde özetlenmiş hâli tutulur. Kart bilgisi alınmaz.</p>
    <p>6698 sayılı Kanun'un 11. maddesi uyarınca verilerinize erişme, düzeltilmesini ya da silinmesini isteme ve itiraz etme haklarınızı aşağıdaki iletişim bilgilerinden kullanabilirsiniz. Yasal saklama süresi dolmayan sipariş kayıtları bu sürenin sonunda silinir.</p>
    <p>Taş Haritam'a yazdığınız doğum bilgileri tarayıcınızdan çıkmaz. İletişim formu mesajınızı yalnızca WhatsApp uygulamasında hazır olarak açar.</p>
    <p>Sipariş listeniz, siparişi tamamlayana kadar yalnızca kendi tarayıcınızda (yerel depolama) tutulur. Listeyi dilediğiniz an “Listeyi temizle” ile silebilirsiniz.</p>
    <h2 class="display">Çerezler ve üçüncü taraflar</h2>
    <p>Sitemiz reklam ya da takip çerezi kullanmaz. İletişim sayfasındaki harita Google Haritalar tarafından sağlanır ve Google'ın kendi gizlilik politikasına tabidir. WhatsApp ve Instagram bağlantıları ilgili hizmetlerin sayfalarını açar.</p>
    <h2 class="display">İletişim</h2>
    <p>${ctx.site.name} · ${ctx.site.city} / ${ctx.site.region} · WhatsApp: <a href="${waHref(ctx, `Merhaba ${ctx.site.name}, `)}" target="_blank" rel="noopener">${ctx.site.phoneDisplay}</a></p>
  </div>
</section>`;
  return layout(ctx, { title: "Bilgilendirme & Gizlilik", description: "Sağlık beyanı, ürün görselleri, kişisel veriler ve çerezler hakkında bilgilendirme.", path: "/bilgilendirme/", bodyClass: "is-info", content });
}

/* ───────────── 404 ───────────── */
export function notFoundPage(ctx) {
  const content = html`<section class="page-hero page-hero--center notfound">
  <div class="container">
    <img class="notfound__emblem" src="/assets/img/brand/emblem.webp" alt="" width="463" height="419" data-float>
    <p class="eyebrow">${icon("spark")}404</p>
    <h1 class="display page-hero__title">${emph("Bu taş *yerinde* yok")}</h1>
    <p class="lead">Aradığınız sayfa taşınmış ya da hiç var olmamış olabilir.</p>
    <div class="cta-band__actions">
      <a class="btn btn--lg" href="/">Ana sayfaya dön</a>
      <a class="btn btn--ghost btn--lg" href="/koleksiyon/">Koleksiyon ${icon("arrow")}</a>
    </div>
  </div>
</section>`;
  return layout(ctx, { title: "Sayfa bulunamadı", path: "/404.html", bodyClass: "is-404", noindex: true, content });
}
