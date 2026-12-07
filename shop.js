(function () {
  'use strict';

  var products = Array.isArray(window.MEHRYAR_DEMO_PRODUCTS) ? window.MEHRYAR_DEMO_PRODUCTS : [];
  var root = document.body.getAttribute('data-root') || '';
  var section = document.body.getAttribute('data-section') || '';
  var detailBase = section === 'shop' ? '' : root + 'shop/';

  function makeProductCard(product) {
    var item = document.createElement('li');
    var article = document.createElement('article');
    article.className = 'market-product';

    var visual = document.createElement('div');
    visual.className = 'market-product__art';
    visual.setAttribute('role', 'img');
    if (product.image) {
      visual.setAttribute('aria-label', product.imageAlt);
      var image = document.createElement('img');
      image.src = root + product.image;
      image.alt = product.imageAlt;
      image.loading = 'lazy';
      image.decoding = 'async';
      visual.append(image);
    } else {
      visual.classList.add('market-product__art--concept');
      visual.setAttribute('aria-label', 'تصویر مفهومی برای نمونهٔ طراحی ' + product.name + '؛ کالای واقعی تأیید نشده است.');
      if (typeof window.MEHRYAR_DEMO_ART === 'function') visual.append(window.MEHRYAR_DEMO_ART(product));
      var concept = document.createElement('span');
      concept.className = 'market-product__art-label';
      concept.textContent = 'تصویر مفهومی';
      visual.append(concept);
    }

    var badge = document.createElement('span');
    badge.className = 'market-product__badge';
    badge.textContent = 'نمونهٔ طراحی';
    visual.append(badge);

    var body = document.createElement('div');
    body.className = 'market-product__body';
    var category = document.createElement('span');
    category.className = 'market-product__category';
    category.textContent = product.category;
    var title = document.createElement('h3');
    var titleLink = document.createElement('a');
    titleLink.href = detailBase + product.slug + '/';
    titleLink.textContent = product.name;
    title.append(titleLink);
    var summary = document.createElement('p');
    summary.className = 'market-product__summary';
    summary.textContent = product.summary;
    var status = document.createElement('p');
    status.className = 'market-product__status';
    status.textContent = 'قیمت و موجودی واقعی اعلام نشده‌اند';
    var details = document.createElement('a');
    details.className = 'market-product__link';
    details.href = detailBase + product.slug + '/';
    details.textContent = 'جزئیات نمونهٔ رابط';
    details.setAttribute('aria-label', 'جزئیات نمونهٔ رابط ' + product.name);
    var actions = document.createElement('div');
    actions.className = 'market-product__actions';
    actions.append(details);
    var add = document.createElement('button');
    add.type = 'button';
    add.className = 'market-product__add';
    add.setAttribute('data-demo-cart-add', product.slug);
    add.textContent = 'افزودن نمونه به سبد';
    add.setAttribute('aria-label', 'افزودن نمونهٔ نمایشی ' + product.name + ' به سبد آزمایشی');
    actions.append(add);
    body.append(category, title, summary, status, actions);
    article.append(visual, body);
    item.append(article);
    return item;
  }

  document.querySelectorAll('[data-demo-product-list]').forEach(function (list) {
    var fragment = document.createDocumentFragment();
    products.forEach(function (product) { fragment.append(makeProductCard(product)); });
    list.replaceChildren(fragment);
  });
})();
