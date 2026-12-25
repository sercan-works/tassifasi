/* Taş Şifası — GSAP sahneleri: amblem çizimi, başlık, akan şerit, belirmeler, çakra yolculuğu, adımlar, alıntı, listeye uçuş. */
(function () {
  "use strict";

  var doc = document;
  function $(s, r) { return (r || doc).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || doc).querySelectorAll(s)); }
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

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
    if (head) {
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
