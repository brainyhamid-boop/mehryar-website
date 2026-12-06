(function () {
  'use strict';

  var launcher = document.querySelector('[data-ai-toggle]');
  var panel = document.getElementById('home-assistant-panel');
  var form = document.getElementById('home-assistant-form');
  var input = document.getElementById('home-assistant-input');
  var messagesNode = document.getElementById('home-assistant-messages');
  if (!launcher || !panel || !form || !input || !messagesNode) return;

  var history = [];
  var busy = false;

  function addMessage(role, text) {
    var message = document.createElement('p');
    message.className = 'home-assistant__message home-assistant__message--' + role;
    message.textContent = text;
    messagesNode.append(message);
    messagesNode.scrollTop = messagesNode.scrollHeight;
    return message;
  }

  function openAssistant() {
    panel.hidden = false;
    launcher.setAttribute('aria-expanded', 'true');
    window.requestAnimationFrame(function () { input.focus(); });
  }

  function closeAssistant() {
    if (panel.hidden) return;
    panel.hidden = true;
    launcher.setAttribute('aria-expanded', 'false');
    launcher.focus();
  }

  function sendMessage(value) {
    var text = String(value || '').trim();
    if (!text || busy) return;
    input.value = '';
    addMessage('user', text);
    history.push({ role: 'user', content: text });
    busy = true;
    input.disabled = true;
    form.querySelector('button[type="submit"]').disabled = true;
    var waiting = addMessage('assistant', 'در حال آماده‌کردن پاسخ…');

    fetch('/api/assistant', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages: history.slice(-10) })
    }).then(function (response) {
      return response.json().catch(function () { return {}; }).then(function (payload) {
        if (!response.ok) throw new Error(payload.error || 'پاسخ‌یار موقتاً در دسترس نیست.');
        return payload;
      });
    }).then(function (payload) {
      var reply = String(payload.reply || '').trim();
      if (!reply) throw new Error('پاسخی دریافت نشد؛ لطفاً دوباره تلاش کنید.');
      waiting.textContent = reply;
      history.push({ role: 'assistant', content: reply });
      history = history.slice(-10);
    }).catch(function (error) {
      waiting.textContent = error.message || 'ارتباط برقرار نشد. لطفاً بعداً تلاش کنید یا با پذیرش تماس بگیرید.';
      history.pop();
    }).finally(function () {
      busy = false;
      input.disabled = false;
      form.querySelector('button[type="submit"]').disabled = false;
      input.focus();
    });
  }

  launcher.addEventListener('click', function () {
    if (panel.hidden) openAssistant();
    else closeAssistant();
  });

  panel.querySelector('[data-ai-close]').addEventListener('click', closeAssistant);
  document.addEventListener('click', function (event) {
    var target = event.target instanceof Element ? event.target : null;
    if (!target) return;
    var trigger = target.closest('[data-home-assistant-open]');
    if (!trigger) return;
    event.preventDefault();
    openAssistant();
  });

  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && !panel.hidden) closeAssistant();
  });

  panel.querySelectorAll('[data-ai-prompt]').forEach(function (button) {
    button.addEventListener('click', function () { sendMessage(button.getAttribute('data-ai-prompt')); });
  });

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    sendMessage(input.value);
  });
})();
