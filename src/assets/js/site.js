/* Taş Şifası — etkileşimler: üst bilgi, menü, sipariş listesi (WhatsApp), sekmeler, koleksiyon ve rehber süzgeçleri, iletişim formu. */
(function () {
  "use strict";

  var doc = document;
  var TS = window.TS || { wa: "905454467721", name: "Taş Şifası", url: location.origin };
  var KEY = "tassifasi:list:v1";
  var nf = new Intl.NumberFormat("tr-TR");

  function $(s, r) { return (r || doc).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || doc).querySelectorAll(s)); }
  function money(n) { return n == null || n === "" || isNaN(n) ? "Fiyat sorunuz" : nf.format(n) + " ₺"; }
  function waLink(text) { return "https://wa.me/" + TS.wa + "?text=" + encodeURIComponent(text); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function icon(name) { return '<svg class="icon" aria-hidden="true"><use href="#i-' + name + '"/></svg>'; }
  function emit(name, detail) { doc.dispatchEvent(new CustomEvent(name, { detail: detail })); }

  /* ---------- Üst bilgi ---------- */
  function header() {
    var el = $("[data-header]");
    if (!el) return;
    var last = 0, ticking = false, darkTop = $("[data-dark-top]");
    function update() {
      var y = window.scrollY;
      el.classList.toggle("is-scrolled", y > 8);
      if (darkTop) document.body.classList.toggle("on-dark", darkTop.getBoundingClientRect().bottom > 60);
      var menuOpen = doc.documentElement.classList.contains("is-locked");
      el.classList.toggle("is-hidden", !menuOpen && y > 420 && y > last + 4);
      if (y < last - 4 || y < 420) el.classList.remove("is-hidden");
      last = y;
      ticking = false;
    }
    window.addEventListener("scroll", function () { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    update();
  }

  /* ---------- Katmanlar (menü, çekmece) ---------- */
  var openLayer = null, lastFocus = null;
  function lock(on) {
    doc.documentElement.classList.toggle("is-locked", on);
    doc.body.style.overflow = on ? "hidden" : "";
  }
  function open(layer) {
    if (openLayer && openLayer !== layer) close(openLayer, true);
    lastFocus = doc.activeElement;
    layer.classList.add("is-open");
    layer.setAttribute("aria-hidden", "false");
    var toasts = $("[data-toasts]");
    if (toasts) toasts.innerHTML = "";
    lock(true);
    openLayer = layer;
    var focusable = $("button, a, input", layer.querySelector(".drawer__panel") || layer);
    if (focusable) setTimeout(function () { focusable.focus({ preventScroll: true }); }, 60);
    emit("ts:layer", { layer: layer, open: true });
  }
  function close(layer, keepLock) {
    if (!layer || !layer.classList.contains("is-open")) return;
    layer.classList.remove("is-open");
    layer.setAttribute("aria-hidden", "true");
    if (!keepLock) lock(false);
    if (openLayer === layer) openLayer = null;
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
    emit("ts:layer", { layer: layer, open: false });
  }
  function layers() {
    var menu = $("#mobile-menu"), drawer = $("#list-drawer");
    doc.addEventListener("click", function (e) {
      var t = e.target.closest("[data-menu-open],[data-menu-close],[data-list-open],[data-list-close]");
      if (!t) {
        if (menu && menu.classList.contains("is-open") && e.target.closest(".mobile-menu__nav a")) close(menu);
        return;
      }
      if (t.hasAttribute("data-menu-open")) open(menu);
      else if (t.hasAttribute("data-menu-close")) close(menu);
      else if (t.hasAttribute("data-list-open")) { renderList(); open(drawer); refreshPrices(); }
      else if (t.hasAttribute("data-list-close")) close(drawer);
    });
    doc.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && openLayer) close(openLayer);
      if (e.key === "Tab" && openLayer) {
        var items = $$("a[href], button:not([disabled]), input, select, textarea", openLayer).filter(function (x) { return x.offsetParent !== null; });
        if (!items.length) return;
        var first = items[0], lastEl = items[items.length - 1];
        if (e.shiftKey && doc.activeElement === first) { e.preventDefault(); lastEl.focus(); }
        else if (!e.shiftKey && doc.activeElement === lastEl) { e.preventDefault(); first.focus(); }
      }
    });
  }

  /* ---------- Sipariş listesi ---------- */
  function load() {
    try { var v = JSON.parse(localStorage.getItem(KEY) || "[]"); return Array.isArray(v) ? v : []; } catch (e) { return []; }
  }
  var list = load();
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(list)); } catch (e) { /* gizli sekme vb. */ }
    updateCount();
  }
  function count() { return list.reduce(function (s, i) { return s + i.qty; }, 0); }
  function total() { return list.reduce(function (s, i) { return s + (i.price ? i.price * i.qty : 0); }, 0); }
  function hasUnpriced() { return list.some(function (i) { return !i.price; }); }

  function updateCount() {
    var n = count();
    $$("[data-list-count]").forEach(function (el) { el.textContent = n; el.hidden = n === 0; });
  }

  function add(item, qty) {
    var found = list.find(function (i) { return i.slug === item.slug; });
    if (found) found.qty = Math.min(20, found.qty + qty);
    else list.push({ slug: item.slug, name: item.name, price: item.price, img: item.img, qty: qty, tasarim: item.tasarim });
    save();
    renderList();
  }

  function message() {
    var lines = list.map(function (i) { return "• " + i.name + " × " + i.qty + (i.price ? " — " + money(i.price * i.qty) : "") + (i.tasarim ? "\n  " + TS.url + "/atolye/#" + i.tasarim : ""); });
    return "Merhaba " + TS.name + ", sitenizden şu ürünler için sipariş vermek istiyorum:\n\n" + lines.join("\n") +
      (total() ? "\n\nAra toplam: " + money(total()) + (hasUnpriced() ? " (+ fiyatı sorulacak ürünler)" : "") : "\n\nFiyat bilgisi alabilir miyim?") +
      "\n\nAd Soyad:\nŞehir / İlçe:";
  }

  function renderList() {
    var body = $("[data-list-body]"), foot = $("[data-list-foot]");
    if (!body) return;
    if (!list.length) {
      body.innerHTML = '<div class="list-empty"><img src="/assets/img/brand/emblem.webp" alt="" width="463" height="419">' +
        '<p class="display">Listeniz şimdilik boş</p><p>Beğendiğiniz taşları “Listeye ekle” ile buraya ekleyin; hepsini tek mesajla WhatsApp\'tan gönderin.</p>' +
        '<a class="btn" href="/koleksiyon/">Koleksiyona göz atın ' + icon("arrow") + "</a></div>";
      foot.hidden = true;
      return;
    }
    body.innerHTML = list.map(function (i) {
      var href = i.tasarim ? "/atolye/#" + i.tasarim : "/urun/" + i.slug + "/";
      return '<div class="line-item" data-slug="' + esc(i.slug) + '">' +
        '<a class="line-item__img" href="' + esc(href) + '"><img src="' + esc(i.img) + '" alt="" width="60" height="60"></a>' +
        '<div><a class="line-item__name" href="' + esc(href) + '">' + esc(i.name) + '</a>' +
        '<p class="line-item__price">' + money(i.price) + (i.qty > 1 && i.price ? " · toplam " + money(i.price * i.qty) : "") + "</p></div>" +
        '<div class="line-item__side"><button class="line-item__remove" type="button" data-remove aria-label="' + esc(i.name) + ' ürününü çıkar">' + icon("trash") + "</button>" +
        '<div class="qty qty--sm"><button type="button" data-dec aria-label="Azalt">' + icon("minus") + '</button><input type="number" min="1" max="20" value="' + i.qty + '" aria-label="Adet" data-line-qty><button type="button" data-inc aria-label="Arttır">' + icon("plus") + "</button></div></div>" +
        "</div>";
    }).join("");
    foot.hidden = false;
    $("[data-list-total]").textContent = total() ? money(total()) + (hasUnpriced() ? " +" : "") : money(null);
    $("[data-list-send]").href = waLink(message());
    // Satış açıksa ve her kalemin fiyatı belliyse siteden sipariş; değilse yalnız WhatsApp
    var ready = !!(katalog && katalog.acik) && !hasUnpriced();
    $("[data-list-pay]").hidden = !ready;
    $("[data-list-note]").textContent = ready ? "Kargo bir sonraki adımda eklenir. Ödeme havale/EFT ile yapılır." : katalog && katalog.acik ? "Listenizde fiyatı sorulacak ürün var. Onu çıkarabilir ya da listeyi WhatsApp'tan gönderebilirsiniz." : "Listenizi WhatsApp'a gönderdiğinizde stok ve fiyatı teyit eder, ödeme ve kargo bilgilerini sizinle paylaşırız.";
  }

  function listEvents() {
    var body = $("[data-list-body]");
    if (body) {
      body.addEventListener("click", function (e) {
        var row = e.target.closest(".line-item");
        if (!row) return;
        var item = list.find(function (i) { return i.slug === row.dataset.slug; });
        if (!item) return;
        if (e.target.closest("[data-remove]")) list = list.filter(function (i) { return i !== item; });
        else if (e.target.closest("[data-inc]")) item.qty = Math.min(20, item.qty + 1);
        else if (e.target.closest("[data-dec]")) item.qty = Math.max(1, item.qty - 1);
        else return;
        save(); renderList();
      });
      body.addEventListener("change", function (e) {
        if (!e.target.matches("[data-line-qty]")) return;
        var row = e.target.closest(".line-item");
        var item = list.find(function (i) { return i.slug === row.dataset.slug; });
        item.qty = Math.max(1, Math.min(20, parseInt(e.target.value, 10) || 1));
        save(); renderList();
      });
    }
    var clear = $("[data-list-clear]");
    if (clear) clear.addEventListener("click", function () { list = []; save(); renderList(); });

    doc.addEventListener("click", function (e) {
      var btn = e.target.closest("[data-add]");
      if (!btn) return;
      var qty = 1;
      if (btn.hasAttribute("data-with-qty")) {
        var input = $("[data-qty-input]");
        qty = Math.max(1, Math.min(20, parseInt(input && input.value, 10) || 1));
      }
      var price = btn.dataset.price ? Number(btn.dataset.price) : null;
      add({ slug: btn.dataset.slug, name: btn.dataset.name, price: price, img: btn.dataset.img }, qty);
      btn.classList.add("is-added");
      setTimeout(function () { btn.classList.remove("is-added"); }, 1400);
      toast(btn.dataset.name);
      var card = btn.closest("[data-product]");
      var img = card ? $(".card__media img", card) : $("[data-product-img]");
      emit("ts:added", { img: img, button: btn });
    });

    // Atölyeden gelen bileklik
    doc.addEventListener("ts:add-item", function (e) { add(e.detail, 1); toast(e.detail.name); });
    window.addEventListener("storage", function (e) { if (e.key === KEY) { list = load(); updateCount(); renderList(); } });
  }

  /* Mağaza: fiyat ve stok /api/katalog'dan gelir. Yanıt yoksa ya da satış kapalıysa site WhatsApp ile çalışmayı sürdürür. */
  var katalog = null;
  var shopReady = window.fetch ? fetch("/api/katalog").then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (K) {
    katalog = K; applyShop(); return K;
  }).catch(function () { return null; }) : Promise.resolve(null);
  window.TSShop = shopReady;

  function soldOut(p) { return p && p.stok === 0; }
  function setPrice(btn, slug) {
    var p = katalog.urun[slug];
    btn.dataset.price = p && p.kurus ? p.kurus / 100 : "";
    if (soldOut(p)) { btn.disabled = true; var t = btn.querySelector("span"); if (t) t.textContent = "Tükendi"; else btn.lastChild.textContent = " Tükendi"; }
  }
  function applyShop() {
    var priced = false;
    $$("[data-product]").forEach(function (c) {
      var p = katalog.urun[c.dataset.slug];
      if (p && p.gizli) { c.remove(); return; }
      if (p && p.kurus) { priced = true; c.dataset.price = p.kurus / 100; $(".price", c).textContent = money(p.kurus / 100); }
      setPrice($("[data-add]", c), c.dataset.slug);
    });
    var page = $("[data-product-page] [data-add]");
    if (page) {
      var q = katalog.urun[page.dataset.slug];
      if (q && q.kurus) $(".product__price").textContent = money(q.kurus / 100);
      setPrice(page, page.dataset.slug);
      var stock = $("[data-product-page] .stock");
      if (soldOut(q)) { stock.textContent = "Tükendi"; stock.classList.add("stock--low"); }
      else if (q && q.stok && q.stok <= 3) { stock.textContent = "Son " + q.stok + " adet"; stock.classList.add("stock--low"); }
      if (q && q.gizli) { page.disabled = true; stock.textContent = "Şu an satışta değil"; }
    }
    var sort = $("[data-sort]");
    if (sort && priced && !$('[value="price-asc"]', sort)) sort.insertAdjacentHTML("beforeend", '<option value="price-asc">Fiyat: düşükten yükseğe</option><option value="price-desc">Fiyat: yüksekten düşüğe</option>');
    refreshPrices();
  }

  /* Listedeki ad, görsel ve fiyatı günceller; kaldırılan ürünü düşürür. */
  function refreshPrices() {
    if (!list.length || !window.fetch) return;
    Promise.all([
      fetch("/data/products.json").then(function (r) { return r.ok ? r.json() : null; }),
      shopReady,
      list.some(function (i) { return i.tasarim; }) ? import("/assets/js/fiyat.js") : null
    ]).then(function (v) {
      if (!v[0]) return;
      var map = {}, K = v[1], F = v[2];
      v[0].forEach(function (p) { map[p.slug] = p; });
      list = list.filter(function (i) { return i.tasarim || (map[i.slug] && !(K && K.urun[i.slug] && K.urun[i.slug].gizli)); });
      list.forEach(function (i) {
        if (i.tasarim) {
          var t = K && F ? F.tasarimCoz(i.tasarim, K) : null, f = t ? F.bileklikFiyati(t, K) : null;
          i.price = f && f.kurus ? f.kurus / 100 : null;
        } else { var p = map[i.slug], u = K && K.urun[i.slug]; i.name = p.name; i.img = p.img; i.price = u && u.kurus && u.stok !== 0 ? u.kurus / 100 : null; }
      });
      save(); renderList();
    }).catch(function () {});
  }

  function toast(name) {
    var box = $("[data-toasts]");
    if (!box) return;
    var el = doc.createElement("div");
    el.className = "toast";
    el.innerHTML = icon("check") + "<span><strong>" + esc(name) + "</strong> listeye eklendi</span>";
    var b = doc.createElement("button");
    b.type = "button";
    b.textContent = "Listeyi aç";
    b.setAttribute("data-list-open", "");
    el.appendChild(b);
    box.appendChild(el);
    while (box.children.length > 2) box.removeChild(box.firstChild);
    emit("ts:toast", { el: el });
    setTimeout(function () {
      if (window.gsap) gsap.to(el, { y: 12, opacity: 0, duration: 0.35, onComplete: function () { el.remove(); } });
      else el.remove();
    }, 3200);
  }

  /* ---------- Ürün sayfası: küçük görseller ve adet ---------- */
  function thumbs() {
    var box = $(".product__thumbs");
    if (!box) return;
    box.addEventListener("click", function (e) {
      var b = e.target.closest("[data-thumb]");
      if (!b) return;
      $("[data-product-img]").src = b.dataset.thumb;
      $$("[data-thumb]", box).forEach(function (x) { x.classList.toggle("is-active", x === b); });
    });
  }

  function qty() {
    var box = $("[data-qty]");
    if (!box) return;
    var input = $("[data-qty-input]", box);
    box.addEventListener("click", function (e) {
      var v = parseInt(input.value, 10) || 1;
      if (e.target.closest("[data-qty-inc]")) input.value = Math.min(20, v + 1);
      if (e.target.closest("[data-qty-dec]")) input.value = Math.max(1, v - 1);
    });
    input.addEventListener("change", function () { input.value = Math.max(1, Math.min(20, parseInt(input.value, 10) || 1)); });
  }

  /* ---------- Sekmeler (niyetler, burçlar) ---------- */
  function tabs() {
    $$("[data-tabs]").forEach(function (root) {
      var btns = $$("[data-tab]", root), panels = $$("[data-panel]", root);
      function select(i, focus) {
        btns.forEach(function (b, k) {
          var on = k === i;
          b.setAttribute("aria-selected", on ? "true" : "false");
          b.tabIndex = on ? 0 : -1;
        });
        var prev = panels.find(function (p) { return !p.hidden; });
        panels.forEach(function (p, k) { p.hidden = k !== i; });
        if (focus) btns[i].focus();
        var sym = $("[data-zodiac-symbol]", root);
        if (sym && btns[i].dataset.symbol) sym.textContent = btns[i].dataset.symbol;
        if (prev !== panels[i]) emit("ts:tab", { root: root, panel: panels[i], button: btns[i] });
      }
      btns.forEach(function (b, i) {
        b.addEventListener("click", function () { select(i); });
        b.addEventListener("keydown", function (e) {
          var d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
          if (d) { e.preventDefault(); select((i + d + btns.length) % btns.length, true); }
          if (e.key === "Home") { e.preventDefault(); select(0, true); }
          if (e.key === "End") { e.preventDefault(); select(btns.length - 1, true); }
        });
      });
    });
  }

  /* ---------- Flip yardımcı ---------- */
  function flipUpdate(targets, mutate) {
    if (window.gsap && window.Flip && doc.documentElement.classList.contains("motion")) {
      var state = Flip.getState(targets);
      mutate();
      Flip.from(state, {
        duration: 0.6, ease: "power3.inOut", absolute: true, nested: false,
        onEnter: function (els) { return gsap.fromTo(els, { opacity: 0, scale: 0.92 }, { opacity: 1, scale: 1, duration: 0.5, ease: "power2.out" }); },
        onLeave: function (els) { return gsap.to(els, { opacity: 0, scale: 0.92, duration: 0.3 }); },
        onComplete: function () { if (window.ScrollTrigger) ScrollTrigger.refresh(); }
      });
    } else mutate();
  }

  /* ---------- Koleksiyon süzgeci ---------- */
  function shop() {
    var root = $("[data-shop]");
    if (!root) return;
    var grid = $("[data-grid]", root);
    var cards = $$("[data-product]", grid);
    var chips = $$("[data-cats] [data-cat]", root);
    var fields = {};
    $$("[data-filter]", root).forEach(function (el) { fields[el.dataset.filter] = el; });
    var sortSel = $("[data-sort]", root);
    var countEl = $("[data-count]", root), empty = $("[data-empty]", root), resets = $$("[data-reset]", root);
    var state = { kategori: "", niyet: "", cakra: "", burc: "", tas: "", q: "", sirala: "" };

    var params = new URLSearchParams(location.search);
    Object.keys(state).forEach(function (k) { state[k] = params.get(k) || ""; });
    if (!chips.some(function (c) { return c.dataset.cat === state.kategori; })) state.kategori = ""; // silinmiş kategorinin eski bağlantısı

    function syncControls() {
      chips.forEach(function (c) {
        var on = c.dataset.cat === state.kategori;
        c.classList.toggle("is-active", on);
        c.setAttribute("aria-pressed", on ? "true" : "false");
      });
      ["niyet", "cakra", "burc", "tas"].forEach(function (k) {
        var sel = fields[k];
        if (!sel) return;
        if (state[k] && !$('option[value="' + CSS.escape(state[k]) + '"]', sel)) state[k] = "";
        sel.value = state[k];
        sel.parentElement.classList.toggle("is-set", !!state[k]);
      });
      if (fields.q) fields.q.value = state.q;
      if (sortSel) sortSel.value = state.sirala;
    }

    function matches(card) {
      var d = card.dataset;
      var has = function (attr, v) { return !v || (" " + attr + " ").indexOf(" " + v + " ") > -1; };
      var q = state.q.trim().toLocaleLowerCase("tr");
      return (!state.kategori || d.cat === state.kategori) && has(d.niyet, state.niyet) && has(d.cakra, state.cakra) &&
        has(d.burc, state.burc) && has(d.tas, state.tas) && (!q || d.name.indexOf(q) > -1 || d.tas.indexOf(q) > -1);
    }

    function order() {
      var by = state.sirala;
      var sorted = cards.slice().sort(function (a, b) {
        if (by === "price-asc" || by === "price-desc") {
          var pa = Number(a.dataset.price) || Infinity, pb = Number(b.dataset.price) || Infinity;
          return by === "price-asc" ? pa - pb : (pb === Infinity ? -1 : pa === Infinity ? 1 : pb - pa);
        }
        if (by === "name") return a.dataset.name.localeCompare(b.dataset.name, "tr");
        return a.dataset.order - b.dataset.order;
      });
      sorted.forEach(function (c) { grid.appendChild(c); });
    }

    function apply(animate) {
      var mutate = function () {
        var n = 0;
        cards.forEach(function (c) { var ok = matches(c); c.hidden = !ok; if (ok) n++; });
        order();
        countEl.textContent = n;
        empty.hidden = n > 0;
        var active = Object.keys(state).some(function (k) { return k !== "sirala" && state[k]; });
        resets[0].hidden = !active;
      };
      if (animate) flipUpdate(cards, mutate); else mutate();
      var p = new URLSearchParams();
      Object.keys(state).forEach(function (k) { if (state[k]) p.set(k, state[k]); });
      var qs = p.toString();
      history.replaceState(null, "", location.pathname + (qs ? "?" + qs : ""));
    }

    chips.forEach(function (c) {
      c.addEventListener("click", function () { state.kategori = c.dataset.cat; syncControls(); apply(true); });
    });
    ["niyet", "cakra", "burc", "tas"].forEach(function (k) {
      if (fields[k]) fields[k].addEventListener("change", function () { state[k] = fields[k].value; syncControls(); apply(true); });
    });
    if (sortSel) sortSel.addEventListener("change", function () { state.sirala = sortSel.value; apply(true); });
    var tmr;
    if (fields.q) fields.q.addEventListener("input", function () {
      clearTimeout(tmr);
      tmr = setTimeout(function () { state.q = fields.q.value; apply(true); }, 180);
    });
    resets.forEach(function (r) {
      r.addEventListener("click", function () {
        Object.keys(state).forEach(function (k) { if (k !== "sirala") state[k] = ""; });
        syncControls(); apply(true);
      });
    });

    syncControls();
    apply(false);
  }

  /* ---------- Taş rehberi süzgeci ---------- */
  function guide() {
    var root = $("[data-guide]");
    if (!root) return;
    var items = $$("[data-stone]", root), chips = $$("[data-guide-chips] [data-chakra]", root), q = $("[data-guide-q]", root), empty = $("[data-guide-empty]", root);
    var state = { c: "", q: "" };
    function apply() {
      flipUpdate(items, function () {
        var n = 0, term = state.q.trim().toLocaleLowerCase("tr");
        items.forEach(function (el) {
          var ok = (!state.c || (" " + el.dataset.cakra + " ").indexOf(" " + state.c + " ") > -1) && (!term || el.dataset.name.indexOf(term) > -1);
          el.hidden = !ok; if (ok) n++;
        });
        empty.hidden = n > 0;
      });
    }
    chips.forEach(function (c) {
      c.addEventListener("click", function () {
        state.c = c.dataset.chakra;
        chips.forEach(function (x) { var on = x === c; x.classList.toggle("is-active", on); x.setAttribute("aria-pressed", on ? "true" : "false"); });
        apply();
      });
    });
    var t;
    q.addEventListener("input", function () { clearTimeout(t); t = setTimeout(function () { state.q = q.value; apply(); }, 160); });

    // Başka sayfadan #ametist ile gelindiyse, gizliyse görünür yap ve vurgula.
    function focusHash() {
      var id = decodeURIComponent(location.hash.slice(1));
      var el = id && doc.getElementById(id);
      if (!el || !el.hasAttribute("data-stone")) return;
      if (el.hidden) { state.c = ""; state.q = ""; q.value = ""; chips.forEach(function (x, i) { x.classList.toggle("is-active", i === 0); }); items.forEach(function (x) { x.hidden = false; }); }
      items.forEach(function (x) { x.classList.toggle("is-target", x === el); });
    }
    window.addEventListener("hashchange", focusHash);
    focusHash();
  }

  /* ---------- İletişim formu → WhatsApp ---------- */
  function compose() {
    var form = $("[data-compose]");
    if (!form) return;
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var ad = form.ad.value.trim(), konu = form.konu.value, mesaj = form.mesaj.value.trim();
      var err = $("[data-compose-error]", form);
      if (!ad || !mesaj) { err.hidden = false; (ad ? form.mesaj : form.ad).focus(); return; }
      err.hidden = true;
      var text = "Merhaba " + TS.name + ",\n\nKonu: " + konu + "\n\n" + mesaj + "\n\n— " + ad;
      window.open(waLink(text), "_blank", "noopener");
    });
  }

  function ready(fn) { if (doc.readyState !== "loading") fn(); else doc.addEventListener("DOMContentLoaded", fn); }
  ready(function () {
    header();
    layers();
    listEvents();
    updateCount();
    renderList();
    qty();
    thumbs();
    tabs();
    shop();
    guide();
    compose();
  });
})();
