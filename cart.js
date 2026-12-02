(function () {
  'use strict';
  var MH = window.MH;
  if (!MH) return;
  var root = document.getElementById('cart-root');
  var ORDERS_KEY = 'mehryar-orders';
  var PROFILE_KEY = 'mehryar-profile';
  var form = { fullName: '', mobile: '', city: '', address: '', note: '', pay: 'شاپرک' };
  var done = null;

  try {
    var prof = JSON.parse(localStorage.getItem(PROFILE_KEY) || '{}');
    if (prof.fullName) form.fullName = prof.fullName;
    if (prof.mobile) form.mobile = prof.mobile;
  } catch (e) { /* ignore */ }

  function digits(v) {
    return String(v).replace(/[۰-۹]/g, function (d) { return '۰۱۲۳۴۵۶۷۸۹'.indexOf(d); })
      .replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); });
  }

  function linesHtml() {
    return MH.cart.lines().map(function (l) {
      var p = l.product;
      return '<div class="lx-line"><div class="lx-line__art">' + MH.art(p) + '</div><div>' +
        '<div class="lx-line__top"><div><div class="lx-line__name"><a href="shop.html#' + p.id + '">' + MH.esc(p.name) + '</a></div><div class="lx-line__meta">' + MH.esc(p.size) + ' · ' + MH.money(p.price) + '</div></div>' +
        '<div class="lx-line__price">' + MH.money(p.price * l.qty) + '</div></div>' +
        '<div class="lx-line__bottom"><div class="qty"><button type="button" data-c="inc" data-id="' + p.id + '" aria-label="افزایش">+</button><output>' + MH.fmt(l.qty) + '</output><button type="button" data-c="dec" data-id="' + p.id + '" aria-label="کاهش">−</button></div>' +
        '<button class="lx-remove" type="button" data-c="rm" data-id="' + p.id + '">حذف</button></div></div></div>';
    }).join('');
  }

  function render() {
    if (done) {
      root.innerHTML = '<div class="done"><div class="done__mark">' + MH.icon.check + '</div>' +
        '<h2>سفارش شما ثبت شد</h2><div class="done__code">' + done.code + '</div>' +
        '<p>' + MH.esc(done.name) + ' عزیز، از اعتماد شما سپاسگزاریم. جمع سفارش ' + MH.money(done.total) + ' است و هماهنگی ارسال از طریق پیامک به شمارهٔ ' + MH.esc(done.mobile) + ' انجام می‌شود.</p>' +
        '<p style="font-size:11.5px">این نسخه نمایشی است و پرداخت واقعی انجام نشده است.</p>' +
        '<a class="btn" href="shop.html">ادامهٔ خرید</a></div>';
      return;
    }
    if (!MH.cart.count()) {
      root.innerHTML = '<div class="cart-empty">' + MH.icon.bag + '<h2>سبد خرید شما خالی است</h2><p>محصولات منتخب مهریار را ببینید و آنچه می‌پسندید به سبد اضافه کنید.</p><a class="btn" href="shop.html">ورود به فروشگاه</a></div>';
      return;
    }
    var sub = MH.cart.subtotal(), ship = MH.cart.shipping(), total = sub + ship;
    var left = Math.max(0, MH.FREE_SHIPPING_OVER - sub);
    var pct = Math.min(100, Math.round(sub / MH.FREE_SHIPPING_OVER * 100));
    var bar = left === 0
      ? '<strong>ارسال سفارش شما رایگان است.</strong>'
      : 'با ' + MH.money(left) + ' خرید بیشتر، ارسال رایگان می‌شود.';

    root.innerHTML = '<div class="cart-wrap"><div>' +
      '<div class="panel cart-lines"><div class="cart-bar">' + bar + '<div class="cart-bar__track"><i style="width:' + pct + '%"></i></div></div>' + linesHtml() + '</div>' +
      '<form class="panel form" id="order-form" novalidate><h2>اطلاعات ارسال</h2>' +
      '<div class="two"><label>نام و نام خانوادگی<input name="fullName" value="' + MH.esc(form.fullName) + '" autocomplete="name" required /><span class="err" data-err="fullName"></span></label>' +
      '<label>شمارهٔ همراه<input name="mobile" value="' + MH.esc(form.mobile) + '" inputmode="tel" autocomplete="tel" placeholder="۰۹۱۲۱۲۳۴۵۶۷" dir="ltr" style="text-align:right" required /><span class="err" data-err="mobile"></span></label></div>' +
      '<label>شهر<input name="city" value="' + MH.esc(form.city) + '" autocomplete="address-level2" required /><span class="err" data-err="city"></span></label>' +
      '<label>نشانی کامل<textarea name="address" autocomplete="street-address" required>' + MH.esc(form.address) + '</textarea><span class="err" data-err="address"></span></label>' +
      '<label>توضیح (اختیاری)<input name="note" value="' + MH.esc(form.note) + '" placeholder="مثلاً کارت هدیه، زمان تحویل" /></label>' +
      '<h2 style="margin-top:8px">روش پرداخت</h2><div class="pay">' +
      ['شاپرک', 'درگاه ملت', 'درگاه سامان'].map(function (n) {
        return '<label><input type="radio" name="pay" value="' + n + '"' + (form.pay === n ? ' checked' : '') + ' />' + (n === 'شاپرک' ? 'پرداخت امن شاپرک' : n) + '</label>';
      }).join('') + '</div></form></div>' +
      '<aside class="panel sum"><h2>خلاصهٔ سفارش</h2><dl>' +
      '<div><dt>جمع کالاها (' + MH.fmt(MH.cart.count()) + ')</dt><dd>' + MH.money(sub) + '</dd></div>' +
      '<div><dt>هزینهٔ ارسال</dt><dd>' + (ship ? MH.money(ship) : 'رایگان') + '</dd></div>' +
      '<div><dt>مبلغ قابل پرداخت</dt><dd>' + MH.money(total) + '</dd></div></dl>' +
      '<button class="btn btn--gold btn--block" type="submit" form="order-form">ثبت و پرداخت سفارش</button>' +
      '<p class="lx-drawer__note" style="margin:12px 0 0">پرداخت در این نسخه نمایشی است و مبلغی کسر نمی‌شود.</p></aside></div>';
  }

  function saveForm() {
    var f = document.getElementById('order-form');
    if (!f) return;
    var d = new FormData(f);
    ['fullName', 'mobile', 'city', 'address', 'note', 'pay'].forEach(function (k) { if (d.has(k)) form[k] = String(d.get(k)); });
  }

  root.addEventListener('click', function (e) {
    var b = e.target.closest('[data-c]');
    if (!b) return;
    saveForm();
    var id = b.getAttribute('data-c') === 'rm' ? b.getAttribute('data-id') : b.getAttribute('data-id');
    var kind = b.getAttribute('data-c');
    var line = MH.cart.lines().filter(function (l) { return l.product.id === id; })[0];
    if (kind === 'rm') MH.cart.remove(id);
    else if (line) MH.cart.setQty(id, line.qty + (kind === 'inc' ? 1 : -1));
  });

  root.addEventListener('submit', function (e) {
    e.preventDefault();
    saveForm();
    var errs = {};
    var mobile = digits(form.mobile).trim();
    if (form.fullName.trim().length < 3) errs.fullName = 'نام کامل را وارد کنید.';
    if (!/^09\d{9}$/.test(mobile)) errs.mobile = 'شمارهٔ همراه را با ۱۱ رقم وارد کنید.';
    if (form.city.trim().length < 2) errs.city = 'شهر را وارد کنید.';
    if (form.address.trim().length < 10) errs.address = 'نشانی را کامل‌تر بنویسید.';
    var keys = Object.keys(errs);
    if (keys.length) {
      keys.forEach(function (k) { var el = root.querySelector('[data-err="' + k + '"]'); if (el) el.textContent = errs[k]; });
      var first = root.querySelector('[name="' + keys[0] + '"]');
      if (first) first.focus();
      return;
    }
    var total = MH.cart.subtotal() + MH.cart.shipping();
    var code = 'MH-' + Date.now().toString(36).toUpperCase().slice(-6);
    var order = {
      code: code, date: new Date().toISOString(), name: form.fullName.trim(), mobile: mobile, city: form.city.trim(),
      address: form.address.trim(), note: form.note.trim(), pay: form.pay, total: total,
      items: MH.cart.lines().map(function (l) { return { id: l.product.id, name: l.product.name, qty: l.qty, price: l.product.price }; })
    };
    try {
      var all = JSON.parse(localStorage.getItem(ORDERS_KEY) || '[]');
      all.push(order);
      localStorage.setItem(ORDERS_KEY, JSON.stringify(all.slice(-30)));
    } catch (err) { /* storage unavailable */ }
    done = { code: code, name: order.name, mobile: order.mobile, total: total };
    MH.cart.clear();
    render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  document.addEventListener('mh:cart', function () { if (!done) render(); });
  render();
})();
