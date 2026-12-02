/* ==========================================================================
   مهریار — luxe.js
   هستهٔ مشترک: کاتالوگ محصولات، سبد خرید، هدر/فوتر، توست و انیمیشن ورود.
   صفحه‌هایی که data-lx="page" دارند هدر و فوتر یکپارچه می‌گیرند.
   ========================================================================== */
(function () {
  'use strict';

  var FA = 'fa-IR';
  var FREE_SHIPPING_OVER = 1500000;
  var SHIPPING_FEE = 90000;
  var CART_KEY = 'mehryar-cart';

  function fmt(n) { return Number(n).toLocaleString(FA); }
  function money(n) { return fmt(n) + ' تومان'; }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* ---------------- catalog ---------------- */

  var CATS = [
    { id: 'all', label: 'همه محصولات' },
    { id: 'tea', label: 'دمنوش‌ها' },
    { id: 'aragh', label: 'عرقیات' },
    { id: 'oil', label: 'روغن‌ها' },
    { id: 'pantry', label: 'عسل و زعفران' },
    { id: 'gift', label: 'بسته‌های هدیه' }
  ];

  var PRODUCTS = [
    {
      id: 'tea-night', name: 'دمنوش آرامش شبانه', en: 'Evening Calm Blend', cat: 'tea',
      price: 385000, size: '۲۰ ساشه', badge: 'پرفروش', featured: true,
      desc: 'ترکیبی از بهارنارنج، بابونه و گل‌گاوزبان برای پایان آرام یک روز شلوغ؛ طعمی ملایم و معطر.',
      use: 'یک ساشه در ۲۰۰ میلی‌لیتر آب نزدیک به جوش، ۵ تا ۷ دقیقه دم کنید.',
      art: { type: 'box', bg1: '#eef2e8', bg2: '#d3dfcc', c1: '#6f8f6e', c2: '#456350' }
    },
    {
      id: 'tea-borage', name: 'دمنوش گل‌گاوزبان و لیمو عمانی', en: 'Borage & Dried Lime', cat: 'tea',
      price: 340000, size: '۲۰ ساشه',
      desc: 'دمنوشی سنتی با رایحه‌ای گرم و ترش‌مزه؛ مناسب عصرهای پاییزی و دورهمی‌های خانگی.',
      use: 'یک ساشه را ۶ دقیقه در آب داغ دم کنید؛ با عسل میل شود.',
      art: { type: 'box', bg1: '#f1ecf3', bg2: '#d9cde0', c1: '#8a6f9a', c2: '#5e4a70' }
    },
    {
      id: 'aragh-bahar', name: 'عرق بهارنارنج', en: 'Orange Blossom Water', cat: 'aragh',
      price: 290000, size: '۵۰۰ میلی‌لیتر', featured: true,
      desc: 'عرق تازه و تقطیر سنتی از شکوفهٔ بهارنارنج؛ عطر ملایم برای نوشیدنی و آشپزی ایرانی.',
      use: 'یک تا دو قاشق غذاخوری در یک لیوان آب سرد یا گرم.',
      art: { type: 'bottle', bg1: '#f7f0da', bg2: '#ead9a5', c1: '#e7d49a', c2: '#c3a95f' }
    },
    {
      id: 'aragh-mint', name: 'عرق نعناع', en: 'Mint Distillate', cat: 'aragh',
      price: 260000, size: '۵۰۰ میلی‌لیتر',
      desc: 'عرق نعناع خنک و خوش‌عطر، به روش سنتی تقطیر شده و در بطری شیشه‌ای بسته‌بندی می‌شود.',
      use: 'مناسب نوشیدن با آب خنک یا افزودن به شربت‌های خانگی.',
      art: { type: 'bottle', bg1: '#e9f1ec', bg2: '#c9ddd0', c1: '#a2c6aa', c2: '#6f9c7a' }
    },
    {
      id: 'oil-almond', name: 'روغن بادام شیرین', en: 'Sweet Almond Oil', cat: 'oil',
      price: 420000, size: '۶۰ میلی‌لیتر', badge: 'جدید', featured: true,
      desc: 'روغن بادام شیرین پرس سرد با بافتی سبک؛ همراه همیشگی ماساژ و مراقبت روزانه از پوست.',
      use: 'مقدار کمی روی پوست تمیز ماساژ دهید. پیش از مصرف، آزمایش حساسیت انجام شود.',
      art: { type: 'dropper', bg1: '#f6eadb', bg2: '#e6c99b', c1: '#c88a3a', c2: '#8f5a1e' }
    },
    {
      id: 'oil-sesame', name: 'روغن کنجد پرس سرد', en: 'Cold-Pressed Sesame Oil', cat: 'oil',
      price: 340000, size: '۲۵۰ میلی‌لیتر',
      desc: 'روغن کنجد بو‌داده نشده و پرس سرد؛ عطر ملایم و رنگ طلایی، برای آشپزی و ماساژ.',
      use: 'در آشپزی سرد یا به‌عنوان روغن ماساژ استفاده می‌شود.',
      art: { type: 'bottle', bg1: '#f8eed7', bg2: '#ecd09b', c1: '#d8a64c', c2: '#a87423' }
    },
    {
      id: 'honey-gown', name: 'عسل گون درجه‌یک', en: 'Astragalus Honey', cat: 'pantry',
      price: 980000, old: 1100000, size: '۹۰۰ گرم', badge: 'تخفیف', featured: true,
      desc: 'عسل طبیعی گون از زنبورستان‌های کوهستانی؛ غلیظ، خوش‌عطر و بدون هیچ افزودنی.',
      use: 'صبحانه، شیرین‌کنندهٔ دمنوش یا همراه مغزها.',
      art: { type: 'jar', bg1: '#fbefd2', bg2: '#f0d28a', c1: '#e0a73a', c2: '#b97d12' }
    },
    {
      id: 'saffron', name: 'زعفران سرگل ممتاز', en: 'Saffron, Sargol Grade', cat: 'pantry',
      price: 1250000, size: '۴ گرم',
      desc: 'رشته‌های قرمز و یکدست زعفران سرگل قائنات با رنگ‌دهی و عطر بالا، در جعبهٔ شیشه‌ای.',
      use: 'پودر کنید، با آب داغ یا یخ دم کنید و به غذا یا دسر اضافه کنید.',
      art: { type: 'jar', bg1: '#f6e3dd', bg2: '#e3b3a5', c1: '#b3402f', c2: '#7d241b' }
    },
    {
      id: 'gift-signature', name: 'بستهٔ هدیه مهریار', en: 'The Mehryar Gift Set', cat: 'gift',
      price: 2450000, size: '۵ قلم', badge: 'ویژهٔ هدیه', featured: true,
      desc: 'دمنوش آرامش شبانه، عرق بهارنارنج، روغن بادام، عسل گون و کارت دست‌نویس در جعبهٔ چوبی.',
      use: 'آمادهٔ هدیه؛ با کارت و بسته‌بندی لوکس ارسال می‌شود.',
      art: { type: 'box', bg1: '#dde7e1', bg2: '#a9c0b3', c1: '#16382c', c2: '#0b211a' }
    }
  ];

  /* عکس محصول‌ها (نمونه‌های موقت؛ با عکس واقعی محصولات جایگزین می‌شوند) */
  var PHOTOS = {
    'tea-night': ['public/photos/tea-night.jpg', '50% 80%'],
    'tea-borage': ['public/photos/tea-herbs.jpg', '50% 88%'],
    'aragh-bahar': ['public/photos/aragh-rose.jpg', '50% 45%'],
    'aragh-mint': ['public/photos/aragh-mint.jpg', '50% 22%'],
    'oil-almond': ['public/photos/oil-almond.jpg', '50% 50%'],
    'oil-sesame': ['public/photos/oil-sesame.jpg', '50% 42%'],
    'honey-gown': ['public/photos/honey.jpg', '50% 50%'],
    'saffron': ['public/photos/saffron.jpg', '50% 50%'],
    'gift-signature': ['public/photos/gift-box.jpg', '50% 42%']
  };
  PRODUCTS.forEach(function (p) {
    var ph = PHOTOS[p.id];
    if (ph) { p.photo = ph[0]; p.pos = ph[1]; }
  });

  function byId(id) { for (var i = 0; i < PRODUCTS.length; i++) if (PRODUCTS[i].id === id) return PRODUCTS[i]; return null; }

  /* ---------------- icons ---------------- */

  function svg(path, extra) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ' + (extra || '') + '>' + path + '</svg>';
  }
  var ICON = {
    bag: svg('<path d="M5 8h14l-1 12H6L5 8z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>'),
    search: svg('<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>'),
    user: svg('<circle cx="12" cy="8" r="4"/><path d="M4 20c1.5-4 4.5-6 8-6s6.5 2 8 6"/>'),
    menu: svg('<path d="M4 8h16M4 16h16"/>'),
    close: svg('<path d="M6 6l12 12M18 6L6 18"/>'),
    arrow: svg('<path d="M19 12H5M11 6l-6 6 6 6"/>'),
    check: svg('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
    plus: svg('<path d="M12 5v14M5 12h14"/>')
  };

  /* ---------------- generated product art ---------------- */

  var artUid = 0;
  function art(p) {
    if (p.photo) {
      return '<img class="pimg" src="' + p.photo + '" alt="' + esc(p.name) + '" loading="lazy" decoding="async" style="object-position:' + (p.pos || '50% 50%') + '" />';
    }
    var a = p.art, id = 'mhg' + (++artUid);
    var defs = '<defs>' +
      '<linearGradient id="' + id + 'b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + a.bg1 + '"/><stop offset="1" stop-color="' + a.bg2 + '"/></linearGradient>' +
      '<linearGradient id="' + id + 'o" x1="0" x2="1"><stop offset="0" stop-color="' + a.c2 + '"/><stop offset=".42" stop-color="' + a.c1 + '"/><stop offset="1" stop-color="' + a.c2 + '"/></linearGradient>' +
      '<linearGradient id="' + id + 'g" x1="0" x2="1"><stop offset="0" stop-color="#9c7326"/><stop offset=".5" stop-color="#e3c27c"/><stop offset="1" stop-color="#9c7326"/></linearGradient>' +
      '</defs>';
    var o = 'url(#' + id + 'o)', g = 'url(#' + id + 'g)';
    var leaf = '<path d="M91 130c2-13 15-18 26-15-1 13-13 19-26 15z" fill="' + a.c1 + '" opacity=".9"/><path d="M92 129l17-11" stroke="#fbf6ea" stroke-width="1.2" stroke-linecap="round"/>';
    var body = '';
    var type = a.type;
    if (type === 'bottle') {
      body = '<rect x="88" y="46" width="24" height="26" fill="' + o + '"/><rect x="83" y="30" width="34" height="18" rx="4" fill="' + g + '"/>' +
        '<rect x="64" y="68" width="72" height="104" rx="24" fill="' + o + '"/>' +
        '<rect x="72" y="102" width="56" height="44" rx="4" fill="#fbf6ea"/><path d="M80 110h40M80 140h40" stroke="#b08837" stroke-width=".8"/>' + leaf +
        '<path d="M74 86c0 18 0 44 4 70" stroke="#fff" stroke-opacity=".28" stroke-width="3" stroke-linecap="round" fill="none"/>';
    } else if (type === 'jar') {
      body = '<rect x="54" y="56" width="92" height="24" rx="7" fill="' + g + '"/>' +
        '<rect x="48" y="78" width="104" height="92" rx="18" fill="' + o + '"/>' +
        '<rect x="62" y="100" width="76" height="48" rx="4" fill="#fbf6ea"/><path d="M70 108h60M70 140h60" stroke="#b08837" stroke-width=".8"/>' + leaf +
        '<path d="M60 92c-2 20 0 44 4 64" stroke="#fff" stroke-opacity=".3" stroke-width="3" stroke-linecap="round" fill="none"/>';
    } else if (type === 'dropper') {
      body = '<rect x="90" y="30" width="20" height="38" rx="10" fill="#2a2018"/><rect x="80" y="64" width="40" height="22" rx="4" fill="' + g + '"/>' +
        '<rect x="68" y="84" width="64" height="88" rx="16" fill="' + o + '"/>' +
        '<rect x="76" y="104" width="48" height="44" rx="4" fill="#fbf6ea"/><path d="M82 112h36M82 142h36" stroke="#b08837" stroke-width=".8"/>' + leaf +
        '<path d="M78 98c-1 16 0 34 3 54" stroke="#fff" stroke-opacity=".3" stroke-width="3" stroke-linecap="round" fill="none"/>';
    } else {
      body = '<rect x="44" y="62" width="112" height="110" rx="8" fill="' + o + '"/>' +
        '<rect x="44" y="62" width="112" height="22" rx="8" fill="' + g + '"/><path d="M44 84h112" stroke="#6d531a" stroke-opacity=".4"/>' +
        '<circle cx="100" cy="126" r="25" fill="#fbf6ea"/><circle cx="100" cy="126" r="21" fill="none" stroke="#b08837" stroke-width=".8"/>' + leaf +
        '<path d="M44 160h112" stroke="#fff" stroke-opacity=".15"/>';
    }
    return '<svg viewBox="0 0 200 200" preserveAspectRatio="xMidYMid slice" role="img" aria-label="' + esc(p.name) + '" xmlns="http://www.w3.org/2000/svg">' + defs +
      '<rect width="200" height="200" fill="url(#' + id + 'b)"/>' +
      '<circle cx="100" cy="104" r="78" fill="#fff" opacity=".28"/>' +
      '<ellipse cx="100" cy="174" rx="56" ry="7" fill="#0b211a" opacity=".2"/>' + body + '</svg>';
  }

  function card(p) {
    var price = '<strong>' + money(p.price) + '</strong>' + (p.old ? '<s>' + money(p.old) + '</s>' : '');
    return '<article class="pcard" data-reveal>' +
      '<a class="pcard__art" href="shop.html#' + esc(p.id) + '" data-quick="' + esc(p.id) + '" aria-label="مشاهدهٔ ' + esc(p.name) + '">' + art(p) +
      (p.badge ? '<span class="pcard__badge">' + esc(p.badge) + '</span>' : '') + '</a>' +
      '<div class="pcard__body">' +
      '<span class="pcard__en">' + esc(p.en) + '</span>' +
      '<h3><a href="shop.html#' + esc(p.id) + '" data-quick="' + esc(p.id) + '">' + esc(p.name) + '</a></h3>' +
      '<span class="pcard__size">' + esc(p.size) + '</span>' +
      '<div class="pcard__foot"><div class="pcard__price">' + price + '</div>' +
      '<button class="pcard__add" type="button" data-add="' + esc(p.id) + '" aria-label="افزودن ' + esc(p.name) + ' به سبد">' + ICON.plus + '</button></div>' +
      '</div></article>';
  }

  /* ---------------- cart ---------------- */

  function loadCart() {
    try {
      var raw = JSON.parse(localStorage.getItem(CART_KEY));
      if (!Array.isArray(raw)) return [];
      return raw.filter(function (r) { return r && byId(r.id) && r.qty > 0; })
        .map(function (r) { return { id: r.id, qty: Math.min(20, Math.floor(r.qty)) }; });
    } catch (e) { return []; }
  }
  var items = loadCart();

  function save() {
    try { localStorage.setItem(CART_KEY, JSON.stringify(items)); } catch (e) { /* storage unavailable */ }
    renderBadge(); renderDrawer();
    document.dispatchEvent(new CustomEvent('mh:cart'));
  }
  function find(id) { for (var i = 0; i < items.length; i++) if (items[i].id === id) return items[i]; return null; }

  var Cart = {
    add: function (id, qty) {
      if (!byId(id)) return;
      var it = find(id);
      if (it) it.qty = Math.min(20, it.qty + (qty || 1)); else items.push({ id: id, qty: Math.min(20, qty || 1) });
      save();
    },
    setQty: function (id, qty) {
      var it = find(id); if (!it) return;
      if (qty <= 0) { Cart.remove(id); return; }
      it.qty = Math.min(20, qty); save();
    },
    remove: function (id) { items = items.filter(function (i) { return i.id !== id; }); save(); },
    clear: function () { items = []; save(); },
    lines: function () { return items.map(function (i) { return { product: byId(i.id), qty: i.qty }; }); },
    count: function () { return items.reduce(function (n, i) { return n + i.qty; }, 0); },
    subtotal: function () { return items.reduce(function (n, i) { return n + byId(i.id).price * i.qty; }, 0); },
    shipping: function () { var s = Cart.subtotal(); return s === 0 || s >= FREE_SHIPPING_OVER ? 0 : SHIPPING_FEE; }
  };

  /* ---------------- chrome ---------------- */

  var NAV = [
    ['index.html', 'خانه', 'home'],
    ['shop.html', 'فروشگاه', 'shop', 'is-new'],
    ['courses.html', 'آکادمی', 'courses'],
    ['clinics.html', 'کلینیک‌ها', 'clinics'],
    ['chat.html', 'راهنمای مهریار', 'chat']
  ];
  var SECTION = {
    'index.html': 'home', '': 'home', 'shop.html': 'shop', 'cart.html': 'shop',
    'courses.html': 'courses', 'course.html': 'courses', 'lesson.html': 'courses',
    'clinics.html': 'clinics', 'checkout.html': 'clinics', 'chat.html': 'chat'
  };
  var page = (location.pathname.split('/').pop() || '');
  var current = SECTION[page] || '';

  function navLinks(extra) {
    return NAV.map(function (n) {
      return '<a href="' + n[0] + '"' + (n[2] === current ? ' aria-current="page"' : '') + (n[3] && !extra ? ' class="' + n[3] + '"' : '') + '>' + n[1] + '</a>';
    }).join('');
  }

  var BRAND = '<a class="lx-nav__brand" href="index.html" aria-label="مهریار؛ صفحهٔ اصلی">' +
    '<span class="lx-nav__mark"><span>⌁</span></span>' +
    '<span><span class="lx-nav__word">مهریار</span><span class="lx-nav__tag">Mehryar · Persian Medicine</span></span></a>';

  function buildChrome() {
    var signedIn = false;
    try { signedIn = !!JSON.parse(localStorage.getItem('mehryar-profile') || '{}').authenticated; } catch (e) { /* ignore */ }
    var accountHref = signedIn ? 'dashboard.html' : 'register.html';
    var accountLabel = signedIn ? 'پنل کاربری' : 'ثبت‌نام و ورود';
    var top = document.createElement('div');
    top.className = 'lx-chrome';
    top.innerHTML =
      '<div class="lx-topbar"><div class="shell lx-topbar__inner">' +
      '<span><strong>ارسال رایگان</strong> برای خرید بالای ' + fmt(FREE_SHIPPING_OVER / 1000) + ' هزار تومان</span>' +
      '<span class="lx-topbar__links"><a href="tel:+982188884321">۰۲۱-۸۸۸۸۴۳۲۱</a><span>·</span><a href="chat.html">مشاوره پیش از خرید</a><span>·</span><a href="' + accountHref + '">' + accountLabel + '</a></span>' +
      '</div></div>' +
      '<div class="lx-nav" role="banner"><div class="shell lx-nav__inner">' +
      '<nav class="lx-nav__links" aria-label="ناوبری اصلی">' + navLinks() + '</nav>' +
      BRAND +
      '<div class="lx-nav__actions">' +
      '<button class="lx-icon-btn lx-burger" type="button" data-panel-open aria-label="باز کردن منو" aria-expanded="false">' + ICON.menu + '</button>' +
      '<a class="lx-icon-btn" href="shop.html#search" aria-label="جست‌وجو در فروشگاه">' + ICON.search + '</a>' +
      '<a class="lx-icon-btn" href="' + accountHref + '" aria-label="' + accountLabel + '">' + ICON.user + '</a>' +
      '<button class="lx-icon-btn" type="button" data-cart-open aria-label="سبد خرید">' + ICON.bag + '<span class="lx-cart-count" data-cart-count hidden>۰</span></button>' +
      '<a class="btn btn--sm lx-nav__cta" href="clinics.html">رزرو نوبت</a>' +
      '</div></div></div>' +
      '<div class="lx-progress" id="lx-progress" aria-hidden="true"></div>' +
      '<div class="lx-panel" id="lx-panel" data-open="false"><div class="lx-panel__scrim" data-panel-close></div>' +
      '<div class="lx-panel__sheet" role="dialog" aria-modal="true" aria-label="منوی سایت">' +
      '<div class="lx-panel__head">' + BRAND + '<button class="lx-icon-btn" type="button" data-panel-close aria-label="بستن منو">' + ICON.close + '</button></div>' +
      '<nav>' + navLinks(true) + '<a href="' + accountHref + '">' + accountLabel + '</a></nav>' +
      '<div class="lx-panel__foot"><a class="btn btn--gold" href="clinics.html">رزرو نوبت مطب</a><a class="btn btn--ghost" href="shop.html">ورود به فروشگاه</a></div>' +
      '</div></div>' +
      '<div class="lx-drawer" id="lx-drawer" data-open="false"><div class="lx-drawer__scrim" data-cart-close></div>' +
      '<aside class="lx-drawer__sheet" role="dialog" aria-modal="true" aria-label="سبد خرید">' +
      '<div class="lx-drawer__head"><h2>سبد خرید شما</h2><button class="lx-icon-btn" type="button" data-cart-close aria-label="بستن سبد">' + ICON.close + '</button></div>' +
      '<div class="lx-drawer__body" id="lx-drawer-body"></div>' +
      '<div class="lx-drawer__foot" id="lx-drawer-foot"></div></aside></div>' +
      '<div class="lx-toast" id="lx-toast" role="status" aria-live="polite"><div class="lx-toast__body">' + ICON.check + '<span></span></div></div>';
    return top;
  }

  function buildFooter() {
    var f = document.createElement('div');
    f.className = 'lx-footer';
    f.setAttribute('role', 'contentinfo');
    f.innerHTML =
      '<div class="shell"><div class="lx-footer__top">' +
      '<section class="lx-footer__brand">' + BRAND +
      '<p>خانهٔ طب ایرانی؛ پیوند دانش اصیل، آموزش مسئولانه، محصولات منتخب و دسترسی روشن به پزشک.</p>' +
      '<div class="lx-footer__badges"><span>نماد اعتماد<br>الکترونیکی</span><span>پرداخت امن<br>شاپرک</span></div></section>' +
      '<section><h3>مهریار</h3><ul>' +
      '<li><a href="shop.html">فروشگاه</a></li><li><a href="courses.html">آکادمی</a></li><li><a href="clinics.html">کلینیک‌ها و نوبت</a></li><li><a href="chat.html">راهنمای مهریار</a></li><li><a href="register.html">ثبت‌نام و ورود</a></li><li><a href="about.html">دربارهٔ ما</a></li><li><a href="contact.html">تماس با ما</a></li><li><a href="privacy.html">حریم خصوصی</a></li></ul></section>' +
      '<section><h3>مراکز</h3><ul>' +
      '<li><span><b>تهران، ونک</b><br>میدان ونک، ابتدای خیابان ملاصدرا، پلاک ۲۴</span></li>' +
      '<li><span><b>تهران، نیاوران</b><br>خیابان باهنر، مجتمع سلامت ایرانیان</span></li>' +
      '<li><span><b>اصفهان</b><br>پل فردوسی، خیابان کمال اسماعیل</span></li></ul></section>' +
      '<section class="lx-footer__contact"><h3>ارتباط با ما</h3>' +
      '<a class="lx-phone" href="tel:+982188884321">۰۲۱ ۸۸۸۸ ۴۳۲۱</a>' +
      '<a href="mailto:support@mehryar.ir">support@mehryar.ir</a><a href="chat.html">واتساپ و پشتیبانی</a>' +
      '<p style="font-size:12px;margin-top:6px">همه‌روزه ۸ تا ۲۱</p></section>' +
      '</div><div class="lx-footer__bottom"><span>© ۱۴۰۵ مهریار. تمامی حقوق محفوظ است.</span>' +
      '<span>راهنمایی، نه تشخیص یا تجویز <b>·</b> در شرایط حاد با ۱۱۵ تماس بگیرید</span></div></div>';
    return f;
  }

  /* ---------------- cart drawer render ---------------- */

  function renderBadge() {
    var n = Cart.count();
    document.querySelectorAll('[data-cart-count]').forEach(function (el) {
      el.textContent = fmt(n); el.hidden = n === 0;
    });
  }

  function renderDrawer() {
    var body = document.getElementById('lx-drawer-body');
    var foot = document.getElementById('lx-drawer-foot');
    if (!body || !foot) return;
    var lines = Cart.lines();
    if (!lines.length) {
      body.innerHTML = '<div class="lx-empty">' + ICON.bag + '<p>سبد خرید شما خالی است.</p><a class="btn btn--sm" href="shop.html">ورود به فروشگاه</a></div>';
      foot.hidden = true; return;
    }
    foot.hidden = false;
    body.innerHTML = lines.map(function (l) {
      var p = l.product;
      return '<div class="lx-line"><div class="lx-line__art">' + art(p) + '</div><div>' +
        '<div class="lx-line__top"><div><div class="lx-line__name">' + esc(p.name) + '</div><div class="lx-line__meta">' + esc(p.size) + '</div></div>' +
        '<div class="lx-line__price">' + money(p.price * l.qty) + '</div></div>' +
        '<div class="lx-line__bottom"><div class="qty"><button type="button" data-act="inc" data-id="' + esc(p.id) + '" aria-label="افزایش">+</button><output>' + fmt(l.qty) + '</output><button type="button" data-act="dec" data-id="' + esc(p.id) + '" aria-label="کاهش">−</button></div>' +
        '<button class="lx-remove" type="button" data-act="rm" data-id="' + esc(p.id) + '">حذف</button></div></div></div>';
    }).join('');
    var ship = Cart.shipping();
    foot.innerHTML =
      '<div class="lx-total"><span>جمع کالاها</span><strong>' + money(Cart.subtotal()) + '</strong></div>' +
      '<p class="lx-drawer__note">' + (ship === 0 ? 'ارسال این سفارش رایگان است.' : 'هزینهٔ ارسال در مرحلهٔ بعد محاسبه می‌شود.') + '</p>' +
      '<a class="btn btn--gold btn--block" href="cart.html">تکمیل خرید ' + ICON.arrow.replace('<svg', '<svg width="16" height="16"') + '</a>';
  }

  /* ---------------- ui plumbing ---------------- */

  function setOpen(id, open) {
    var el = document.getElementById(id);
    if (!el) return;
    el.setAttribute('data-open', String(open));
    document.documentElement.style.overflow = open ? 'hidden' : '';
    var burger = document.querySelector('[data-panel-open]');
    if (id === 'lx-panel' && burger) burger.setAttribute('aria-expanded', String(open));
  }

  var toastTimer;
  function toast(msg) {
    var t = document.getElementById('lx-toast');
    if (!t) return;
    t.querySelector('span').textContent = msg;
    t.setAttribute('data-show', 'true');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.setAttribute('data-show', 'false'); }, 2600);
  }

  function bind() {
    document.addEventListener('click', function (e) {
      var t = e.target;
      if (!(t instanceof Element)) return;
      var add = t.closest('[data-add]');
      if (add) {
        var p = byId(add.getAttribute('data-add'));
        if (p) { Cart.add(p.id, 1); toast('«' + p.name + '» به سبد اضافه شد'); }
        return;
      }
      if (t.closest('[data-cart-open]')) { setOpen('lx-drawer', true); return; }
      if (t.closest('[data-cart-close]')) { setOpen('lx-drawer', false); return; }
      if (t.closest('[data-panel-open]')) { setOpen('lx-panel', true); return; }
      if (t.closest('[data-panel-close]')) { setOpen('lx-panel', false); return; }
      var act = t.closest('[data-act]');
      if (act && act.closest('#lx-drawer')) {
        var id = act.getAttribute('data-id'), it = find(id), kind = act.getAttribute('data-act');
        if (kind === 'rm') Cart.remove(id);
        else if (it) Cart.setQty(id, it.qty + (kind === 'inc' ? 1 : -1));
      }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { setOpen('lx-drawer', false); setOpen('lx-panel', false); }
    });
    window.addEventListener('storage', function (e) {
      if (e.key === CART_KEY) { items = loadCart(); renderBadge(); renderDrawer(); document.dispatchEvent(new CustomEvent('mh:cart')); }
    });
  }

  function reveal() {
    var els = document.querySelectorAll('[data-reveal]:not(.is-in)');
    if (!('IntersectionObserver' in window)) { els.forEach(function (el) { el.classList.add('is-in'); }); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    els.forEach(function (el, i) {
      el.style.transitionDelay = (i % 4) * 70 + 'ms';
      io.observe(el);
    });
    tilt();
  }

  function tilt() {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (window.matchMedia('(hover: none)').matches) return;
    document.querySelectorAll('.pcard, .mini, .cat').forEach(function (el) {
      if (el.dataset.tilt) return;
      el.dataset.tilt = '1';
      el.classList.add('tilt');
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        if (!r.width || !r.height) return;
        var px = (e.clientX - r.left) / r.width - 0.5;
        var py = (e.clientY - r.top) / r.height - 0.5;
        el.style.setProperty('--tilt-y', (px * 11).toFixed(2) + 'deg');
        el.style.setProperty('--tilt-x', (-py * 9).toFixed(2) + 'deg');
        el.style.setProperty('--mx', ((px + 0.5) * 100).toFixed(1) + '%');
        el.style.setProperty('--my', ((py + 0.5) * 100).toFixed(1) + '%');
      });
      el.addEventListener('pointerleave', function () {
        el.style.setProperty('--tilt-y', '0deg');
        el.style.setProperty('--tilt-x', '0deg');
      });
    });
  }

  function scrollUi() {
    var bar = document.getElementById('lx-progress');
    var root = document.documentElement;
    var ticking = false;
    function update() {
      var max = root.scrollHeight - root.clientHeight;
      if (bar) bar.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, root.scrollTop / max) : 0).toFixed(4) + ')';
      root.classList.toggle('is-scrolled', root.scrollTop > 12);
      ticking = false;
    }
    window.addEventListener('scroll', function () {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(update);
    }, { passive: true });
    window.addEventListener('resize', update, { passive: true });
    update();
  }

  function init() {
    document.documentElement.classList.add('js');
    if (!document.querySelector('link[href*="Cormorant"]')) {
      var font = document.createElement('link');
      font.rel = 'stylesheet';
      font.href = 'https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500;600&family=Vazirmatn:wght@300;400;500;600;700&display=swap';
      document.head.appendChild(font);
    }
    if (document.body.getAttribute('data-lx') === 'page') {
      document.querySelectorAll('body > header, body > footer').forEach(function (el) { el.remove(); });
      document.body.prepend(buildChrome());
      document.body.append(buildFooter());
      renderBadge(); renderDrawer();
    }
    bind();
    reveal();
    tilt();
    scrollUi();
  }

  window.MH = {
    products: PRODUCTS, categories: CATS, byId: byId, cart: Cart, art: art, card: card,
    fmt: fmt, money: money, esc: esc, toast: toast, reveal: reveal, icon: ICON,
    FREE_SHIPPING_OVER: FREE_SHIPPING_OVER, SHIPPING_FEE: SHIPPING_FEE
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
