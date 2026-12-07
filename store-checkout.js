/* Design-only cart and checkout path for the isolated demo catalog. No orders or payments are sent. */
(function () {
  'use strict';

  var STORAGE_KEY = 'mehryar-demo-cart-v1';
  var products = Array.isArray(window.MEHRYAR_DEMO_PRODUCTS) ? window.MEHRYAR_DEMO_PRODUCTS : [];
  var root = document.body.getAttribute('data-root') || '';
  var stageContent = document.querySelector('[data-checkout-content]');
  var summaryLines = document.querySelector('[data-checkout-summary-lines]');
  var countLabel = document.querySelector('[data-checkout-count]');
  var subtotalLabel = document.querySelector('[data-checkout-subtotal]');
  var deliveryLabel = document.querySelector('[data-checkout-delivery]');
  var totalLabel = document.querySelector('[data-checkout-total]');
  var paymentSummary = document.querySelector('[data-checkout-payment-summary]');
  var storageAvailable = true;
  var currentStep = 'cart';
  var addressComplete = false;
  var selectedPayment = '';

  function findProduct(slug) {
    return products.find(function (product) { return product && product.slug === slug; }) || null;
  }

  function readCart() {
    try {
      var raw = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (!Array.isArray(raw)) return [];
      return raw.reduce(function (result, item) {
        var product = item && findProduct(item.slug);
        var quantity = Number(item && item.quantity);
        if (!product || !Number.isFinite(quantity) || quantity < 1) return result;
        var existing = result.find(function (line) { return line.slug === product.slug; });
        if (existing) existing.quantity = Math.min(20, existing.quantity + Math.floor(quantity));
        else result.push({ slug: product.slug, quantity: Math.min(20, Math.floor(quantity)) });
        return result;
      }, []);
    } catch (error) {
      storageAvailable = false;
      return [];
    }
  }

  var cart = readCart();

  function quantity() {
    return cart.reduce(function (sum, item) { return sum + item.quantity; }, 0);
  }

  function persistCart() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(cart.map(function (item) {
        return { slug: item.slug, quantity: item.quantity };
      })));
      storageAvailable = true;
    } catch (error) {
      storageAvailable = false;
    }
    renderBadges();
    renderSummary();
    if (stageContent) renderStage();
    document.dispatchEvent(new CustomEvent('mh:demo-cart'));
  }

  function element(tag, className, value) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (value !== undefined) node.textContent = value;
    return node;
  }

  function actionButton(label, className, action, value) {
    var node = element('button', className, label);
    node.type = 'button';
    node.setAttribute(action, value || '');
    return node;
  }

  function makeVisual(product) {
    var visual = element('div', 'checkout-cart-row__visual');
    if (product.image) {
      var image = document.createElement('img');
      image.src = root + product.image;
      image.alt = product.imageAlt || '';
      image.loading = 'lazy';
      image.decoding = 'async';
      visual.append(image);
    } else if (typeof window.MEHRYAR_DEMO_ART === 'function') {
      visual.setAttribute('aria-hidden', 'true');
      visual.append(window.MEHRYAR_DEMO_ART(product));
    }
    return visual;
  }

  function renderBadges() {
    var count = quantity();
    document.querySelectorAll('[data-demo-cart-count]').forEach(function (badge) {
      badge.textContent = new Intl.NumberFormat('fa-IR').format(count);
      badge.hidden = count === 0;
      badge.setAttribute('aria-label', 'تعداد نمونه‌ها در سبد: ' + new Intl.NumberFormat('fa-IR').format(count));
    });
  }

  function renderSummary() {
    if (countLabel) countLabel.textContent = new Intl.NumberFormat('fa-IR').format(quantity());
    if (subtotalLabel) subtotalLabel.textContent = 'قیمت‌ها اعلام نشده‌اند';
    if (deliveryLabel) deliveryLabel.textContent = 'هنوز مشخص نشده';
    if (totalLabel) totalLabel.textContent = 'پس از تأیید قیمت';
    if (paymentSummary) {
      paymentSummary.textContent = selectedPayment === 'online'
        ? 'پرداخت آنلاین · انتخاب نمایشی'
        : selectedPayment === 'delivery'
          ? 'پرداخت هنگام تحویل · انتخاب نمایشی'
          : 'هنوز انتخاب نشده';
    }
    if (!summaryLines) return;
    summaryLines.replaceChildren();
    if (!cart.length) {
      summaryLines.append(element('p', 'checkout-summary__empty', 'هنوز نمونه‌ای در سبد نیست.'));
      return;
    }
    cart.forEach(function (item) {
      var product = findProduct(item.slug);
      if (!product) return;
      var line = element('div', 'checkout-summary__line');
      line.append(element('span', '', product.name));
      line.append(element('span', '', '× ' + new Intl.NumberFormat('fa-IR').format(item.quantity)));
      summaryLines.append(line);
    });
  }

  function updateSteps() {
    var stepOrder = ['cart', 'address', 'payment', 'review'];
    var currentIndex = stepOrder.indexOf(currentStep);
    document.querySelectorAll('[data-checkout-step]').forEach(function (item) {
      var step = item.getAttribute('data-checkout-step');
      var stepIndex = stepOrder.indexOf(step);
      var active = step === currentStep;
      var complete = currentStep === 'done' || (stepIndex >= 0 && currentIndex > stepIndex);
      item.classList.toggle('is-active', active);
      item.classList.toggle('is-complete', complete);
      if (active) item.setAttribute('aria-current', 'step');
      else item.removeAttribute('aria-current');
    });
  }

  function heading(title, description) {
    var block = element('div', 'checkout-stage-heading');
    block.append(element('h2', '', title));
    block.append(element('p', '', description));
    return block;
  }

  function note(title, description) {
    var block = element('aside', 'checkout-notice');
    block.setAttribute('role', 'note');
    block.append(element('strong', '', title));
    block.append(element('p', '', description));
    return block;
  }

  function renderCart() {
    stageContent.append(heading('سبد نمونه‌های طراحی', 'این سبد فقط برای آزمودن رابط است؛ محصول و قیمت واقعی در آن وجود ندارد.'));
    if (!cart.length) {
      var empty = element('div', 'checkout-empty');
      empty.append(element('span', 'checkout-empty__mark', '۰۱'));
      empty.append(element('h3', '', 'سبد آزمایشی خالی است'));
      empty.append(element('p', '', 'از کاتالوگ نمایشی یک نمونه اضافه کنید تا مراحل نشانی و پرداخت نمایشی را ببینید.'));
      var shopLink = element('a', 'btn btn--gold', 'رفتن به کاتالوگ نمایشی');
      shopLink.href = root + 'shop/';
      empty.append(shopLink);
      stageContent.append(empty);
      return;
    }

    var list = element('ul', 'checkout-cart-list');
    cart.forEach(function (item) {
      var product = findProduct(item.slug);
      if (!product) return;
      var row = element('li', 'checkout-cart-row');
      row.append(makeVisual(product));
      var details = element('div', 'checkout-cart-row__details');
      details.append(element('span', 'checkout-cart-row__category', product.category));
      details.append(element('h3', '', product.name));
      details.append(element('p', '', 'قیمت و موجودی واقعی تأیید نشده است'));
      var controls = element('div', 'checkout-quantity');
      controls.append(actionButton('−', 'checkout-quantity__button', 'data-cart-action', 'decrease:' + product.slug));
      controls.lastChild.setAttribute('aria-label', 'کاهش تعداد ' + product.name);
      var output = element('output', '', new Intl.NumberFormat('fa-IR').format(item.quantity));
      output.setAttribute('aria-label', 'تعداد نمونه');
      controls.append(output);
      controls.append(actionButton('+', 'checkout-quantity__button', 'data-cart-action', 'increase:' + product.slug));
      controls.lastChild.setAttribute('aria-label', 'افزایش تعداد ' + product.name);
      var remove = actionButton('حذف از سبد', 'checkout-remove', 'data-cart-action', 'remove:' + product.slug);
      controls.append(remove);
      details.append(controls);
      row.append(details);
      list.append(row);
    });
    stageContent.append(list);
    if (!storageAvailable) stageContent.append(note('ذخیره‌سازی مرورگر در دسترس نیست', 'تعداد نمونه‌ها فقط تا زمان بستن یا بارگذاری دوبارهٔ این صفحه در همین نشست می‌ماند.'));
    var actions = element('div', 'checkout-actions');
    var back = element('a', 'checkout-text-link', 'بازگشت به کاتالوگ');
    back.href = root + 'shop/';
    actions.append(back);
    actions.append(actionButton('ادامه به نشانی نمایشی', 'btn btn--gold', 'data-checkout-next', 'address'));
    stageContent.append(actions);
  }

  function makeField(labelText, name, type, placeholder, required, autocomplete) {
    var label = element('label', 'checkout-field');
    label.append(element('span', '', labelText + (required ? ' · الزامی' : '')));
    var input = document.createElement('input');
    input.name = name;
    input.type = type || 'text';
    input.placeholder = placeholder || '';
    input.autocomplete = autocomplete || 'off';
    input.required = !!required;
    input.maxLength = name === 'address' ? 240 : 100;
    if (name === 'phone') {
      input.inputMode = 'tel';
      input.pattern = '[0-9۰-۹+() -]{8,20}';
      input.title = 'برای آزمودن فرم، شمارهٔ نمونه وارد کنید.';
    }
    if (name === 'postal') {
      input.inputMode = 'numeric';
      input.pattern = '[0-9۰-۹ -]{5,15}';
      input.title = 'برای آزمودن فرم، کدپستی نمونه وارد کنید.';
    }
    label.append(input);
    return label;
  }

  function renderAddress() {
    stageContent.append(heading('نشانی تحویل · پیش‌نمایش', 'این فرم برای ارزیابی چیدمان است؛ لطفاً اطلاعات ساختگی وارد کنید.'));
    stageContent.append(note('اطلاعات واقعی وارد نکنید', 'مقادیر فرم فقط در همین صفحه و به‌طور موقت دیده می‌شوند؛ به سرور فرستاده یا در حافظهٔ مرورگر ذخیره نمی‌شوند و پس از ادامه از صفحه پاک می‌شوند.'));
    var form = element('form', 'checkout-address-form');
    form.autocomplete = 'off';
    form.noValidate = false;
    var fields = element('div', 'checkout-fields-grid');
    fields.append(makeField('نام گیرنده', 'recipient', 'text', 'نام نمونه', true, 'off'));
    fields.append(makeField('شمارهٔ تماس', 'phone', 'tel', 'شمارهٔ آزمایشی', true, 'off'));
    fields.append(makeField('استان', 'province', 'text', 'استان نمونه', true, 'off'));
    fields.append(makeField('شهر', 'city', 'text', 'شهر نمونه', true, 'off'));
    fields.append(makeField('کدپستی', 'postal', 'text', 'کدپستی نمونه', true, 'off'));
    fields.append(makeField('نشانی کامل', 'address', 'text', 'نشانی ساختگی برای آزمون رابط', true, 'off'));
    fields.lastChild.classList.add('checkout-field--wide');
    form.append(fields);
    var actions = element('div', 'checkout-actions');
    actions.append(actionButton('بازگشت به سبد', 'checkout-text-link', 'data-checkout-go', 'cart'));
    var submit = element('button', 'btn btn--gold', 'ادامه به روش پرداخت نمایشی');
    submit.type = 'submit';
    actions.append(submit);
    form.append(actions);
    form.addEventListener('submit', function (event) {
      event.preventDefault();
      if (!form.reportValidity()) return;
      addressComplete = true;
      currentStep = 'payment';
      renderStage();
      renderSummary();
    });
    stageContent.append(form);
  }

  function renderPayment() {
    stageContent.append(heading('روش پرداخت · نمونهٔ رابط', 'گزینه‌ها فقط برای نمایش مرحلهٔ پرداخت هستند؛ هیچ درگاه یا روش تحویل تأیید یا متصل نشده است.'));
    stageContent.append(note('پرداخت انجام نمی‌شود', 'قیمت کالا، هزینهٔ ارسال و شیوهٔ عرضه هنوز مشخص نیست. هیچ اطلاعات کارت یا تراکنشی در این نمونه درخواست نمی‌شود.'));
    var choices = element('div', 'checkout-payment-options');
    [
      { value: 'online', title: 'پرداخت آنلاین', description: 'نمونهٔ رابط · درگاه بانکی متصل نیست' },
      { value: 'delivery', title: 'پرداخت هنگام تحویل', description: 'نمونهٔ رابط · شرایط ارسال تأیید نشده' }
    ].forEach(function (choice) {
      var label = element('label', 'checkout-payment-option');
      var radio = document.createElement('input');
      radio.type = 'radio';
      radio.name = 'demo-payment';
      radio.value = choice.value;
      radio.checked = selectedPayment === choice.value;
      label.append(radio);
      var copy = element('span', 'checkout-payment-option__copy');
      copy.append(element('strong', '', choice.title));
      copy.append(element('small', '', choice.description));
      label.append(copy);
      label.append(element('span', 'checkout-payment-option__badge', 'نمایشی'));
      choices.append(label);
    });
    stageContent.append(choices);
    var actions = element('div', 'checkout-actions');
    actions.append(actionButton('بازگشت به نشانی', 'checkout-text-link', 'data-checkout-go', 'address'));
    var next = actionButton('ادامه به بازبینی', 'btn btn--gold', 'data-checkout-next', 'review');
    next.disabled = !selectedPayment;
    actions.append(next);
    stageContent.append(actions);
  }

  function renderReview() {
    stageContent.append(heading('بازبینی پیش‌نمایش', 'این صفحه خلاصهٔ رابط را نشان می‌دهد، نه سفارش قابل ثبت.'));
    var list = element('ul', 'checkout-review-list');
    cart.forEach(function (item) {
      var product = findProduct(item.slug);
      if (!product) return;
      var row = element('li', 'checkout-review-list__row');
      row.append(element('strong', '', product.name));
      row.append(element('span', '', 'تعداد نمایشی: ' + new Intl.NumberFormat('fa-IR').format(item.quantity)));
      row.append(element('small', '', 'قیمت اعلام نشده'));
      list.append(row);
    });
    stageContent.append(list);
    var review = element('dl', 'checkout-review-details');
    [
      ['نشانی', 'فرم نمایشی تکمیل شد؛ جزئیات آن نگه‌داری نشده است.'],
      ['روش پرداخت', selectedPayment === 'online' ? 'پرداخت آنلاین · فقط انتخاب نمایشی' : 'پرداخت هنگام تحویل · فقط انتخاب نمایشی'],
      ['ارسال', 'روش و هزینه پس از تأیید مجموعه اعلام می‌شود.'],
      ['جمع نهایی', 'به‌دلیل نبود قیمت و هزینهٔ ارسال قابل محاسبه نیست.']
    ].forEach(function (pair) {
      var line = element('div', 'checkout-review-details__row');
      line.append(element('dt', '', pair[0]));
      line.append(element('dd', '', pair[1]));
      review.append(line);
    });
    stageContent.append(review);
    stageContent.append(note('هنوز خریدی صورت نمی‌گیرد', 'با زدن دکمهٔ پایان، هیچ سفارش، پرداخت یا نشانی ثبت نمی‌شود؛ فقط پیش‌نمایش این مسیر تمام خواهد شد.'));
    var actions = element('div', 'checkout-actions');
    actions.append(actionButton('بازگشت به پرداخت', 'checkout-text-link', 'data-checkout-go', 'payment'));
    actions.append(actionButton('پایان پیش‌نمایش', 'btn btn--gold', 'data-checkout-finish', 'true'));
    stageContent.append(actions);
  }

  function renderDone() {
    stageContent.append(heading('پیش‌نمایش تمام شد', 'این مسیر برای نمایش مراحل فروشگاه ساخته شده است.'));
    var done = element('div', 'checkout-empty checkout-empty--done');
    done.append(element('span', 'checkout-empty__mark', '✓'));
    done.append(element('h3', '', 'سفارشی ثبت نشد و پرداختی انجام نشد'));
    done.append(element('p', '', 'نمونه‌های سبد فقط شناسه و تعداد را در همین مرورگر نگه می‌دارند؛ هیچ نشانی یا اطلاعات تماس ذخیره نشده است.'));
    var actions = element('div', 'checkout-actions');
    var shopLink = element('a', 'btn btn--gold', 'بازگشت به فروشگاه نمایشی');
    shopLink.href = root + 'shop/';
    actions.append(shopLink);
    actions.append(actionButton('پاک کردن سبد آزمایشی', 'checkout-text-link', 'data-cart-action', 'clear'));
    done.append(actions);
    stageContent.append(done);
  }

  function renderStage() {
    if (!stageContent) return;
    stageContent.replaceChildren();
    updateSteps();
    if (currentStep === 'cart') renderCart();
    else if (currentStep === 'address') renderAddress();
    else if (currentStep === 'payment') renderPayment();
    else if (currentStep === 'review') renderReview();
    else renderDone();
  }

  function announce(message) {
    var status = document.querySelector('[data-checkout-status]');
    if (status) status.textContent = message;
    else if (window.MH && typeof window.MH.toast === 'function') window.MH.toast(message);
  }

  function addToCart(slug) {
    var product = findProduct(slug);
    if (!product) return;
    var item = cart.find(function (line) { return line.slug === slug; });
    if (item) item.quantity = Math.min(20, item.quantity + 1);
    else cart.push({ slug: slug, quantity: 1 });
    persistCart();
    announce('نمونهٔ «' + product.name + '» به سبد آزمایشی اضافه شد؛ خرید واقعی انجام نمی‌شود.');
  }

  function changeCart(action) {
    var parts = action.split(':');
    var kind = parts[0];
    var slug = parts.slice(1).join(':');
    if (kind === 'clear') {
      cart = [];
      currentStep = 'cart';
      addressComplete = false;
      selectedPayment = '';
      persistCart();
      announce('سبد آزمایشی پاک شد.');
      return;
    }
    var item = cart.find(function (line) { return line.slug === slug; });
    if (!item) return;
    if (kind === 'remove') cart = cart.filter(function (line) { return line.slug !== slug; });
    else if (kind === 'increase') item.quantity = Math.min(20, item.quantity + 1);
    else if (kind === 'decrease') {
      item.quantity -= 1;
      if (item.quantity < 1) cart = cart.filter(function (line) { return line.slug !== slug; });
    }
    if (!cart.length) {
      currentStep = 'cart';
      addressComplete = false;
      selectedPayment = '';
    }
    persistCart();
  }

  function goTo(step) {
    if (step === 'address' && !cart.length) return;
    if (step === 'payment' && (!cart.length || !addressComplete)) return;
    if (step === 'review' && (!addressComplete || !selectedPayment || !cart.length)) return;
    if (step === 'address') addressComplete = false;
    currentStep = step;
    renderStage();
    renderSummary();
    var title = stageContent && stageContent.querySelector('h2');
    if (title) {
      title.setAttribute('tabindex', '-1');
      title.focus({ preventScroll: true });
    }
  }

  document.addEventListener('click', function (event) {
    if (!(event.target instanceof Element)) return;
    var add = event.target.closest('[data-demo-cart-add]');
    if (add) {
      event.preventDefault();
      addToCart(add.getAttribute('data-demo-cart-add'));
      return;
    }
    var cartAction = event.target.closest('[data-cart-action]');
    if (cartAction) {
      changeCart(cartAction.getAttribute('data-cart-action') || '');
      return;
    }
    var next = event.target.closest('[data-checkout-next]');
    if (next && !next.disabled) {
      goTo(next.getAttribute('data-checkout-next'));
      return;
    }
    var back = event.target.closest('[data-checkout-go]');
    if (back) {
      goTo(back.getAttribute('data-checkout-go'));
      return;
    }
    if (event.target.closest('[data-checkout-finish]')) {
      currentStep = 'done';
      renderStage();
    }
  });

  document.addEventListener('change', function (event) {
    var target = event.target;
    if (!(target instanceof HTMLInputElement) || target.name !== 'demo-payment') return;
    selectedPayment = target.value;
    renderSummary();
    var next = document.querySelector('[data-checkout-next="review"]');
    if (next) next.disabled = !selectedPayment;
  });

  window.addEventListener('storage', function (event) {
    if (event.key !== STORAGE_KEY) return;
    cart = readCart();
    renderBadges();
    renderSummary();
    renderStage();
  });

  renderBadges();
  renderSummary();
  renderStage();
})();
