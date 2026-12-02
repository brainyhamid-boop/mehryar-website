(function () {
  'use strict';
  var MH = window.MH;
  if (!MH) return;

  var stackProduct = document.getElementById('stack-product');
  if (stackProduct) {
    var pick = MH.byId('tea-night');
    stackProduct.className = 'stack-card stack-card--shop';
    stackProduct.innerHTML =
      '<a href="shop.html#' + pick.id + '">' +
      '<span class="stack__art">' + MH.art(pick) + '</span>' +
      '<span class="stack-card__body"><span class="stack__tag">فروشگاه</span>' +
      '<strong>' + MH.esc(pick.name) + '</strong>' +
      '<span class="stack__meta">' + MH.money(pick.price) + '</span></span></a>';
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
