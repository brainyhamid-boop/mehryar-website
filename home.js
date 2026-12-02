(function () {
  'use strict';
  var MH = window.MH;
  if (!MH) return;

  function mini(p) {
    return '<a class="mini" href="shop.html#' + p.id + '">' +
      '<span class="mini__art">' + MH.art(p) + '</span>' +
      '<span class="mini__body"><span>' + MH.esc(p.name) + '</span><strong>' + MH.money(p.price) + '</strong></span></a>';
  }

  var mosaic = document.getElementById('hero-mosaic');
  if (mosaic) {
    mosaic.innerHTML = MH.products.filter(function (p) { return p.featured; }).slice(0, 4).map(mini).join('');
  }

  var cats = document.getElementById('home-cats');
  if (cats) {
    var first = {};
    MH.products.forEach(function (p) { if (!first[p.cat]) first[p.cat] = p; });
    cats.innerHTML = MH.categories.filter(function (c) { return c.id !== 'all'; }).map(function (c) {
      var count = MH.products.filter(function (p) { return p.cat === c.id; }).length;
      return '<a class="cat" href="shop.html?cat=' + c.id + '" data-reveal>' +
        '<span class="cat__art">' + MH.art(first[c.id]) + '</span>' +
        '<span class="cat__label"><strong>' + c.label + '</strong><span>' + MH.fmt(count) + ' محصول</span></span></a>';
    }).join('');
  }

  var featured = document.getElementById('home-featured');
  if (featured) {
    featured.innerHTML = MH.products.filter(function (p) { return p.featured; }).slice(0, 4).map(MH.card).join('');
  }

  var promoShop = document.getElementById('promo-shop');
  if (promoShop) promoShop.innerHTML = MH.art(MH.byId('gift-signature'));

  var form = document.getElementById('newsletter');
  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var input = document.getElementById('newsletter-email');
      if (!input.value.trim()) { input.focus(); return; }
      MH.toast('عضویت شما ثبت شد؛ ممنون از همراهی‌تان.');
      form.reset();
    });
  }

  MH.reveal();
})();
