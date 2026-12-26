// Boncuk biçimlerinin geometrisi. Saf hesap: three.js gerekmez, Node testlerinde de çalışır.
// Birim: boncuk çapının yarısı = 1. Eksenler: +Y ip yönü, +X bilekliğin dışı, +Z masadan yukarı (yassı taşların yüzü).
// Dönen değer: { pos: [x,y,z,…], idx: [i,…] | null }. idx yoksa yüzler düzdür (kesme taş).

const DELIK = .13, PI2 = Math.PI * 2;

/* ───────── Yapı taşları ───────── */

/** Dönel gövde. pts: [yarıçap, y] alttan üste. */
function donel(pts, seg = 40) {
  const pos = [], idx = [], m = pts.length;
  for (let k = 0; k < seg; k++) { const a = (k / seg) * PI2, c = Math.cos(a), s = Math.sin(a); for (const [r, y] of pts) pos.push(c * r, y, s * r); }
  for (let k = 0; k < seg; k++) for (let i = 0; i < m - 1; i++) { const a = k * m + i, b = ((k + 1) % seg) * m + i; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  return { pos, idx };
}

/** Yassı, kabarık taş. cizgi: dış hat noktaları (saat yönünün tersine), merkezden her noktası görünmeli. */
function yastik(cizgi, { T, a = 2, b = .5, merkez = [0, 0], halka = 14, oyma = null }) {
  const n = cizgi.length, pos = [], idx = [], [cx, cy] = merkez, nokta = (rho, i, yuz) => {
    const x = cx + (cizgi[i][0] - cx) * rho, y = cy + (cizgi[i][1] - cy) * rho, z = T * (1 - rho ** a) ** b;
    pos.push(x, y, yuz * z * (oyma ? oyma(x, y, rho) : 1));
  };
  for (const yuz of [1, -1]) { pos.push(cx, cy, yuz * T * (oyma ? oyma(cx, cy, 0) : 1)); for (let h = 1; h < halka; h++) { const rho = Math.sin((h / halka) * Math.PI / 2); for (let i = 0; i < n; i++) nokta(rho, i, yuz); } }
  const kenar = pos.length / 3; for (let i = 0; i < n; i++) nokta(1, i, 1);
  const boy = 1 + (halka - 1) * n, at = (yuz, h, i) => (h === halka ? kenar + (i % n) : yuz * boy + 1 + (h - 1) * n + (i % n));
  const uc = (yuz, p, q, r) => (yuz ? idx.push(p, r, q) : idx.push(p, q, r));
  for (const yuz of [0, 1]) for (let i = 0; i < n; i++) {
    uc(yuz, yuz * boy, at(yuz, 1, i), at(yuz, 1, i + 1));
    for (let h = 1; h < halka; h++) { const A = at(yuz, h, i), B = at(yuz, h, i + 1), C = at(yuz, h + 1, i), D = at(yuz, h + 1, i + 1); uc(yuz, A, C, B); uc(yuz, B, C, D); }
  }
  return { pos, idx };
}

/** Yönü verilen noktaya taşıyan fonksiyonla kapalı, pürüzsüz yüzey. */
function kure(f, seg = 32, sat = 20) {
  const pos = [...f(0, -1, 0)], idx = [];
  for (let j = 1; j < sat; j++) { const t = (j / sat) * Math.PI; for (let k = 0; k < seg; k++) { const a = (k / seg) * PI2; pos.push(...f(Math.sin(t) * Math.cos(a), -Math.cos(t), Math.sin(t) * Math.sin(a))); } }
  pos.push(...f(0, 1, 0)); const son = pos.length / 3 - 1, at = (j, k) => 1 + (j - 1) * seg + (k % seg);
  for (let k = 0; k < seg; k++) {
    idx.push(0, at(1, k), at(1, k + 1), son, at(sat - 1, k + 1), at(sat - 1, k));
    for (let j = 1; j < sat - 1; j++) idx.push(at(j, k), at(j + 1, k), at(j, k + 1), at(j, k + 1), at(j + 1, k), at(j + 1, k + 1));
  }
  return { pos, idx };
}

/** Yarım uzayların kesişimi: taş ustasının her kesiği bir düzlem. duzlem: [nx, ny, nz, d], n·p ≤ d tarafı kalır. */
export function kes(duzlemler) {
  const D = duzlemler.map(([x, y, z, d]) => { const l = Math.hypot(x, y, z); return [x / l, y / l, z / l, d / l]; }), pos = [];
  D.forEach(([x, y, z, d], i) => {
    const e = Math.abs(x) < .8 ? [1, 0, 0] : [0, 1, 0], cap = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    let u = cap(e, [x, y, z]); const l = Math.hypot(...u); u = u.map((c) => c / l); const v = cap([x, y, z], u), B = 20;
    let p = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([s, t]) => [0, 1, 2].map((k) => [x, y, z][k] * d + u[k] * s * B + v[k] * t * B));
    for (let j = 0; j < D.length && p.length; j++) {
      if (j === i) continue; const [a, b, c, g] = D[j], uz = p.map((q) => a * q[0] + b * q[1] + c * q[2] - g), out = [];
      for (let k = 0; k < p.length; k++) {
        const m = (k + 1) % p.length; if (uz[k] <= 1e-9) out.push(p[k]);
        if ((uz[k] > 1e-9) !== (uz[m] > 1e-9)) { const t = uz[k] / (uz[k] - uz[m]); out.push(p[k].map((w, h) => w + (p[m][h] - w) * t)); }
      }
      p = out;
    }
    for (let k = 1; k < p.length - 1; k++) pos.push(...p[0], ...p[k], ...p[k + 1]);
  });
  return { pos, idx: null };
}
const esle = (g, f) => { for (let i = 0; i < g.pos.length; i += 3) { const p = f(g.pos[i], g.pos[i + 1], g.pos[i + 2]); g.pos[i] = p[0]; g.pos[i + 1] = p[1]; g.pos[i + 2] = p[2]; } return g; };

/** Y ekseni çevresinde n kesik; her kesik (r1,y1)–(r2,y2) doğrusundan geçer. kay: yarım adım kaydırma. */
const cevre = (n, kay, r1, y1, r2, y2) => { let a = y2 - y1, b = r1 - r2; if (a < 0) { a = -a; b = -b; } return Array.from({ length: n }, (_, k) => { const t = ((k + kay) / n) * PI2; return [Math.cos(t) * a, b, Math.sin(t) * a, a * r1 + b * y1]; }); };
const ikiz = (l) => [...l, ...l.map(([x, y, z, d]) => [x, -y, z, d])];
const kapak = (h, alt = h) => [[0, 1, 0, h], [0, -1, 0, alt]];
/** Yassı kesme taş: dış hattın her kenarı dik kesilir (kenar), üstüne ve altına eğik yüz açılır (pah). */
function yassi(cizgi, { T, kenar, pah }) {
  const n = cizgi.length, L = [[0, 0, 1, T], [0, 0, -1, T]];
  for (let i = 0; i < n; i++) { const [x1, y1] = cizgi[i], [x2, y2] = cizgi[(i + 1) % n], l = Math.hypot(x2 - x1, y2 - y1), a = (y2 - y1) / l, b = (x1 - x2) / l, d = a * x1 + b * y1; L.push([a, b, 0, d]); for (const s of [1, -1]) L.push([a * (T - kenar), b * (T - kenar), s * pah, d * (T - kenar) + pah * kenar]); }
  return kes(L);
}
const rasgele = (s) => () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/** Kutuya oturtur: |x| ≤ X, |y| ≤ Y, |z| ≤ Z. */
function oturt(g, X, Y, Z) { const a = [9, 9, 9], b = [-9, -9, -9]; g.pos.forEach((v, i) => { a[i % 3] = Math.min(a[i % 3], v); b[i % 3] = Math.max(b[i % 3], v); }); const o = [X, Y, Z]; g.pos = g.pos.map((v, i) => ((v - (a[i % 3] + b[i % 3]) / 2) / ((b[i % 3] - a[i % 3]) / 2)) * o[i % 3]); return g; }

/** Delikli donel profil: superelips. p: yanaklar, q: yüzler ne kadar dolgun. */
const simit = (en, p, q, adim = 26) => { const u = Math.acos(DELIK ** (p / 2)), pts = []; for (let i = 0; i <= adim; i++) { const t = -u + (i / adim) * 2 * u; pts.push([Math.cos(t) ** (2 / p), Math.sign(t) * en * Math.abs(Math.sin(t)) ** (2 / q)]); } const y = pts.at(-1)[1]; return [[DELIK, -y * .75], ...pts, [DELIK, y * .75]]; };
/** Köşeleri k yarıçapıyla yuvarlatılmış silindirik profil; govde(y): yükseklikteki yarıçap. */
function govde(en, k, r, adim = 12) {
  const pts = [[DELIK, -en * .8], [DELIK, -en]], R = r(en - k); for (let i = 0; i <= 6; i++) { const a = (i / 6) * Math.PI / 2; pts.push([R - k + Math.sin(a) * k, -en + k - Math.cos(a) * k]); }
  for (let i = 1; i < adim; i++) { const y = -en + k + (i / adim) * 2 * (en - k); pts.push([r(y), y]); }
  for (let i = 6; i >= 0; i--) { const a = (i / 6) * Math.PI / 2; pts.push([R - k + Math.sin(a) * k, en - k + Math.cos(a) * k]); } pts.push([DELIK, en], [DELIK, en * .8]); return pts;
}
const cember = (n, f) => Array.from({ length: n }, (_, i) => { const t = (i / n) * PI2; return f(Math.cos(t), Math.sin(t), t); });
/** Sivri uçlu yay çifti (mekik): x0–x1 arası, en geniş yarım en 1. */
const mekikHat = (n, x0, x1, us = 1) => { const f = (u) => Math.sin(Math.PI * u) ** us, ust = [], alt = []; for (let i = 0; i < n; i++) { const u = i / n; ust.push([x1 + (x0 - x1) * u, f(u)]); alt.push([x0 + (x1 - x0) * u, -f(u)]); } return [...ust, ...alt]; };

/* ───────── Biçimler ───────── */
const CIZ = {
  yuvarlak() { const a0 = Math.asin(DELIK + .035), pts = [[DELIK, -.7], [DELIK, -.955]]; for (let i = 0; i <= 30; i++) { const a = a0 + (i / 30) * (Math.PI - 2 * a0); pts.push([Math.sin(a), -Math.cos(a)]); } return donel([...pts, [DELIK, .955], [DELIK, .7]]); },
  kesme() { // 64 yüzlü kesme: kuşak, iki sıra taç, küçük tabla
    const s = (n, kay, lat) => { const c = Math.cos(lat), y = Math.sin(lat); return Array.from({ length: n }, (_, k) => { const t = ((k + kay) / n) * PI2; return [Math.cos(t) * c, y, Math.sin(t) * c, .965]; }); };
    return kes([...s(12, 0, 0), ...ikiz(s(12, .5, .5)), ...ikiz(s(8, 0, 1)), ...kapak(.985)]);
  },
  rondel: () => donel(simit(.62, 2.2, 2.5)),
  "kesme-rondel": () => kes([...cevre(12, 0, 1, -.1, 1, .1), ...ikiz(cevre(12, .5, 1.01, .08, .82, .42)), ...ikiz(cevre(12, 0, .84, .4, .42, .64)), ...kapak(.64)]),
  teker: () => donel(govde(.4, .09, () => 1, 2), 48),
  kup() { const L = []; for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) for (const k of [-1, 0, 1]) { const m = Math.abs(i) + Math.abs(j) + Math.abs(k); if (m) L.push([i, j, k, [0, 1, 1.86, 2.62][m]]); } return kes(L); },
  silindir: () => kes([...cevre(6, 0, .9, -1, .9, 1), ...cevre(6, .5, .985, -1, .985, 1), ...ikiz(cevre(6, 0, .92, 1.1, .5, 1.5)), ...ikiz(cevre(6, .5, 1, 1.14, .56, 1.5)), ...kapak(1.5)]),
  fici: () => donel(govde(1.5, .16, (y) => .64 + .36 * (1 - (y / 1.5) ** 2), 22)),
  prizma: () => kes([...cevre(6, 0, .9, -1, .9, 1), ...ikiz(cevre(6, 0, .92, .34, .34, 1.15)), ...ikiz(cevre(6, .5, 1, .4, .4, 1.15)), ...kapak(1.15)]),
  oval: () => yastik(cember(56, (c, s) => [c, 1.3 * s]), { T: .62 }),
  dikdortgen: () => yassi([[1, -1.08], [1, 1.08], [.7, 1.4], [-.7, 1.4], [-1, 1.08], [-1, -1.08], [-.7, -1.4], [.7, -1.4]], { T: .55, kenar: .16, pah: .5 }),
  madalyon: () => yastik(cember(56, (c, s) => [c, s]), { T: .5, a: 3.2, b: .55 }),
  altigen: () => yassi(cember(6, (c, s, t) => [Math.cos(t + Math.PI / 6), Math.sin(t + Math.PI / 6)]), { T: .46, kenar: .14, pah: .42 }),
  yonca: () => yastik(cember(96, (c, s, t) => { const k = t - Math.round(t / (Math.PI / 2)) * (Math.PI / 2), r = .47 * Math.cos(k) + Math.sqrt(.53 ** 2 - (.47 * Math.sin(k)) ** 2); return [c * r, s * r]; }), { T: .42, a: 5, b: .6, halka: 18 }),
  kalp: () => yastik(Array.from({ length: 96 }, (_, i) => { const t = (i / 96) * PI2; return [-(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t) + 2.5) / 16, -Math.sign(Math.sin(t)) * Math.abs(Math.sin(t)) ** 2.2]; }), { T: .52, a: 2.6, b: .55, halka: 18 }),
  yildiz: () => yastik(cember(100, (c, s, t) => { const g = Math.PI / 5, k = Math.abs(((t % (2 * g)) + 2 * g) % (2 * g) - g) / g, h = .53, a = g * (1 - k), r = (h * Math.sin(g)) / (h * Math.sin(g - a) + Math.sin(a)), y = 1 / .951; return [c * r * y, s * r * y]; }).map(([x, y], i, l) => { const p = l[(i + 99) % 100], q = l[(i + 1) % 100]; return [(p[0] + 2 * x + q[0]) / 4, (p[1] + 2 * y + q[1]) / 4]; }), { T: .4, a: 2.4, b: .7, halka: 18 }),
  timbil(v = 0) { // yuvarlanmış, düzensiz taş
    const r = rasgele(11 + v * 97), d = Array.from({ length: 7 }, () => { const t = r() * PI2, z = r() * 2 - 1, k = Math.sqrt(1 - z * z); return [k * Math.cos(t), z, k * Math.sin(t), .1 + r() * .2]; });
    return oturt(kure((x, y, z) => { let k = 1 / (Math.abs(x) ** 2.7 + Math.abs(y) ** 2.7 + Math.abs(z) ** 2.7) ** (1 / 2.7); for (const [a, b, c, g] of d) k -= g * Math.max(0, a * x + b * y + c * z) ** 3; return [x * k, y * k, z * k]; }), .96, 1.25, .76);
  },
  ham(v = 0) { // kırık yüzlü, işlenmemiş parça
    const r = rasgele(5 + v * 131), L = [[1, .1, 0, 1], [-1, .1, .1, 1], [0, 1, .2, 1.1], [.1, -1, 0, 1.1], [.1, 0, 1, .85], [0, .1, -1, .85]];
    for (let i = 0; i < 13; i++) { const t = r() * PI2, z = r() * 1.7 - .85, k = Math.sqrt(1 - z * z); L.push([k * Math.cos(t), z, k * Math.sin(t), .84 + r() * .2]); } return oturt(kes(L), .94, 1.1, .78);
  },
  damla() { const m = 1.35, N = 34, x = (t) => Math.sin(t) * Math.sin(t / 2) ** m; let mx = 0; for (let i = 0; i < 400; i++) mx = Math.max(mx, x((i / 400) * Math.PI)); const pts = []; for (let i = 0; i <= N; i++) { const t = Math.PI * (1 - i / N), r = x(t) / mx; if (r > DELIK) pts.push([r, Math.cos(t) * 1.4]); } const orta = (pts[0][1] + pts.at(-1)[1]) / 2; return donel([[DELIK, pts[0][1] * .8], [DELIK, pts[0][1] - .01], ...pts, [DELIK, pts.at(-1)[1] + .04], [DELIK, pts.at(-1)[1] * .8]].map(([r, y]) => [r, y - orta])); },
  /* Tepesinden delikli, dışa sarkan kesimler: delik ekseni x = 0'dan geçer, taş +X'e uzanır */
  briyolet() {
    const P = [[.2, -.42], [.52, .5], [.88, 1.3], [1, 1.85], [.86, 2.45], [.45, 2.86]], L = [[0, 1, 0, 2.9], [0, -1, 0, .42]];
    P.slice(1).forEach((p, i) => L.push(...cevre(9, (i % 2) / 2, P[i][0], P[i][1], p[0], p[1])));
    return esle(kes(L), (x, y, z) => [y, -x, z * .62]);
  },
  mekik: () => yassi(mekikHat(6, -.5, 3.2, .82), { T: .46, kenar: .1, pah: .85 }),
  trapez: () => yassi([[-.42, .5], [-.42, -.5], [-.2, -.68], [2.4, -1], [2.66, -.78], [2.66, .78], [2.4, 1], [-.2, .68]], { T: .42, kenar: .14, pah: .42 }),
  ucgen: () => yassi([[-.45, .16], [-.45, -.16], [1.3, -1], [1.62, -.82], [1.74, -.3], [1.74, .3], [1.62, .82], [1.3, 1]], { T: .48, kenar: .12, pah: .55 }),
  yaprak() { // oyma damarlı yaprak
    return yastik(mekikHat(40, -.5, 2.7, .72), { T: .34, a: 2.4, b: .6, merkez: [1.1, 0], halka: 26, oyma: (x, y, rho) => { const orta = Math.exp(-((y / .07) ** 2)), k = ((x - Math.abs(y) * .75) * 2.1) % 1, yan = Math.exp(-((((k + 1) % 1 - .5) / .13) ** 2)) * Math.min(1, Math.abs(y) * 5); return 1 - Math.max(orta * .5, yan * .32) * (1 - rho ** 8); } });
  },
  "kristal-uc": () => esle(kes([...cevre(6, 0, .8, 0, .8, 1), ...cevre(6, 0, .82, 3, .02, 4), ...cevre(6, 0, .82, -.2, .02, -.8)]), (x, y, z) => [y, -x, z]),
};
export const CESIT = { timbil: 4, ham: 4 }; // düzensiz taşlarda birbirinden farklı parça sayısı
export const bicimGeo = (slug, v = 0) => (CIZ[slug] || CIZ.yuvarlak)(v);
export const BICIM_ADLARI = Object.keys(CIZ);

/** Kapalı yüzeyin hacmi (işaretli dörtyüzlüler toplamı). */
export function hacim({ pos, idx }) { let v = 0; const n = idx ? idx.length : pos.length / 3, p = (i) => { const k = (idx ? idx[i] : i) * 3; return [pos[k], pos[k + 1], pos[k + 2]]; }; for (let i = 0; i < n; i += 3) { const [a, b, c] = [p(i), p(i + 1), p(i + 2)]; v += a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0]); } return v / 6; }
