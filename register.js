(function () {
  'use strict';

  var PROFILE_KEY = 'mehryar-profile';
  var tabs = { register: document.getElementById('tab-register'), login: document.getElementById('tab-login') };
  var panels = { register: document.getElementById('panel-register'), login: document.getElementById('panel-login') };

  function digits(v) {
    return String(v)
      .replace(/[۰-۹]/g, function (d) { return '۰۱۲۳۴۵۶۷۸۹'.indexOf(d); })
      .replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); })
      .replace(/\s+/g, '');
  }
  function read() { try { return JSON.parse(localStorage.getItem(PROFILE_KEY) || '{}'); } catch (e) { return {}; } }

  function nextUrl() {
    var n = new URLSearchParams(location.search).get('next');
    return n && /^[a-z0-9-]+\.html$/i.test(n) ? n : 'dashboard.html';
  }

  function show(which) {
    Object.keys(tabs).forEach(function (k) {
      var on = k === which;
      tabs[k].setAttribute('aria-selected', String(on));
      panels[k].hidden = !on;
    });
    if (location.hash !== '#' + which) history.replaceState(null, '', location.pathname + location.search + '#' + which);
  }

  tabs.register.addEventListener('click', function () { show('register'); });
  tabs.login.addEventListener('click', function () { show('login'); });
  show(location.hash === '#login' ? 'login' : 'register');

  function clearErrors(form) { form.querySelectorAll('[data-err]').forEach(function (e) { e.textContent = ''; }); }
  function fail(form, errs) {
    var keys = Object.keys(errs);
    keys.forEach(function (k) { var el = form.querySelector('[data-err="' + k + '"]'); if (el) el.textContent = errs[k]; });
    var first = form.elements[keys[0]];
    if (first && first.focus) first.focus();
  }

  panels.register.addEventListener('submit', function (e) {
    e.preventDefault();
    var f = panels.register;
    clearErrors(f);
    var name = f.elements.fullName.value.trim();
    var mobile = digits(f.elements.mobile.value);
    var email = f.elements.email.value.trim();
    var errs = {};
    if (name.length < 3) errs.fullName = 'نام و نام خانوادگی را کامل وارد کنید.';
    if (!/^09\d{9}$/.test(mobile)) errs.mobile = 'شمارهٔ همراه باید ۱۱ رقم و با ۰۹ شروع شود.';
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errs.email = 'ایمیل معتبر نیست.';
    if (!f.elements.agree.checked) errs.agree = 'برای ادامه باید قوانین را بپذیرید.';
    if (Object.keys(errs).length) { fail(f, errs); return; }

    var old = read();
    localStorage.setItem(PROFILE_KEY, JSON.stringify(Object.assign({}, old, {
      fullName: name, mobile: mobile, email: email, authenticated: true, createdAt: new Date().toISOString()
    })));
    window.location.href = nextUrl();
  });

  panels.login.addEventListener('submit', function (e) {
    e.preventDefault();
    var f = panels.login;
    clearErrors(f);
    var mobile = digits(f.elements.mobile.value);
    if (!/^09\d{9}$/.test(mobile)) { fail(f, { mobile: 'شمارهٔ همراه باید ۱۱ رقم و با ۰۹ شروع شود.' }); return; }
    var p = read();
    if (!p.mobile || p.mobile !== mobile) {
      fail(f, { mobile: 'حسابی با این شماره در این مرورگر پیدا نشد. ابتدا ثبت‌نام کنید.' });
      return;
    }
    p.authenticated = true;
    localStorage.setItem(PROFILE_KEY, JSON.stringify(p));
    window.location.href = nextUrl();
  });
})();
