/* Design-only catalog. Never merge these records into approved product or order data. */
(function () {
  'use strict';

  var products = [
    {
      slug: 'honey',
      name: 'عسل',
      category: 'نمونهٔ طراحی · عسل',
      summary: 'نمونه‌ای برای نمایش کارت محصول و صفحهٔ جزئیات؛ نوع، منشأ، وزن و مدارک کیفیت تأیید نشده‌اند.',
      image: 'public/photos/honey.jpg',
      imageAlt: 'عکس آرشیوی عسل برای نمونه‌سازی رابط؛ تصویر به کالای واقعی مهریار اشاره ندارد.',
      visual: 'honey',
      details: [
        'این رکورد فقط برای نمایش ساختار فروشگاه و صفحهٔ جزئیات ساخته شده است؛ کالای واقعی یا تأییدشده نیست.',
        'نوع عسل، منطقهٔ برداشت، ترکیبات، وزن، بسته‌بندی و هرگونه مدرک کیفیت در انتظار دریافت و تأیید مجموعه است.',
        'قیمت، موجودی، پرداخت و ثبت سفارش در این پیش‌نمایش وجود ندارد.'
      ]
    },
    {
      slug: 'animal-ghee',
      name: 'روغن حیوانی',
      category: 'نمونهٔ طراحی · روغن حیوانی',
      summary: 'نمونه‌ای صرفاً نمایشی؛ منبع، ترکیبات، وزن، نوع بسته‌بندی و مشخصات واقعی تأیید نشده‌اند.',
      image: '',
      imageAlt: '',
      visual: 'ghee',
      details: [
        'این عنوان برای نمونه‌سازی رابط است و به محصول واقعی یا تأییدشدهٔ مهریار اشاره نمی‌کند.',
        'منشأ، ترکیبات، روش تولید، وزن، بسته‌بندی و اطلاعات ایمنی یا کیفیت هنوز تأیید نشده‌اند.',
        'قیمت، موجودی، پرداخت و ثبت سفارش در این پیش‌نمایش وجود ندارد.'
      ]
    },
    {
      slug: 'salt',
      name: 'نمک',
      category: 'نمونهٔ طراحی · نمک',
      summary: 'نمونه‌ای صرفاً نمایشی؛ نوع نمک، منشأ، ترکیبات، وزن و مشخصات واقعی تأیید نشده‌اند.',
      image: '',
      imageAlt: '',
      visual: 'salt',
      details: [
        'این عنوان برای نمونه‌سازی رابط است و به محصول واقعی یا تأییدشدهٔ مهریار اشاره نمی‌کند.',
        'نوع، منشأ، ترکیبات، وزن، بسته‌بندی و مدارک کنترل کیفیت در انتظار دریافت و تأیید مجموعه‌اند.',
        'قیمت، موجودی، پرداخت و ثبت سفارش در این پیش‌نمایش وجود ندارد.'
      ]
    }
  ];

  var SVG = 'http://www.w3.org/2000/svg';
  function makeNode(name, attributes) {
    var node = document.createElementNS(SVG, name);
    Object.keys(attributes).forEach(function (key) { node.setAttribute(key, attributes[key]); });
    return node;
  }

  function artwork(product) {
    var svg = makeNode('svg', { viewBox: '0 0 240 180', focusable: 'false', 'aria-hidden': 'true' });
    var ring = makeNode('circle', { cx: '120', cy: '88', r: '62', fill: 'none', stroke: 'currentColor', 'stroke-opacity': '.16', 'stroke-width': '1' });
    svg.append(ring);
    if (product.visual === 'ghee') {
      svg.append(
        makeNode('path', { d: 'M66 79h108l-9 51a13 13 0 0 1-13 11H88a13 13 0 0 1-13-11z', fill: '#d9bd7b', 'fill-opacity': '.24', stroke: 'currentColor', 'stroke-width': '2' }),
        makeNode('path', { d: 'M60 75h120v12H60zM84 63h72', fill: 'none', stroke: 'currentColor', 'stroke-width': '2', 'stroke-linecap': 'round' }),
        makeNode('path', { d: 'M91 103c17-12 37-12 54 0M98 117c12-8 28-8 40 0', fill: 'none', stroke: '#b08837', 'stroke-width': '2', 'stroke-linecap': 'round' })
      );
    } else {
      svg.append(
        makeNode('path', { d: 'm92 123 20-59 11 27 14-39 18 71z', fill: '#dce4dc', 'fill-opacity': '.8', stroke: 'currentColor', 'stroke-width': '1.7', 'stroke-linejoin': 'round' }),
        makeNode('path', { d: 'm107 113 9-26 8 17 11-30 12 39', fill: 'none', stroke: '#fffdfa', 'stroke-width': '2', 'stroke-linejoin': 'round' }),
        makeNode('path', { d: 'M68 139h104', fill: 'none', stroke: 'currentColor', 'stroke-opacity': '.55', 'stroke-width': '1.5', 'stroke-linecap': 'round' })
      );
    }
    return svg;
  }

  window.MEHRYAR_DEMO_PRODUCTS = Object.freeze(products.map(function (product) { return Object.freeze(product); }));
  window.MEHRYAR_DEMO_ART = artwork;
})();
