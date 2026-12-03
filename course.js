const courses = {
  lifestyle: { title: 'مقدمات سبک زندگی سالم', image: 'figma-Course-artwork-17.png', description: 'موضوع پیشنهادی برای آکادمی؛ محتوا و جزئیات پس از تأیید نهایی منتشر می‌شوند.' },
  seasonal: { title: 'تدابیر فصلی در طب ایرانی', image: 'figma-Course-artwork-18.png', description: 'موضوع پیشنهادی برای آکادمی؛ محتوا و جزئیات پس از تأیید نهایی منتشر می‌شوند.' },
  temperament: { title: 'شناخت مزاج، بدون خودتشخیصی', image: 'figma-Course-artwork-19.png', description: 'موضوع پیشنهادی برای آکادمی؛ محتوا و جزئیات پس از تأیید نهایی منتشر می‌شوند.' },
  visit: { title: 'مسیر مراجعه آگاهانه', image: 'figma-Course-artwork-20.png', description: 'موضوع پیشنهادی برای آکادمی؛ محتوا و جزئیات پس از تأیید نهایی منتشر می‌شوند.' }
};

const key = new URLSearchParams(window.location.search).get('course');
const course = courses[key] || courses.lifestyle;
document.title = `${course.title} | آکادمی مهریار`;
document.getElementById('course-artwork').src = `public/figma-assets/${course.image}`;
document.getElementById('course-artwork').alt = `تصویر پیشنهادی برای ${course.title}`;
document.getElementById('course-meta').textContent = 'موضوع پیشنهادی آکادمی';
document.getElementById('course-title').textContent = course.title;
document.getElementById('course-description').textContent = course.description;
document.getElementById('course-duration').textContent = 'در حال آماده‌سازی';
document.getElementById('enroll-button').disabled = true;
document.getElementById('enroll-status').textContent = 'ثبت‌نام تا زمان انتشار دوره غیرفعال است.';
