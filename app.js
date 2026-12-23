/* متجر رِواق — منطق المتجر */
(function () {
  var CART_KEY = "rewaq_cart_v1";
  var PRODUCTS = window.PRODUCTS || [];
  var STORE = window.STORE || {};

  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function fmt(n) { return Number(n).toLocaleString("en-US"); }
  function byId(id) { for (var i = 0; i < PRODUCTS.length; i++) if (PRODUCTS[i].id === id) return PRODUCTS[i]; return null; }
  function money(n) { return fmt(n) + " ج.م"; }

  /* ---------- cart state ---------- */
  function readCart() {
    try { var c = JSON.parse(localStorage.getItem(CART_KEY) || "{}"); return c && typeof c === "object" ? c : {}; }
    catch (e) { return {}; }
  }
  function writeCart(c) {
    try { localStorage.setItem(CART_KEY, JSON.stringify(c)); } catch (e) {}
    paintCount();
  }
  function cartCount() {
    var c = readCart(), n = 0;
    for (var k in c) if (c[k] > 0 && byId(k)) n += c[k];
    return n;
  }
  function cartLines() {
    var c = readCart(), out = [];
    for (var id in c) {
      var p = byId(id), q = parseInt(c[id], 10);
      if (p && q > 0) out.push({ p: p, qty: q, total: p.price * q });
    }
    return out;
  }
  function addToCart(id, qty) {
    var c = readCart();
    c[id] = (parseInt(c[id], 10) || 0) + (qty || 1);
    writeCart(c);
    var p = byId(id);
    toast("تمت الإضافة للسلة: " + (p ? p.name : ""));
  }
  function setQty(id, qty) {
    var c = readCart();
    qty = parseInt(qty, 10);
    if (!qty || qty < 1) delete c[id]; else c[id] = qty;
    writeCart(c);
  }
  function removeItem(id) { var c = readCart(); delete c[id]; writeCart(c); }

  function totals() {
    var lines = cartLines(), sub = 0, qty = 0;
    lines.forEach(function (l) { sub += l.total; qty += l.qty; });
    var shipping = sub === 0 ? 0 : (sub >= STORE.freeOver ? 0 : STORE.shipping);
    return { lines: lines, sub: sub, qty: qty, shipping: shipping, total: sub + shipping };
  }

  function paintCount() {
    var n = cartCount();
    $$("[data-cart-count]").forEach(function (el) {
      el.textContent = n;
      el.setAttribute("data-empty", n === 0 ? "1" : "0");
    });
  }

  /* ---------- toast ---------- */
  var toastEl = null, toastTimer = null;
  function toast(msg) {
    if (!toastEl) { toastEl = document.createElement("div"); toastEl.className = "toast"; document.body.appendChild(toastEl); }
    toastEl.textContent = msg;
    requestAnimationFrame(function () { toastEl.classList.add("show"); });
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove("show"); }, 2600);
  }

  /* ---------- templates ---------- */
  function cardHTML(p) {
    var badge = p.old ? '<span class="badge">خصم ' + Math.round((1 - p.price / p.old) * 100) + "%</span>" : "";
    var old = p.old ? '<span class="old">' + fmt(p.old) + "</span>" : "";
    return '<article class="card">' +
      '<a class="card-media" href="product.html?id=' + p.id + '">' + badge +
        '<img src="' + p.img + '" alt="' + p.name + '" loading="lazy"></a>' +
      '<div class="card-body">' +
        '<span class="card-cat">' + p.catLabel + "</span>" +
        '<h3 class="card-title"><a href="product.html?id=' + p.id + '">' + p.name + "</a></h3>" +
        '<div class="card-price"><span>' + fmt(p.price) + '</span><span class="cur">ج.م</span>' + old + "</div>" +
        '<button class="btn-add" data-add="' + p.id + '">أضف للسلة</button>' +
      "</div></article>";
  }

  /* ---------- pages ---------- */
  function pageHome() {
    var feat = PRODUCTS.filter(function (p) { return p.featured; }).slice(0, 8);
    var g = $("#featured"); if (g) g.innerHTML = feat.map(cardHTML).join("");
    var art = $("#hero-art");
    if (art) art.innerHTML = ["perfume-layla", "candle-oud", "mug-set", "gift-set"]
      .map(function (id) { var p = byId(id); return p ? '<a href="product.html?id=' + p.id + '"><img src="' + p.img + '" alt="' + p.name + '"></a>' : ""; }).join("");
  }

  function pageShop() {
    var params = new URLSearchParams(location.search);
    var cat = params.get("cat") || "all";
    var cats = ["all"];
    PRODUCTS.forEach(function (p) { if (cats.indexOf(p.cat) === -1) cats.push(p.cat); });
    var labels = { all: "كل المنتجات" };
    PRODUCTS.forEach(function (p) { labels[p.cat] = p.catLabel; });
    var chips = $("#chips");
    if (chips) {
      chips.innerHTML = cats.map(function (c) {
        return '<button class="chip' + (c === cat ? " is-active" : "") + '" data-cat="' + c + '">' + (labels[c] || c) + "</button>";
      }).join("");
      chips.addEventListener("click", function (e) {
        var b = e.target.closest("[data-cat]");
        if (!b) return;
        var c = b.getAttribute("data-cat");
        var url = c === "all" ? "shop.html" : "shop.html?cat=" + encodeURIComponent(c);
        history.replaceState(null, "", url);
        cat = c;
        $$(".chip", chips).forEach(function (x) { x.classList.toggle("is-active", x.getAttribute("data-cat") === c); });
        paintShop(c);
      });
    }
    paintShop(cat);
    function paintShop(c) {
      var list = c === "all" ? PRODUCTS : PRODUCTS.filter(function (p) { return p.cat === c; });
      var g = $("#shop-grid"); if (g) g.innerHTML = list.map(cardHTML).join("");
      var cnt = $("#shop-count");
      if (cnt) cnt.textContent = list.length + " منتج";
    }
  }

  function pageProduct() {
    var id = new URLSearchParams(location.search).get("id");
    var p = byId(id);
    var host = $("#pdp");
    if (!p) { if (host) host.innerHTML = '<div class="empty"><h2>المنتج مش موجود</h2><p>يمكن الرابط قديم أو المنتج خلص.</p><a class="btn btn-primary" href="shop.html">اتفرج على كل المنتجات</a></div>'; return; }
    document.title = p.name + " | متجر رِواق";
    var crumb = $("#crumb-name"); if (crumb) crumb.textContent = p.name;
    var old = p.old ? '<span class="old">' + fmt(p.old) + "</span>" : "";
    host.innerHTML =
      '<div class="pdp-media"><img src="' + p.img + '" alt="' + p.name + '"></div>' +
      "<div>" +
        '<span class="cat">' + p.catLabel + "</span>" +
        "<h1>" + p.name + "</h1>" +
        '<div class="price"><span>' + fmt(p.price) + ' <span style="font-size:15px">ج.م</span></span>' + old + "</div>" +
        '<p class="desc">' + p.desc + "</p>" +
        '<ul class="specs">' + p.specs.map(function (s) { return "<li>" + s + "</li>"; }).join("") + "</ul>" +
        '<div class="buy-row">' +
          '<div class="qty"><button type="button" data-step="-1" aria-label="أقل">−</button><span id="qty-val">1</span><button type="button" data-step="1" aria-label="أكثر">+</button></div>' +
          '<button class="btn btn-primary" id="add-btn">أضف للسلة</button>' +
          '<button class="btn btn-ghost" id="buy-now">اشتري دلوقتي</button>' +
        "</div>" +
        '<div class="pdp-note">الدفع عند الاستلام • الشحن 60 ج.م • مجاني للطلبات فوق 1000 ج.م • استبدال خلال 14 يوم</div>' +
      "</div>";
    var qty = 1, val = $("#qty-val");
    $$("[data-step]").forEach(function (b) {
      b.addEventListener("click", function () {
        qty = Math.max(1, Math.min(99, qty + parseInt(b.getAttribute("data-step"), 10)));
        val.textContent = qty;
      });
    });
    $("#add-btn").addEventListener("click", function () { addToCart(p.id, qty); });
    $("#buy-now").addEventListener("click", function () { addToCart(p.id, qty); location.href = "cart.html"; });
    var rel = PRODUCTS.filter(function (x) { return x.id !== p.id && x.cat === p.cat; });
    PRODUCTS.forEach(function (x) { if (rel.length < 4 && x.id !== p.id && rel.indexOf(x) === -1) rel.push(x); });
    var rg = $("#related"); if (rg) rg.innerHTML = rel.slice(0, 4).map(cardHTML).join("");
  }

  function pageCart() {
    var host = $("#cart-items"), sumHost = $("#summary-lines"), form = $("#order-form");
    function paint() {
      var t = totals();
      if (t.lines.length === 0) {
        host.innerHTML = '<div class="empty"><div style="font-size:34px">🛒</div><h2>السلة فاضية</h2><p>اختار منتج من المتجر وارجع هنا تكمل الطلب.</p><a class="btn btn-primary" href="shop.html">اتفرج على المنتجات</a></div>';
        if (form) form.style.display = "none";
        if (sumHost) sumHost.innerHTML = '<div class="sum-line"><span>الإجمالي</span><span>0 ج.م</span></div>';
        var b0 = $("#place-order"); if (b0) b0.disabled = true;
        return;
      }
      if (form) form.style.display = "";
      var b1 = $("#place-order"); if (b1) b1.disabled = false;
      host.innerHTML = t.lines.map(function (l) {
        return '<div class="cart-row">' +
          '<a href="product.html?id=' + l.p.id + '"><img src="' + l.p.img + '" alt="' + l.p.name + '"></a>' +
          "<div>" +
            '<div class="name"><a href="product.html?id=' + l.p.id + '">' + l.p.name + "</a></div>" +
            '<div class="unit">' + money(l.p.price) + " للقطعة</div>" +
            '<div class="qty" style="margin-top:8px"><button type="button" data-dec="' + l.p.id + '">−</button><span>' + l.qty + '</span><button type="button" data-inc="' + l.p.id + '">+</button></div>' +
            '<button class="rm" data-rm="' + l.p.id + '">حذف من السلة</button>' +
          "</div>" +
          '<div class="line-total">' + money(l.total) + "</div>" +
        "</div>";
      }).join("");
      var shipLine = t.shipping === 0
        ? '<div class="sum-line"><span>الشحن</span><span class="free">مجاني</span></div>'
        : '<div class="sum-line"><span>الشحن</span><span>' + money(t.shipping) + "</span></div>";
      var hint = t.sub < STORE.freeOver && t.sub > 0
        ? '<div class="sum-line" style="font-size:12px;color:#8A5A32"><span>باقي ' + money(STORE.freeOver - t.sub) + " وتاخد شحن مجاني</span><span></span></div>" : "";
      sumHost.innerHTML =
        '<div class="sum-line"><span>عدد القطع</span><span>' + t.qty + "</span></div>" +
        '<div class="sum-line"><span>الإجمالي الفرعي</span><span>' + money(t.sub) + "</span></div>" +
        shipLine + hint +
        '<div class="sum-line total"><span>الإجمالي</span><span>' + money(t.total) + "</span></div>";
      var hid = $("#order-total"); if (hid) hid.value = t.total;
    }
    host.addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) return;
      var id;
      if ((id = b.getAttribute("data-inc"))) { var c = readCart(); setQty(id, (parseInt(c[id], 10) || 0) + 1); paint(); }
      else if ((id = b.getAttribute("data-dec"))) { var c2 = readCart(); setQty(id, (parseInt(c2[id], 10) || 0) - 1); paint(); }
      else if ((id = b.getAttribute("data-rm"))) { removeItem(id); paint(); toast("اتشال من السلة"); }
    });
    paint();
    window.__paintCart = paint;

    if (form) {
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        var t = totals();
        if (t.lines.length === 0) { toast("السلة فاضية"); return; }
        var name = form.elements["name"].value.trim();
        var phone = form.elements["phone"].value.replace(/\s/g, "");
        var gov = form.elements["gov"].value;
        var addr = form.elements["addr"].value.trim();
        var notes = form.elements["notes"].value.trim();
        if (name.length < 3) { toast("اكتب اسمك بالكامل"); form.elements["name"].focus(); return; }
        if (!/^01[0125][0-9]{8}$/.test(phone)) { toast("رقم الموبايل مش صح — اكتبه 11 رقم"); form.elements["phone"].focus(); return; }
        if (!gov) { toast("اختار المحافظة"); form.elements["gov"].focus(); return; }
        if (addr.length < 8) { toast("اكتب العنوان بالتفصيل"); form.elements["addr"].focus(); return; }
        var msg = buildOrderMessage(t, { name: name, phone: phone, gov: gov, addr: addr, notes: notes });
        var url = "https://wa.me/" + STORE.whatsapp + "?text=" + encodeURIComponent(msg);
        var hintEl = $("#send-hint");
        if (hintEl) hintEl.textContent = "بنفتح واتساب دلوقتي — ابعت الرسالة اللي اتجهزت وهنأكد الطلب معاك.";
        window.open(url, "_blank");
      });
    }
  }

  function buildOrderMessage(t, c) {
    var L = [];
    L.push("طلب جديد من " + STORE.name + " 🛍️");
    L.push("");
    t.lines.forEach(function (l, i) {
      L.push((i + 1) + ") " + l.p.name + " × " + l.qty + " = " + money(l.total));
    });
    L.push("");
    L.push("الإجمالي الفرعي: " + money(t.sub));
    L.push("الشحن: " + (t.shipping === 0 ? "مجاني" : money(t.shipping)));
    L.push("الإجمالي المطلوب: " + money(t.total));
    L.push("");
    L.push("الاسم: " + c.name);
    L.push("الموبايل: " + c.phone);
    L.push("المحافظة: " + c.gov);
    L.push("العنوان: " + c.addr);
    if (c.notes) L.push("ملاحظات: " + c.notes);
    L.push("");
    L.push("الدفع عند الاستلام");
    return L.join("\n");
  }

  /* ---------- global add-to-cart ---------- */
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-add]");
    if (!b) return;
    e.preventDefault();
    addToCart(b.getAttribute("data-add"), 1);
  });

  var page = document.body.getAttribute("data-page");
  paintCount();
  if (page === "home") pageHome();
  if (page === "shop") pageShop();
  if (page === "product") pageProduct();
  if (page === "cart") pageCart();
})();
