// Test düzeneği: Worker'ı bellekteki SQLite, sahte R2 ve sahte statik dosyalarla çalıştırır.
import assert from "node:assert/strict"; import { createHash } from "node:crypto"; import { readFileSync, readdirSync } from "node:fs";
const sqlite = await import("node:sqlite").catch(() => null);
export const secenek = { skip: sqlite ? false : "node:sqlite için Node 22.5+ gerekir" };
export const { default: worker } = await import("../worker/index.js");

/* D1'in kullandığımız yüzü */
function d1(db) {
  const hazir = (sql, v = []) => ({ bind: (...x) => hazir(sql, x), calistir() { const s = db.prepare(sql); if (s.columns().length) return { results: s.all(...v).map((r) => ({ ...r })), meta: { changes: 0 } }; return { results: [], meta: { changes: Number(s.run(...v).changes) } }; }, async all() { return this.calistir(); }, async run() { return this.calistir(); }, async first() { return this.calistir().results[0] ?? null; } });
  return { prepare: (sql) => hazir(sql), async batch(l) { db.exec("BEGIN"); try { const r = l.map((s) => s.calistir()); db.exec("COMMIT"); return r; } catch (e) { db.exec("ROLLBACK"); throw e; } } };
}
/* R2'nin kullandığımız yüzü */
const r2 = () => { const m = new Map(); return { m, async put(k, v, o) { m.set(k, { v, o }); }, async get(k) { return m.has(k) ? { body: m.get(k).v } : null; }, async delete(l) { for (const k of [l].flat()) m.delete(k); } }; };
const STATIK = '<title>statik</title><ul data-kategoriler><li><a href="/koleksiyon/">Tüm koleksiyon</a></li></ul>';
const ASSETS = { async fetch(r) { const y = new URL(r.url).pathname; return y === "/data/surum.json" ? Response.json({ surum: "deneme" }) : ["/hakkimizda/", "/iletisim/", "/odeme/"].includes(y) ? new Response(STATIK) : new Response("yok", { status: 404 }); } };
export async function kur() {
  const db = new sqlite.DatabaseSync(":memory:"), klasor = new URL("../migrations/", import.meta.url); for (const f of readdirSync(klasor).sort()) db.exec(readFileSync(new URL(f, klasor), "utf8"));
  db.prepare("INSERT INTO settings VALUES ('panel_hash', ?)").run(createHash("sha256").update("gizli").digest("hex"));
  const env = { DB: d1(db), FOTO: r2(), ASSETS }, isler = [], ctx = { waitUntil: (i) => isler.push(i) }; let cerez = "";
  const cagir = async (yol, veri) => { const form = veri instanceof FormData, r = await worker.fetch(new Request(`https://x.test/api/${yol}`, veri === undefined ? { headers: { Cookie: cerez } } : { method: "POST", headers: { ...(form ? {} : { "Content-Type": "application/json" }), Origin: "https://x.test", Cookie: cerez }, body: form ? veri : JSON.stringify(veri) }), env, ctx); await Promise.all(isler.splice(0)); if (r.headers.get("Set-Cookie")) cerez = r.headers.get("Set-Cookie").split(";")[0]; return { durum: r.status, ...(await r.json()) }; };
  await cagir("panel/giris", { sifre: "gizli" });
  const p = async (yol, veri) => { const r = await cagir(`panel/${yol}`, veri); assert.ok(r.durum < 300, `${yol}: ${r.durum} ${r.hata}`); return r; };
  /* Defter ile bakiye her an tutmalı */
  const denk = () => { for (const s of db.prepare("SELECT s.key, s.qty, s.value, SUM(m.delta) d, SUM(m.value) v FROM stock s LEFT JOIN stock_moves m ON m.key = s.key GROUP BY s.key").all()) assert.deepEqual([s.qty, s.value], [s.d, s.v], s.key); };
  const stok = (k) => { denk(); const s = db.prepare("SELECT qty, value FROM stock WHERE key = ?").get(k); return s ? [s.qty, s.value] : null; };
  const al = async (yol, o) => { const r = await worker.fetch(new Request(`https://x.test${yol}`, { redirect: "manual", ...o }), env, ctx); return { durum: r.status, tur: r.headers.get("Content-Type"), basliklar: r.headers, metin: await r.text() }; };
  return { db, env, cagir, p, al, stok };
}
