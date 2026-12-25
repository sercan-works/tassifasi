// Taş Şifası — hesap motoru. Saf fonksiyonlar: tarayıcıda ve Node testlerinde aynı kod çalışır, ağa istek atmaz.

const RAD = Math.PI / 180;
const norm = (d) => ((d % 360) + 360) % 360;
const sin = (d) => Math.sin(d * RAD), cos = (d) => Math.cos(d * RAD);

export const SIGNS = ["koc", "boga", "ikizler", "yengec", "aslan", "basak", "terazi", "akrep", "yay", "oglak", "kova", "balik"];
export const signOf = (lon) => SIGNS[Math.floor(norm(lon) / 30)];

/* ───────── Gökyüzü ───────── */

export const julian = (ms) => ms / 86400000 + 2440587.5;

/** Güneş'in ekliptik boylamı (Meeus, düşük duyarlık ~0,01°). */
export function sunLongitude(jd) {
  const T = (jd - 2451545) / 36525;
  const L = 280.46646 + 36000.76983 * T + 0.0003032 * T * T;
  const M = 357.52911 + 35999.05029 * T - 0.0001537 * T * T;
  const C = (1.914602 - 0.004817 * T) * sin(M) + (0.019993 - 0.000101 * T) * sin(2 * M) + 0.000289 * sin(3 * M);
  return norm(L + C - 0.00569 - 0.00478 * sin(125.04 - 1934.136 * T));
}

/** Ay'ın ekliptik boylamı (Meeus 47. bölümün büyük terimleri, ~0,05°). */
export function moonLongitude(jd) {
  const T = (jd - 2451545) / 36525;
  const L = 218.3164477 + 481267.88123421 * T;
  const D = 297.8501921 + 445267.1114034 * T;
  const M = 357.5291092 + 35999.0502909 * T;
  const m = 134.9633964 + 477198.8675055 * T;
  const F = 93.272095 + 483202.0175233 * T;
  const s = 6.288774 * sin(m) + 1.274027 * sin(2 * D - m) + 0.658314 * sin(2 * D) + 0.213618 * sin(2 * m)
    - 0.185116 * sin(M) - 0.114332 * sin(2 * F) + 0.058793 * sin(2 * D - 2 * m) + 0.057066 * sin(2 * D - M - m)
    + 0.053322 * sin(2 * D + m) + 0.045758 * sin(2 * D - M) - 0.040923 * sin(M - m) - 0.03472 * sin(D)
    - 0.030383 * sin(M + m) + 0.015327 * sin(2 * D - 2 * F) - 0.012528 * sin(m + 2 * F) + 0.01098 * sin(m - 2 * F)
    + 0.010675 * sin(4 * D - m) + 0.010034 * sin(3 * m) + 0.008548 * sin(4 * D - 2 * m) - 0.007888 * sin(2 * D + M - m);
  return norm(L + s);
}

/** Yükselen: doğu ufkunda doğan ekliptik derece. */
export function ascendant(jd, lat, lon) {
  const T = (jd - 2451545) / 36525;
  const gmst = 280.46061837 + 360.98564736629 * (jd - 2451545) + 0.000387933 * T * T;
  const th = norm(gmst + lon), e = 23.4392911 - 0.0130042 * T;
  return norm(Math.atan2(cos(th), -(sin(th) * cos(e) + Math.tan(lat * RAD) * sin(e))) / RAD);
}

/** Türkiye duvar saatini UTC'ye çevirir. Yaz saati geçmişi tarayıcının saat dilimi veritabanından gelir. */
export function istanbulToUTC(y, mo, d, h = 12, mi = 0) {
  const wall = Date.UTC(y, mo - 1, d, h, mi);
  const fmt = new Intl.DateTimeFormat("en-US", { timeZone: "Europe/Istanbul", hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" });
  const offset = (ms) => {
    const p = Object.fromEntries(fmt.formatToParts(ms).map((x) => [x.type, +x.value]));
    return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - ms;
  };
  const guess = wall - offset(wall);
  return wall - offset(guess);
}

/** Saat bilinmiyorsa gün boyunca değişen konumlar "kesin değil" diye işaretlenir. */
export function sky({ y, m, d, time, coords }) {
  const jd0 = julian(istanbulToUTC(y, m, d, 0, 0)), jd1 = julian(istanbulToUTC(y, m, d, 23, 59));
  const known = Array.isArray(time);
  const jd = known ? julian(istanbulToUTC(y, m, d, time[0], time[1])) : julian(istanbulToUTC(y, m, d, 12, 0));
  const body = (fn) => {
    const lon = fn(jd);
    return { lon, sign: signOf(lon), sure: known || signOf(fn(jd0)) === signOf(fn(jd1)) };
  };
  const out = { sun: body(sunLongitude), moon: body(moonLongitude), rising: null };
  if (known && coords) { const lon = ascendant(jd, coords[0], coords[1]); out.rising = { lon, sign: signOf(lon), sure: true }; }
  return out;
}

/* ───────── Sayılar ───────── */

const digits = (n) => String(n).split("").reduce((a, b) => a + +b, 0);
const reduce = (n) => { while (n > 9 && n !== 11 && n !== 22 && n !== 33) n = digits(n); return n; };

export const lifePath = (y, m, d) => reduce(reduce(d) + reduce(m) + reduce(y));

/** Pisagor tablosu; Türkçe harfler kök harfiyle sayılır (Ş→S, Ğ→G…). */
export function nameNumber(name) {
  const plain = name.toLocaleUpperCase("tr").replace(/İ/g, "I").normalize("NFD").replace(/[^A-Z]/g, "");
  if (!plain) return null;
  return reduce([...plain].reduce((a, c) => a + ((c.charCodeAt(0) - 65) % 9) + 1, 0));
}

export const weekday = (y, m, d) => new Date(Date.UTC(y, m - 1, d)).getUTCDay();

/* ───────── Tarif ───────── */

/**
 * Bütün göstergeleri puana çevirir ve en yüksek dört taşı döndürür.
 * input: { y, m, d, time?, coords?, name?, intentions: [], chakras: { kok: 1..5 } }
 */
export function recipe(input, calc, take = 4) {
  const W = calc.weights, score = {}, facts = [];
  const add = (key, label, detail, stones, weight) => {
    // Listenin ilk taşı ana taştır: 1, ½, ¼ oranında puan alır.
    stones.forEach((s, i) => {
      const pts = weight / 2 ** i;
      (score[s] ||= { stone: s, points: 0, reasons: [] }).points += pts;
      score[s].reasons.push({ key, label, pts });
    });
    facts.push({ key, label, detail, stones });
  };
  const { y, m, d } = input;
  let chart = null;
  if (y && m && d) {
    chart = sky(input);
    add("sun", "Güneş burcu", chart.sun.sign, calc.zodiac[chart.sun.sign].stones, W.sun);
    if (chart.moon.sure) add("moon", "Ay burcu", chart.moon.sign, calc.zodiac[chart.moon.sign].stones, W.moon);
    if (chart.rising) add("rising", "Yükselen", chart.rising.sign, calc.zodiac[chart.rising.sign].stones, W.rising);
    const lp = lifePath(y, m, d);
    add("path", "Yaşam yolu", lp, calc.numbers[lp].stones, W.path);
    add("month", "Doğum ayı", m, [calc.months[m - 1].stone], W.month);
    const wd = weekday(y, m, d);
    add("weekday", "Doğduğun gün", wd, calc.weekdays[wd].stones, W.weekday);
  }
  const nn = input.name && nameNumber(input.name);
  if (nn) add("name", "İsim sayısı", nn, calc.numbers[nn].stones, W.name);
  const ints = input.intentions || [];
  ints.forEach((k) => add("intention", "Niyet", k, calc.intentions[k], W.intention / ints.length));
  // Yalnız gerçekten düşük (≤ 3) işaretlenen merkezler desteklenir; en düşük iki tanesi.
  const low = Object.entries(input.chakras || {}).filter(([, v]) => v <= 3).sort((a, b) => a[1] - b[1]).slice(0, 2);
  low.forEach(([k]) => add("chakra", "Desteklenecek çakra", k, calc.chakras[k].stones, W.chakra / low.length));

  const top = Object.values(score).sort((a, b) => b.points - a.points || a.stone.localeCompare(b.stone)).slice(0, take);
  const sum = top.reduce((a, t) => a + t.points, 0) || 1;
  top.forEach((t) => { t.share = t.points / sum; });
  return { chart, facts, top };
}

/* ───────── Bileklik geometrisi ───────── */

export const FITS = { tam: 0, rahat: 5, bol: 15 };   // bilek ölçüsüne eklenen iç çevre payı (mm)
export const SPACER_MM = 3;

/** Yan yana dizilen parçaların merkezlerinden geçen çemberin yarıçapı (mm): Σ 2·asin(w/2R) = 2π. */
export function ringRadius(widths) {
  const total = widths.reduce((a, b) => a + b, 0);
  let lo = Math.max(...widths) / 2, hi = total;
  for (let i = 0; i < 50; i++) {
    const R = (lo + hi) / 2;
    const a = widths.reduce((s, w) => s + 2 * Math.asin(Math.min(1, w / (2 * R))), 0);
    if (a > 2 * Math.PI) lo = R; else hi = R;
  }
  return (lo + hi) / 2;
}

const widthsFor = (n, mm, spacers) => [...Array(n).fill(mm), ...Array(spacers).fill(SPACER_MM)];
export const innerCircumference = (n, mm, spacers = 0) => 2 * Math.PI * (ringRadius(widthsFor(n, mm, spacers)) - mm / 2);

/** Bilek (mm) ve boncuk (mm) için hedef iç çevreye en yakın boncuk sayısı; bileği sıkan sonuç elenir. */
export function beadCount({ wrist, mm, fit = "rahat", spacers = 0 }) {
  const target = wrist + FITS[fit];
  let best = null;
  for (let n = 6; n < 120; n++) {
    const inner = innerCircumference(n, mm, spacers), diff = Math.abs(inner - target);
    if (inner < wrist - 1) continue;
    if (!best || diff < best.diff) best = { n, inner, diff }; else break;
  }
  return best;
}

export const beadWeight = (mm, density) => (Math.PI / 6) * (mm / 10) ** 3 * density;

/* ───────── Dizilim ───────── */

function counts(parts, n) {
  const sum = parts.reduce((a, p) => a + p.share, 0);
  const rows = parts.map((p) => ({ stone: p.stone, exact: (p.share / sum) * n }));
  rows.forEach((r) => { r.n = Math.floor(r.exact); });
  let left = n - rows.reduce((a, r) => a + r.n, 0);
  [...rows].sort((a, b) => b.exact - b.n - (a.exact - a.n)).forEach((r) => { if (left-- > 0) r.n++; });
  return rows;
}

function spread(parts, n) {
  const rows = counts(parts, n).map((r) => ({ ...r, used: 0 })), out = [];
  for (let i = 0; i < n; i++) {
    let pick = null, best = -Infinity;
    for (const r of rows) {
      if (r.used >= r.n) continue;
      const lag = ((i + 1) * r.n) / n - r.used;
      if (lag > best + 1e-9) { best = lag; pick = r; }
    }
    pick.used++; out.push(pick.stone);
  }
  return out;
}

export const PATTERNS = ["sirali", "simetrik", "ritmik", "gecisli", "serpme"];

/** parts: [{stone, share}] → n uzunluğunda taş dizisi. */
export function arrange(parts, n, pattern = "simetrik", seed = 1) {
  if (!parts.length) return [];
  if (pattern === "sirali") { // örüntü baştan sona aynen tekrar eder: her taştan `rep` tane, listedeki sırayla
    const motif = parts.flatMap((p) => Array(p.rep || 1).fill(p.stone));
    return Array.from({ length: n }, (_, i) => motif[i % motif.length]);
  }
  if (pattern === "gecisli") return counts(parts, n).flatMap((r) => Array(r.n).fill(r.stone));
  if (pattern === "ritmik") return spread(parts, n);
  if (pattern === "serpme") {
    const a = counts(parts, n).flatMap((r) => Array(r.n).fill(r.stone));
    let s = seed * 2654435761 >>> 0;
    const rnd = () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  // Simetrik: ana taş önde (dizinin ortasında), iki yana aynalanır.
  const half = spread(parts, Math.ceil(n / 2));
  const right = half.slice(n % 2 ? 1 : 0);
  return [...half].reverse().concat(right);
}
