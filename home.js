(function () {
  'use strict';

  var entries = [
    {
      title: 'دانش سلامت و مقاله‌ها',
      type: 'دانش و آگاهی',
      description: 'مقالهٔ تأییدشده‌ای منتشر نشده؛ چارچوب منبع، شواهد، ایمنی و بازبینی در حال آماده‌سازی است.',
      keywords: 'دانش آگاهی مقاله سلامت محتوا منبع پژوهش شواهد ایمنی بازبینی نویسنده انتشار',
      href: '#knowledge'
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
      href: '#academy'
    },
    {
      title: 'پذیرش مطب حکیم اکبر کتابی',
      type: 'خدمات و پذیرش',
      description: 'ثبت آنلاین نوبت فعلاً غیرفعال است؛ برای بررسی زمان واقعی با پذیرش تماس بگیرید. تقویم سایت فقط پیش‌نمایش طراحی است.',
      keywords: 'پذیرش پزشک مطب حکیم اکبر کتابی نوبت تلفن تماس',
      href: 'clinics.html#appointment'
    },
    {
      title: 'بازار سلامت مهریار',
      type: 'بازار سلامت',
      description: 'فهرست کالا، قیمت و موجودی تأیید نشده‌اند؛ محصول یا امکان سفارش نمایش داده نمی‌شود.',
      keywords: 'بازار فروشگاه محصول خرید قیمت موجودی سفارش',
      href: '#marketplace'
    },
    {
      title: 'دربارهٔ مهریار',
      type: 'پلتفرم سلامت',
      description: 'آشنایی با هدف و بخش‌های مختلف مهریار.',
      keywords: 'درباره مجموعه پلتفرم سلامت هوشمند',
      href: '#about'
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
    var academySteps = document.querySelectorAll('[data-academy-step]');
    var academyStatus = document.getElementById('academy-preview-status');

    academySteps.forEach(function (step) {
      step.addEventListener('click', function () {
        academySteps.forEach(function (candidate) {
          candidate.setAttribute('aria-pressed', candidate === step ? 'true' : 'false');
        });
        if (academyStatus) {
          academyStatus.textContent = 'نمونهٔ نمایشی ' + step.getAttribute('data-academy-step') + ' انتخاب شد؛ این انتخاب فقط پیش‌نمایش است و ثبت‌نامی انجام نمی‌دهد.';
        }
      });
    });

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
      document.documentElement.style.overflow = '';
      if (openButton) openButton.setAttribute('aria-expanded', 'false');
      if (restoreFocus && searchReturnFocus && typeof searchReturnFocus.focus === 'function') {
        searchReturnFocus.focus();
      }
    }

    if (openButton && searchLayer && searchInput && searchForm && searchStatus && resultsList) {
      openButton.addEventListener('click', function () {
        searchReturnFocus = document.activeElement;
        searchLayer.hidden = false;
        document.documentElement.style.overflow = 'hidden';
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
        if (event.target.closest('[data-home-search-close]')) closeSearch(true);
        else if (event.target.closest('.home-search__results a[href^="#"]')) closeSearch(true);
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
          document.documentElement.style.overflow = '';
          menuButton.setAttribute('aria-expanded', 'false');
        });
      });

      document.addEventListener('click', function (event) {
        if (event.target.closest('[data-panel-open]')) {
          window.setTimeout(function () {
            var focusable = focusableElements(menuPanel.querySelector('.lx-panel__sheet'));
            if (focusable.length) focusable[0].focus();
          }, 0);
        } else if (event.target.closest('[data-panel-close]')) {
          window.setTimeout(function () { menuButton.focus(); }, 0);
        }
      });

      document.addEventListener('keydown', function (event) {
        var sheet = menuPanel.querySelector('.lx-panel__sheet');
        if (event.key === 'Escape' && menuPanel.getAttribute('data-open') === 'true') {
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
