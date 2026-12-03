function readStored(key) {
  try { return JSON.parse(localStorage.getItem(key) || '{}'); } catch { return {}; }
}

const profile = readStored('mehryar-profile');
if (!profile.authenticated || !profile.fullName) {
  window.location.replace('register.html?next=dashboard.html');
} else {
  document.getElementById('welcome-title').textContent = `${profile.fullName}، خوش آمدید`;
  document.getElementById('profile-name').textContent = profile.fullName;
  document.getElementById('profile-mobile').textContent = profile.mobile;

  const appointment = readStored('mehryar-appointment');
  if (appointment.fullName) {
    document.getElementById('appointment-title').textContent = appointment.clinic;
    document.getElementById('appointment-text').textContent = `${appointment.time} · درخواست ثبت شده برای ${appointment.fullName}`;
  }
}

document.getElementById('sign-out').addEventListener('click', () => {
  localStorage.removeItem('mehryar-profile');
  window.location.href = 'register.html#login';
});
