import test from "node:test";
import assert from "node:assert/strict";
import { BICIMLER, BICIM, olculer } from "../src/assets/js/bicim.js";
import { bicimGeo, BICIM_ADLARI, CESIT, hacim } from "../src/assets/js/3d/bicim-geo.js";
import * as c from "../src/assets/js/calc.js";
const parcalar = (s) => Array.from({ length: CESIT[s] || 1 }, (_, v) => bicimGeo(s, v));
const kutu = (g) => { const a = [9, 9, 9], b = [-9, -9, -9]; g.pos.forEach((v, i) => { a[i % 3] = Math.min(a[i % 3], v); b[i % 3] = Math.max(b[i % 3], v); }); return [a, b]; };

test("Her kesimin geometrisi, adı ve kodu var", () => {
  assert.deepEqual(BICIMLER.map((b) => b.slug).sort(), [...BICIM_ADLARI].sort());
  assert.equal(new Set(BICIMLER.map((b) => b.kod)).size, BICIMLER.length);
  for (const b of BICIMLER) assert.match(b.kod, /^[a-z]$/);
});
test("Tablodaki uzunluk, yükseklik ve hacim geometriyle aynı", () => {
  for (const b of BICIMLER) {
    const G = parcalar(b.slug), v = G.reduce((a, g) => a + hacim(g), 0) / G.length / (4 / 3 * Math.PI);
    assert.ok(Math.abs(v - b.v) < .015, `${b.slug} hacim ${v}`);
    for (const g of G) {
      assert.ok(g.pos.every(Number.isFinite), b.slug); const [a, z] = kutu(g);
      assert.ok(z[1] <= b.en + .03 && z[1] >= b.en - .05 && -a[1] <= b.en + .03, `${b.slug} en ${a[1]} ${z[1]}`);
      assert.ok(z[2] <= b.yuk + .03 && Math.max(-a[0], z[2]) <= 1.06, `${b.slug} yükseklik ${z[2]}`);
      assert.ok(Math.abs(z[0] - b.boy) < (b.dur === "sark" ? .05 : .2), `${b.slug} boy ${z[0]}`);
    }
  }
});
test("Halkada komşu taşlar birbirine girmez", () => {
  // Her köşe, boncuğun halka merkezinden gördüğü dilimin içinde kalmalı
  for (const b of BICIMLER) for (const mm of [4, 8, 12]) {
    const n = c.beadCount({ wrist: 160, mm, sekil: b.slug }).n, p = c.tablePart(b.slug, mm), R = c.ringRadius(Array(n).fill(p)), yarim = Math.PI / n;
    for (const g of parcalar(b.slug)) for (let i = 0; i < g.pos.length; i += 3) {
      const [x, y, z] = g.pos.slice(i, i + 3).map((v) => (v * mm) / 2), r = b.dur === "serbest" ? -Math.hypot(x, z) : x, a = Math.atan2(Math.abs(y), R + r);
      assert.ok((a - yarim) * R < .06 * mm, `${b.slug} ${mm} mm: ${((a - yarim) * R).toFixed(2)} mm taşıyor`);
    }
  }
});
test("Her kesim, çap ve bilekte ölçüye oturan bir adet vardır", () => {
  for (const b of BICIMLER) for (const mm of [4, 6, 8, 10, 12]) for (let w = 120; w <= 220; w += 5) for (const spacers of [0, 6]) for (const fit of ["tam", "bol"]) {
    const o = { wrist: w, mm, fit, spacers }, r = c.beadCount({ ...o, sekil: b.slug });
    const f = c.fitOf(Array(r.n).fill(b.slug), o); assert.ok(f.tamam, `${b.slug} ${mm} ${w} ${spacers} ${fit}: ${f.fark}`);
    assert.ok(!c.fitOf(Array(r.n + 3 + Math.ceil(12 / (b.en * mm))).fill(b.slug), o).tamam);
  }
});
test("Boş yuvalar kesime göre çoğalır, azalır; dolu taşların sırası bozulmaz", () => {
  const o = { wrist: 160, mm: 8, fit: "rahat", spacers: 0, bos: "yuvarlak" }, n = c.beadCount(o).n, bos = Array(n).fill(null);
  assert.equal(c.fitSlots(bos, o), bos);
  const teker = c.fitSlots(bos, { ...o, bos: "teker" }); assert.equal(teker.length, c.beadCount({ ...o, sekil: "teker" }).n);
  const a = [...bos]; a[2] = { id: 1, shape: "silindir" }; a[9] = { id: 2, shape: "silindir" };
  const b = c.fitSlots(a, o), fark = (bosluk) => Math.abs(c.fitOf(["silindir", "silindir", ...Array(bosluk).fill("yuvarlak")], o).fark), k = b.length - 2;
  assert.ok(b.length < n && fark(k) <= fark(k - 1) && fark(k) <= fark(k + 1)); assert.deepEqual(b.filter(Boolean).map((x) => x.id), [1, 2]);
  for (const bosk of ["teker", "fici", "yuvarlak"]) { const d = c.fitSlots(a, { ...o, bos: bosk }); assert.deepEqual(d.filter(Boolean).map((x) => x.id), [1, 2]); assert.ok(c.fitOf(d.map((x) => x?.shape || bosk), o).tamam); }
  const dolu = Array.from({ length: n }, (_, i) => ({ id: i, shape: i < 4 ? "teker" : "yuvarlak" })), e = c.fitSlots(dolu, { ...o, yer: 3 });
  assert.ok(e.length > n && e[4] === null && e.at(-1)); // kısalan yerde yuva açılır
});
test("Tam açılan bir tasarımda fazladan yuva çıkmaz", () => {
  for (const dizi of [["damla", "prizma", "fici"], ["silindir", "teker"], ["yuvarlak"], ["kristal-uc", "rondel"]]) for (const mm of [4, 6, 8, 10, 12]) for (const wrist of [140, 160, 185]) {
    const o = { wrist, mm, fit: "rahat", spacers: 0 }, n = c.beadCount({ ...o, sekil: (i) => dizi[i % dizi.length] }).n, a = Array.from({ length: n }, (_, i) => ({ id: i, shape: dizi[i % dizi.length] }));
    assert.ok(c.fitOf(a.map((b) => b.shape), o).tamam); for (const bos of dizi) assert.equal(c.fitSlots(a, { ...o, bos }).length, n, `${dizi} ${mm} ${wrist} ${bos}`);
  }
});
test("Ölçü yazısı", () => { assert.equal(olculer("yuvarlak", 8), "8 mm"); assert.equal(olculer("rondel", 8), "8 × 5 mm"); assert.equal(olculer("silindir", 8), "8 × 12 mm"); assert.equal(BICIM.kup.en, 1); });
