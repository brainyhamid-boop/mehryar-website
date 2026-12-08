(function () {
  'use strict';

  var SECTIONS = {
    announcements: 'اطلاعیه‌ها',
    academy: 'آکادمی',
    knowledge: 'دانش سلامت',
    shop: 'بازار سلامت'
  };
  var SLUG = /^[a-z0-9][a-z0-9-]*$/;

  var parts = window.location.pathname.split('/').filter(Boolean);
  var section = parts.length > 1 ? parts[parts.length - 2] : '';
  if (!Object.prototype.hasOwnProperty.call(SECTIONS, section)) return;
  var label = SECTIONS[section];

  var slug = '';
  try { slug = decodeURIComponent(parts[parts.length - 1] || ''); } catch (error) { return; }

  document.querySelectorAll('[data-entry-section-link]').forEach(function (link) { link.textContent = label; });

  function parseDate(value) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
    var p = value.split('-').map(Number);
    var date = new Date(p[0], p[1] - 1, p[2]);
    return date.getFullYear() === p[0] && date.getMonth() === p[1] - 1 && date.getDate() === p[2] ? date : null;
  }

  function setText(selector, value) {
    document.querySelectorAll(selector).forEach(function (node) { node.textContent = String(value || ''); });
  }

  var today = new Date();
  today.setHours(0, 0, 0, 0);
  var source = section === 'announcements'
    ? window.MEHRYAR_ANNOUNCEMENTS
    : (window.MEHRYAR_CONTENT || {})[section];
  var articleContent = window.MEHRYAR_ARTICLE_CONTENT;
  var record = section === 'knowledge' && articleContent
    ? articleContent.findPublishedArticle(source, slug)
    : null;

  if (section !== 'knowledge') {
    (Array.isArray(source) ? source : []).some(function (item) {
      if (!item || item.status !== 'published' || item.slug !== slug || !SLUG.test(slug)) return false;
      if (!String(item.title || '').trim() || !String(item.summary || '').trim()) return false;
      if (section === 'announcements') {
        var date = parseDate(item.publishedAt);
        if (!date || date > today) return false;
      }
      record = item;
      return true;
    });
  }

  var missing = document.querySelector('[data-entry-missing]');
  var found = document.querySelector('[data-entry-found]');
  var demoProduct = section === 'shop' && Array.isArray(window.MEHRYAR_DEMO_PRODUCTS)
    ? window.MEHRYAR_DEMO_PRODUCTS.find(function (item) { return item && item.slug === slug; })
    : null;
  if (!missing || !found) return;

  if (!record && demoProduct) {
    document.title = 'نمونهٔ طراحی: ' + demoProduct.name + ' | مهریار';
    setText('[data-entry-crumb]', demoProduct.name);
    setText('[data-entry-title]', demoProduct.name);
    setText('[data-entry-section]', 'نمونهٔ طراحی · بازار سلامت');
    setText('[data-entry-category]', demoProduct.category);
    setText('[data-entry-summary]', demoProduct.summary);

    var robots = document.querySelector('meta[name="robots"]');
    if (robots) robots.content = 'noindex, nofollow';

    var visual = document.querySelector('[data-entry-product-visual]');
    var image = document.querySelector('[data-entry-product-image]');
    var art = document.querySelector('[data-entry-product-art]');
    var caption = document.querySelector('[data-entry-product-caption]');
    if (visual && image && art && caption) {
      visual.hidden = false;
      caption.textContent = demoProduct.image ? 'تصویر آرشیوی برای نمونه‌سازی؛ به کالای واقعی مهریار اشاره ندارد.' : 'تصویر مفهومی برای نمونه‌سازی؛ بسته‌بندی یا کالای واقعی تأیید نشده است.';
      if (demoProduct.image) {
        image.src = (document.body.getAttribute('data-root') || '../../') + demoProduct.image;
        image.alt = demoProduct.imageAlt || '';
        image.hidden = false;
        art.hidden = true;
      } else {
        art.setAttribute('role', 'img');
        art.setAttribute('aria-label', 'تصویر مفهومی برای نمونهٔ طراحی ' + demoProduct.name + '؛ کالای واقعی تأیید نشده است.');
        if (typeof window.MEHRYAR_DEMO_ART === 'function') art.append(window.MEHRYAR_DEMO_ART(demoProduct));
        art.hidden = false;
        image.hidden = true;
      }
    }

    var disclosure = document.querySelector('[data-entry-demo]');
    if (disclosure) disclosure.hidden = false;
    var cartActions = document.querySelector('[data-entry-cart-actions]');
    var cartAdd = cartActions && cartActions.querySelector('[data-demo-cart-add]');
    if (cartActions && cartAdd) {
      cartAdd.setAttribute('data-demo-cart-add', demoProduct.slug);
      cartAdd.setAttribute('aria-label', 'افزودن نمونهٔ نمایشی ' + demoProduct.name + ' به سبد آزمایشی');
      cartActions.hidden = false;
    }
    var body = document.querySelector('[data-entry-body]');
    if (body) {
      body.replaceChildren();
      (Array.isArray(demoProduct.details) ? demoProduct.details : []).forEach(function (text) {
        var paragraph = document.createElement('p');
        paragraph.textContent = String(text);
        body.append(paragraph);
      });
    }
    found.classList.add('mh-entry--product');
    missing.hidden = true;
    found.hidden = false;
    return;
  }

  if (!record) return;

  document.title = String(record.title) + ' | مهریار';
  setText('[data-entry-crumb]', record.title);
  setText('[data-entry-title]', record.title);
  setText('[data-entry-section]', label);
  setText('[data-entry-category]', record.category || label);
  setText('[data-entry-summary]', record.summary);

  var time = document.querySelector('[data-entry-date]');
  if (time) {
    var publishedOn = section === 'announcements' ? parseDate(record.publishedAt) : null;
    time.hidden = !publishedOn;
    if (publishedOn) {
      time.dateTime = record.publishedAt;
      time.textContent = new Intl.DateTimeFormat('fa-IR', { year: 'numeric', month: 'long', day: 'numeric' }).format(publishedOn);
    }
  }

  if (section === 'knowledge' && articleContent) {
    var articleDates = document.querySelector('[data-entry-article-dates]');
    var publishedDateNode = document.querySelector('[data-entry-published-date]');
    var reviewedDateNode = document.querySelector('[data-entry-reviewed-date]');
    var articlePublishedDate = articleContent.parseDate(record.publishedAt);
    var articleReviewedDate = articleContent.parseDate(record.lastReviewedAt);
    if (articleDates && publishedDateNode && reviewedDateNode && articlePublishedDate && articleReviewedDate) {
      articleDates.hidden = false;
      publishedDateNode.dateTime = record.publishedAt;
      publishedDateNode.textContent = 'تاریخ انتشار: ' + articleContent.formatDate(record.publishedAt);
      reviewedDateNode.dateTime = record.lastReviewedAt;
      reviewedDateNode.textContent = 'آخرین بازبینی: ' + articleContent.formatDate(record.lastReviewedAt);
    }

    var articleVisual = document.querySelector('[data-entry-article-visual]');
    var articleImage = document.querySelector('[data-entry-article-image]');
    if (articleVisual && articleImage && articleContent.isSafeImagePath(record.image) && record.imageAlt.trim()) {
      articleImage.src = (document.body.getAttribute('data-root') || '../../') + record.image;
      articleImage.alt = record.imageAlt;
      articleVisual.hidden = false;
    }

    var sourcesSection = document.querySelector('[data-entry-article-sources]');
    var sourcesList = document.querySelector('[data-entry-sources-list]');
    if (sourcesSection && sourcesList) {
      sourcesSection.hidden = articleContent.renderSources(sourcesList, record.sources, document) === 0;
    }
  }

  var body = document.querySelector('[data-entry-body]');
  if (body) {
    if (section === 'knowledge' && articleContent) {
      articleContent.renderBody(body, record.body, document);
    } else {
      String(record.body || '').split(/\n\s*\n/).forEach(function (text) {
        var clean = text.trim();
        if (!clean) return;
        var paragraph = document.createElement('p');
        paragraph.textContent = clean;
        body.append(paragraph);
      });
    }
  }

  missing.hidden = true;
  found.hidden = false;
})();
