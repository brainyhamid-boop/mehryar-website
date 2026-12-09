const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');

const HOME_SCRIPT = fs.readFileSync(path.join(__dirname, 'home.js'), 'utf8');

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
  assert.equal(empty.hidden, true);
});

test('shows the homepage announcement strip for a complete published notice', () => {
  const { strip, featured, list, empty } = renderAnnouncementStrip([
    { slug: 'approved-notice', title: 'Published notice', summary: 'Approved summary', publishedAt: '2000-01-01', status: 'published' }
  ]);

  assert.equal(strip.hidden, false);
  assert.equal(featured.children[0].textContent, 'Published notice');
  assert.equal(list.children.length, 1);
  assert.equal(empty.hidden, false);
});

test('uses the same safe-area clearance for the mobile dock, page content, toast, and assistant', () => {
  const luxeCss = fs.readFileSync(path.join(__dirname, 'luxe.css'), 'utf8');
  const homeCss = fs.readFileSync(path.join(__dirname, 'home.css'), 'utf8');

  assert.match(luxeCss, /--mobile-dock-clearance:\s*calc\([^;]*env\(safe-area-inset-bottom, 0px\)/);
  assert.match(luxeCss, /body\.has-mobile-dock\s*\{\s*padding-bottom:\s*var\(--mobile-dock-clearance\)/);
  assert.match(luxeCss, /\.lx-toast\s*\{\s*bottom:\s*var\(--mobile-dock-clearance\)/);
  assert.match(homeCss, /\.home-page \.home-assistant\s*\{\s*bottom:\s*var\(--mobile-dock-clearance\)/);
});
