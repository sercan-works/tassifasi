// Küçük şablon yardımcıları: kaçışlı HTML, para biçimi, vurgu.

class Safe {
  constructor(s) { this.s = s; }
  toString() { return this.s; }
}

export const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

function render(v) {
  if (v == null || v === false) return "";
  if (v instanceof Safe) return v.s;
  if (Array.isArray(v)) return v.map(render).join("");
  return esc(v);
}

/** Etiketli şablon: değerleri kaçışlar; html`` ya da raw() ile gelenleri olduğu gibi bırakır. */
export function html(strings, ...vals) {
  let out = strings[0];
  vals.forEach((v, i) => { out += render(v) + strings[i + 1]; });
  return new Safe(out);
}

export const raw = (s) => new Safe(String(s));

/** "Doğanın *şifası*" → Doğanın <em>şifası</em> */
export const emph = (s) => raw(esc(s).replace(/\*(.+?)\*/g, "<em>$1</em>"));

const nf = new Intl.NumberFormat("tr-TR");
export const money = (n) => (n == null ? "Fiyat sorunuz" : `${nf.format(n)} ₺`);
