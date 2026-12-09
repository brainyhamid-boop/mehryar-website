/* ==========================================================================
   مهریار — luxe.js
   هستهٔ مشترک: کاتالوگ محصولات، سبد خرید، هدر/فوتر، توست و انیمیشن ورود.
   صفحه‌هایی که data-lx="page" دارند هدر و فوتر یکپارچه می‌گیرند.
   ========================================================================== */
(function () {
  'use strict';

  try { localStorage.removeItem('mehryar-profile'); } catch (e) { /* remove the retired local account demo */ }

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

  /* Shared chrome uses root-relative paths; pages in folders set data-root to reach the site root. */
  function rebase(el) {
    var base = document.body.getAttribute('data-root') || '';
    if (!base) return el;
    el.querySelectorAll('a[href], img[src]').forEach(function (node) {
      var attr = node.hasAttribute('href') ? 'href' : 'src';
      var value = node.getAttribute(attr);
      if (/^(#|\/|https?:|tel:|mailto:)/.test(value)) return;
      node.setAttribute(attr, base + value);
    });
    return el;
  }

  /* ---------------- catalog ---------------- */

  /* The public marketplace is not active; do not expose demo listings or prices. */
  var CATS = [];
  var PRODUCTS = [];
  var PHOTOS = {};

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
      '<a class="pcard__art" href="shop/#' + esc(p.id) + '" data-quick="' + esc(p.id) + '" aria-label="مشاهدهٔ ' + esc(p.name) + '">' + art(p) +
      (p.badge ? '<span class="pcard__badge">' + esc(p.badge) + '</span>' : '') + '</a>' +
      '<div class="pcard__body">' +
      '<span class="pcard__en">' + esc(p.en) + '</span>' +
      '<h3><a href="shop/#' + esc(p.id) + '" data-quick="' + esc(p.id) + '">' + esc(p.name) + '</a></h3>' +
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
    ['appointments/', 'پذیرش', 'appointments'],
    ['announcements/', 'اطلاعیه‌ها', 'announcements'],
    ['knowledge/', 'دانش سلامت', 'knowledge'],
    ['academy/', 'آکادمی', 'academy'],
    ['shop/', 'بازار سلامت', 'shop'],
    ['about/', 'درباره', 'about']
  ];
  var SECTION = {
    'index.html': 'home', '': 'home', 'cart.html': 'shop',
    'course.html': 'academy', 'lesson.html': 'academy',
    'checkout.html': 'appointments', 'chat.html': 'chat'
  };
  var page = (location.pathname.split('/').pop() || '');
  var current = document.body.getAttribute('data-section') || SECTION[page] || '';
  if (current === 'detail') {
    var routeSection = location.pathname.split('/').filter(Boolean)[0] || '';
    if (NAV.some(function (item) { return item[2] === routeSection; })) current = routeSection;
  }

  function navLinks(extra) {
    return NAV.map(function (n) {
      return '<a href="' + n[0] + '"' + (n[2] === current ? ' aria-current="page"' : '') + (n[3] && !extra ? ' class="' + n[3] + '"' : '') + '>' + n[1] + '</a>';
    }).join('');
  }

  var BRAND = '<a class="lx-nav__brand" href="index.html" aria-label="مهریار؛ صفحهٔ اصلی">' +
    '<img class="lx-nav__mark" src="public/media/mehryar-logo.png" alt="" width="104" height="70" />' +
    '<span><span class="lx-nav__word">مهریار</span><span class="lx-nav__tag">پذیرش · آکادمی · بازار سلامت</span></span></a>';

  function buildHomeChrome() {
    var accountHref = 'dashboard.html';
    var homeBrand = BRAND.replace('پذیرش · آکادمی · بازار سلامت', 'پلتفرم هوشمند سلامت');
    var links = [
      { href: 'index.html', label: 'خانه' },
      { href: 'appointments/', label: 'پذیرش' },
      { href: 'announcements/', label: 'اطلاعیه‌ها' },
      { href: 'knowledge/', label: 'دانش سلامت' },
      { href: '#ai-assistant', label: 'دستیار هوشمند', assistant: true },
      { href: 'academy/', label: 'آکادمی' },
      { href: 'shop/', label: 'بازار سلامت' },
      { href: 'about/', label: 'درباره' }
    ];
    var nav = links.map(function (item) {
      var section = item.section ? ' data-home-nav="' + item.section + '"' : '';
      var assistant = item.assistant ? ' data-home-assistant-open' : '';
      var currentPage = item.section === 'ecosystem' ? ' aria-current="location"' : '';
      return '<a href="' + item.href + '"' + section + assistant + currentPage + '>' + item.label + '</a>';
    }).join('');
    var top = document.createElement('div');
    top.className = 'lx-chrome lx-home-chrome';
    top.innerHTML =
      '<div class="lx-nav" role="banner"><div class="shell lx-nav__inner">' +
      homeBrand +
      '<nav class="lx-nav__links" aria-label="ناوبری اصلی">' + nav + '</nav>' +
      '<div class="lx-nav__actions">' +
      '<button class="lx-icon-btn lx-home-search-trigger" type="button" data-home-search-open aria-controls="home-search" aria-expanded="false" aria-label="جست‌وجو در مسیرهای مهریار">' + ICON.search + '</button>' +
      '<a class="lx-home-account" href="' + accountHref + '" aria-label="پیش‌نمایش پنل کاربری؛ ثبت‌نام غیرفعال">' + ICON.user + '<span>پنل کاربری</span></a>' +
      '<button class="lx-icon-btn lx-burger" type="button" data-panel-open aria-controls="lx-panel" aria-expanded="false" aria-label="باز کردن منو">' + ICON.menu + '</button>' +
      '</div></div></div>' +
      '<div class="lx-panel" id="lx-panel" data-open="false"><div class="lx-panel__scrim" data-panel-close></div>' +
      '<div class="lx-panel__sheet" role="dialog" aria-modal="true" aria-label="منوی مهریار">' +
      '<div class="lx-panel__head">' + homeBrand + '<button class="lx-icon-btn" type="button" data-panel-close aria-label="بستن منو">' + ICON.close + '</button></div>' +
      '<nav class="lx-home-mobile-links" aria-label="ناوبری موبایل">' + nav + '<a href="' + accountHref + '">پنل کاربری · پیش‌نمایش</a></nav>' +
      '<div class="lx-panel__foot"><a class="btn" href="#ai-assistant" data-home-assistant-open>باز کردن دستیار هوشمند</a><a class="home-panel__phone" href="tel:+989120382886">تماس با پذیرش · ۰۹۱۲۰۳۸۲۸۸۶</a></div>' +
      '</div></div>';
    return top;
  }

  function buildChrome() {
    if (current === 'home') return buildHomeChrome();
    var accountHref = 'dashboard.html';
    var accountLabel = 'پنل کاربری · پیش‌نمایش';
    var top = document.createElement('div');
    top.className = 'lx-chrome';
    top.innerHTML =
      '<div class="lx-nav" role="banner"><div class="shell lx-nav__inner">' +
      BRAND +
      '<nav class="lx-nav__links" aria-label="ناوبری اصلی">' + navLinks() + '</nav>' +
      '<div class="lx-nav__actions">' +
      '<button class="lx-icon-btn lx-burger" type="button" data-panel-open aria-controls="lx-panel" aria-label="باز کردن منو" aria-expanded="false">' + ICON.menu + '</button>' +
      '<a class="btn btn--sm lx-nav__cta" href="tel:+989120382886">تماس با پذیرش</a>' +
      '</div></div></div>' +
      '<div class="lx-progress" id="lx-progress" aria-hidden="true"></div>' +
      '<div class="lx-panel" id="lx-panel" data-open="false"><div class="lx-panel__scrim" data-panel-close></div>' +
      '<div class="lx-panel__sheet" role="dialog" aria-modal="true" aria-label="منوی سایت">' +
      '<div class="lx-panel__head">' + BRAND + '<button class="lx-icon-btn" type="button" data-panel-close aria-label="بستن منو">' + ICON.close + '</button></div>' +
      '<nav>' + navLinks(true) + '<a href="' + accountHref + '">' + accountLabel + '</a></nav>' +
      '<div class="lx-panel__foot"><a class="btn btn--gold" href="appointments/#appointment">دیدن پیش‌نمایش تقویم پذیرش</a><a class="btn btn--ghost" href="shop/">مشاهدهٔ وضعیت بازار سلامت</a></div>' +
      '</div></div>' +
      '<div class="lx-drawer" id="lx-drawer" data-open="false"><div class="lx-drawer__scrim" data-cart-close></div>' +
      '<aside class="lx-drawer__sheet" role="dialog" aria-modal="true" aria-label="سبد خرید">' +
      '<div class="lx-drawer__head"><h2>سبد خرید شما</h2><button class="lx-icon-btn" type="button" data-cart-close aria-label="بستن سبد">' + ICON.close + '</button></div>' +
      '<div class="lx-drawer__body" id="lx-drawer-body"></div>' +
      '<div class="lx-drawer__foot" id="lx-drawer-foot"></div></aside></div>' +
      '<div class="lx-toast" id="lx-toast" role="status" aria-live="polite"><div class="lx-toast__body">' + ICON.check + '<span></span></div></div>';
    return top;
  }

  function buildMobileDock() {
    var links = [
      { href: 'index.html', label: 'خانه', section: 'home', path: '<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1V10Z"/>' },
      { href: 'appointments/', label: 'پذیرش', section: 'appointments', path: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>' },
      { href: 'knowledge/', label: 'دانش', section: 'knowledge', path: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21z"/><path d="M4 5.5v13M8 7h8M8 11h7"/>' },
      { href: 'academy/', label: 'آکادمی', section: 'academy', path: '<path d="m3 9 9-5 9 5-9 5-9-5Z"/><path d="M7 11v4c3 2 7 2 10 0v-4M21 9v6"/>' },
      { href: 'shop/', label: 'بازار', section: 'shop', path: '<path d="M4 8h16l-1 12H5L4 8Z"/><path d="M8 8V6a4 4 0 0 1 8 0v2"/>' }
    ];
    var dock = document.createElement('nav');
    dock.className = 'lx-mobile-dock';
    dock.setAttribute('aria-label', 'ناوبری سریع');
    dock.innerHTML = links.map(function (item) {
      return '<a class="lx-mobile-dock__link" href="' + item.href + '"' + (item.section === current ? ' aria-current="page"' : '') + '>' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + item.path + '</svg>' +
        '<span>' + item.label + '</span></a>';
    }).join('');
    return rebase(dock);
  }

  function buildFooter() {
    if (current === 'home') {
      var homeFooter = document.createElement('footer');
      homeFooter.className = 'lx-footer home-footer';
      homeFooter.setAttribute('role', 'contentinfo');
      homeFooter.innerHTML =
        '<div class="shell"><div class="home-footer__grid">' +
        '<section class="home-footer__identity"><a class="home-footer__brand" href="index.html"><strong>مهریار</strong><small>پلتفرم هوشمند سلامت</small></a>' +
        '<p class="home-footer__intro">مهریار، پلتفرمی برای دسترسی به دانش سلامت، راهنمای مسیر، آموزش و اطلاعات خدمات و بازار سلامت است. محتوای سایت جایگزین تشخیص یا درمان پزشکی نیست.</p></section>' +
        '<nav aria-label="پیوندهای اصلی"><h2>مسیرهای مهریار</h2><ul class="home-footer__links">' +
        '<li><a href="appointments/">پذیرش مطب</a></li><li><a href="announcements/">اطلاعیه‌ها</a></li><li><a href="knowledge/">دانش سلامت</a></li><li><a href="academy/">آکادمی</a></li><li><a href="shop/">بازار سلامت</a></li><li><a href="chat.html">راهنمای مسیر</a></li></ul></nav>' +
        '<section class="home-footer__contact"><h2>درباره و تماس</h2><a href="about/">دربارهٔ مهریار</a><a href="contact.html">تماس با ما</a><a href="privacy.html">حریم خصوصی</a><a class="home-footer__phone" href="tel:+989120382886">۰۹۱۲۰۳۸۲۸۸۶</a><p>برای هماهنگی زمان مراجعه، با پذیرش تماس بگیرید.</p></section>' +
        '</div><div class="home-footer__bottom"><span>© مهریار. حقوق محتوای منتشرشده محفوظ است.</span><span>راهنمایی، نه تشخیص یا تجویز · در شرایط اورژانسی با ۱۱۵ تماس بگیرید.</span></div></div>';
      return homeFooter;
    }

    var f = document.createElement('div');
    f.className = 'lx-footer';
    f.setAttribute('role', 'contentinfo');
    f.innerHTML =
      '<div class="shell"><div class="lx-footer__top">' +
      '<section class="lx-footer__brand">' + BRAND +
      '<p>معرفی مطب، برنامهٔ پذیرش و مسیرهای آگاهی سلامت مهریار؛ اطلاعات بازار و آموزش پس از تأیید نهایی منتشر می‌شوند.</p></section>' +
      '<section><h3>مهریار</h3><ul>' +
      '<li><a href="announcements/">اطلاعیه‌ها</a></li><li><a href="knowledge/">دانش سلامت</a></li><li><a href="academy/">آکادمی</a></li><li><a href="shop/">بازار سلامت</a></li><li><a href="appointments/">معرفی مطب و برنامهٔ پذیرش</a></li><li><a href="chat.html">راهنمای مهریار</a></li><li><a href="dashboard.html">پنل کاربری · پیش‌نمایش</a></li><li><a href="about/">دربارهٔ ما</a></li><li><a href="contact.html">تماس با ما</a></li><li><a href="privacy.html">حریم خصوصی</a></li></ul></section>' +
      '<section><h3>مطب</h3><ul>' +
      '<li><span><b>مطب حکیم اکبر کتابی</b><br>طب سنتی · مشاوره سلامت · اصلاح سبک زندگی</span></li></ul></section>' +
      '<section class="lx-footer__contact"><h3>ارتباط با ما</h3>' +
      '<a class="lx-phone" href="tel:+989120382886">۰۹۱۲۰۳۸۲۸۸۶</a>' +
      '<a href="mailto:support@mehryar.ir">support@mehryar.ir</a><a href="appointments/#appointment">برنامهٔ پذیرش و پیش‌نمایش تقویم</a>' +
      '<p style="font-size:12px;margin-top:6px">برای هماهنگی نوبت با پذیرش تماس بگیرید.</p></section>' +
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
      body.innerHTML = '<div class="lx-empty">' + ICON.bag + '<p>سبد خرید شما خالی است.</p><a class="btn btn--sm" href="shop/">مشاهدهٔ وضعیت بازار سلامت</a></div>'; rebase(body);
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
    rebase(foot);
  }

  /* ---------------- ui plumbing ---------------- */

  var scrollLockState = null;
  function syncScrollLock() {
    var shouldLock = !!document.querySelector('[data-open="true"], .home-search:not([hidden])');
    if (shouldLock && !scrollLockState) {
      var body = document.body;
      scrollLockState = {
        scrollY: window.scrollY,
        fixedBody: !!(window.matchMedia && window.matchMedia('(max-width: 760px)').matches),
        rootOverflow: document.documentElement.style.overflow,
        bodyPosition: body.style.position,
        bodyTop: body.style.top,
        bodyLeft: body.style.left,
        bodyRight: body.style.right,
        bodyWidth: body.style.width,
        bodyOverflow: body.style.overflow
      };
      document.documentElement.style.overflow = 'hidden';
      if (scrollLockState.fixedBody) {
        body.style.position = 'fixed';
        body.style.top = '-' + scrollLockState.scrollY + 'px';
        body.style.left = '0';
        body.style.right = '0';
        body.style.width = 'auto';
        body.style.overflow = 'hidden';
      }
    } else if (!shouldLock && scrollLockState) {
      var previous = scrollLockState;
      scrollLockState = null;
      document.documentElement.style.overflow = previous.rootOverflow;
      var pageBody = document.body;
      pageBody.style.position = previous.bodyPosition;
      pageBody.style.top = previous.bodyTop;
      pageBody.style.left = previous.bodyLeft;
      pageBody.style.right = previous.bodyRight;
      pageBody.style.width = previous.bodyWidth;
      pageBody.style.overflow = previous.bodyOverflow;
      if (previous.fixedBody) window.scrollTo(0, previous.scrollY);
    }
  }

  function setOpen(id, open) {
    var el = document.getElementById(id);
    if (!el) return;
    el.setAttribute('data-open', String(open));
    syncScrollLock();
  }

  function bindMobileNavigation() {
    var panel = document.getElementById('lx-panel');
    var trigger = document.querySelector('[data-panel-open]');
    if (!panel || !trigger) return;
    var sheet = panel.querySelector('.lx-panel__sheet');
    var inertSiblings = [];

    function isOpen() {
      return trigger.getAttribute('aria-expanded') === 'true';
    }

    function focusableItems() {
      return Array.from(sheet.querySelectorAll('a[href], button:not([disabled])')).filter(function (item) {
        return item.tabIndex >= 0 && item.getClientRects().length > 0;
      });
    }

    function close() {
      if (!isOpen()) return;
      setOpen('lx-panel', false);
      trigger.setAttribute('aria-expanded', 'false');
      inertSiblings.forEach(function (element) { element.inert = false; });
      inertSiblings = [];
      var target = trigger.getClientRects().length ? trigger : document.querySelector('.lx-nav__links a[href]');
      if (target) target.focus({ preventScroll: true });
    }

    trigger.addEventListener('click', function () {
      if (isOpen()) return;
      for (var layer = panel; layer !== document.body; layer = layer.parentElement) {
        Array.from(layer.parentElement.children).forEach(function (sibling) {
          if (sibling === layer || sibling.inert) return;
          sibling.inert = true;
          inertSiblings.push(sibling);
        });
      }
      setOpen('lx-panel', true);
      trigger.setAttribute('aria-expanded', 'true');
      var items = focusableItems();
      if (items.length) items[0].focus();
    });

    panel.addEventListener('click', function (event) {
      if (event.target instanceof Element && event.target.closest('[data-panel-close], a[href]')) close();
    });

    document.addEventListener('keydown', function (event) {
      if (!isOpen()) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        close();
      } else if (event.key === 'Tab') {
        var items = focusableItems();
        var activeIndex = items.indexOf(document.activeElement);
        var boundary = event.shiftKey ? 0 : items.length - 1;
        if (items.length && (activeIndex === -1 || activeIndex === boundary)) {
          event.preventDefault();
          items[event.shiftKey ? items.length - 1 : 0].focus();
        }
      }
    });

    window.addEventListener('resize', function () {
      if (isOpen() && !trigger.getClientRects().length) close();
    });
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
      var act = t.closest('[data-act]');
      if (act && act.closest('#lx-drawer')) {
        var id = act.getAttribute('data-id'), it = find(id), kind = act.getAttribute('data-act');
        if (kind === 'rm') Cart.remove(id);
        else if (it) Cart.setQty(id, it.qty + (kind === 'inc' ? 1 : -1));
      }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') setOpen('lx-drawer', false);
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
    els.forEach(function (el) { io.observe(el); });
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
    if (!document.querySelector('link[data-home-font], link[href*="fonts.googleapis.com/css2"]')) {
      var font = document.createElement('link');
      font.rel = 'stylesheet';
      font.href = 'https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500;600&family=Vazirmatn:wght@300;400;500;600;700&display=swap';
      document.head.appendChild(font);
    }
    if (document.body.getAttribute('data-lx') === 'page') {
      document.querySelectorAll('body > header, body > footer').forEach(function (el) { el.remove(); });
      var chrome = rebase(buildChrome());
      var skipLink = document.querySelector('.home-skip-link');
      if (skipLink) skipLink.after(chrome);
      else document.body.prepend(chrome);
      document.body.append(rebase(buildFooter()));
      document.body.append(buildMobileDock());
      document.body.classList.add('has-mobile-dock');
      renderBadge(); renderDrawer();
    }
    bindMobileNavigation();
    bind();
    reveal();
    scrollUi();
  }

  window.MH = {
    products: PRODUCTS, categories: CATS, byId: byId, cart: Cart, art: art, card: card,
    fmt: fmt, money: money, esc: esc, toast: toast, reveal: reveal, icon: ICON,
    FREE_SHIPPING_OVER: FREE_SHIPPING_OVER, SHIPPING_FEE: SHIPPING_FEE,
    syncScrollLock: syncScrollLock
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
