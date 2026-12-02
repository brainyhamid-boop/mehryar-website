(function () {
  'use strict';

  var form = document.getElementById('contact-form');
  if (!form) return;
  var status = document.getElementById('contact-status');

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var data = new FormData(form);
    var name = String(data.get('name') || '').trim();
    var phone = String(data.get('phone') || '').trim();
    var subject = String(data.get('subject') || 'تماس با مهریار');
    var message = String(data.get('message') || '').trim();

    if (name.length < 3) { status.textContent = 'نام کامل را وارد کنید.'; form.elements.name.focus(); return; }
    if (!/^[\d۰-۹٠-٩\s+-]{8,}$/.test(phone)) { status.textContent = 'شمارهٔ همراه را درست وارد کنید.'; form.elements.phone.focus(); return; }
    if (message.length < 10) { status.textContent = 'متن پیام را کمی کامل‌تر بنویسید.'; form.elements.message.focus(); return; }

    var body = 'نام: ' + name + '\nشمارهٔ همراه: ' + phone + '\n\n' + message;
    window.location.href = 'mailto:support@mehryar.ir?subject=' + encodeURIComponent('[' + subject + '] ' + name) +
      '&body=' + encodeURIComponent(body);
    status.textContent = 'پیام شما در برنامهٔ ایمیل آماده شد؛ برای ارسال، دکمهٔ ارسال را بزنید.';
  });
})();
