// Hero amblemi: logodaki hilal, kristal, yıldızlar ve yaprak dallarının çizgisel SVG yorumu.
// GSAP bu parçaları sırayla çizer (DrawSVG), sonra kristal süzülür ve yıldızlar parıldar.

const f = (n) => +n.toFixed(1);
const rad = (d) => (d * Math.PI) / 180;
const onCircle = (cx, cy, r, deg) => [cx + r * Math.cos(rad(deg)), cy + r * Math.sin(rad(deg))];

function star(cx, cy, r, cls = "em-star") {
  const i = r * 0.26;
  return `<path class="${cls}" d="M${f(cx)} ${f(cy - r)}L${f(cx + i)} ${f(cy - i)}L${f(cx + r)} ${f(cy)}L${f(cx + i)} ${f(cy + i)}L${f(cx)} ${f(cy + r)}L${f(cx - i)} ${f(cy + i)}L${f(cx - r)} ${f(cy)}L${f(cx - i)} ${f(cy - i)}Z"/>`;
}

function sprig(cx, cy, r, from, to, count, len, wid) {
  const [sx, sy] = onCircle(cx, cy, r, from);
  const [ex, ey] = onCircle(cx, cy, r, to);
  const sweep = to > from ? 1 : 0;
  const large = Math.abs(to - from) > 180 ? 1 : 0;
  let out = `<path class="em-stem" d="M${f(sx)} ${f(sy)}A${r} ${r} 0 ${large} ${sweep} ${f(ex)} ${f(ey)}"/>`;
  const dir = Math.sign(to - from);
  for (let k = 1; k <= count; k++) {
    const t = k / (count + 0.4);
    const a = from + (to - from) * t;
    const [x, y] = onCircle(cx, cy, r, a);
    const tangent = a + 90 * dir;
    const side = k % 2 ? 1 : -1;
    const ang = k === count ? tangent : tangent + side * 42;
    const L = len * (0.75 + 0.25 * (1 - t));
    out += `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(ang)})"><path class="em-leaf" d="M0 0Q${f(L / 2)} ${f(-wid)} ${f(L)} 0Q${f(L / 2)} ${f(wid)} 0 0Z"/><path class="em-vein" d="M1 0L${f(L * 0.8)} 0"/></g>`;
  }
  return out;
}

export function emblemSVG() {
  const cx = 200, cy = 222, R = 166, r = 159, dy = 16;
  const u = -(R * R - r * r + dy * dy) / (2 * dy);
  const tx = Math.sqrt(R * R - u * u), ty = cy + u;
  const moon = `M${f(cx - tx)} ${f(ty)}A${R} ${R} 0 1 0 ${f(cx + tx)} ${f(ty)}A${r} ${r} 0 1 1 ${f(cx - tx)} ${f(ty)}Z`;
  const [l0x, l0y] = onCircle(200, 214, 162.5, 158);
  const [l1x, l1y] = onCircle(200, 214, 162.5, 22);
  const moonLine = `M${f(l0x)} ${f(l0y)}A162.5 162.5 0 0 0 ${f(l1x)} ${f(l1y)}`;

  // Kristal köşeleri (çift uçlu, altıgen)
  const T = "200 64", UL = "146 134", UR = "254 134", LL = "150 284", LR = "250 284", B = "200 362";
  const iUL = "176 146", iUR = "224 146", iLL = "179 274", iLR = "221 274";
  const faces = [
    [`M${UL}L${iUL}L${iLL}L${LL}Z`, "#C3DCC7"],
    [`M${iUL}L${iUR}L${iLR}L${iLL}Z`, "url(#em-front)"],
    [`M${iUR}L${UR}L${LR}L${iLR}Z`, "#D2E6D4"],
    [`M${T}L${UL}L${iUL}Z`, "#D9EBDA"],
    [`M${T}L${iUL}L${iUR}Z`, "#F0F7EE"],
    [`M${T}L${iUR}L${UR}Z`, "#CBE2CE"],
    [`M${LL}L${iLL}L${B}Z`, "#BAD6BF"],
    [`M${iLL}L${iLR}L${B}Z`, "#D5E8D6"],
    [`M${iLR}L${LR}L${B}Z`, "#C1DBC5"],
  ];
  const outline = `M${T}L${UR}L${LR}L${B}L${LL}L${UL}Z`;
  const edges = [
    outline,
    `M${UL}L${iUL}L${T}L${iUR}L${UR}`,
    `M${iUL}L${iUR}M${iUL}L${iLL}M${iUR}L${iLR}`,
    `M${LL}L${iLL}L${iLR}L${LR}M${iLL}L${B}L${iLR}`,
    `M188 178L206 232M232 170L238 214M164 200L168 252`,
  ];

  // Noktalı yörünge
  let dots = "";
  for (let a = 196; a <= 344; a += 4.6) {
    if (a > 256 && a < 284) continue;
    const [x, y] = onCircle(cx, cy, 194, a);
    dots += `<circle class="em-dot" cx="${f(x)}" cy="${f(y)}" r="${a % 3 < 1.5 ? 2.1 : 1.6}"/>`;
  }
  const scatter = [[150, 66, 2.2], [254, 54, 2], [322, 100, 2], [78, 214, 2], [322, 236, 2.2], [104, 252, 1.8], [300, 300, 1.8], [96, 290, 1.6]]
    .map(([x, y, rr]) => `<circle class="em-dot" cx="${x}" cy="${y}" r="${rr}"/>`).join("");
  const stars = [[116, 96, 8], [290, 86, 9.5], [330, 128, 6], [96, 168, 5], [122, 214, 6.5], [284, 204, 7.5], [128, 278, 4.5], [272, 264, 5], [312, 168, 4]]
    .map(([x, y, rr]) => star(x, y, rr)).join("");

  return `<svg class="emblem" viewBox="0 0 400 440" aria-hidden="true" focusable="false">
<defs>
<radialGradient id="em-glow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#CFE6D3" stop-opacity=".95"/><stop offset=".55" stop-color="#DDEBD9" stop-opacity=".45"/><stop offset="1" stop-color="#F7F3EA" stop-opacity="0"/></radialGradient>
<linearGradient id="em-front" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F4FAF2"/><stop offset=".6" stop-color="#DFEEDD"/><stop offset="1" stop-color="#CFE4D1"/></linearGradient>
<linearGradient id="em-moon" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F4E7D6"/><stop offset="1" stop-color="#E3C3A2"/></linearGradient>
<linearGradient id="em-shine-g" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".85"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<clipPath id="em-clip"><path d="${outline}"/></clipPath>
</defs>
<circle class="em-glow" cx="200" cy="214" r="170" fill="url(#em-glow)"/>
<g class="em-orbit">${dots}${scatter}</g>
<g class="em-moon-g">
<path class="em-moon-fill" d="${moon}" fill="url(#em-moon)"/>
<path class="em-moon-line" d="${moon}"/>
<path class="em-moon-inner" d="${moonLine}"/>
${sprig(200, 222, 184, 146, 214, 7, 26, 8.5)}
${sprig(200, 222, 184, 34, -34, 7, 26, 8.5)}
${sprig(200, 206, 146, 104, 150, 4, 17, 5.5)}
${sprig(200, 206, 146, 76, 30, 4, 17, 5.5)}
</g>
<g class="em-crystal">
${faces.map(([d, fill]) => `<path class="em-face" d="${d}" fill="${fill}"/>`).join("")}
<g clip-path="url(#em-clip)"><path class="em-shine" d="M60 30L110 30L60 400L10 400Z" fill="url(#em-shine-g)"/></g>
${edges.map((d, i) => `<path class="em-edge${i === 4 ? " em-edge--fine" : ""}" d="${d}"/>`).join("")}
</g>
<g class="em-stars">${stars}${star(200, 26, 18, "em-star em-star--big")}</g>
</svg>`;
}
