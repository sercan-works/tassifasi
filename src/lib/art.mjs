// Taş Şifası — ürün ve taş illüstrasyonları (SVG).
// Gerçek fotoğraf gelene kadar her ürün, taşın renk paleti ve dokusuyla çizilir.
// Çıktı 240×240 viewBox'lı, kendi içinde bağımsız bir SVG dosyasıdır.

const COPPER = "#A8693F";
const INK = "#1F3D2B";

const f = (n) => +n.toFixed(1);

function rng(seed) {
  let h = 2166136261 >>> 0;
  for (const c of String(seed)) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  return () => {
    h ^= h << 13; h >>>= 0;
    h ^= h >>> 17;
    h ^= h << 5; h >>>= 0;
    return (h % 1000003) / 1000003;
  };
}

function hex(c) {
  const n = parseInt(c.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export function mix(a, b, t) {
  const A = hex(a), B = hex(b);
  return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, "0")).join("");
}

function star(cx, cy, r, fill = COPPER) {
  const i = r * 0.26;
  return `<path d="M${f(cx)} ${f(cy - r)}L${f(cx + i)} ${f(cy - i)}L${f(cx + r)} ${f(cy)}L${f(cx + i)} ${f(cy + i)}L${f(cx)} ${f(cy + r)}L${f(cx - i)} ${f(cy + i)}L${f(cx - r)} ${f(cy)}L${f(cx - i)} ${f(cy - i)}Z" fill="${fill}"/>`;
}

/* ---------- Doku (pattern) tanımları ---------- */
function texture(id, stone, rand) {
  const { palette: p, pattern } = stone;
  const a = p.accent || "#ffffff";
  let body = "";
  switch (pattern) {
    case "glitter":
      for (let i = 0; i < 140; i++) body += `<circle cx="${f(rand() * 240)}" cy="${f(rand() * 240)}" r="${f(0.5 + rand() * 1.1)}" fill="${a}" opacity="${f(0.45 + rand() * 0.5)}"/>`;
      break;
    case "flecks":
      for (let i = 0; i < 70; i++) {
        const x = rand() * 240, y = rand() * 240, r = 0.7 + rand() * 1.9;
        body += `<path d="M${f(x - r)} ${f(y)}L${f(x)} ${f(y - r * 0.8)}L${f(x + r)} ${f(y + r * 0.2)}L${f(x + r * 0.2)} ${f(y + r)}Z" fill="${a}" opacity="${f(0.6 + rand() * 0.4)}"/>`;
      }
      break;
    case "chatoyant":
      for (let i = 0; i < 16; i++) {
        const y = i * 16 - 4 + rand() * 6, amp = 4 + rand() * 6, w = 3 + rand() * 6;
        const col = i % 2 ? a : p.dark;
        body += `<path d="M-10 ${f(y)}C60 ${f(y - amp)} 120 ${f(y + amp)} 250 ${f(y - amp * 0.5)}" stroke="${col}" stroke-width="${f(w)}" fill="none" opacity="${f(i % 2 ? 0.55 : 0.32)}"/>`;
      }
      break;
    case "striated":
      for (let x = 0; x < 240; x += 4 + rand() * 4) body += `<path d="M${f(x)} 0V240" stroke="${p.light}" stroke-width="${f(0.5 + rand())}" opacity="${f(0.12 + rand() * 0.18)}"/>`;
      break;
    case "metallic":
    case "glossy": {
      const strong = pattern === "metallic" ? 0.75 : 0.5;
      body = `<linearGradient id="${id}g" x1="0" y1="0" x2="1" y2="1"><stop offset=".25" stop-color="#fff" stop-opacity="0"/><stop offset=".42" stop-color="#fff" stop-opacity="${strong}"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset=".78" stop-color="#fff" stop-opacity="0"/><stop offset=".86" stop-color="#fff" stop-opacity="${strong * 0.35}"/><stop offset=".95" stop-color="#fff" stop-opacity="0"/></linearGradient><rect width="240" height="240" fill="url(#${id}g)"/>`;
      break;
    }
    case "sheen": {
      const b = p.accent2 || a;
      body = `<linearGradient id="${id}g" x1="0" y1=".15" x2="1" y2=".85"><stop offset=".18" stop-color="${a}" stop-opacity="0"/><stop offset=".42" stop-color="${a}" stop-opacity=".75"/><stop offset=".58" stop-color="${b}" stop-opacity=".55"/><stop offset=".78" stop-color="${b}" stop-opacity="0"/></linearGradient><rect width="240" height="240" fill="url(#${id}g)"/>`;
      break;
    }
    case "bands": {
      const cols = [a, p.light, p.base, a, p.dark, p.light];
      let x = -120, i = 0;
      while (x < 360) {
        const w = 12 + rand() * 22;
        body += `<rect x="${f(x)}" y="-120" width="${f(w)}" height="480" fill="${cols[i % cols.length]}" opacity=".5" transform="rotate(28 120 120)"/>`;
        x += w; i++;
      }
      break;
    }
    case "rings":
      for (let r = 6, i = 0; r < 260; r += 6 + rand() * 6, i++)
        body += `<ellipse cx="70" cy="170" rx="${f(r * 1.15)}" ry="${f(r)}" fill="none" stroke="${i % 2 ? p.light : p.dark}" stroke-width="${f(2 + rand() * 3)}" opacity=".55"/>`;
      break;
    case "streaks":
      for (let i = 0; i < 9; i++) {
        const x = rand() * 240;
        body += `<path d="M${f(x)} -10C${f(x + 18)} 70 ${f(x - 14)} 150 ${f(x + 10)} 250" stroke="${a}" stroke-width="${f(1 + rand() * 3)}" fill="none" opacity="${f(0.3 + rand() * 0.3)}"/>`;
      }
      break;
    case "fibrous":
      for (let y = 0; y < 240; y += 2 + rand() * 3) body += `<path d="M0 ${f(y)}H240" stroke="${rand() > 0.5 ? "#fff" : p.dark}" stroke-width="${f(0.4 + rand() * 0.9)}" opacity="${f(0.15 + rand() * 0.3)}"/>`;
      break;
    case "clear":
    default:
      body = `<path d="M-20 100L110 -20L140 -20L10 100Z" fill="#fff" opacity=".22"/><path d="M60 260L250 70L250 100L90 260Z" fill="#fff" opacity=".14"/>`;
  }
  return `<pattern id="${id}" patternUnits="userSpaceOnUse" width="240" height="240">${body}</pattern>`;
}

function stoneDefs(prefix, stone, rand) {
  const p = stone.palette;
  return (
    `<linearGradient id="${prefix}b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${p.light}"/><stop offset=".5" stop-color="${p.base}"/><stop offset="1" stop-color="${p.dark}"/></linearGradient>` +
    `<radialGradient id="${prefix}o" cx=".36" cy=".32" r=".78"><stop offset="0" stop-color="${p.light}"/><stop offset=".55" stop-color="${p.base}"/><stop offset="1" stop-color="${p.dark}"/></radialGradient>` +
    texture(`${prefix}t`, stone, rand)
  );
}

const METAL = `<linearGradient id="metal" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#EBCB9F"/><stop offset=".45" stop-color="#B57C4F"/><stop offset=".7" stop-color="#7E5232"/><stop offset="1" stop-color="#D9AC7B"/></linearGradient>`;

const shadow = (cx, cy, rx, ry, o = 0.1) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${INK}" opacity="${o}"/>`;

/* ---------- Biçimler ---------- */
function polyFace(d, fill, overlay) {
  return `<path d="${d}" fill="${fill}"/>` + (overlay ? `<path d="${d}" fill="${overlay[0]}" opacity="${overlay[1]}"/>` : "");
}

function tower(P, s, x = 120, y = 30, sc = 1) {
  const pt = (a, b) => `${f(x + (a - 120) * sc)} ${f(y + (b - 30) * sc)}`;
  const faces = [
    [`M${pt(90, 72)}L${pt(108, 80)}L${pt(108, 200)}L${pt(88, 200)}Z`, ["#000", 0.16]],
    [`M${pt(108, 80)}L${pt(132, 80)}L${pt(132, 200)}L${pt(108, 200)}Z`, ["#fff", 0.14]],
    [`M${pt(132, 80)}L${pt(150, 72)}L${pt(152, 200)}L${pt(132, 200)}Z`, ["#000", 0.05]],
    [`M${pt(120, 30)}L${pt(90, 72)}L${pt(108, 80)}Z`, ["#fff", 0.2]],
    [`M${pt(120, 30)}L${pt(108, 80)}L${pt(132, 80)}Z`, ["#fff", 0.38]],
    [`M${pt(120, 30)}L${pt(132, 80)}L${pt(150, 72)}Z`, ["#fff", 0.08]],
  ];
  const outline = `M${pt(120, 30)}L${pt(150, 72)}L${pt(152, 200)}L${pt(88, 200)}L${pt(90, 72)}Z`;
  const edges = `M${pt(90, 72)}L${pt(108, 80)}L${pt(132, 80)}L${pt(150, 72)}M${pt(108, 80)}L${pt(120, 30)}L${pt(132, 80)}M${pt(108, 80)}L${pt(108, 200)}M${pt(132, 80)}L${pt(132, 200)}`;
  return (
    faces.map(([d, o]) => polyFace(d, `url(#${P}b)`, o)).join("") +
    `<path d="${outline}" fill="url(#${P}t)"/>` +
    `<path d="${outline}${edges}" fill="none" stroke="${s.palette.dark}" stroke-width="1.5" stroke-linejoin="round" opacity=".8"/>`
  );
}

function point(P, s, x, y, h, w, ang) {
  const hw = w / 2, tip = w * 0.95, sh = -(h - tip);
  const outline = `M${-hw} 0L${-hw} ${f(sh)}L0 ${-h}L${hw} ${f(sh)}L${hw} 0Z`;
  const ridge = f(-hw * 0.12);
  return (
    `<g transform="translate(${x} ${y}) rotate(${ang})">` +
    polyFace(`M${-hw} 0L${-hw} ${f(sh)}L0 ${-h}L${ridge} ${f(sh + tip * 0.35)}L${ridge} 0Z`, `url(#${P}b)`, ["#000", 0.14]) +
    polyFace(`M${ridge} 0L${ridge} ${f(sh + tip * 0.35)}L0 ${-h}L${hw} ${f(sh)}L${hw} 0Z`, `url(#${P}b)`, ["#fff", 0.16]) +
    `<path d="M${-hw} ${f(sh)}L0 ${-h}L${ridge} ${f(sh + tip * 0.35)}Z" fill="#fff" opacity=".28"/>` +
    `<path d="${outline}" fill="url(#${P}t)"/>` +
    `<path d="${outline}M0 ${-h}L${ridge} ${f(sh + tip * 0.35)}L${ridge} 0M${-hw} ${f(sh)}L${ridge} ${f(sh + tip * 0.35)}L${hw} ${f(sh)}" fill="none" stroke="${s.palette.dark}" stroke-width="1.3" stroke-linejoin="round" opacity=".8"/>` +
    `</g>`
  );
}

function cluster(P, s) {
  const pts = [
    [66, 186, 48, 17, -38], [176, 186, 52, 18, 36], [90, 180, 78, 22, -20], [152, 180, 84, 23, 18],
    [106, 178, 60, 18, -7], [136, 180, 66, 20, 9], [121, 176, 122, 31, 1],
  ];
  const rock = mix(s.palette.dark, "#4A4038", 0.5);
  return (
    shadow(120, 200, 82, 8) +
    pts.map(([x, y, h, w, a]) => point(P, s, x, y, h, w, a)).join("") +
    `<path d="M48 198C44 184 58 174 76 172L104 168C120 166 142 167 162 170L184 176C198 180 200 194 192 200Z" fill="${rock}"/>` +
    `<path d="M48 198C44 184 58 174 76 172L104 168C120 166 142 167 162 170L184 176C198 180 200 194 192 200Z" fill="url(#${P}t)" opacity=".5"/>` +
    `<path d="M60 182C80 178 100 180 118 176M140 178C156 177 170 181 182 186" stroke="#fff" stroke-width="1" opacity=".18" fill="none"/>`
  );
}

function blobPath(cx, cy, r, rand, sx = 1.16, sy = 0.84) {
  const n = 9, pts = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const rr = r * (1 + (rand() - 0.5) * 0.16);
    pts.push([cx + Math.cos(a) * rr * sx, cy + Math.sin(a) * rr * sy]);
  }
  let d = `M${f(pts[0][0])} ${f(pts[0][1])}`;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += `C${f(c1[0])} ${f(c1[1])} ${f(c2[0])} ${f(c2[1])} ${f(p2[0])} ${f(p2[1])}`;
  }
  return d + "Z";
}

function tumbled(P, s, cx, cy, r, rand) {
  const d = blobPath(cx, cy, r, rand);
  return (
    `<path d="${d}" fill="url(#${P}o)"/>` +
    `<path d="${d}" fill="url(#${P}t)"/>` +
    `<path d="${d}" fill="none" stroke="${s.palette.dark}" stroke-width="1.3" opacity=".55"/>` +
    `<ellipse cx="${f(cx - r * 0.38)}" cy="${f(cy - r * 0.36)}" rx="${f(r * 0.34)}" ry="${f(r * 0.14)}" transform="rotate(-22 ${f(cx - r * 0.38)} ${f(cy - r * 0.36)})" fill="#fff" opacity=".55"/>` +
    `<circle cx="${f(cx + r * 0.05)}" cy="${f(cy - r * 0.5)}" r="${f(r * 0.05)}" fill="#fff" opacity=".7"/>`
  );
}

function bracelet(P, s) {
  const cx = 120, cy = 118, rx = 80, ry = 50, n = 18;
  const beads = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + Math.PI / 2;
    const depth = (Math.sin(a) + 1) / 2;
    beads.push({ i, x: cx + Math.cos(a) * rx, y: cy + Math.sin(a) * ry, r: 11 + 4.5 * depth, depth, spacer: i === 0 });
  }
  beads.sort((a, b) => a.y - b.y);
  let out = shadow(120, 186, 88, 10) + `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="none" stroke="${s.palette.dark}" stroke-width="1" opacity=".3"/>`;
  for (const b of beads) {
    if (b.spacer) {
      out += `<ellipse cx="${f(b.x)}" cy="${f(b.y)}" rx="7" ry="9.5" fill="url(#metal)" stroke="#7E5232" stroke-width=".8"/><ellipse cx="${f(b.x - 2)}" cy="${f(b.y - 3)}" rx="1.6" ry="3" fill="#fff" opacity=".6"/>`;
      continue;
    }
    out +=
      `<circle cx="${f(b.x)}" cy="${f(b.y)}" r="${f(b.r)}" fill="url(#${P}o)"/>` +
      `<circle cx="${f(b.x)}" cy="${f(b.y)}" r="${f(b.r)}" fill="url(#${P}t)"/>` +
      `<circle cx="${f(b.x)}" cy="${f(b.y)}" r="${f(b.r)}" fill="#000" opacity="${f((1 - b.depth) * 0.22)}"/>` +
      `<circle cx="${f(b.x)}" cy="${f(b.y)}" r="${f(b.r)}" fill="none" stroke="${s.palette.dark}" stroke-width=".9" opacity=".5"/>` +
      `<circle cx="${f(b.x - b.r * 0.36)}" cy="${f(b.y - b.r * 0.38)}" r="${f(b.r * 0.28)}" fill="#fff" opacity=".6"/>`;
  }
  return out;
}

function necklace(P, s, rand) {
  let chain = "";
  const seg = (x0, y0, cx, cy, x1, y1) => {
    for (let t = 0; t <= 1.0001; t += 0.034) {
      const x = (1 - t) ** 2 * x0 + 2 * (1 - t) * t * cx + t * t * x1;
      const y = (1 - t) ** 2 * y0 + 2 * (1 - t) * t * cy + t * t * y1;
      chain += `<circle cx="${f(x)}" cy="${f(y)}" r="1.8" fill="url(#metal)"/>`;
    }
  };
  seg(38, -6, 58, 78, 116, 98);
  seg(202, -6, 182, 78, 124, 98);
  const opaque = s.pattern !== "clear";
  let pendant;
  if (opaque) {
    pendant =
      `<ellipse cx="120" cy="104" rx="5.5" ry="7.5" fill="none" stroke="url(#metal)" stroke-width="2.6"/>` +
      `<ellipse cx="120" cy="158" rx="33" ry="45" fill="url(#metal)" stroke="#7E5232" stroke-width=".8"/>` +
      `<ellipse cx="120" cy="158" rx="27.5" ry="39.5" fill="url(#${P}o)"/>` +
      `<ellipse cx="120" cy="158" rx="27.5" ry="39.5" fill="url(#${P}t)"/>` +
      `<ellipse cx="120" cy="158" rx="27.5" ry="39.5" fill="none" stroke="${s.palette.dark}" stroke-width="1" opacity=".45"/>` +
      `<ellipse cx="108" cy="136" rx="9" ry="4.5" transform="rotate(-30 108 136)" fill="#fff" opacity=".6"/>`;
  } else {
    pendant = `<ellipse cx="120" cy="104" rx="5.5" ry="7.5" fill="none" stroke="url(#metal)" stroke-width="2.6"/>` +
      `<g transform="rotate(180 120 152)">${tower(P, s, 120, 110, 0.5)}</g>`;
  }
  return shadow(120, 214, 34, 4, 0.06) + chain + pendant;
}

function sphere(P, s) {
  const metalStroke = `stroke="url(#metal)" stroke-width="5" fill="none" stroke-linecap="round"`;
  return (
    shadow(120, 200, 60, 7) +
    `<path d="M76 194L84 176M164 194L156 176M120 198L120 184" stroke="#8A5A36" stroke-width="3" stroke-linecap="round"/>` +
    `<ellipse cx="120" cy="196" rx="48" ry="7" fill="url(#metal)" opacity=".9"/>` +
    `<path d="M80 174A40 10 0 0 1 160 174" ${metalStroke}/>` +
    `<circle cx="120" cy="108" r="66" fill="url(#${P}o)"/>` +
    `<circle cx="120" cy="108" r="66" fill="url(#${P}t)"/>` +
    `<circle cx="120" cy="108" r="66" fill="none" stroke="${s.palette.dark}" stroke-width="1.2" opacity=".5"/>` +
    `<ellipse cx="94" cy="78" rx="20" ry="11" transform="rotate(-35 94 78)" fill="#fff" opacity=".5"/>` +
    `<path d="M166 132A50 50 0 0 1 130 168" stroke="#fff" stroke-width="2.5" fill="none" opacity=".3" stroke-linecap="round"/>` +
    `<path d="M80 174A40 10 0 0 0 160 174" ${metalStroke}/>`
  );
}

function heart(P, s) {
  const d = "M120 190C92 170 50 140 48 102C46 72 70 54 92 56C106 57 116 66 120 78C124 66 134 57 148 56C170 54 194 72 192 102C190 140 148 170 120 190Z";
  return (
    shadow(120, 200, 56, 6) +
    `<g transform="rotate(-8 120 124)">` +
    `<path d="${d}" fill="url(#${P}o)"/><path d="${d}" fill="url(#${P}t)"/>` +
    `<path d="${d}" fill="none" stroke="${s.palette.dark}" stroke-width="1.3" opacity=".5"/>` +
    `<ellipse cx="82" cy="86" rx="18" ry="8" transform="rotate(-38 82 86)" fill="#fff" opacity=".55"/>` +
    `<ellipse cx="152" cy="74" rx="9" ry="3.5" transform="rotate(-10 152 74)" fill="#fff" opacity=".4"/>` +
    `</g>`
  );
}

function wand(P, s) {
  const d = "M50 106L188 103L195 111L190 120L195 128L188 137L50 136L45 128L50 120L44 112Z";
  return (
    shadow(120, 178, 76, 7) +
    `<g transform="rotate(-30 120 120)">` +
    `<path d="${d}" fill="url(#${P}b)"/><path d="${d}" fill="url(#${P}t)"/>` +
    `<path d="${d}" fill="none" stroke="${s.palette.dark}" stroke-width="1.2" opacity=".6"/>` +
    `<path d="M56 110L184 107" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".7"/>` +
    `</g>`
  );
}

function set(items, rand) {
  const n = items.length;
  const spots = n > 3
    ? [[72, 104, 25], [120, 96, 25], [168, 104, 25], [50, 150, 25], [96, 158, 26], [144, 158, 26], [190, 150, 25]]
    : [[120, 98, 36], [80, 146, 38], [160, 150, 40]];
  let out = shadow(120, 196, 94, 9, 0.08) +
    `<path d="M22 150C20 112 60 86 120 84C182 82 222 110 220 150C218 186 176 200 120 200C64 200 24 188 22 150Z" fill="#EADFCB" stroke="#C9B79A" stroke-width="1.2"/>` +
    `<path d="M40 150C44 124 76 108 120 106C166 104 198 122 202 150" fill="none" stroke="#D6C6AA" stroke-width="1" stroke-dasharray="3 5"/>`;
  items.forEach((it, i) => {
    const [x, y, r] = spots[i % spots.length];
    out += shadow(x + 2, y + r * 0.7, r * 1.05, r * 0.22, 0.12) + tumbled(it.prefix, it.stone, x, y, r, rand);
  });
  return out;
}

const SPARKS = [[200, 44, 7], [40, 58, 5], [212, 150, 4], [30, 140, 4], [176, 24, 4], [58, 26, 6]];

function sparkles(rand, count = 3) {
  const picks = [...SPARKS].sort(() => rand() - 0.5).slice(0, count);
  return picks.map(([x, y, r]) => star(x, y, r)).join("");
}

/**
 * @param {object} opts
 * @param {string} opts.shape  ham | kule | yuvarlanmis | bileklik | kolye | kure | kalp | cubuk | set
 * @param {object[]} opts.stones  taş kayıtları (set için birden çok)
 * @param {string} opts.seed
 */
export function renderArt({ shape, stones, seed }) {
  const rand = rng(seed);
  const items = stones.map((stone, i) => ({ stone, prefix: `s${i}` }));
  let defs = METAL + items.map((it) => stoneDefs(it.prefix, it.stone, rand)).join("");
  const [main] = items;
  let body;
  switch (shape) {
    case "ham": body = cluster(main.prefix, main.stone); break;
    case "kule": body = shadow(120, 202, 48, 6) + tower(main.prefix, main.stone); break;
    case "bileklik": body = bracelet(main.prefix, main.stone); break;
    case "kolye": body = necklace(main.prefix, main.stone, rand); break;
    case "kure": body = sphere(main.prefix, main.stone); break;
    case "kalp": body = heart(main.prefix, main.stone); break;
    case "cubuk": body = wand(main.prefix, main.stone); break;
    case "set": body = set(items, rand); break;
    case "tek":
      body = shadow(122, 178, 70, 8) + tumbled(main.prefix, main.stone, 120, 124, 64, rand);
      break;
    case "yuvarlanmis":
    default:
      body =
        shadow(80, 182, 34, 5, 0.08) + tumbled(main.prefix, main.stone, 78, 162, 30, rand) +
        shadow(134, 184, 70, 8) + tumbled(main.prefix, main.stone, 130, 126, 62, rand);
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240"><defs>${defs}</defs>${body}${sparkles(rand)}</svg>`;
}
