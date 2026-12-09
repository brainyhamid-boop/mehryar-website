(function () {
  'use strict';

  var preview = document.getElementById('appointment-preview');
  if (!preview) return;

  var calendar = document.getElementById('visit-calendar');
  var monthLabel = document.getElementById('calendar-month-label');
  var yearSelect = document.getElementById('visit-calendar-year');
  var previousMonth = document.getElementById('calendar-prev');
  var nextMonth = document.getElementById('calendar-next');
  var selectedDateLabel = document.getElementById('selected-visit-date');
  var timeOptions = document.getElementById('visit-time-options');
  var dayMs = 86400000;
  var monthNames = ['فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور', 'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'];
  var yearStartCache = Object.create(null);
  var jalaliFormatter = new Intl.DateTimeFormat('en-US-u-ca-persian-nu-latn', {
    timeZone: 'UTC', year: 'numeric', month: 'numeric', day: 'numeric'
  });
  var today = dateInTehran();
  var todayJalali = jalaliPartsFromISO(today);
  var maxDate = new Date(jalaliYearStart(todayJalali.year + 2) - dayMs).toISOString().slice(0, 10);
  var calendarYear = todayJalali.year;
  var calendarMonth = todayJalali.month;
  var selectedDate = '';

  function persianDigits(value) {
    return String(value).replace(/[0-9]/g, function (digit) { return '۰۱۲۳۴۵۶۷۸۹'[Number(digit)]; });
  }

  function dateInTehran() {
    var parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Tehran', year: 'numeric', month: '2-digit', day: '2-digit'
    }).formatToParts(new Date());
    var values = {};
    parts.forEach(function (part) { values[part.type] = part.value; });
    return values.year + '-' + values.month + '-' + values.day;
  }

  function jalaliPartsFromDate(date) {
    var parts = jalaliFormatter.formatToParts(date);
    var values = {};
    parts.forEach(function (part) { values[part.type] = part.value; });
    return { year: Number(values.year), month: Number(values.month), day: Number(values.day) };
  }

  function jalaliPartsFromISO(value) {
    return jalaliPartsFromDate(new Date(value + 'T00:00:00Z'));
  }

  function jalaliYearStart(year) {
    if (yearStartCache[year]) return yearStartCache[year];
    var approximateStart = Date.UTC(year + 621, 2, 19);
    for (var offset = 0; offset < 22; offset += 1) {
      var candidate = approximateStart + offset * dayMs;
      var parts = jalaliPartsFromDate(new Date(candidate));
      if (parts.year === year && parts.month === 1 && parts.day === 1) {
        yearStartCache[year] = candidate;
        return candidate;
      }
    }
    throw new Error('Persian calendar year could not be resolved.');
  }

  function jalaliMonthStart(year, month) {
    var start = jalaliYearStart(year);
    for (var currentMonth = 1; currentMonth < month; currentMonth += 1) {
      start += (currentMonth <= 6 ? 31 : 30) * dayMs;
    }
    return start;
  }

  function jalaliMonthLength(year, month) {
    var start = jalaliMonthStart(year, month);
    var end = month === 12 ? jalaliYearStart(year + 1) : jalaliMonthStart(year, month + 1);
    return Math.round((end - start) / dayMs);
  }

  function jalaliToISO(year, month, day) {
    return new Date(jalaliMonthStart(year, month) + (day - 1) * dayMs).toISOString().slice(0, 10);
  }

  function formatJalaliDate(value) {
    var parts = jalaliPartsFromISO(value);
    return persianDigits(parts.day) + ' ' + monthNames[parts.month - 1] + ' ' + persianDigits(parts.year);
  }

  function isPreviewDay(dateValue) {
    var weekday = new Date(dateValue + 'T00:00:00Z').getUTCDay();
    return weekday >= 0 && weekday <= 4;
  }

  function monthIndex(year, month) { return year * 12 + month - 1; }

  function populateYears() {
    yearSelect.replaceChildren();
    for (var year = todayJalali.year; year <= todayJalali.year + 1; year += 1) {
      var option = document.createElement('option');
      option.value = String(year);
      option.textContent = persianDigits(year);
      yearSelect.append(option);
    }
    yearSelect.value = String(calendarYear);
  }

  function renderCalendar() {
    monthLabel.textContent = monthNames[calendarMonth - 1];
    monthLabel.setAttribute('aria-label', monthNames[calendarMonth - 1] + ' ' + persianDigits(calendarYear));
    yearSelect.value = String(calendarYear);
    var currentIndex = monthIndex(calendarYear, calendarMonth);
    previousMonth.disabled = currentIndex <= monthIndex(todayJalali.year, todayJalali.month);
    nextMonth.disabled = currentIndex >= monthIndex(todayJalali.year + 1, 12);

    var firstDate = jalaliToISO(calendarYear, calendarMonth, 1);
    var firstWeekday = new Date(firstDate + 'T00:00:00Z').getUTCDay();
    var startOffset = (firstWeekday + 1) % 7;
    var totalDays = jalaliMonthLength(calendarYear, calendarMonth);
    var fragment = document.createDocumentFragment();

    for (var blank = 0; blank < startOffset; blank += 1) {
      var emptyCell = document.createElement('span');
      emptyCell.className = 'appointment-calendar__empty';
      emptyCell.setAttribute('aria-hidden', 'true');
      fragment.append(emptyCell);
    }

    for (var day = 1; day <= totalDays; day += 1) {
      var isoDate = jalaliToISO(calendarYear, calendarMonth, day);
      var isSelectable = isoDate >= today && isoDate <= maxDate && isPreviewDay(isoDate);
      var dayButton = document.createElement('button');
      dayButton.type = 'button';
      dayButton.className = 'appointment-calendar__day';
      dayButton.textContent = persianDigits(day);
      dayButton.setAttribute('aria-label', formatJalaliDate(isoDate) + (isSelectable ? '، قابل انتخاب در پیش‌نمایش' : '، غیرقابل انتخاب در پیش‌نمایش'));
      dayButton.setAttribute('aria-pressed', isoDate === selectedDate ? 'true' : 'false');
      dayButton.disabled = !isSelectable;
      dayButton.dataset.date = isoDate;
      dayButton.addEventListener('click', function (event) {
        selectedDate = event.currentTarget.dataset.date;
        selectedDateLabel.textContent = 'تاریخ انتخاب‌شده برای پیش‌نمایش: ' + formatJalaliDate(selectedDate);
        renderCalendar();
      });
      fragment.append(dayButton);
    }
    calendar.replaceChildren(fragment);
  }

  function renderPreviewTimes() {
    var fragment = document.createDocumentFragment();
    for (var minutes = 12 * 60; minutes < 19 * 60; minutes += 15) {
      var hour = Math.floor(minutes / 60);
      var minute = minutes % 60;
      var slot = document.createElement('div');
      var time = document.createElement('span');
      var previewLabel = document.createElement('span');
      slot.className = 'appointment-time-slot';
      slot.setAttribute('role', 'listitem');
      time.className = 'appointment-time-slot__time';
      time.dir = 'ltr';
      time.textContent = persianDigits(String(hour).padStart(2, '0') + ':' + String(minute).padStart(2, '0'));
      previewLabel.className = 'appointment-time-slot__preview';
      previewLabel.textContent = 'پیش‌نمایش · غیرقابل رزرو';
      slot.append(time, previewLabel);
      fragment.append(slot);
    }
    timeOptions.replaceChildren(fragment);
  }

  previousMonth.addEventListener('click', function () {
    calendarMonth -= 1;
    if (calendarMonth < 1) { calendarMonth = 12; calendarYear -= 1; }
    renderCalendar();
  });

  nextMonth.addEventListener('click', function () {
    calendarMonth += 1;
    if (calendarMonth > 12) { calendarMonth = 1; calendarYear += 1; }
    renderCalendar();
  });

  yearSelect.addEventListener('change', function () {
    calendarYear = Number(yearSelect.value);
    renderCalendar();
  });

  populateYears();
  renderCalendar();
  renderPreviewTimes();
})();
