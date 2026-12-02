(function () {
  'use strict';
  var MH = window.MH;
  if (!MH) return;

  var grid = document.getElementById('shop-grid');
  var chips = document.getElementById('shop-chips');
  var search = document.getElementById('shop-search');
  var sort = document.getElementById('shop-sort');
  var count = document.getElementById('shop-count');
  var empty = document.getElementById('shop-empty');
  var qv = document.getElementById('qv');

  var state = { cat: 'all', q: '', sort: 'featured' };
  var params = new URLSearchParams(location.search);
  var wanted = params.get('cat');
  if (wanted && MH.categories.some(function (c) { return c.id === wanted; })) state.cat = wanted;

  function norm(s) { return String(s).toLowerCase().replace(/[يی]/g, 'ی').replace(/ك/g, 'ک'); }

  function renderChips() {
    chips.innerHTML = MH.categories.map(function (c) {
      return '<button class="chip" type="button" role="tab" data-cat="' + c.id + '" aria-selected="' + (c.id === state.cat) + '">' + c.label + '</button>';
    }).join('');
  }

  function list() {
    var q = norm(state.q.trim());
    var out = MH.products.filter(function (p) {
      return (state.cat === 'all' || p.cat === state.cat) &&
        (!q || norm(p.name + ' ' + p.en + ' ' + p.desc).indexOf(q) !== -1);
    });
    if (state.sort === 'low') out.sort(function (a, b) { return a.price - b.price; });
    else if (state.sort === 'high') out.sort(function (a, b) { return b.price - a.price; });
    else out.sort(function (a, b) { return (b.featured ? 1 : 0) - (a.featured ? 1 : 0); });
    return out;
  }

  function render() {
    var out = list();
    grid.innerHTML = out.map(MH.card).join('');
    count.textContent = MH.fmt(out.length) + ' محصول';
    empty.hidden = out.length > 0;
    grid.hidden = out.length === 0;
    MH.reveal();
  }

  chips.addEventListener('click', function (e) {
    var b = e.target.closest('[data-cat]');
    if (!b) return;
    state.cat = b.getAttribute('data-cat');
    renderChips(); render();
  });
  search.addEventListener('input', function () { state.q = search.value; render(); });
  sort.addEventListener('change', function () { state.sort = sort.value; render(); });
  document.getElementById('shop-reset').addEventListener('click', function () {
    state = { cat: 'all', q: '', sort: 'featured' };
    search.value = ''; sort.value = 'featured'; renderChips(); render();
  });

  /* ---------- quick view ---------- */
  var current = null, qty = 1, lastFocus = null;
  function q(id) { return document.getElementById(id); }

  function openQV(id) {
    var p = MH.byId(id);
    if (!p) return;
    current = p; qty = 1; lastFocus = document.activeElement;
    q('qv-art').innerHTML = MH.art(p);
    q('qv-en').textContent = p.en;
    q('qv-title').textContent = p.name;
    q('qv-size').textContent = p.size;
    q('qv-price').innerHTML = '<strong>' + MH.money(p.price) + '</strong>' + (p.old ? '<s>' + MH.money(p.old) + '</s>' : '');
    q('qv-desc').textContent = p.desc;
    q('qv-use').textContent = p.use;
    q('qv-qty').textContent = MH.fmt(qty);
    qv.hidden = false;
    qv.setAttribute('data-open', 'true');
    document.documentElement.style.overflow = 'hidden';
    qv.querySelector('.qv__close').focus();
    if (location.hash !== '#' + id) history.replaceState(null, '', '#' + id);
  }
  function closeQV() {
    qv.setAttribute('data-open', 'false'); qv.hidden = true;
    document.documentElement.style.overflow = '';
    if (location.hash) history.replaceState(null, '', location.pathname + location.search);
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  document.addEventListener('click', function (e) {
    var a = e.target.closest('[data-quick]');
    if (a) { e.preventDefault(); openQV(a.getAttribute('data-quick')); return; }
    if (e.target.closest('[data-qv-close]')) closeQV();
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !qv.hidden) closeQV(); });
  q('qv-inc').addEventListener('click', function () { qty = Math.min(20, qty + 1); q('qv-qty').textContent = MH.fmt(qty); });
  q('qv-dec').addEventListener('click', function () { qty = Math.max(1, qty - 1); q('qv-qty').textContent = MH.fmt(qty); });
  q('qv-add').addEventListener('click', function () {
    if (!current) return;
    MH.cart.add(current.id, qty);
    MH.toast('«' + current.name + '» به سبد اضافه شد');
    closeQV();
  });

  renderChips(); render();
  var h = decodeURIComponent(location.hash.replace('#', ''));
  if (h === 'search') search.focus(); else if (h && MH.byId(h)) openQV(h);
})();
