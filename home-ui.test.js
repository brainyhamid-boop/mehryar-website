const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');

const HOME_SCRIPT = fs.readFileSync(path.join(__dirname, 'home.js'), 'utf8');
const LUXE_SCRIPT = fs.readFileSync(path.join(__dirname, 'luxe.js'), 'utf8');

class FakeElement {
  constructor(attributes = {}) {
    this.attributes = attributes;
    this.children = [];
    this.hidden = false;
    this.textContent = '';
  }

  getAttribute(name) { return this.attributes[name] || null; }
  setAttribute(name, value) { this.attributes[name] = String(value); }
  append(...nodes) { this.children.push(...nodes); }
  replaceChildren(...nodes) { this.children = nodes; }
}

function renderAnnouncementStrip(announcements) {
  const strip = new FakeElement();
  strip.hidden = true;
  const featured = new FakeElement();
  const list = new FakeElement({ 'data-limit': '1' });
  const empty = new FakeElement();
  const elements = {
    '[data-announcement-strip]': strip,
    '[data-announcement-featured]': featured,
    '[data-announcement-list]': list,
    '[data-announcement-empty]': empty
  };
  const document = {
    readyState: 'complete',
    body: { getAttribute: () => '' },
    querySelector: (selector) => elements[selector] || null,
    querySelectorAll: () => [],
    getElementById: () => null,
    createElement: () => new FakeElement()
  };
  const window = {
    MEHRYAR_ANNOUNCEMENTS: announcements,
    location: { href: 'https://mehryar.example/', origin: 'https://mehryar.example' }
  };

  vm.runInNewContext(HOME_SCRIPT, { document, window }, { filename: 'home.js' });
  return { strip, featured, list, empty };
}

test('keeps the homepage announcement strip hidden when there are no publishable notices', () => {
  const { strip, list, empty } = renderAnnouncementStrip([
    { title: 'Draft notice', summary: 'Not public', publishedAt: '2000-01-01', status: 'draft' },
    { title: 'Future notice', summary: 'Not public yet', publishedAt: '9999-12-31', status: 'published' },
    { title: 'Incomplete notice', publishedAt: '2000-01-01', status: 'published' }
  ]);

  assert.equal(strip.hidden, true);
  assert.equal(list.children.length, 0);
  assert.equal(empty.hidden, false);
});

test('shows the homepage announcement strip for a complete published notice', () => {
  const { strip, featured, list, empty } = renderAnnouncementStrip([
    { slug: 'approved-notice', title: 'Published notice', summary: 'Approved summary', publishedAt: '2000-01-01', status: 'published' }
  ]);

  assert.equal(strip.hidden, false);
  assert.equal(featured.children[0].textContent, 'Published notice');
  assert.equal(list.children.length, 1);
  assert.equal(empty.hidden, true);
});

test('uses the same safe-area clearance for the mobile dock, page content, toast, and assistant', () => {
  const luxeCss = fs.readFileSync(path.join(__dirname, 'luxe.css'), 'utf8');
  const homeCss = fs.readFileSync(path.join(__dirname, 'home.css'), 'utf8');

  assert.match(luxeCss, /--mobile-dock-clearance:\s*calc\([^;]*env\(safe-area-inset-bottom, 0px\)/);
  assert.match(luxeCss, /body\.has-mobile-dock\s*\{\s*padding-bottom:\s*var\(--mobile-dock-clearance\)/);
  assert.match(luxeCss, /\.lx-toast\s*\{\s*bottom:\s*var\(--mobile-dock-clearance\)/);
  assert.match(homeCss, /\.home-page \.home-assistant\s*\{\s*bottom:\s*var\(--mobile-dock-clearance\)/);
});

function mobileNavigation() {
  class MenuElement extends EventTarget {
    constructor() {
      super();
      this.style = {};
      this.attributes = new Map();
      this.classList = { add() {}, toggle() {} };
      this.tabIndex = 0;
      this.visible = true;
      this.inert = false;
    }

    getAttribute(name) { return this.attributes.get(name) ?? null; }
    setAttribute(name, value) { this.attributes.set(name, value); }
    getClientRects() { return this.visible ? [{}] : []; }
    focus() { document.activeElement = this; }
  }

  const [body, chrome, header, panel, main, inactive, sheet, trigger, first, last, desktopLink] =
    Array.from({ length: 11 }, () => new MenuElement());
  body.children = [chrome, main, inactive];
  chrome.parentElement = body;
  chrome.children = [header, panel];
  panel.parentElement = chrome;
  inactive.inert = true;
  panel.setAttribute('data-open', 'false');
  trigger.setAttribute('aria-expanded', 'false');
  panel.querySelector = () => sheet;
  sheet.querySelectorAll = () => [first, last];

  const document = Object.assign(new EventTarget(), {
    readyState: 'complete',
    body,
    documentElement: new MenuElement(),
    getElementById: (id) => id === 'lx-panel' ? panel : null,
    querySelector: (selector) => ({
      '[data-panel-open]': trigger,
      'link[data-home-font], link[href*="fonts.googleapis.com/css2"]': true,
      '[data-open="true"], .home-search:not([hidden])': panel.getAttribute('data-open') === 'true' ? panel : null,
      '.lx-nav__links a[href]': desktopLink
    })[selector] || null,
    querySelectorAll: () => []
  });
  const window = new EventTarget();
  vm.runInNewContext(LUXE_SCRIPT, { document, window, location: { pathname: '/' }, Element: MenuElement });

  function key(key, shiftKey = false) {
    const event = Object.assign(new Event('keydown', { cancelable: true }), { key, shiftKey });
    document.dispatchEvent(event);
    return event.defaultPrevented;
  }
  return { document, window, header, panel, main, inactive, trigger, first, last, desktopLink, key };
}

test('mobile menu contains keyboard focus and restores the trigger on Escape', () => {
  const { document, header, panel, main, inactive, trigger, first, last, key } = mobileNavigation();
  trigger.focus();
  trigger.dispatchEvent(new Event('click'));
  assert.equal(panel.getAttribute('data-open'), 'true');
  assert.equal(trigger.getAttribute('aria-expanded'), 'true');
  assert.equal(document.activeElement, first);
  assert.equal(header.inert, true);
  assert.equal(main.inert, true);

  assert.equal(key('Tab'), false);
  assert.equal(key('Tab', true), true);
  assert.equal(document.activeElement, last);
  assert.equal(key('Tab'), true);
  assert.equal(document.activeElement, first);

  assert.equal(key('Escape'), true);
  assert.equal(panel.getAttribute('data-open'), 'false');
  assert.equal(trigger.getAttribute('aria-expanded'), 'false');
  assert.equal(document.activeElement, trigger);
  assert.equal(header.inert, false);
  assert.equal(main.inert, false);
  assert.equal(inactive.inert, true);
});

test('an open mobile menu releases the desktop navigation when its trigger becomes hidden', () => {
  const { document, window, trigger, desktopLink, main } = mobileNavigation();
  trigger.dispatchEvent(new Event('click'));
  trigger.visible = false;
  window.dispatchEvent(new Event('resize'));
  assert.equal(trigger.getAttribute('aria-expanded'), 'false');
  assert.equal(document.activeElement, desktopLink);
  assert.equal(main.inert, false);
});
