// Ana sayfa sahnesi: logodaki kristal, hilal ve dallar üç boyutta; çevresinde dönen taşlar kaydırdıkça bilekliğe dizilir.
import { T, stoneMaterial, beadGeometry, metalMaterial, studioEnv, makeRenderer, setSun } from "./stones.js";

const root = document.querySelector("[data-hero3d]");
const canvas = root?.querySelector("canvas");
const data = JSON.parse(document.getElementById("ts-3d").textContent);
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const gsap = window.gsap;
const lerp = (a, b, t) => a + (b - a) * t, clamp = (x) => Math.min(1, Math.max(0, x)), ease = (t) => t * t * (3 - 2 * t);

function crystalGeometry() {
  // Logodaki kesim: tepe, içteki üst tabla, geniş omuz, daralan gövde, alt uç
  const n = 6, ring = (y, r, off) => Array.from({ length: n }, (_, k) => { const a = ((k + off) / n) * Math.PI * 2; return [Math.sin(a) * r, y, Math.cos(a) * r]; });
  const top = [0, 2.15, 0], bot = [0, -2.2, 0], A = ring(1.3, .62, .5), B = ring(.98, 1.12, 0), C = ring(-1.15, .86, 0), D = ring(-1.45, .52, .5), pos = [];
  const t = (a, b, c) => pos.push(...a, ...b, ...c);
  for (let k = 0; k < n; k++) {
    const m = (k + 1) % n, l = (k + n - 1) % n;
    t(top, B[k], A[k]); t(top, A[l], B[k]); t(A[k], B[k], B[m]);
    t(B[k], C[k], B[m]); t(B[m], C[k], C[m]);
    t(C[k], D[k], C[m]); t(C[k], bot, D[k]); t(C[k], D[l], bot);
  }
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g;
}

function crescent() {
  const R = 2.72, r = 2.42, up = .62, s = new T.Shape();
  // İki çemberin kesişim noktaları arasında dış ve iç yay
  const y = (R * R - r * r + up * up) / (2 * up), x = Math.sqrt(R * R - y * y), a = Math.atan2(y, x), b = Math.atan2(y - up, x);
  s.absarc(0, 0, R, Math.PI - a, 2 * Math.PI + a, false);
  s.absarc(0, up, r, 2 * Math.PI + b, Math.PI - b, true);
  return new T.ExtrudeGeometry(s, { depth: .12, bevelEnabled: true, bevelSize: .035, bevelThickness: .05, bevelSegments: 4, curveSegments: 120 });
}

function leafGeometry() {
  const s = new T.Shape(); s.moveTo(0, 0); s.bezierCurveTo(.2, .16, .2, .46, 0, .74); s.bezierCurveTo(-.2, .46, -.2, .16, 0, 0);
  const g = new T.ExtrudeGeometry(s, { depth: .012, bevelEnabled: true, bevelSize: .012, bevelThickness: .012, bevelSegments: 2, curveSegments: 14 });
  const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + Math.abs(p.getX(i)) * .4 - p.getY(i) ** 2 * .22); // orta damardan kıvrım
  g.computeVertexNormals(); return g;
}

function starGeometry() {
  const s = new T.Shape(); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + Math.PI / 2, r = i % 2 ? .2 : 1; s[i ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r); } s.closePath();
  const g = new T.ExtrudeGeometry(s, { depth: .02, bevelEnabled: true, bevelSize: .06, bevelThickness: .14, bevelSegments: 1 }); g.center(); return g;
}

function start() {
  const renderer = makeRenderer(canvas, { alpha: false }), scene = new T.Scene(), cam = new T.PerspectiveCamera(32, 1, .1, 80);
  renderer.toneMappingExposure = 1.05;
  scene.environment = studioEnv(renderer, { night: true });
  const sun = new T.DirectionalLight("#fff0dc", 2.4); sun.position.set(4, 6, 6); setSun(sun.position); scene.add(sun);
  const rim = new T.DirectionalLight("#9fe0bb", 1.6); rim.position.set(-6, 2, -4); scene.add(rim);

  /* Gece ormanı zemini: kameraya yapışık; kristal bunu kırarak gösterir */
  const bg = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({
    depthWrite: false, depthTest: false, uniforms: { uC: { value: new T.Vector2(.7, .5) }, uA: { value: 1.6 }, uP: { value: 0 } },
    vertexShader: "varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,1.,1.); }",
    fragmentShader: `varying vec2 v; uniform vec2 uC; uniform float uA,uP;
      float h(vec2 p){ return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5); }
      void main(){ vec2 d=(v-uC)*vec2(uA,1.); float r=length(d);
        vec3 c=mix(vec3(.011,.032,.019),vec3(.004,.014,.009),smoothstep(0.,1.,1.-v.y));
        c+=vec3(.05,.125,.078)*exp(-r*r*5.)*(1.-.25*uP); c+=vec3(.20,.36,.26)*exp(-r*r*34.)*(1.-.35*uP); c+=vec3(.10,.046,.018)*exp(-pow(length(d-vec2(.0,-.34)),2.)*9.)*.5;
        c+=(h(v*913.)-.5)*.0035; gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  bg.frustumCulled = false; bg.renderOrder = -10; scene.add(bg);

  const world = new T.Group(); scene.add(world);
  const small = () => innerWidth < 961;

  /* Kristal */
  const crystal = new T.Group(); world.add(crystal);
  const cg = crystalGeometry();
  const glass = new T.Mesh(cg, new T.MeshPhysicalMaterial({ color: "#f3fff7", roughness: .03, transmission: 1, thickness: 1.5, ior: 1.42, dispersion: 2.5, attenuationColor: new T.Color("#b4ecce"), attenuationDistance: 8, flatShading: true, side: T.DoubleSide, envMapIntensity: 1.7, emissive: "#8fe0b4", emissiveIntensity: .05 }));
  crystal.add(glass);
  const edges = new T.LineSegments(new T.EdgesGeometry(cg, 8), new T.LineBasicMaterial({ color: "#c9f2d8", transparent: true, opacity: .8 })); edges.scale.setScalar(1.002); crystal.add(edges);

  /* Hilal */
  const copper = metalMaterial("#D08A58", .34), copperSoft = metalMaterial("#D79A66", .36);
  const emblem = new T.Group(); emblem.position.z = -1.05; world.add(emblem);
  const moon = new T.Mesh(crescent(), copper); emblem.add(moon);

  // Hilalin içindeki ince sarmaşık
  const vineLeaf = leafGeometry(), vine = new T.CatmullRomCurve3(Array.from({ length: 41 }, (_, i) => { const a = Math.PI * (1.08 + .84 * (i / 40)), th = Math.sin(((i / 40)) * Math.PI); return new T.Vector3(Math.cos(a) * (2.6 - .02 * th - .08 * th + Math.sin(i * 1.55) * .05 * th), Math.sin(a) * (2.6 - .02 * th - .08 * th + Math.sin(i * 1.55) * .05 * th), .19); }));
  const shine = metalMaterial("#F3C08C", .25), vineTube = new T.Mesh(new T.TubeGeometry(vine, 160, .012, 6), shine); moon.add(vineTube);
  for (let i = 0; i < 34; i++) { const u = .09 + (i / 33) * .82, p = vine.getPoint(u), g = vine.getTangent(u), l = new T.Mesh(vineLeaf, shine); l.position.copy(p); l.rotation.z = Math.atan2(g.y, g.x) - Math.PI / 2 + (i % 2 ? .95 : -.95); l.scale.setScalar(.1 + .14 * Math.sin(u * Math.PI)); moon.add(l); }

  /* Dallar */
  const branches = [], lg = leafGeometry(), stems = [
    [[-.5, -2.95], [-1.9, -2.75], [-3.05, -1.85], [-3.65, -.55]], [[-3.3, .2], [-3.25, 1.1], [-2.85, 1.95], [-2.15, 2.7]],
  ];
  for (const side of [1, -1]) stems.forEach((pts, si) => {
    const curve = new T.CatmullRomCurve3(pts.map(([x, y]) => new T.Vector3(x * side, y, .02)));
    const tube = new T.Mesh(new T.TubeGeometry(curve, 60, .017, 6), copperSoft); emblem.add(tube); const cnt = tube.geometry.index.count; branches.push({ tube, cnt, delay: si * .5 });
    const N = si ? 9 : 13;
    for (let i = 0; i < N; i++) {
      const t = .1 + (i / (N - 1)) * .9, p = curve.getPoint(t), tg = curve.getTangent(t), end = i === N - 1, lr = i % 2 ? 1 : -1;
      const leaf = new T.Mesh(lg, copperSoft); leaf.position.copy(p); leaf.rotation.z = Math.atan2(tg.y, tg.x) - Math.PI / 2 + (end ? 0 : lr * .78); leaf.rotation.y = lr * .35;
      leaf.userData = { k: lerp(.78, .5, t) * (si ? .8 : 1), t, rz: leaf.rotation.z, ph: Math.random() * 6 }; leaf.scale.setScalar(.0001); emblem.add(leaf); branches.push({ leaf, delay: si * .5 + t * 1.1 });
    }
  });

  /* Yıldızlar */
  const sg = starGeometry(), stars = [[0, 3.42, .3], [-1.25, 3.05, .11], [1.35, 3, .13], [2.2, 2.3, .16], [-1.5, 1.75, .12], [1.55, 1.9, .1], [-1.95, .7, .1], [2.05, .75, .12], [2.95, 1.35, .13], [-3.55, 2.75, .09], [3.7, 2.6, .08]].map(([x, y, s], i) => {
    const m = new T.Mesh(sg, copper); m.position.set(x, y, -.6 - (i % 3) * .3); m.userData = { s, ph: i * 1.7 }; m.scale.setScalar(.0001); world.add(m); return m;
  });
  const dustN = 420, dp = new Float32Array(dustN * 3), da = new Float32Array(dustN);
  for (let i = 0; i < dustN; i++) { dp.set([(Math.random() - .5) * 26, (Math.random() - .5) * 15, -9 + Math.random() * 11], i * 3); da[i] = Math.random(); }
  const dg = new T.BufferGeometry(); dg.setAttribute("position", new T.BufferAttribute(dp, 3)); dg.setAttribute("a", new T.BufferAttribute(da, 1));
  const dust = new T.Points(dg, new T.ShaderMaterial({
    transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uT: { value: 0 }, uD: { value: 1 }, uO: { value: 0 } },
    vertexShader: "attribute float a; uniform float uT,uD; varying float o; void main(){ vec3 p=position; p.y+=sin(uT*.14+a*40.)*.35; p.x+=cos(uT*.1+a*70.)*.3; vec4 m=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*m; gl_PointSize=uD*(8.+a*22.)/-m.z; o=.25+.75*pow(.5+.5*sin(uT*(.5+a)+a*90.),3.); }",
    fragmentShader: "varying float o; uniform float uO; void main(){ float r=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(vec3(1.,.8,.56)*pow(max(0.,1.-r),2.)*o*uO*.8,1.); }",
  })); scene.add(dust);

  /* Taşlar: her biri kendi yörüngesinde, sonunda hepsi halkada */
  const order = ["ametist", "pembe-kuvars", "ay-tasi", "akuamarin", "lapis-lazuli", "labradorit", "florit", "ametist", "seffaf-kuvars", "amazonit", "aventurin", "malahit", "yesim", "sitrin", "kaplan-gozu", "karneol", "kirmizi-jasp", "hematit", "obsidyen", "kaplan-gozu", "sitrin", "karneol", "pembe-kuvars", "seffaf-kuvars"].filter((s) => data.stones[s]);
  const N = order.length, br = .315, ringR = br / Math.sin(Math.PI / N), rnd = (i, k) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
  const beads = order.map((slug, i) => {
    const m = new T.Mesh(beadGeometry(false), stoneMaterial(data.stones[slug], { seed: rnd(i, 1), glow: 1.15 })); world.add(m);
    return { m, a0: (i / N) * Math.PI * 2, r: 2.95 + rnd(i, 2) * .6, y: (rnd(i, 3) - .5) * 1.5, k: .5 + rnd(i, 4) * .5, sp: .8 + rnd(i, 5) * .5, ax: new T.Vector3(rnd(i, 6) - .5, rnd(i, 7) - .5, rnd(i, 8) - .5).normalize(), order: rnd(i, 9) };
  });
  const cord = new T.Mesh(new T.TorusGeometry(ringR, .025, 8, 160), new T.MeshStandardMaterial({ color: "#B87A4C", roughness: .6 })); cord.rotation.x = Math.PI / 2; world.add(cord);

  /* Açılış */
  const intro = { crystal: reduced ? 1 : 0, grow: reduced ? 9 : 0, beads: reduced ? 1 : 0, stars: reduced ? 9 : 0, moon: reduced ? 1 : 0 };
  if (!reduced) gsap.timeline({ delay: .1 }).to(intro, { crystal: 1, duration: 2.2, ease: "expo.out" }, 0).to(intro, { moon: 1, duration: 2.2, ease: "expo.out" }, .25)
    .to(intro, { grow: 3, duration: 2.8, ease: "power1.out" }, .7).to(intro, { stars: 3, duration: 2.4, ease: "none" }, .9).to(intro, { beads: 1, duration: 2.6, ease: "power3.out" }, .5).to(dust.material.uniforms.uO, { value: 1, duration: 3 }, 0);
  else dust.material.uniforms.uO.value = 1;

  let W = 0, H = 0, P = 0, mx = 0, my = 0, tx = 0, ty = 0, visible = true, spin = 0, last = performance.now(), slow = 0, dpr = Math.min(devicePixelRatio, 2);
  const size = () => { W = canvas.clientWidth; H = canvas.clientHeight; renderer.setPixelRatio(dpr); renderer.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); dust.material.uniforms.uD.value = dpr * H / 420; };
  new ResizeObserver(() => { size(); if (reduced) draw(performance.now()); }).observe(canvas);
  addEventListener("pointermove", (e) => { if (e.pointerType === "mouse") { tx = e.clientX / innerWidth - .5; ty = e.clientY / innerHeight - .5; } }, { passive: true });
  new IntersectionObserver((e) => { visible = e[0].isIntersecting; }).observe(root);

  const q = new T.Quaternion(), q2 = new T.Quaternion(), yAx = new T.Vector3(0, 1, 0), tan = new T.Vector3(), v = new T.Vector3(), o = new T.Vector3();
  const scroll = () => { const r = root.getBoundingClientRect(), span = r.height - innerHeight; return span > 40 ? clamp(-r.top / span) : 0; };

  function draw(now) {
    const dt = Math.min(.05, (now - last) / 1000); last = now; const t = now / 1000;
    const target = reduced ? 0 : scroll(); P += (target - P) * (1 - Math.exp(-dt * 7)); mx += (tx - mx) * .04; my += (ty - my) * .04;
    const p = ease(clamp((P - .06) / .66)), m = small();
    root.style.setProperty("--p", P.toFixed(3)); root.classList.toggle("is-late", P > .5);

    // Kadraj: masaüstünde sağdan sola geçer; telefonda üstte kalır
    const cx = m ? .5 : lerp(.72, .285, p), cy = m ? lerp(.3, .33, p) : lerp(.5, .52, p);
    cam.setViewOffset(W, H, (.5 - cx) * W, (.5 - cy) * H, W, H); bg.material.uniforms.uC.value.set(cx, 1 - cy); bg.material.uniforms.uA.value = W / H; bg.material.uniforms.uP.value = p;
    const near = m ? 13.6 * Math.max(1, (.62 / cam.aspect) * .98) * (H < 720 ? 1.12 : 1) : 13.4 * Math.max(1, 1.5 / cam.aspect), polar = lerp(.02, .62, p), dist = lerp(near, near * (m ? 1.42 : 1), p);
    cam.position.set(Math.sin(mx * .35) * dist, Math.sin(polar) * dist - my * 1.1, Math.cos(polar) * dist); cam.lookAt(0, lerp(.2, 0, p), 0);

    spin += dt * lerp(.16, .22, p);
    const c = intro.crystal; crystal.scale.setScalar(Math.max(.001, c * lerp(1, .74, p))); crystal.rotation.y = spin * 1.6 + (1 - c) * -3 + p * 1.5; crystal.position.y = Math.sin(t * .8) * .09 + (1 - c) * -1.4 + p * .55;
    glass.material.emissiveIntensity = .05 + .025 * Math.sin(t * 1.3);
    emblem.position.y = -p * 5.8 - (1 - intro.moon) * 1.2; emblem.rotation.x = -p * 1.1; emblem.rotation.y = mx * .25; emblem.scale.setScalar(Math.max(.001, lerp(.7, 1, intro.moon) * (1 + p * .3))); emblem.visible = p < .97 && intro.moon > .01;
    moon.rotation.z = (1 - intro.moon) * -1.4 + Math.sin(t * .35) * .015;
    for (const b of branches) {
      const g = clamp((intro.grow - b.delay) / 1);
      if (b.tube) b.tube.geometry.setDrawRange(0, Math.floor((b.cnt * ease(g)) / 36) * 36); else { b.leaf.scale.setScalar(Math.max(.0001, b.leaf.userData.k * ease(g))); b.leaf.rotation.z = b.leaf.userData.rz + Math.sin(t * .9 + b.leaf.userData.ph) * .045; }
    }
    stars.forEach((s, i) => { const g = clamp((intro.stars - i * .18) / .6) * (1 - clamp(p * 1.6)); s.scale.setScalar(Math.max(.0001, s.userData.s * ease(g) * (1 + .16 * Math.sin(t * 1.7 + s.userData.ph)))); s.rotation.y = Math.sin(t * .6 + s.userData.ph) * .7; });
    dust.material.uniforms.uT.value = t;

    // Yörünge → halka: her taş kendi sırası gelince yerine oturur
    world.rotation.x = lerp(.0, .0, p);
    beads.forEach((b, i) => {
      const k = ease(clamp((p - b.order * .45) / .55)), a = b.a0 + spin * b.sp + 0.0, ar = b.a0 + spin * 1.0;
      const rr = lerp(b.r + 2.6, b.r, intro.beads); o.set(Math.cos(a) * rr, b.y * .8 + Math.sin(a + .9) * .95 + Math.sin(t * .7 + i) * .08, Math.sin(a) * rr);
      v.set(Math.cos(ar) * ringR, 0, Math.sin(ar) * ringR);
      b.m.position.lerpVectors(o, v, k); b.m.position.y += Math.sin(k * Math.PI) * .7;
      tan.set(-Math.sin(ar), 0, Math.cos(ar)); q.setFromUnitVectors(yAx, tan); q2.setFromAxisAngle(b.ax, t * .5 + i); b.m.quaternion.slerpQuaternions(q2, q, k);
      b.m.scale.setScalar(Math.max(.0001, lerp(br * b.k * (m ? .85 : 1), br * .995, k) * clamp(intro.beads * 1.4 - b.order * .4)));
    });
    const cs = clamp((p - .8) / .2); cord.visible = cs > .01; cord.scale.setScalar(lerp(1.25, 1, ease(cs)));

    renderer.render(scene, cam);
    // Zorlanan cihazda çözünürlüğü kademeli düşür
    if (now > 4000 && dt > .03) { if (++slow > 40 && dpr > 1) { dpr = Math.max(1, dpr - .35); slow = 0; size(); } } else slow = Math.max(0, slow - .5);
  }
  size(); draw(performance.now()); root.classList.add("is-live");
  if (reduced) return;
  renderer.setAnimationLoop((n) => { if (visible && !document.hidden) draw(n); else last = n; });
}

if (root) {
  try { start(); } catch (e) { console.warn("3B sahne açılamadı, durağan amblem gösteriliyor.", e); root.classList.add("is-flat"); }
}
