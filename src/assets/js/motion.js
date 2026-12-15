/* Taş Şifası — GSAP sahneleri: amblem çizimi, başlık, akan şerit, belirmeler, çakra yolculuğu, adımlar, alıntı, listeye uçuş. */
(function () {
  "use strict";

  var doc = document;
  function $(s, r) { return (r || doc).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || doc).querySelectorAll(s)); }
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  /* ---------- Hero: amblem çizilir, kristal süzülür ---------- */
  function hero() {
    var section = $("#hero");
    if (!section) return;
    var svg = $(".emblem", section);
    var title = $(".hero__title", section);
    var content = $(".hero__content", section);
    var art = $("[data-hero-art]", section);

    gsap.set([svg, title, ".hero__eyebrow", ".hero__lead", ".hero__actions", ".hero__notes"], { autoAlpha: 1 });
    var split = SplitText.create(title, { type: "lines,words", mask: "lines" });

    var dots = $$(".em-dot", svg), stars = $$(".em-stars .em-star", svg), big = $(".em-star--big", svg);
    var smallStars = stars.filter(function (s) { return s !== big; });
    var crystal = $(".em-crystal", svg);

    var tl = gsap.timeline({ defaults: { ease: "expo.out" } });
    tl.from(".em-glow", { scale: 0.4, opacity: 0, transformOrigin: "50% 50%", duration: 2.2 }, 0)
      .from(dots, { scale: 0, transformOrigin: "50% 50%", duration: 0.6, stagger: { each: 0.018, from: "center" }, ease: "back.out(3)" }, 0.1)
      .fromTo(".em-moon-line", { drawSVG: "50% 50%" }, { drawSVG: "0% 100%", duration: 1.8, ease: "power2.inOut" }, 0.15)
      .from(".em-moon-fill", { opacity: 0, duration: 1.4, ease: "power1.out" }, 1)
      .fromTo(".em-moon-inner", { drawSVG: "50% 50%" }, { drawSVG: "0% 100%", duration: 1.6, ease: "power2.inOut" }, 0.7)
      .fromTo(".em-stem", { drawSVG: "0%" }, { drawSVG: "100%", duration: 1.2, stagger: 0.12, ease: "power2.inOut" }, 0.9)
      .from(".em-leaf, .em-vein", { scale: 0, transformOrigin: "0% 50%", duration: 0.7, stagger: 0.03, ease: "back.out(2.4)" }, 1.25)
      .fromTo(".em-edge", { drawSVG: "0%" }, { drawSVG: "100%", duration: 1.5, stagger: 0.16, ease: "power2.inOut" }, 0.55)
      .from(".em-face", { opacity: 0, duration: 1.1, stagger: 0.05, ease: "power1.out" }, 1.5)
      .from(smallStars, { scale: 0, rotation: -120, transformOrigin: "50% 50%", duration: 0.9, stagger: 0.07, ease: "back.out(2.6)" }, 1.7)
      .from(big, { scale: 0, rotation: -180, transformOrigin: "50% 50%", duration: 1.3, ease: "back.out(2)" }, 2.1)
      .from(".hero__eyebrow", { y: 14, opacity: 0, duration: 0.9 }, 0.15)
      .from(split.words, { yPercent: 115, duration: 1.3, stagger: 0.05 }, 0.25)
      .from(".hero__lead", { y: 22, opacity: 0, duration: 1.1 }, 0.75)
      .from(".hero__actions > *", { y: 18, opacity: 0, duration: 0.9, stagger: 0.08 }, 0.9)
      .from(".hero__notes li", { y: 12, opacity: 0, duration: 0.8, stagger: 0.07 }, 1.1);

    /* Süreklilik: kristal süzülür, parlama geçer, yıldızlar parıldar, yörünge döner. */
    gsap.to(crystal, { y: -9, duration: 3.2, ease: "sine.inOut", yoyo: true, repeat: -1, delay: 2.6 });
    gsap.to(".em-glow", { scale: 1.08, opacity: 0.8, transformOrigin: "50% 50%", duration: 3.6, ease: "sine.inOut", yoyo: true, repeat: -1, delay: 2.2 });
    gsap.fromTo(".em-shine", { x: -140 }, { x: 330, duration: 1.6, ease: "power2.inOut", repeat: -1, repeatDelay: 3.4, delay: 3 });
    smallStars.forEach(function (s) {
      gsap.to(s, { scale: 0.45, opacity: 0.45, transformOrigin: "50% 50%", duration: gsap.utils.random(1.1, 2.2), yoyo: true, repeat: -1, ease: "sine.inOut", delay: gsap.utils.random(2.6, 5) });
    });
    gsap.to(big, { rotation: 45, scale: 1.12, transformOrigin: "50% 50%", duration: 2.4, yoyo: true, repeat: -1, ease: "sine.inOut", delay: 3.4 });
    gsap.to(".em-orbit", { rotation: 360, svgOrigin: "200 222", duration: 160, repeat: -1, ease: "none" });

    /* İmleçle derinlik */
    if (finePointer) {
      var layers = [
        [crystal, 14], [$(".em-moon-g", svg), 5], [$(".em-stars", svg), 20], [$(".em-orbit", svg), 8]
      ].map(function (l) { return { x: gsap.quickTo(l[0], "x", { duration: 1.2, ease: "power3" }), y: gsap.quickTo(l[0], "y", { duration: 1.2, ease: "power3" }), k: l[1], el: l[0] }; });
      section.addEventListener("pointermove", function (e) {
        var r = section.getBoundingClientRect();
        var dx = (e.clientX - r.left) / r.width - 0.5, dy = (e.clientY - r.top) / r.height - 0.5;
        layers.forEach(function (l) { l.x(dx * l.k); if (l.el !== crystal) l.y(dy * l.k); });
      });
    }

    /* Kaydırınca */
    var sc = { trigger: section, start: "top top", end: "bottom top", scrub: 0.6 };
    gsap.to(art, { yPercent: 12, scale: 0.92, ease: "none", scrollTrigger: sc });
    gsap.to(content, { yPercent: -10, opacity: 0.2, ease: "none", scrollTrigger: Object.assign({}, sc) });
  }

  /* ---------- Akan şerit (kaydırma hızıyla hızlanır) ---------- */
  function marquee() {
    var track = $("[data-marquee]");
    if (!track) return;
    var loop = gsap.to(track, { xPercent: -50, duration: 60, ease: "none", repeat: -1 });
    var settle = gsap.delayedCall(0.3, function () { gsap.to(loop, { timeScale: 1, duration: 1.2 }); }).pause();
    ScrollTrigger.create({
      trigger: track, start: "top bottom", end: "bottom top",
      onUpdate: function (self) {
        var v = self.getVelocity();
        var boost = (v < 0 ? -1 : 1) * (1 + Math.min(Math.abs(v) / 400, 5));
        gsap.to(loop, { timeScale: boost, duration: 0.2, overwrite: true });
        settle.restart(true);
      }
    });
  }

  /* ---------- Belirmeler ---------- */
  function reveals() {
    var els = $$("[data-reveal]");
    if (els.length) {
      gsap.set(els, { opacity: 0, y: 32 });
      ScrollTrigger.batch(els, {
        start: "top 90%", once: true,
        onEnter: function (b) { gsap.to(b, { opacity: 1, y: 0, duration: 1.1, stagger: 0.1, ease: "expo.out", overwrite: true }); }
      });
    }
    $$("[data-stagger]").forEach(function (group) {
      var kids = Array.prototype.slice.call(group.children);
      gsap.set(kids, { opacity: 0, y: 44 });
      ScrollTrigger.batch(kids, {
        start: "top 92%", once: true,
        onEnter: function (b) { gsap.to(b, { opacity: 1, y: 0, duration: 1.1, stagger: 0.09, ease: "expo.out", overwrite: true }); }
      });
    });
    /* Koleksiyon ızgarası: Flip ile çakışmasın diye yalnız ilk görünümde */
    var shopCards = $$(".product-grid--shop > [data-product]:not([hidden])");
    if (shopCards.length) {
      ScrollTrigger.batch(shopCards, {
        start: "top 95%", once: true,
        onEnter: function (b) { gsap.from(b, { opacity: 0, y: 40, duration: 1, stagger: 0.07, ease: "expo.out", clearProps: "opacity,transform" }); }
      });
    }
    var stones = $$("[data-stone]:not([hidden])");
    if (stones.length) {
      ScrollTrigger.batch(stones, {
        start: "top 92%", once: true,
        onEnter: function (b) { gsap.from(b, { opacity: 0, y: 40, duration: 1, stagger: 0.08, ease: "expo.out", clearProps: "opacity,transform" }); }
      });
    }
  }

  /* ---------- Sayfa başı ve süzülen öğeler ---------- */
  function pageIntro() {
    var head = $(".page-hero .container");
    if (head && !$("#hero")) {
      var kids = $$(".page-hero .container > *, .about-hero__grid > div > *");
      gsap.from(kids, { y: 26, opacity: 0, duration: 1.1, stagger: 0.08, ease: "expo.out" });
    }
    $$("[data-float]").forEach(function (el) {
      gsap.to(el, { y: -12, duration: 3, ease: "sine.inOut", yoyo: true, repeat: -1 });
    });
  }

  /* ---------- Sekme geçişleri ---------- */
  function tabMotion() {
    doc.addEventListener("ts:tab", function (e) {
      var panel = e.detail.panel;
      gsap.from(panel.children, { y: 18, opacity: 0, duration: 0.7, stagger: 0.06, ease: "expo.out", clearProps: "all" });
      var items = $$(".mini-stone, .z-stone", panel);
      if (items.length) gsap.from(items, { scale: 0.92, opacity: 0, duration: 0.6, stagger: 0.05, ease: "back.out(1.8)", delay: 0.1, clearProps: "all" });
      var sym = $("[data-zodiac-symbol]", e.detail.root);
      if (sym) gsap.fromTo(sym, { scale: 0.6, rotation: -30, opacity: 0 }, { scale: 1, rotation: 0, opacity: 1, duration: 0.8, ease: "back.out(2)" });
    });
  }

  /* ---------- Çakra yolculuğu ---------- */
  function chakras() {
    var section = $("[data-chakras]");
    if (!section) return;
    var stage = $("[data-chakras-stage]", section);
    var viewport = $("[data-chakras-viewport]", section);
    var track = $("[data-chakras-track]", section);
    var cards = $$("[data-chakra]", section);
    var bar = $("[data-chakras-progress]", section);

    /* Gece göğü */
    var sky = $("[data-sky]", section);
    if (sky) {
      var frag = doc.createDocumentFragment();
      for (var i = 0; i < 70; i++) {
        var s = doc.createElement("i");
        s.style.left = (Math.random() * 100).toFixed(2) + "%";
        s.style.top = (Math.random() * 100).toFixed(2) + "%";
        var size = Math.random() < 0.15 ? 3 : Math.random() < 0.5 ? 2 : 1;
        s.style.width = s.style.height = size + "px";
        frag.appendChild(s);
      }
      sky.appendChild(frag);
      $$("i", sky).forEach(function (s) {
        gsap.to(s, { opacity: gsap.utils.random(0.08, 0.9), duration: gsap.utils.random(1.2, 3.2), yoyo: true, repeat: -1, ease: "sine.inOut", delay: Math.random() * 3 });
      });
      gsap.to(sky, { yPercent: -8, ease: "none", scrollTrigger: { trigger: section, start: "top bottom", end: "bottom top", scrub: true } });
    }

    cards.forEach(function (c, i) {
      gsap.to($(".chakra__orb", c), { scale: 1.12, duration: 1.8 + i * 0.12, yoyo: true, repeat: -1, ease: "sine.inOut" });
    });

    var mm = gsap.matchMedia();
    mm.add("(min-width: 961px)", function () {
      var distance = function () { return Math.max(0, track.scrollWidth - window.innerWidth); };
      if (distance() < 40) return;
      section.classList.add("is-pinned");
      var tween = gsap.to(track, {
        x: function () { return -distance(); },
        ease: "none",
        scrollTrigger: {
          trigger: stage, pin: stage, start: "center center",
          end: function () { return "+=" + distance(); },
          scrub: 0.8, invalidateOnRefresh: true, anticipatePin: 1,
          onUpdate: function (self) { if (bar) gsap.set(bar, { scaleX: self.progress }); }
        }
      });
      cards.forEach(function (card) {
        gsap.from(card, { opacity: 0.25, y: 40, rotation: 2, duration: 0.8, ease: "power2.out",
          scrollTrigger: { trigger: card, containerAnimation: tween, start: "left 92%", end: "left 60%", scrub: true } });
      });
      return function () { section.classList.remove("is-pinned"); gsap.set(track, { clearProps: "x" }); };
    });
    mm.add("(max-width: 960px)", function () {
      var onScroll = function () {
        var max = viewport.scrollWidth - viewport.clientWidth;
        if (bar) gsap.set(bar, { scaleX: max > 0 ? viewport.scrollLeft / max : 0 });
      };
      viewport.addEventListener("scroll", onScroll, { passive: true });
      gsap.from(cards, { x: 60, opacity: 0, duration: 1, stagger: 0.08, ease: "expo.out", scrollTrigger: { trigger: viewport, start: "top 85%" } });
      return function () { viewport.removeEventListener("scroll", onScroll); };
    });
  }

  /* ---------- Adımlar ---------- */
  function steps() {
    var root = $("[data-steps]");
    if (!root) return;
    var path = $(".steps__line path", root);
    if (path) gsap.fromTo(path, { drawSVG: "0%" }, { drawSVG: "100%", ease: "none", scrollTrigger: { trigger: root, start: "top 70%", end: "center 55%", scrub: 0.6 } });
    var icons = $$(".step__icon", root);
    gsap.from(icons, { scale: 0.6, opacity: 0, duration: 0.9, stagger: 0.18, ease: "back.out(2)", scrollTrigger: { trigger: root, start: "top 72%" } });
    gsap.from($$(".step__title, .step p", root), { y: 18, opacity: 0, duration: 0.9, stagger: 0.06, ease: "expo.out", scrollTrigger: { trigger: root, start: "top 70%" } });
  }

  /* ---------- Alıntı ---------- */
  function quote() {
    var q = $("[data-quote]");
    if (!q) return;
    var split = SplitText.create(q, { type: "words" });
    gsap.from(split.words, { opacity: 0.12, stagger: 0.1, ease: "none", scrollTrigger: { trigger: q, start: "top 82%", end: "bottom 50%", scrub: true } });
    gsap.from(".quote__mark", { rotation: -180, scale: 0, duration: 1.2, ease: "back.out(2)", scrollTrigger: { trigger: q, start: "top 85%" } });
  }

  /* ---------- Ürün sayfası ---------- */
  function product() {
    var page = $("[data-product-page]");
    if (!page) return;
    var img = $("[data-product-img]", page);
    gsap.from(img, { scale: 0.8, opacity: 0, rotation: -6, duration: 1.4, ease: "expo.out" });
    gsap.to(img, { y: -12, rotation: 1.5, duration: 3.4, ease: "sine.inOut", yoyo: true, repeat: -1, delay: 1.2 });
    gsap.from($$(".product__info > *", page), { y: 22, opacity: 0, duration: 1, stagger: 0.05, ease: "expo.out", delay: 0.1 });
    gsap.from(".crumbs", { opacity: 0, duration: 0.8 });
    if (finePointer) {
      var stage = $(".product__stage", page);
      var rx = gsap.quickTo(img, "rotationY", { duration: 0.9, ease: "power3" }), ry = gsap.quickTo(img, "rotationX", { duration: 0.9, ease: "power3" });
      gsap.set(stage, { perspective: 800 });
      stage.addEventListener("pointermove", function (e) {
        var r = stage.getBoundingClientRect();
        rx(((e.clientX - r.left) / r.width - 0.5) * 18);
        ry(-((e.clientY - r.top) / r.height - 0.5) * 18);
      });
      stage.addEventListener("pointerleave", function () { rx(0); ry(0); });
    }
  }

  /* ---------- Listeye uçuş, bildirim, menü ---------- */
  function uiMotion() {
    doc.addEventListener("ts:added", function (e) {
      var src = e.detail.img;
      var target = $(".list-btn");
      if (!src || !target) return;
      var a = src.getBoundingClientRect(), b = target.getBoundingClientRect();
      if (!a.width) return;
      var fly = src.cloneNode();
      fly.className = "fly";
      fly.removeAttribute("data-product-img");
      Object.assign(fly.style, { left: a.left + "px", top: a.top + "px", width: a.width + "px", height: a.height + "px" });
      doc.body.appendChild(fly);
      var dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top + b.height / 2 - (a.top + a.height / 2);
      gsap.timeline({ onComplete: function () { fly.remove(); } })
        .to(fly, { x: dx, duration: 0.8, ease: "power1.inOut" }, 0)
        .to(fly, { y: dy, duration: 0.8, ease: "back.in(1.4)" }, 0)
        .to(fly, { scale: 0.12, rotation: 200, duration: 0.8, ease: "power2.in" }, 0)
        .to(fly, { opacity: 0.2, duration: 0.2 }, 0.62);
      gsap.fromTo(target, { scale: 1 }, { scale: 1.12, duration: 0.18, yoyo: true, repeat: 1, delay: 0.75, ease: "power2.out" });
    });
    doc.addEventListener("ts:toast", function (e) {
      gsap.from(e.detail.el, { y: 24, opacity: 0, duration: 0.5, ease: "back.out(1.8)" });
    });
    doc.addEventListener("ts:layer", function (e) {
      if (!e.detail.open) return;
      if (e.detail.layer.id === "mobile-menu") {
        gsap.from($$(".mobile-menu__nav a, .mobile-menu__foot > *", e.detail.layer), { y: 34, opacity: 0, duration: 0.8, stagger: 0.05, ease: "expo.out", delay: 0.05, clearProps: "all" });
      } else {
        gsap.from($$(".line-item, .list-empty > *", e.detail.layer), { x: 30, opacity: 0, duration: 0.7, stagger: 0.05, ease: "expo.out", delay: 0.15, clearProps: "all" });
      }
    });
  }

  function ready(fn) { if (doc.readyState !== "loading") fn(); else doc.addEventListener("DOMContentLoaded", fn); }
  ready(function () {
    var html = doc.documentElement;
    if (!window.gsap || !window.ScrollTrigger || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      html.classList.remove("motion");
      return;
    }
    gsap.registerPlugin(ScrollTrigger, SplitText, DrawSVGPlugin);
    if (window.Flip) gsap.registerPlugin(Flip);

    var start = function () {
      window.__motionReady = true;
      hero();
      marquee();
      reveals();
      pageIntro();
      tabMotion();
      chakras();
      steps();
      quote();
      product();
      uiMotion();
      ScrollTrigger.refresh();
    };
    if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(start); else start();
  });
})();
