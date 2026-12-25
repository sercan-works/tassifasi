import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as c from "../src/assets/js/calc.js";
const calc = JSON.parse(readFileSync(new URL("../src/data/calc.json", import.meta.url)));
const near = (a, b, e) => assert.ok(Math.abs(a - b) < e, `${a} ≉ ${b}`);

test("Güneş: Meeus örnek 25.a (1992-10-13)", () => near(c.sunLongitude(2448908.5), 199.906, 0.02));
test("Ay: Meeus örnek 47.a (1992-04-12)", () => near(c.moonLongitude(2448724.5), 133.163, 0.1));
test("Güneş doğarken yükselen ≈ Güneş boylamı", () => {
  // Ekinoks, 0° boylam, 06:00 UT civarı (zaman denklemi ~7 dk)
  const jd = c.julian(Date.UTC(2024, 2, 20, 6, 7));
  const diff = ((c.ascendant(jd, 40, 0) - c.sunLongitude(jd) + 540) % 360) - 180;
  near(diff, 0, 2);
});
test("Türkiye saat dilimi geçmişi", () => {
  assert.equal(new Date(c.istanbulToUTC(1990, 1, 15, 12)).getUTCHours(), 10); // kış, +2
  assert.equal(new Date(c.istanbulToUTC(1990, 7, 15, 12)).getUTCHours(), 9);  // yaz, +3
  assert.equal(new Date(c.istanbulToUTC(2020, 1, 15, 12)).getUTCHours(), 9);  // kalıcı +3
});
test("Burç değişim günü saat olmadan kesin değildir", () => {
  assert.equal(c.sky({ y: 2024, m: 3, d: 20 }).sun.sure, false);
  assert.equal(c.sky({ y: 2024, m: 3, d: 28 }).sun.sign, "koc");
});
test("Numeroloji", () => {
  assert.equal(c.lifePath(1990, 5, 14), 11); // 14→5, 5, 1990→19→10→1 ⇒ 11
  assert.equal(c.nameNumber("Şule"), c.nameNumber("SULE"));
  assert.equal(c.nameNumber("Işıl İnci"), c.nameNumber("ISIL INCI"));
  assert.equal(c.nameNumber("  "), null);
});
test("Boncuk sayısı ölçüye uyar", () => {
  for (const mm of [4, 6, 8, 10, 12]) for (let w = 130; w <= 220; w += 5) for (const spacers of [0, 2, 4, 6]) for (const fit of ["tam", "rahat", "bol"]) {
    const r = c.beadCount({ wrist: w, mm, fit, spacers });
    assert.ok(r.inner >= w - 1 && r.inner - (w + c.FITS[fit]) <= mm, `${mm} ${w} ${spacers} ${fit}: ${r.inner}`);
  }
  near(c.ringRadius(Array(6).fill(10)), 10, 1e-6); // altıgen
});
test("Dizilimler tam n boncuk üretir, simetrik olan aynalanır", () => {
  const parts = [{ stone: "a", share: .5 }, { stone: "b", share: .3 }, { stone: "c", share: .2 }];
  for (const p of c.PATTERNS) for (let n = 6; n < 60; n++) assert.equal(c.arrange(parts, n, p, 3).length, n);
  for (const n of [23, 24]) { const a = c.arrange(parts, n); assert.deepEqual(a, [...a].reverse()); }
});
test("Tekrar eden dizilim listedeki sırayı korur", () => {
  assert.equal(c.arrange([{ stone: "a", rep: 2 }, { stone: "b", rep: 1 }], 7, "sirali").join(""), "aabaaba");
});
test("Tarif: her gün geçerli taş ve toplamı 1 olan pay", () => {
  for (let i = 0; i < 366 * 3; i += 5) {
    const dt = new Date(Date.UTC(1985, 0, 1 + i * 11));
    const r = c.recipe({ y: dt.getUTCFullYear(), m: dt.getUTCMonth() + 1, d: dt.getUTCDate(), time: [8, 30], coords: [40.35, 27.97], name: "Ayşe", intentions: ["huzur"], chakras: { kok: 1, tac: 5 } }, calc);
    assert.equal(r.top.length, 4);
    near(r.top.reduce((a, t) => a + t.share, 0), 1, 1e-9);
    r.top.forEach((t) => assert.ok(calc.beads[t.stone]));
  }
});
