// Bileklik sahnesi: ip, tek tek dizilen boncuklar, ipin kapanışı, seçme ve döndürme.
import { T, stoneMaterial, beadGeometry, spacerGeometry, metalMaterial, studioEnv, makeRenderer, setSun } from "./stones.js";
import { OrbitControls } from "/assets/vendor/three/three-0.188.0.min.js";
import { ringRadius, halfAngle, tablePart, SPACER_MM } from "../calc.js";
import { BICIM } from "../bicim.js";

const gsap = window.gsap;
const U = .1;               // 1 birim = 10 mm
const SPREAD = .46;         // ip tamamen açıkken yay açısının kısalma oranı
const TAIL = .13;           // açık ipin sağdan taşan payı (uzunluğa oran)
const Y = new T.Vector3(0, 1, 0);

/** Ara boncukları n boncuğun arasına eşit dağıtır → ["b","b","s",…] */
export function layoutKinds(n, spacers) {
  const out = []; let used = 0;
  for (let i = 0; i < n; i++) {
    out.push("b");
    const due = Math.round(((i + 1) * spacers) / n);
    while (used < due) { out.push("s"); used++; }
  }
  return out;
}

export class BraceletStage {
  /**
   * opts: { canvas, stones: {slug: taş}, onSelect(id|null), onBusy(bool), reduced, autorotate, slots }
   * slots: "yuva" düzeni (atölye). Halka hep kapalıdır, boş yerlerde soluk boncuk durur, liste null içerebilir,
   * dizi ekranda saat yönünde ilerler. onSlot(i): boş yuvaya dokunuldu.
   */
  constructor(opts) {
    this.o = opts; this.stones = opts.stones; this.reduced = !!opts.reduced;
    this.beads = new Map(); this.spacers = []; this.L = 0; this.y = 0; this.open = 1; this.tail = 1; this.n = 0; this.selected = null; this.run = 0;
    this.spec = { mm: 8, spacers: 0, metal: "bakir", bos: "yuvarlak" };

    const r = this.renderer = makeRenderer(opts.canvas);
    r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap;
    const scene = this.scene = new T.Scene();
    scene.environment = studioEnv(r); scene.environmentIntensity = .85;
    this.cam = new T.PerspectiveCamera(30, 1, .1, 120);

    const sun = this.sun = new T.DirectionalLight("#fff3e0", 2.6);
    sun.position.set(5, 10, 3.5); setSun(sun.position);
    sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 5; sun.shadow.bias = -.0004; sun.shadow.normalBias = .02;
    Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 30 });
    scene.add(sun);

    this.root = new T.Group(); scene.add(this.root);
    const floor = new T.Mesh(new T.PlaneGeometry(80, 80), new T.ShadowMaterial({ color: "#3a2a18", opacity: .3 }));
    floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

    this.cordMat = new T.MeshStandardMaterial({ color: "#8a5a38", roughness: .8 });
    this.cord = this.#cordMesh(); this.root.add(this.cord);
    this.knots = [0, 1].map(() => { const k = new T.Mesh(new T.SphereGeometry(.085, 16, 12), metalMaterial("bakir")); k.castShadow = true; this.root.add(k); return k; });
    this.halo = new T.Mesh(new T.TorusGeometry(1, .045, 10, 48), new T.MeshStandardMaterial({ color: "#C27A4A", metalness: 1, roughness: .25, emissive: "#7a3a14", emissiveIntensity: .6 }));
    this.halo.visible = false; this.root.add(this.halo);
    this.dir = opts.slots ? -1 : 1; this.cursor = -1; this.hover = -1;
    if (opts.slots) {
      this.open = this.tail = 0; this.empty = []; // empty[i]: i. yuvanın boşluk ölçeği (0 dolu, 1 boş)
      this.ghosts = new T.InstancedMesh(beadGeometry(), new T.MeshStandardMaterial({ color: "#D9D6CC", roughness: .9, metalness: 0, envMapIntensity: .5, transparent: true, opacity: .42, depthWrite: false }), 240);
      this.ghosts.frustumCulled = false; this.ghosts.renderOrder = 2; this.root.add(this.ghosts);
    }
    this.spark = this.#sparks(); this.root.add(this.spark);

    const ctl = this.ctl = new OrbitControls(this.cam, opts.canvas);
    ctl.enableDamping = true; ctl.enablePan = false; ctl.enableZoom = false; ctl.minPolarAngle = .12; ctl.maxPolarAngle = 1.36; ctl.rotateSpeed = .7;
    ctl.autoRotateSpeed = .9;
    opts.canvas.style.touchAction = "pan-y"; // telefonda sayfa kaydırması çalışsın, yatay sürükleme döndürsün
    this.inset = 0; this.dist = 14; this.cam.position.setFromSphericalCoords(this.dist, opts.slots ? .13 : .72, .0);
    this.#picking();

    this.ro = new ResizeObserver(() => this.resize()); this.ro.observe(opts.canvas.parentElement);
    this.visible = true; this.io = new IntersectionObserver((e) => { this.visible = e[0].isIntersecting; }); this.io.observe(opts.canvas);
    this.resize();
    r.setAnimationLoop(() => { if (this.visible && !document.hidden) this.frame(); });
  }

  /* ── Ölçü ── */
  /** Halkanın yarıçapı; ip uzunluğundan gelir, böylece ikisi birlikte canlanır. */
  get R() { return this.L / (2 * Math.PI); }
  /** kesimler: sırayla her yuvanın kesimi (verilmezse n yuvarlak). bos: boş yuvaların kesimi. */
  configure({ n, kesimler, mm, spacers = 0, metal = "bakir", bos = "yuvarlak" }) {
    kesimler ||= Array(n).fill("yuvarlak"); n = kesimler.length;
    const old = this.spec; this.spec = { mm, spacers, metal, bos }; this.n = n; let k = 0;
    const kinds = layoutKinds(n, spacers), parts = kinds.map((t) => (t === "b" ? tablePart(kesimler[k++], mm) : { w: SPACER_MM, u: 0 }));
    const R = ringRadius(parts), L = 2 * Math.PI * R * U;
    // Her parçanın yay üzerindeki yeri; ilk boncuk ipin sol ucunda
    let a = -Math.PI; this.slots = []; const sp = [];
    parts.forEach((p, i) => { const half = halfAngle(p, R); a += half; const s = (a / (2 * Math.PI)) * L; a += half; if (kinds[i] === "b") this.slots.push(s); else sp.push({ s, after: this.slots.length - 1 }); });
    this.spacerSlots = sp; this.Lt = L;
    // Taş eklenip kesim değiştikçe halka boncuklarla aynı sürede genişler; çap değişince hemen yeni ölçüye geçer
    if (!this.L || this.reduced || old.mm !== mm) { gsap.killTweensOf(this, "L"); this.L = L; } else if (Math.abs(this.L - L) > 1e-5) gsap.to(this, { L, duration: .7, ease: "power3.inOut", overwrite: "auto" });
    if (this.ghosts && old.bos !== bos) this.ghosts.geometry = beadGeometry(bos);
    if (old.metal !== metal) { this.spacers.forEach((s) => { s.mesh.material.dispose(); s.mesh.material = metalMaterial(metal); }); }
  }

  /**
   * Boncuk listesini uygular. list: [{ id, stone, shape }]
   * rethread: ip açılır, bütün boncuklar sırayla yeniden dizilir.
   */
  setBeads(list, { rethread = false } = {}) {
    const slotted = !!this.o.slots, token = ++this.run, full = slotted || list.length === this.n, instant = this.reduced;
    if (rethread) this.#clearAll();
    const keep = new Set(list.filter(Boolean).map((b) => b.id));
    for (const [id, b] of this.beads) if (!keep.has(id)) this.#drop(b, id);
    const fresh = [];
    if (slotted) this.#gaps(list, instant);
    list.forEach((item, i) => {
      if (!item) return;
      let b = this.beads.get(item.id);
      const s = this.slots[i];
      if (!b) { b = this.#bead(item); this.beads.set(item.id, b); b.target = s; fresh.push(b); }
      else {
        if (b.stone !== item.stone || b.shape !== (item.shape || "yuvarlak")) this.#swap(b, item);
        if (Math.abs(b.target - s) > 1e-4) {
          // Kapalı halkada ek yerinden geçen boncuk bütün turu dolaşmasın
          if (this.open < .01 && Math.abs(s - b.s) > this.Lt / 2) b.s += Math.sign(s - b.s) * this.Lt;
          b.target = s; gsap.to(b, { s, duration: instant ? 0 : .7, ease: "power3.inOut", overwrite: "auto" }); }
      }
      b.index = i;
    });
    this.#syncSpacers(list.length);
    this.select(keep.has(this.selected) ? this.selected : null, true);

    if (instant) {
      fresh.forEach((b) => { b.fly = 1; b.s = b.target; b.scale = 1; });
      this.spacers.forEach((s) => { s.scale = 1; s.s = s.target; });
      if (this.empty) this.empty.forEach((g) => { g.k = g.on; });
      this.open = full ? 0 : 1; this.tail = this.open; this.fit(true); return;
    }
    if (slotted && !rethread) { // yuvaya yukarıdan iner; ip açılmaz
      this.open = this.tail = 0; const step = Math.min(.05, 1.1 / (fresh.length || 1));
      fresh.forEach((b, k) => { b.s = b.target; b.scale = 0; b.lift = 2.2; gsap.to(b, { scale: 1, duration: .22, delay: k * step, ease: "power2.out" }); gsap.to(b, { lift: 0, duration: .5, delay: k * step, ease: "bounce.out" }); });
      this.o.onBusy?.(false); return;
    }
    if (!fresh.length) { full ? this.#close(token) : this.#openUp(); return; }

    const many = fresh.length > 3;
    if (many) this.o.onBusy?.(true);
    const wait = this.open > .9 ? 0 : .7;
    this.#openUp(wait || .01);
    const step = many ? Math.min(.12, 3.1 / fresh.length) : .1;
    fresh.forEach((b, k) => this.#thread(b, wait + k * step, many));
    const end = wait + (fresh.length - 1) * step + 1.35;
    gsap.delayedCall(end, () => { if (token !== this.run) return; if (full) this.#close(token); else this.o.onBusy?.(false); });
  }

  /** Animasyonu atlayıp son hâle geçer. */
  finish() {
    this.run++;
    for (const b of this.beads.values()) { gsap.killTweensOf(b); b.fly = 1; b.s = b.target; b.scale = 1; b.lift = 0; b.dk = 0; if (b.rest != null) b.spin = b.rest; }
    this.spacers.forEach((s) => { gsap.killTweensOf(s); s.scale = 1; s.s = s.target; });
    gsap.killTweensOf(this); this.L = this.Lt; this.y = 0; const full = this.o.slots || this.beads.size === this.n;
    this.empty?.forEach((g) => { gsap.killTweensOf(g); g.k = g.on; });
    this.open = this.tail = full ? 0 : 1; this.fit(true); this.o.onBusy?.(false);
  }

  /** Boş yuvaların soluk boncukları. */
  #gaps(list, instant) {
    while (this.empty.length < list.length) this.empty.push({ k: 0, on: 0 });
    this.empty.length = list.length;
    list.forEach((b, i) => { const g = this.empty[i], on = b ? 0 : 1; if (g.on === on) return; g.on = on; gsap.killTweensOf(g); instant ? (g.k = on) : gsap.to(g, { k: on, duration: .3, delay: on ? .1 : .16, ease: "power2.out" }); });
  }
  /** Vurgulanan boş yuva (-1: yok). */
  mark(i) { this.cursor = i; }
  /** Ekran noktasına en yakın yuva; halkadan uzaksa -1. */
  slotAt(x, y) {
    if (!this.H) return -1;
    const r = this.o.canvas.getBoundingClientRect(), ray = this._ray ||= new T.Raycaster(), rad = (this.spec.mm / 2) * U;
    ray.setFromCamera(new T.Vector2(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1), this.cam);
    const k = (rad - ray.ray.origin.y) / ray.ray.direction.y; if (!(k > 0) || k > 60) return -1;
    const px = ray.ray.origin.x + ray.ray.direction.x * k, pz = ray.ray.origin.z + ray.ray.direction.z * k; let best = -1, min = (this.R * .45) ** 2;
    this.slots.forEach((s, i) => { this.#at(s, this._p, this._t); const q = (this._p.x - px) ** 2 + (this._p.z - pz) ** 2; if (q < min) { min = q; best = i; } });
    return best;
  }

  #thread(b, delay, many) {
    const dur = many ? .55 : .6;
    b.fly = 0; b.scale = 0;
    gsap.to(b, { scale: 1, duration: .3, delay, ease: "back.out(2)" });
    gsap.to(b, { fly: 1, duration: dur, delay, ease: "power1.in" });
    b.s = this.L / 2 + this.L * TAIL;
    const far = (b.s - b.target) / this.L;
    gsap.to(b, { s: b.target, duration: .35 + far * .5, delay: delay + dur, ease: "power2.inOut" });
    const tur = 5 + far * 9; // yassı taş ipte dönerek gelir ama hep yüzü yukarıda durur
    gsap.to(b, { spin: b.spin + (b.rest == null ? tur : Math.max(1, Math.round(tur / 6.2832)) * 6.2832), duration: .5 + far * .6, delay: delay + dur, ease: "power2.out" });
    gsap.fromTo(b, { hop: 0 }, { hop: 1, duration: .28, delay: delay + dur + .3 + far * .5, ease: "power1.out" });
    const sp = this.spacers.filter((s) => s.after === b.index);
    sp.forEach((s) => { s.s = this.L / 2 + this.L * TAIL; gsap.to(s, { scale: 1, duration: .25, delay: delay + dur, ease: "back.out(2)" }); gsap.to(s, { s: s.target, duration: .4 + far * .5, delay: delay + dur + .04, ease: "power2.inOut" }); });
  }

  #openUp(d = .8) { gsap.killTweensOf(this, "open,tail"); this.ctl.autoRotate = false; gsap.to(this, { open: 1, tail: 1, duration: d, ease: "power3.inOut" }); }

  #close(token) {
    if (this.open < .01) { this.o.onBusy?.(false); return; }
    gsap.killTweensOf(this, "open,tail");
    gsap.to(this, { open: 0, duration: 1.5, ease: "power3.inOut" });
    gsap.to(this, { tail: 0, duration: .7, delay: .75, ease: "power2.in" });
    gsap.delayedCall(1.42, () => {
      if (token !== this.run) return;
      this.#burst(); this.ctl.autoRotate = this.o.autorotate !== false; this.o.onBusy?.(false); this.o.onClosed?.();
      const ring = [...this.beads.values()].sort((a, b) => a.index - b.index), n = ring.length;
      ring.forEach((b, i) => gsap.fromTo(b, { hop: 0 }, { hop: 1, duration: .5, delay: Math.min(i, n - i) * .025, ease: "power1.out" }));
    });
  }

  #bead(item) {
    const seed = Math.random();
    const b = { id: item.id, stone: item.stone, shape: item.shape || "yuvarlak", seed, s: 0, target: 0, fly: 1, scale: 1, hop: 1, lift: 0, dk: 0, dp: new T.Vector3(), side: (Math.random() - .5) * 2.4 };
    b.mesh = new T.Mesh(); this.#shape(b); this.#paint(b);
    b.mesh.castShadow = true; b.mesh.receiveShadow = true; b.mesh.userData.id = item.id; this.root.add(b.mesh);
    return b;
  }
  /** Kesime göre duruş. rest: masadaki dönüş açısı (serbest dönen taşlarda yok); yaw: sarkan taşın yana kayması. */
  #shape(b) {
    const k = BICIM[b.shape], r = (n) => { const x = Math.sin(b.seed * 9973 + n * 78.233) * 43758.5453; return x - Math.floor(x) - .5; };
    b.k = k; b.mesh.geometry = beadGeometry(b.shape, b.seed); b.yaw = k.dur === "sark" ? r(1) * .1 : 0;
    b.rest = k.dur === "serbest" ? null : k.dur === "sark" ? r(2) * .05 : r(3) * .12 + (k.grup === "koseli" ? Math.floor((r(4) + .5) * 4) * (b.shape === "kup" ? Math.PI / 2 : Math.PI / 3) : k.grup === "dogal" ? Math.round(r(4) + .5) * Math.PI : 0);
    b.spin = b.rest ?? (r(5) + .5) * 6.2832;
  }
  #paint(b) { b.mesh.material.dispose(); b.mesh.material = stoneMaterial(this.stones[b.stone], { seed: b.seed }); }
  #swap(b, item) {
    const shape = item.shape || "yuvarlak", degis = b.shape !== shape, yap = () => { if (degis) this.#shape(b); this.#paint(b); };
    b.stone = item.stone; b.shape = shape; if (this.reduced) return yap();
    gsap.timeline().to(b, { scale: .01, lift: 1, duration: .22, ease: "power2.in" }).add(yap).to(b, { scale: 1, duration: .5, ease: "back.out(2.4)" }).to(b, { lift: 0, duration: .45, ease: "bounce.out" }, "<.12");
  }
  #drop(b, id) {
    this.beads.delete(id); gsap.killTweensOf(b);
    const kill = () => { this.root.remove(b.mesh); b.mesh.material.dispose(); this.dying?.delete(b); };
    if (this.reduced) return kill();
    (this.dying ||= new Set()).add(b);
    gsap.to(b, { lift: 3, scale: 0, duration: .4, ease: "power2.in", onComplete: kill });
  }
  #clearAll() {
    for (const b of this.beads.values()) { gsap.killTweensOf(b); this.root.remove(b.mesh); b.mesh.material.dispose(); }
    this.beads.clear(); this.spacers.forEach((s) => { gsap.killTweensOf(s); this.root.remove(s.mesh); s.mesh.material.dispose(); }); this.spacers = [];
  }
  #syncSpacers(count) {
    const want = this.spacerSlots.filter((s) => s.after < count);
    while (this.spacers.length > want.length) { const s = this.spacers.pop(); gsap.killTweensOf(s); this.root.remove(s.mesh); s.mesh.material.dispose(); }
    want.forEach((w, i) => {
      let s = this.spacers[i];
      if (!s) {
        s = this.spacers[i] = { s: w.s, scale: 0, mesh: new T.Mesh(spacerGeometry(), metalMaterial(this.spec.metal)) };
        s.mesh.castShadow = true; s.mesh.receiveShadow = true; this.root.add(s.mesh); gsap.to(s, { scale: 1, duration: .4, delay: .5 });
      } else gsap.to(s, { s: w.s, scale: 1, duration: .7, ease: "power3.inOut", overwrite: "auto" });
      s.target = w.s; s.after = w.after;
    });
  }

  select(id, silent) {
    if (this.selected !== id && this.beads.get(this.selected)) gsap.to(this.beads.get(this.selected), { lift: 0, duration: .35, ease: "power2.out" });
    this.selected = id; const b = this.beads.get(id);
    if (b) { gsap.to(b, { lift: .32, duration: .45, ease: "back.out(2)" }); this.ctl.autoRotate = false; }
    if (!silent) this.o.onSelect?.(id);
  }

  /* ── Yay ── */
  #at(s, pos, tan) {
    const k = 1 - SPREAD * this.open, w = (2 * Math.PI * k) / this.L, r = 1 / w, a = s * w;
    pos.set(Math.sin(a) * r * this.dir, 0, (Math.cos(a) - 1) * r + this.R * (1 - .28 * this.open));
    tan.set(Math.cos(a) * this.dir, 0, -Math.sin(a));
  }

  /** Boncuk ekseni: +Y ip boyunca, +X halkanın dışına, +Z yukarı. */
  #yon(t, q) { const d = this.dir; this._mx ||= new T.Matrix4(); this._mx.makeBasis(this._v.set(-t.z * d, 0, t.x * d), this._ax.set(t.x * d, 0, t.z * d), this._up); return q.setFromRotationMatrix(this._mx); }
  _ax = new T.Vector3(); _up = new T.Vector3(0, 1, 0);

  #cordMesh() {
    const N = 160, M = 6, g = new T.BufferGeometry(); this.cN = N; this.cM = M;
    g.setAttribute("position", new T.BufferAttribute(new Float32Array(N * M * 3), 3)); g.setAttribute("normal", new T.BufferAttribute(new Float32Array(N * M * 3), 3));
    const idx = []; for (let i = 0; i < N - 1; i++) for (let j = 0; j < M; j++) { const a = i * M + j, b = i * M + ((j + 1) % M); idx.push(a, a + M, b, b, a + M, b + M); }
    g.setIndex(idx); const m = new T.Mesh(g, this.cordMat); m.castShadow = true; m.frustumCulled = false; return m;
  }
  #drawCord(y) {
    const { cN: N, cM: M } = this, P = this.cord.geometry.attributes.position, Q = this.cord.geometry.attributes.normal, p = this._p, t = this._t, rad = .045;
    const lo = -this.L / 2 - this.L * .03 * this.tail, hi = this.L / 2 + this.L * TAIL * this.tail;
    for (let i = 0; i < N; i++) {
      this.#at(lo + ((hi - lo) * i) / (N - 1), p, t);
      for (let j = 0; j < M; j++) {
        const a = (j / M) * 6.2832, c = Math.cos(a), sn = Math.sin(a), nx = -t.z * c, nz = t.x * c;
        Q.setXYZ(i * M + j, nx, sn, nz); P.setXYZ(i * M + j, p.x + nx * rad, y + sn * rad, p.z + nz * rad);
      }
    }
    P.needsUpdate = Q.needsUpdate = true;
    this.#at(lo, this.knots[0].position, t); this.#at(hi, this.knots[1].position, t);
    this.knots.forEach((k) => { k.position.y = y; k.scale.setScalar(.01 + this.tail); });
  }
  _p = new T.Vector3(); _t = new T.Vector3(); _q = new T.Quaternion(); _q2 = new T.Quaternion(); _v = new T.Vector3();

  #sparks() {
    const n = 36, g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(new Float32Array(n * 3), 3));
    this.sp = Array.from({ length: n }, () => ({ v: new T.Vector3() })); this.spT = 1;
    const c = document.createElement("canvas"); c.width = c.height = 64; const x = c.getContext("2d"), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, "rgba(255,240,214,1)"); gr.addColorStop(.3, "rgba(222,160,100,.8)"); gr.addColorStop(1, "rgba(200,120,60,0)"); x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
    const m = new T.Points(g, new T.PointsMaterial({ size: .24, map: new T.CanvasTexture(c), transparent: true, depthWrite: false, opacity: 0 })); m.frustumCulled = false; return m;
  }
  #burst() {
    this.sp.forEach((s) => s.v.set(Math.random() - .5, Math.random() * .9 + .15, Math.random() - .5).multiplyScalar(2.2 + Math.random() * 2));
    this.spT = 0; gsap.to(this, { spT: 1, duration: 1.3, ease: "power2.out" });
  }

  /* ── Kare ── */
  frame() {
    if (!this.L) return;
    const rad = (this.spec.mm / 2) * U, p = this._p, t = this._t;
    // Gergin halka, içindeki en kalın taşın yüksekliğinde durur
    let h = this.empty?.some((g) => g.on) ? BICIM[this.spec.bos].yuk : 0; for (const b of this.beads.values()) h = Math.max(h, b.k.yuk); h = (h || 1) * rad; this.y = this.y ? this.y + (h - this.y) * .12 : h; const y = this.y;
    const place = (b) => {
      this.#at(b.s, p, t); b.mesh.position.set(p.x, y, p.z); this.#yon(t, b.mesh.quaternion);
      // Sarkan taşın ucu masaya değene kadar eğilir
      const egim = b.k.dur === "sark" ? Math.asin(Math.min(.95, Math.max(0, y / rad - b.k.yuk * .55) / b.k.boy)) * (1 - Math.min(1, b.lift)) : 0;
      if (b.yaw) b.mesh.quaternion.multiply(this._q2.setFromAxisAngle(this._v.set(0, 0, 1), b.yaw));
      b.mesh.quaternion.multiply(this._q2.setFromAxisAngle(Y, b.spin + egim));
      if (b.fly < 1) { // tablanın üstünden süzülüp ipin ucuna iner
        const k = 1 - b.fly; b.mesh.position.x += this.dir * k * (1.6 + b.side * .5); b.mesh.position.y += Math.sin(b.fly * 1.7 + 1.45) * k * 5.2; b.mesh.position.z += k * b.side * 1.3;
        this._q2.setFromAxisAngle(this._v.set(1, 0, .4).normalize(), k * 3); b.mesh.quaternion.multiply(this._q2);
      }
      b.mesh.position.y += b.lift * rad * 2.4 + (b.hop < 1 ? Math.sin(b.hop * Math.PI) * rad * .5 : 0);
      if (b.dk > 0) b.mesh.position.lerp(b.dp, b.dk);
      b.mesh.scale.setScalar(Math.max(.0001, rad * b.scale * .995));
    };
    for (const b of this.beads.values()) place(b);
    this.dying?.forEach(place);
    if (this.ghosts) {
      const m = this._m ||= new T.Matrix4(), hide = this.bare ? 0 : Math.max(0, 1 - this.open * 6); this.ghosts.count = Math.min(240, this.empty.length);
      this.empty.forEach((g, i) => { this.#at(this.slots[i], p, t); this.#yon(t, this._q); p.y = y; m.compose(p, this._q, this._v.setScalar(Math.max(.0001, rad * .93 * g.k * hide))); this.ghosts.setMatrixAt(i, m); });
      this.ghosts.instanceMatrix.needsUpdate = true;
    }
    for (const s of this.spacers) {
      this.#at(s.s, p, t); s.mesh.position.set(p.x, y, p.z); s.mesh.quaternion.setFromUnitVectors(Y, t);
      const r = Math.max(.0001, rad * .74 * s.scale); s.mesh.scale.set(r, SPACER_MM * U * Math.max(.0001, s.scale) * .98, r);
    }
    this.#drawCord(y);
    const sel = this.beads.get(this.selected); this.halo.visible = !!sel;
    if (sel) { const k = sel.k, dis = (k.boy - 1) / 2; this.halo.position.set(dis > .1 ? dis : 0, 0, 0).applyQuaternion(sel.mesh.quaternion).multiplyScalar(rad).add(sel.mesh.position); this.halo.quaternion.copy(this.cam.quaternion); this.halo.scale.setScalar(rad * 1.28 * Math.max(1, k.en, (k.boy + .5) / 2)); }
    else if (this.ghosts && this.open < .01 && !this.bare) { // sıradaki ya da üstüne sürüklenen yuva
      const i = this.hover >= 0 ? this.hover : this.cursor;
      if (i >= 0 && i < this.empty.length) { this.#at(this.slots[i], p, t); this.halo.visible = true; this.halo.position.set(p.x, y, p.z); this.halo.quaternion.copy(this.cam.quaternion); this.halo.scale.setScalar(rad * 1.1 * Math.max(.75, Math.min(1.3, BICIM[this.spec.bos].en))); }
    }
    this.spark.material.opacity = 1 - this.spT;
    if (this.spT < 1) {
      this.#at(this.L / 2, p, t); const P = this.spark.geometry.attributes.position;
      this.sp.forEach((s, i) => P.setXYZ(i, p.x + s.v.x * this.spT, y + s.v.y * this.spT - 1.4 * this.spT ** 2, p.z + s.v.z * this.spT)); P.needsUpdate = true;
    }
    this.fit();
    this.renderer.render(this.scene, this.cam);
  }

  /** Kamerayı bilekliği (açıkken bütün ipi) kadraja sığdıracak uzaklığa çeker. */
  fit(hard) {
    if (!this.R) return;
    const flat = !!this.o.slots, tasan = Math.max(0, ...[...this.beads.values()].map((b) => b.k.boy - 1), this.empty?.some((g) => g.on) ? BICIM[this.spec.bos].boy - 1 : 0) * (this.spec.mm / 2) * U, w = this.R * ((flat ? 1 : 1.28) + (flat ? 1.02 : .82) * this.open) + (flat ? .36 : .5) + tasan, vf = Math.tan((this.cam.fov * Math.PI) / 360), k = this.H ? Math.max(.4, 1 - this.inset / this.H) : 1, asp = this.cam.aspect;
    const want = Math.max(w / (vf * asp), (w * (flat ? 1 : .86)) / (vf * k)) * 1.12;
    this.dist = hard ? want : this.dist + (want - this.dist) * .09;
    this.ctl.minDistance = this.ctl.maxDistance = this.dist; this.ctl.target.y = .2; this.ctl.update();
  }
  resize() {
    const el = this.o.canvas.parentElement, w = el.clientWidth, h = el.clientHeight; if (!w || !h) return;
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); this.renderer.setSize(w, h, false); this.cam.aspect = w / h; this.W = w; this.H = h; this.#shift(); this.fit(true);
  }
  #shift() { this.cam.setViewOffset(this.W, this.H, 0, this.inset / 2, this.W, this.H); }
  /** Alttan örtülen piksel kadar kadrajı yukarı alır (taş paleti açıkken). */
  cover(px) { if (!this.H || px === this.want) return; this.want = px; gsap.to(this, { inset: px, duration: this.reduced ? 0 : .6, ease: "power3.out", overwrite: false, onUpdate: () => this.#shift(), onComplete: () => this.#shift() }); }
  view(name) {
    const pol = { ust: .13, egik: .72, yan: 1.25 }[name] ?? .72, az = this.ctl.getAzimuthalAngle(), o = { p: this.ctl.getPolarAngle() };
    gsap.to(o, { p: pol, duration: this.reduced ? 0 : .9, ease: "power3.inOut", onUpdate: () => { this.cam.position.setFromSphericalCoords(this.dist, o.p, az); this.cam.position.y += .2; } });
  }
  snapshot(w = 1400, h = 1400, bg = "#F3ECDF") {
    const r = this.renderer, sel = this.selected; this.selected = null; this.bare = true;
    const old = this.scene.background; this.scene.background = new T.Color(bg);
    const ins = this.inset; this.inset = 0; this.cam.clearViewOffset(); r.setPixelRatio(1); r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.fit(true); this.frame();
    const c = document.createElement("canvas"); c.width = w; c.height = h; c.getContext("2d").drawImage(r.domElement, 0, 0);
    this.scene.background = old; this.selected = sel; this.bare = false; this.inset = ins; this.resize(); return c;
  }

  /** Seçme, döndürme ve sürükleyerek sıralama. Boşluktan sürüklemek döndürür, boncuktan sürüklemek boncuğu taşır. */
  #picking() {
    const el = this.o.canvas, ray = new T.Raycaster(), v = new T.Vector2(), up = new T.Vector3(); let d = null;
    const aim = (x, y) => { const r = el.getBoundingClientRect(); v.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1); ray.setFromCamera(v, this.cam); };
    const hit = (e) => { aim(e.clientX, e.clientY); return ray.intersectObjects([...this.beads.values()].map((b) => b.mesh), false)[0]?.object.userData.id ?? null; };
    const canDrag = this.o.onReorder;
    // Yakalama aşamasında: OrbitControls görmeden önce boncuk tutulduysa döndürme kapatılır
    el.addEventListener("pointerdown", (e) => {
      if (d) return;
      this.ctl.autoRotate = false; d = { x: e.clientX, y: e.clientY, pid: e.pointerId, id: canDrag && e.button === 0 ? hit(e) : null, on: false };
      if (d.id != null) { this.ctl.enabled = false; el.setPointerCapture(e.pointerId); }
    }, true);
    if (canDrag) el.addEventListener("touchstart", (e) => { if (e.touches.length === 1 && hit(e.touches[0]) != null) e.preventDefault(); }, { passive: false });
    el.addEventListener("pointermove", (e) => {
      if (!d || d.id == null || e.pointerId !== d.pid) { if (this.o.onSelect && e.pointerType === "mouse" && !e.buttons) el.style.cursor = hit(e) != null || (this.empty && this.empty[this.slotAt(e.clientX, e.clientY)]?.on) ? "pointer" : "grab"; return; }
      const b = this.beads.get(d.id); if (!b) return;
      if (!d.on) { if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 6) return; d.on = true; el.style.cursor = "grabbing"; this.o.onReorderStart?.(d.id); gsap.killTweensOf(b, "dk"); b.dp.copy(b.mesh.position); gsap.to(b, { dk: 1, duration: .12 }); }
      const rad = (this.spec.mm / 2) * U; aim(e.clientX, e.clientY);
      const k = (rad - ray.ray.origin.y) / ray.ray.direction.y; if (!(k > 0) || k > 60) return;
      up.copy(ray.ray.direction).multiplyScalar(k).add(ray.ray.origin); b.dp.set(up.x, rad * 2.5, up.z);
      let best = b.index, min = Infinity;
      for (let i = 0; i < (this.o.slots ? this.n : this.beads.size); i++) { this.#at(this.slots[i], this._p, this._t); const q = (this._p.x - up.x) ** 2 + (this._p.z - up.z) ** 2; if (q < min) { min = q; best = i; } }
      if (best !== b.index) this.o.onReorder(d.id, best);
    });
    const end = (e) => {
      if (!d || e.pointerId !== d.pid) return; const s = d; d = null; this.ctl.enabled = true; el.style.cursor = "";
      const b = this.beads.get(s.id);
      if (s.on) { if (b) gsap.to(b, { dk: 0, duration: .3, ease: "power2.out" }); this.o.onReorderEnd?.(); return; }
      if (e.type === "pointerup" && this.o.onSelect && Math.hypot(e.clientX - s.x, e.clientY - s.y) < 6) { const id = hit(e), g = id == null && this.o.onSlot ? this.slotAt(e.clientX, e.clientY) : -1; if (g >= 0 && this.empty[g]?.on) this.o.onSlot(g); else if (id != null || !this.o.slots) this.select(id === this.selected ? null : id); }
    };
    el.addEventListener("pointerup", end); el.addEventListener("pointercancel", end);
  }
}
