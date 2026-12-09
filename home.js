(function () {
  'use strict';

  var entries = [
    {
      title: 'دانش سلامت و مقاله‌ها',
      type: 'دانش و آگاهی',
      description: 'مقالهٔ تأییدشده‌ای منتشر نشده؛ چارچوب منبع، شواهد، ایمنی و بازبینی در حال آماده‌سازی است.',
      keywords: 'دانش آگاهی مقاله سلامت محتوا منبع پژوهش شواهد ایمنی بازبینی نویسنده انتشار',
      href: 'knowledge/'
    },
    {
      title: 'اطلاعیه‌های مهریار',
      type: 'اطلاعیه‌ها',
      description: 'مرکز اطلاعیه‌های مهریار؛ اطلاعیه‌های تأییدشده و تاریخ‌دار در این بخش نمایش داده می‌شوند.',
      keywords: 'اطلاعیه خبر به‌روزرسانی اعلامیه اطلاع‌رسانی',
      href: 'announcements/'
    },
    {
      title: 'راهنمای مسیر مهریار',
      type: 'ابزار دیجیتال',
      description: 'راهنمای گفت‌وگویی ساده برای هدایت به مسیرهای موجود؛ نه تشخیص یا تجویز.',
      keywords: 'راهنما راهنمایی گفت‌وگو پرسش مسیر دیجیتال',
      href: 'chat.html'
    },
    {
      title: 'آکادمی مهریار',
      type: 'آموزش',
      description: 'هنوز دورهٔ تأییدشده‌ای برای ثبت‌نام منتشر نشده است؛ شرایط آموزش پس از نهایی‌شدن اعلام می‌شود.',
      keywords: 'آموزش آکادمی دوره یادگیری کلاس',
      href: 'academy/'
    },
    {
      title: 'پذیرش مطب حکیم اکبر کتابی',
      type: 'خدمات و پذیرش',
      description: 'ثبت آنلاین نوبت فعلاً غیرفعال است؛ برای بررسی زمان واقعی با پذیرش تماس بگیرید. تقویم سایت فقط پیش‌نمایش طراحی است.',
      keywords: 'پذیرش پزشک مطب حکیم اکبر کتابی نوبت تلفن تماس',
      href: 'appointments/#appointment'
    },
    {
      title: 'بازار سلامت مهریار',
      type: 'بازار سلامت',
      description: 'سه نمونهٔ صرفاً نمایشی برای چیدمان رابط؛ قیمت، موجودی و سفارش واقعی وجود ندارد.',
      keywords: 'بازار فروشگاه محصول عسل روغن حیوانی نمک خرید قیمت موجودی سفارش نمونه',
      href: 'shop/'
    },
    {
      title: 'دربارهٔ مهریار',
      type: 'پلتفرم سلامت',
      description: 'آشنایی با هدف و بخش‌های مختلف مهریار.',
      keywords: 'درباره مجموعه پلتفرم سلامت هوشمند',
      href: 'about/'
    },
    {
      title: 'تماس با مهریار',
      type: 'ارتباط',
      description: 'راه‌های ارتباطی درج‌شده در صفحهٔ تماس.',
      keywords: 'تماس ارتباط پشتیبانی',
      href: 'contact.html'
    }
  ];

  function normalize(value) {
    return String(value || '')
      .normalize('NFC')
      .toLocaleLowerCase('fa')
      .replace(/[يى]/g, 'ی')
      .replace(/ك/g, 'ک')
      .replace(/[\u064B-\u065F\u0670]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function announcementDate(value) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
    var parts = value.split('-').map(Number);
    var date = new Date(parts[0], parts[1] - 1, parts[2]);
    if (date.getFullYear() !== parts[0] || date.getMonth() !== parts[1] - 1 || date.getDate() !== parts[2]) return null;
    return date;
  }

  function safeAnnouncementHref(value) {
    if (typeof value !== 'string' || !value.trim()) return '';
    if (/^#[^\s]+$/.test(value.trim())) return value.trim();
    try {
      var url = new URL(value, window.location.href);
      if (url.origin === window.location.origin && /^https?:$/.test(url.protocol)) return url.href;
      if (url.protocol === 'https:') return url.href;
    } catch (error) { /* Ignore invalid destinations. */ }
    return '';
  }

  function announcementHref(item) {
    if (typeof item.slug === 'string' && /^[a-z0-9][a-z0-9-]*$/.test(item.slug)) {
      return (document.body.getAttribute('data-root') || '') + 'announcements/' + item.slug + '/';
    }
    return safeAnnouncementHref(item.href);
  }

  function publishedAnnouncements() {
    var source = Array.isArray(window.MEHRYAR_ANNOUNCEMENTS) ? window.MEHRYAR_ANNOUNCEMENTS : [];
    var today = new Date();
    today.setHours(0, 0, 0, 0);
    return source.filter(function (item) {
      if (!item || item.status !== 'published' || !String(item.title || '').trim() || !String(item.summary || '').trim()) return false;
      var date = announcementDate(item.publishedAt);
      return Boolean(date && date <= today);
    }).sort(function (a, b) {
      if (Boolean(a.featured) !== Boolean(b.featured)) return a.featured ? -1 : 1;
      return b.publishedAt.localeCompare(a.publishedAt);
    });
  }

  function initAnnouncements() {
    var strip = document.querySelector('[data-announcement-strip]');
    var featured = document.querySelector('[data-announcement-featured]');
    var list = document.querySelector('[data-announcement-list]');
    var empty = document.querySelector('[data-announcement-empty]');
    if (!list || !empty) {
      if (strip) strip.hidden = true;
      return;
    }

    var items = publishedAnnouncements();
    var limit = Number(list.getAttribute('data-limit'));
    if (limit > 0) items = items.slice(0, limit);
    if (featured) featured.replaceChildren();
    list.replaceChildren();
    empty.hidden = items.length > 0;
    if (strip) strip.hidden = items.length === 0;

    if (!items.length) {
      var status = document.createElement('span');
      status.textContent = 'اطلاعیهٔ تأییدشده‌ای برای انتشار نداریم';
      if (featured) featured.append(status);
      return;
    }

    var latest = items[0];
    var featuredLink = document.createElement('a');
    featuredLink.className = 'home-announcement-strip__headline';
    featuredLink.href = announcementHref(latest) || 'announcements/';
    featuredLink.textContent = String(latest.title);
    if (featured) featured.append(featuredLink);

    var formatter = new Intl.DateTimeFormat('fa-IR', { year: 'numeric', month: 'long', day: 'numeric' });
    items.forEach(function (item) {
      var listItem = document.createElement('li');
      listItem.className = 'home-announcement-card';
      var article = document.createElement('article');
      var meta = document.createElement('div');
      meta.className = 'home-announcement-card__meta';
      var category = document.createElement('span');
      category.textContent = String(item.category || 'اطلاعیه');
      meta.append(category);
      if (item.featured) {
        var featuredTag = document.createElement('span');
        featuredTag.className = 'home-announcement-card__featured';
        featuredTag.textContent = 'ویژه';
        meta.append(featuredTag);
      }
      var time = document.createElement('time');
      time.dateTime = item.publishedAt;
      time.textContent = formatter.format(announcementDate(item.publishedAt));
      meta.append(time);

      var title = document.createElement('h3');
      var destination = announcementHref(item);
      if (destination) {
        var titleLink = document.createElement('a');
        titleLink.href = destination;
        titleLink.textContent = String(item.title);
        title.append(titleLink);
      } else {
        title.textContent = String(item.title);
      }
      var summary = document.createElement('p');
      summary.textContent = String(item.summary);
      article.append(meta);

      if (typeof item.image === 'string' && item.image.trim()) {
        try {
          var imageUrl = new URL(item.image, window.location.href);
          if (imageUrl.origin === window.location.origin && /^https?:$/.test(imageUrl.protocol)) {
            var image = document.createElement('img');
            image.src = imageUrl.href;
            image.alt = String(item.imageAlt || item.title || '');
            image.loading = 'lazy';
            image.decoding = 'async';
            article.append(image);
          }
        } catch (error) { /* Ignore invalid image paths. */ }
      }

      article.append(title, summary);
      listItem.append(article);
      list.append(listItem);
    });
  }

  function initContentPreviews() {
    var source = window.MEHRYAR_CONTENT || {};
    var articleContent = window.MEHRYAR_ARTICLE_CONTENT;
    var root = document.body.getAttribute('data-root') || '';
    document.querySelectorAll('[data-content-preview]').forEach(function (list) {
      var name = list.getAttribute('data-content-preview');
      var section = list.parentElement;
      var empty = section ? section.querySelector('[data-content-empty]') : null;
      var records = name === 'knowledge'
        ? (articleContent ? articleContent.publishedArticles(source[name]) : [])
        : (Array.isArray(source[name]) ? source[name] : []).filter(function (item) {
          return item && item.status === 'published' && /^[a-z0-9][a-z0-9-]*$/.test(String(item.slug || '')) &&
            String(item.title || '').trim() && String(item.summary || '').trim();
        });
      var limit = list.getAttribute('data-content-limit');
      if (limit !== 'all') {
        var count = Number(limit);
        records = records.slice(0, Number.isFinite(count) && count > 0 ? Math.floor(count) : 3);
      }
      list.replaceChildren();
      list.hidden = records.length === 0;
      records.forEach(function (item) {
        var listItem = document.createElement('li');
        var link = document.createElement('a');
        var title = document.createElement('strong');
        var summary = document.createElement('p');
        link.href = root + name + '/' + item.slug + '/';
        title.textContent = String(item.title);
        summary.textContent = String(item.summary);
        link.append(title, summary);
        listItem.append(link);
        list.append(listItem);
      });
      if (empty) empty.hidden = records.length > 0;
    });
  }

  var inertSnapshots = new Map();

  function setModalInert(layer, enabled) {
    if (!layer) return;
    if (!enabled) {
      var saved = inertSnapshots.get(layer);
      if (!saved) return;
      saved.forEach(function (wasInert, element) { element.inert = wasInert; });
      inertSnapshots.delete(layer);
      return;
    }
    if (inertSnapshots.has(layer)) return;

    var topLevel = layer;
    while (topLevel.parentElement && topLevel.parentElement !== document.body) topLevel = topLevel.parentElement;
    var targets = [];
    Array.prototype.forEach.call(document.body.children, function (child) {
      if (child !== topLevel) targets.push(child);
    });
    if (topLevel.parentElement === document.body && topLevel !== layer && layer.parentElement === topLevel) {
      Array.prototype.forEach.call(topLevel.children, function (child) {
        if (child !== layer) targets.push(child);
      });
    }
    var snapshot = new Map();
    targets.forEach(function (element) {
      snapshot.set(element, element.inert);
      element.inert = true;
    });
    inertSnapshots.set(layer, snapshot);
  }

  function syncScrollLock() {
    if (window.MH && typeof window.MH.syncScrollLock === 'function') window.MH.syncScrollLock();
  }

  function focusableElements(container) {
    if (!container) return [];
    return Array.prototype.slice.call(container.querySelectorAll(
      'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])'
    )).filter(function (element) {
      return element.getClientRects().length > 0;
    });
  }

  function initHome() {
    var openButton = document.querySelector('[data-home-search-open]');
    var searchLayer = document.getElementById('home-search');
    var searchInput = document.getElementById('site-search-input');
    var searchForm = document.getElementById('site-search-form');
    var searchStatus = document.getElementById('site-search-status');
    var resultsList = document.getElementById('site-search-results');
    var searchReturnFocus = null;
    var menuPanel = document.getElementById('lx-panel');
    var menuButton = document.querySelector('[data-panel-open]');
    initAnnouncements();
    initContentPreviews();

    function renderResults() {
      var query = normalize(searchInput.value);
      var terms = query ? query.split(' ') : [];
      resultsList.replaceChildren();

      if (!terms.length) {
        searchStatus.textContent = 'عبارتی وارد کنید. جست‌وجو میان مسیرهای موجود انجام می‌شود؛ مقالهٔ سلامت منتشرشده‌ای برای جست‌وجو در دسترس نیست.';
        return;
      }

      var matches = entries.filter(function (entry) {
        var searchable = normalize(entry.title + ' ' + entry.type + ' ' + entry.description + ' ' + entry.keywords);
        return terms.every(function (term) { return searchable.indexOf(term) !== -1; });
      });

      if (!matches.length) {
        searchStatus.textContent = 'در مسیرهای فعلی نتیجه‌ای پیدا نشد. مقالهٔ سلامت منتشرشده‌ای برای جست‌وجو موجود نیست.';
        return;
      }

      searchStatus.textContent = matches.length.toLocaleString('fa-IR') + ' مسیر مرتبط در مهریار';
      matches.forEach(function (entry) {
        var item = document.createElement('li');
        var link = document.createElement('a');
        var type = document.createElement('span');
        var title = document.createElement('strong');
        var description = document.createElement('small');
        link.href = entry.href;
        type.textContent = entry.type;
        title.textContent = entry.title;
        description.textContent = entry.description;
        link.append(type, title, description);
        item.append(link);
        resultsList.append(item);
      });
    }

    function closeSearch(restoreFocus) {
      if (!searchLayer || searchLayer.hidden) return;
      searchLayer.hidden = true;
      setModalInert(searchLayer, false);
      syncScrollLock();
      if (openButton) openButton.setAttribute('aria-expanded', 'false');
      if (restoreFocus && searchReturnFocus && typeof searchReturnFocus.focus === 'function') {
        searchReturnFocus.focus();
      }
    }

    if (openButton && searchLayer && searchInput && searchForm && searchStatus && resultsList) {
      openButton.addEventListener('click', function () {
        searchReturnFocus = document.activeElement;
        searchLayer.hidden = false;
        setModalInert(searchLayer, true);
        syncScrollLock();
        openButton.setAttribute('aria-expanded', 'true');
        searchInput.value = '';
        renderResults();
        window.requestAnimationFrame(function () { searchInput.focus(); });
      });

      searchForm.addEventListener('submit', function (event) {
        event.preventDefault();
        renderResults();
      });

      searchInput.addEventListener('input', renderResults);
      searchLayer.addEventListener('click', function (event) {
        var target = event.target instanceof Element ? event.target : null;
        if (!target) return;
        if (target.closest('[data-home-search-close]')) closeSearch(true);
        else if (target.closest('.home-search__results a[href^="#"]')) closeSearch(true);
      });

      searchLayer.addEventListener('keydown', function (event) {
        if (event.key !== 'Tab') return;
        var focusable = focusableElements(searchLayer.querySelector('.home-search__panel'));
        if (!focusable.length) return;
        var first = focusable[0];
        var last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      });

      document.addEventListener('keydown', function (event) {
        if (event.key === 'Escape') closeSearch(true);
      });
    }

    if (menuPanel && menuButton) {
      menuPanel.querySelectorAll('.lx-panel__sheet a').forEach(function (link) {
        link.addEventListener('click', function () {
          menuPanel.setAttribute('data-open', 'false');
          setModalInert(menuPanel, false);
          syncScrollLock();
          menuButton.setAttribute('aria-expanded', 'false');
        });
      });

      document.addEventListener('click', function (event) {
        var target = event.target instanceof Element ? event.target : null;
        if (!target) return;
        if (target.closest('[data-panel-open]')) {
          setModalInert(menuPanel, true);
          window.setTimeout(function () {
            var focusable = focusableElements(menuPanel.querySelector('.lx-panel__sheet'));
            if (focusable.length) focusable[0].focus();
          }, 0);
        } else if (target.closest('[data-panel-close]')) {
          setModalInert(menuPanel, false);
          window.setTimeout(function () { menuButton.focus(); }, 0);
        }
      });

      document.addEventListener('keydown', function (event) {
        var sheet = menuPanel.querySelector('.lx-panel__sheet');
        if (event.key === 'Escape' && menuPanel.getAttribute('data-open') === 'true') {
          setModalInert(menuPanel, false);
          window.setTimeout(function () { menuButton.focus(); }, 0);
          return;
        }
        if (event.key !== 'Tab' || menuPanel.getAttribute('data-open') !== 'true') return;
        var focusable = focusableElements(sheet);
        if (!focusable.length) return;
        var first = focusable[0];
        var last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      });
    }

    var sectionLinks = document.querySelectorAll('[data-home-nav]');
    var sections = Array.prototype.slice.call(document.querySelectorAll('[data-home-section]'));
    function setActiveNavigation(id) {
      sectionLinks.forEach(function (link) {
        if (link.getAttribute('data-home-nav') === id) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
    }

    if ('IntersectionObserver' in window && sectionLinks.length) {
      var observed = new Map();
      var navObserver = new IntersectionObserver(function (changes) {
        changes.forEach(function (change) {
          if (change.isIntersecting) observed.set(change.target.id, change.intersectionRatio);
          else observed.delete(change.target.id);
        });
        var top = Array.from(observed.entries()).sort(function (a, b) { return b[1] - a[1]; })[0];
        if (top) setActiveNavigation(top[0]);
      }, { rootMargin: '-18% 0px -62% 0px', threshold: [0, 0.15, 0.35, 0.6] });
      sections.forEach(function (section) {
        if (section.id && Array.prototype.some.call(sectionLinks, function (link) { return link.getAttribute('data-home-nav') === section.id; })) {
          navObserver.observe(section);
        }
      });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initHome);
  else initHome();
})();
