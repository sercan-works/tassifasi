// Yönetim paneli: giriş, menü ve sayfa yönlendirmesi. Sayfalar panel/ klasöründedir; her biri { baslik, eylem, geri, icerik } döner.
import { D, $, api, tazele, bildir, dene, el, ikon } from "./panel/ortak.js";
import { ozet, rapor } from "./panel/ozet.js";
import { siparisler, detay, kargo, musteriler, satisYeni } from "./panel/satis.js";
import { stok, kritikler, alimlar, alimYeni, alimDetay } from "./panel/stok.js";
import { boncuk, ayarlar } from "./panel/katalog.js";
import { urunler, urunFormu } from "./panel/urun.js";
import { kategoriler } from "./panel/kategori.js";

const main = $("[data-main]"), kabuk = $("[data-kabuk]"), giris = $("[data-giris]");
/* [adres kalıbı, sayfa, menüde yanan öğe] */
const YOLLAR = [[/^$/, ozet, ""], [/^rapor(?:\/(.+))?$/, rapor, "rapor"], [/^siparisler(?:\/(.+))?$/, siparisler, "siparisler"], [/^siparis-(\d{1,9})$/, detay, "siparisler"], [/^satis-yeni$/, satisYeni, "siparisler"], [/^kargo$/, kargo, "kargo"], [/^musteriler$/, musteriler, "musteriler"],
  [/^stok(?:\/(boncuk|urun|metal|kritik))?$/, stok, "stok"], [/^alimlar$/, alimlar, "alimlar"], [/^alim-yeni$/, alimYeni, "alimlar"], [/^alim-(\d{1,9})$/, alimDetay, "alimlar"], [/^urunler(?:\/([a-z0-9-]+))?$/, urunler, "urunler"], [/^urun-yeni$/, () => urunFormu(), "urunler"], [/^urun\/([a-z0-9-]+)$/, urunFormu, "urunler"], [/^kategoriler$/, kategoriler, "kategoriler"], [/^boncuk$/, boncuk, "boncuk"], [/^ayarlar$/, ayarlar, "ayarlar"]];
let sira = 0, simdiki = null;

const menuKapat = () => { document.body.classList.remove("menu-acik"); $("[data-menu]").setAttribute("aria-expanded", "false"); };
async function ciz() {
  const yol = location.hash.slice(1);
  if (D.kirli && yol !== simdiki && !confirm("Kaydetmediğin değişiklikler var. Çıkılsın mı?")) { history.replaceState(null, "", simdiki ? `#${simdiki}` : location.pathname); return; }
  const no = ++sira, [kalip, sayfa, menu] = YOLLAR.find(([k]) => k.test(yol)) || YOLLAR[0], ayniSayfa = yol === simdiki; D.kirli = false; simdiki = yol; menuKapat();
  document.querySelectorAll("[data-nav] a").forEach((a) => a.toggleAttribute("aria-current", a.getAttribute("href") === `#${menu}`)); main.setAttribute("aria-busy", "true");
  try {
    const s = await sayfa(yol.match(kalip)?.[1]); if (no !== sira) return;
    $("[data-baslik]").textContent = s.baslik; document.title = `${s.baslik} | Taş Şifası panel`;
    $("[data-eylem]").replaceChildren(...[s.eylem].flat().filter(Boolean)); $("[data-geri]").replaceChildren(...(s.geri ? [el("a", { href: `#${s.geri[0]}` }, ikon("geri"), s.geri[1])] : []));
    main.replaceChildren(...s.icerik.flat(2).filter(Boolean)); if (!ayniSayfa) scrollTo(0, 0);
  } catch (e) { if (no === sira) bildir(e.message, true); } finally { if (no === sira) main.removeAttribute("aria-busy"); }
}

D.sayac = () => { const n = (d) => D.V.sayilar.find((s) => s.status === d)?.n || 0; for (const [k, v] of Object.entries({ siparisler: n("bekliyor"), kargo: n("odendi") + n("hazirlaniyor"), stok: kritikler().length })) { const s = $(`[data-sayac="${k}"]`); s.textContent = v; s.hidden = !v; } };
D.girisEkrani = () => { sira++; simdiki = null; D.kirli = false; kabuk.hidden = true; giris.hidden = false; main.replaceChildren(); $("#sifre").focus(); };
async function basla() { await tazele(); giris.hidden = true; kabuk.hidden = false; await ciz(); }

giris.addEventListener("submit", dene(async () => { const i = $("#sifre"); await api("giris", { sifre: i.value.trim() }); i.value = ""; await basla(); }));
$("[data-cikis]").addEventListener("click", dene(async () => { await api("cikis", {}); D.girisEkrani(); }));
$("[data-menu]").addEventListener("click", () => { const a = document.body.classList.toggle("menu-acik"); $("[data-menu]").setAttribute("aria-expanded", String(a)); });
$("[data-perde]").addEventListener("click", menuKapat); addEventListener("keydown", (e) => { if (e.key === "Escape") menuKapat(); });
addEventListener("hashchange", () => { if (!kabuk.hidden) ciz(); });
addEventListener("beforeunload", (e) => { if (D.kirli) e.preventDefault(); });
basla().catch((e) => { if (giris.hidden) { D.girisEkrani(); bildir(e.message, true); } });
