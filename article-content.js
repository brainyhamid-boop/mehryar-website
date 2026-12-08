(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else if (root) root.MEHRYAR_ARTICLE_CONTENT = api;
})(typeof window === 'object' ? window : null, function () {
  'use strict';

  var STATUSES = new Set(['draft', 'published', 'archived']);
  var SLUG = /^[a-z0-9][a-z0-9-]{0,80}$/;
  var ID = /^[A-Za-z0-9][A-Za-z0-9._-]{0,99}$/;
  var IMAGE_PATH = /^public\/[A-Za-z0-9._/-]+\.(?:avif|gif|jpe?g|png|svg|webp)$/i;

  function parseDate(value) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
    var date = new Date(value + 'T00:00:00Z');
    return Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value ? null : date;
  }

  function dateString(value) {
    if (value instanceof Date) {
      return Number.isNaN(value.getTime()) ? '' : value.toISOString().slice(0, 10);
    }
    return parseDate(value) ? value : '';
  }

  function safeHttpsUrl(value) {
    if (typeof value !== 'string' || !value.trim() || value !== value.trim()) return '';
    try {
      var url = new URL(value);
      if (url.protocol !== 'https:' || !url.hostname || url.username || url.password) return '';
      return url.href;
    } catch (error) {
      return '';
    }
  }

  function isSafeImagePath(value) {
    if (typeof value !== 'string' || !IMAGE_PATH.test(value)) return false;
    return value.split('/').every(function (part) { return part && part !== '.' && part !== '..'; });
  }

  function validateArticle(article, today) {
    if (!article || typeof article !== 'object' || Array.isArray(article) || !STATUSES.has(article.status)) return false;
    if (typeof article.id !== 'string' || !ID.test(article.id) || typeof article.slug !== 'string' || !SLUG.test(article.slug)) return false;
    if (typeof article.title !== 'string' || !article.title.trim() ||
        typeof article.summary !== 'string' || !article.summary.trim() ||
        typeof article.body !== 'string' || !article.body.trim()) return false;
    if (!Object.prototype.hasOwnProperty.call(article, 'image') || typeof article.imageAlt !== 'string') return false;

    var hasImage = typeof article.image === 'string' && article.image.length > 0;
    if (article.image !== null && article.image !== '' && !hasImage) return false;
    if (hasImage && (!isSafeImagePath(article.image) || !article.imageAlt.trim())) return false;

    var published = parseDate(article.publishedAt);
    var reviewed = parseDate(article.lastReviewedAt);
    var todayValue = dateString(today === undefined ? new Date() : today);
    if (!published || !reviewed || !todayValue || article.publishedAt > todayValue ||
        article.lastReviewedAt > todayValue || article.lastReviewedAt < article.publishedAt) return false;

    if (!Array.isArray(article.sources) || !article.sources.length) return false;
    return article.sources.every(function (source) {
      if (!source || typeof source !== 'object' || Array.isArray(source) ||
          typeof source.title !== 'string' || !source.title.trim() || !safeHttpsUrl(source.url)) return false;
      if (source.publisher !== undefined && typeof source.publisher !== 'string') return false;
      if (source.publishedAt !== undefined && source.publishedAt !== null && !parseDate(source.publishedAt)) return false;
      return true;
    });
  }

  function publishedArticles(records, today) {
    if (!Array.isArray(records)) return [];
    var candidates = records.filter(function (article) {
      return article && article.status === 'published' && validateArticle(article, today);
    });
    var idCounts = new Map();
    var slugCounts = new Map();
    candidates.forEach(function (article) {
      idCounts.set(article.id, (idCounts.get(article.id) || 0) + 1);
      slugCounts.set(article.slug, (slugCounts.get(article.slug) || 0) + 1);
    });
    return candidates.filter(function (article) {
      return idCounts.get(article.id) === 1 && slugCounts.get(article.slug) === 1;
    }).sort(function (a, b) {
      return b.publishedAt.localeCompare(a.publishedAt) || a.slug.localeCompare(b.slug);
    });
  }

  function findPublishedArticle(records, slug, today) {
    if (typeof slug !== 'string' || !SLUG.test(slug)) return null;
    return publishedArticles(records, today).find(function (article) { return article.slug === slug; }) || null;
  }

  function formatDate(value) {
    var date = parseDate(value);
    if (!date) return '';
    return new Intl.DateTimeFormat('fa-IR', {
      year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC'
    }).format(date);
  }

  function renderBody(container, body, documentRef) {
    if (!container || !documentRef || typeof body !== 'string') return;
    container.replaceChildren();
    body.split(/\n\s*\n/).forEach(function (text) {
      var paragraphText = text.trim();
      if (!paragraphText) return;
      var paragraph = documentRef.createElement('p');
      paragraph.textContent = paragraphText;
      container.append(paragraph);
    });
  }

  function renderSources(container, sources, documentRef) {
    if (!container || !documentRef) return 0;
    container.replaceChildren();
    if (!Array.isArray(sources)) return 0;
    var count = 0;
    sources.forEach(function (source) {
      var href = source && safeHttpsUrl(source.url);
      if (!href || typeof source.title !== 'string' || !source.title.trim()) return;
      var item = documentRef.createElement('li');
      var link = documentRef.createElement('a');
      link.href = href;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.textContent = source.title;
      item.append(link);
      if (typeof source.publisher === 'string' && source.publisher.trim()) {
        var publisher = documentRef.createElement('span');
        publisher.textContent = source.publisher;
        item.append(publisher);
      }
      container.append(item);
      count += 1;
    });
    return count;
  }

  return Object.freeze({
    findPublishedArticle: findPublishedArticle,
    formatDate: formatDate,
    isSafeImagePath: isSafeImagePath,
    parseDate: parseDate,
    publishedArticles: publishedArticles,
    renderBody: renderBody,
    renderSources: renderSources,
    safeHttpsUrl: safeHttpsUrl,
    validateArticle: validateArticle
  });
});
