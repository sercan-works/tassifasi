// Boncuk kesimleri: atölye, sunucu ve panel aynı tabloyu kullanır. Geometri: 3d/bicim-geo.js.
// Ölçü birimi boncuk çapının yarısıdır (mm/2 = 1); test/bicim.test.mjs tabloyu geometriyle karşılaştırır.
//   kod  paylaşılan bağlantılarda geçer, değiştirmeyin
//   en   ip boyunca yarım uzunluk
//   uc   masada yatan halkada komşuya değen köşenin merkezden içeri uzaklığı; ucm: aynısı, bilekteyken (yassılar tene yatar)
//   ic   merkezden tene uzaklık    yuk  masadaki yarım yükseklik    boy  dışa doğru uzanan pay
//   v    aynı çaptaki küreye göre hacim (gram hesabı)
//   dur  serbest: ipte döner · duz: yassı yatar · sark: tepesinden delikli, dışa sarkar
export const GRUPLAR = { klasik: "Klasik", koseli: "Köşeli", yassi: "Yassı", dogal: "Doğal biçimli", sarkan: "Damla ve uç" };
export const BICIMLER = [
  { slug: "yuvarlak",     kod: "y", ad: "Yuvarlak",       grup: "klasik", en: 1,    uc: 0,   ic: 1,   yuk: 1,   boy: 1,    v: .98, dur: "serbest" },
  { slug: "kesme",        kod: "k", ad: "Kesme",          grup: "klasik", en: 1,    uc: 0,   ic: 1,   yuk: 1,   boy: 1,    v: .96, dur: "serbest" },
  { slug: "rondel",       kod: "r", ad: "Rondel",         grup: "klasik", en: .62,  uc: .25, ic: 1,   yuk: 1,   boy: 1,    v: .67, dur: "serbest" },
  { slug: "kesme-rondel", kod: "q", ad: "Kesme rondel",   grup: "klasik", en: .64,  uc: .42, ic: 1,   yuk: 1,   boy: 1,    v: .69, dur: "serbest" },
  { slug: "teker",        kod: "t", ad: "Teker",          grup: "klasik", en: .4,   uc: .91, ic: 1,   yuk: 1,   boy: 1,    v: .59, dur: "serbest" },
  { slug: "fici",         kod: "f", ad: "Fıçı",           grup: "klasik", en: 1.5,  uc: .6, ic: 1,   yuk: 1,   boy: 1,    v: 1.74, dur: "serbest" },
  { slug: "damla",        kod: "d", ad: "Damla",          grup: "klasik", en: 1.28, uc: .25, ic: 1,   yuk: 1,   boy: 1,    v: 1.09, dur: "serbest" },
  { slug: "kup",          kod: "u", ad: "Küp",            grup: "koseli", en: 1,    uc: .86, ic: 1,   yuk: 1,   boy: 1,    v: 1.85, dur: "duz" },
  { slug: "silindir",     kod: "s", ad: "Kesme silindir", grup: "koseli", en: 1.5,  uc: .56, ic: .95, yuk: 1,   boy: 1,    v: 1.8, dur: "duz" },
  { slug: "prizma",       kod: "p", ad: "Prizma",         grup: "koseli", en: 1.15, uc: .39, ic: .95, yuk: 1.04, boy: 1,   v: 1.02, dur: "duz" },
  { slug: "dikdortgen",   kod: "c", ad: "Dikdörtgen",     grup: "yassi",  en: 1.4,  uc: .7,  ucm: .16, ic: .55, yuk: .55, boy: 1, v: 1.06, dur: "duz" },
  { slug: "oval",         kod: "o", ad: "Oval",           grup: "yassi",  en: 1.3,  uc: .11, ic: .62, yuk: .62, boy: 1,    v: .8, dur: "duz" },
  { slug: "madalyon",     kod: "m", ad: "Madalyon",       grup: "yassi",  en: 1,    uc: 0,   ic: .5,  yuk: .5,  boy: 1,    v: .55, dur: "duz" },
  { slug: "altigen",      kod: "a", ad: "Altıgen",        grup: "yassi",  en: 1,    uc: 0,   ic: .46, yuk: .46, boy: 1,    v: .41, dur: "duz" },
  { slug: "yonca",        kod: "n", ad: "Yonca",          grup: "yassi",  en: 1,    uc: 0,   ic: .42, yuk: .42, boy: 1,    v: .42, dur: "duz" },
  { slug: "kalp",         kod: "h", ad: "Kalp",           grup: "yassi",  en: 1,    uc: .48, ucm: 0, ic: .52, yuk: .52, boy: 1, v: .4, dur: "duz" },
  { slug: "yildiz",       kod: "z", ad: "Yıldız",         grup: "yassi",  en: .95,  uc: 0,   ic: .4,  yuk: .4,  boy: 1,    v: .2, dur: "duz" },
  { slug: "timbil",       kod: "g", ad: "Tımbıl",         grup: "dogal",  en: 1.25, uc: .45, ucm: .25, ic: .76, yuk: .76, boy: 1, v: .99, dur: "duz" },
  { slug: "ham",          kod: "x", ad: "Ham kırık",      grup: "dogal",  en: 1.1,  uc: .77, ucm: .41, ic: .78, yuk: .78, boy: 1, v: .83, dur: "duz" },
  { slug: "briyolet",     kod: "b", ad: "Briyolet",       grup: "sarkan", en: 1.02, uc: 0,   ic: .62, yuk: .62, boy: 2.9,  v: .78, dur: "sark" },
  { slug: "mekik",        kod: "v", ad: "Mekik",          grup: "sarkan", en: 1,    uc: 0,   ic: .46, yuk: .46, boy: 3.2,  v: .58, dur: "sark" },
  { slug: "trapez",       kod: "j", ad: "Trapez",         grup: "sarkan", en: 1,    uc: 0,   ic: .42, yuk: .42, boy: 2.66, v: .79, dur: "sark" },
  { slug: "ucgen",        kod: "e", ad: "Üçgen",          grup: "sarkan", en: 1,    uc: 0,   ic: .48, yuk: .48, boy: 1.74, v: .38, dur: "sark" },
  { slug: "yaprak",       kod: "l", ad: "Yaprak",         grup: "sarkan", en: 1,    uc: 0,   ic: .34, yuk: .34, boy: 2.7,  v: .43, dur: "sark" },
  { slug: "kristal-uc",   kod: "w", ad: "Kristal uç",     grup: "sarkan", en: .82,  uc: .21, ucm: .46, ic: .92, yuk: .92, boy: 4, v: 2, dur: "sark" },
];
export const BICIM = Object.fromEntries(BICIMLER.map((b) => [b.slug, b]));
export const BICIM_KODU = Object.fromEntries(BICIMLER.map((b) => [b.kod, b.slug]));

const yuvarla = (x) => (Math.round(x * 2) / 2).toLocaleString("tr-TR");
/** "8 × 5 mm": önce çap (en), sonra ip boyunca ya da sarkan uzunluk. */
export const olculer = (slug, mm) => { const b = BICIM[slug], L = b.dur === "sark" ? ((b.boy + .5) * mm) / 2 : b.en * mm; return Math.abs(L - mm) < .26 ? `${mm} mm` : `${mm} × ${yuvarla(L)} mm`; };
