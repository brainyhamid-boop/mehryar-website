const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');
const articles = require('./article-content.js');

const TODAY = '2026-12-08';

function article(overrides = {}) {
  return {
    id: 'test-article-1',
    slug: 'test-article',
    title: 'Test article title',
    summary: 'A neutral summary for a test fixture.',
    body: 'First test paragraph.\n\nSecond test paragraph.',
    image: null,
    imageAlt: '',
    sources: [{ title: 'Reference title', publisher: 'Test publisher', url: 'https://example.org/reference' }],
    publishedAt: '2026-12-01',
    lastReviewedAt: '2026-12-08',
    status: 'published',
    ...overrides
  };
}

class FakeElement {
  constructor(tagName) {
    this.tagName = tagName;
    this.children = [];
    this.textContent = '';
  }

  append(...nodes) { this.children.push(...nodes); }
  replaceChildren(...nodes) { this.children = nodes; }
}

const fakeDocument = { createElement: (tagName) => new FakeElement(tagName) };

test('validates required article fields, dates, status, sources, and image alt text', () => {
  assert.equal(articles.validateArticle(article(), TODAY), true);
  assert.equal(articles.validateArticle(article({ status: 'draft' }), TODAY), true);
  assert.equal(articles.validateArticle(article({ status: 'archived' }), TODAY), true);
  assert.equal(articles.validateArticle(article({ status: 'preview' }), TODAY), false);
  assert.equal(articles.validateArticle(article({ slug: '../unsafe' }), TODAY), false);
  assert.equal(articles.validateArticle(article({ title: '  ' }), TODAY), false);
  assert.equal(articles.validateArticle(article({ publishedAt: '2026-02-30' }), TODAY), false);
  assert.equal(articles.validateArticle(article({ publishedAt: '2026-12-09' }), TODAY), false);
  assert.equal(articles.validateArticle(article({ lastReviewedAt: '2026-11-30' }), TODAY), false);
  assert.equal(articles.validateArticle(article({ lastReviewedAt: '2026-12-09' }), TODAY), false);
  assert.equal(articles.validateArticle(article({ sources: [] }), TODAY), false);
  assert.equal(articles.validateArticle(article({ sources: [{ title: 'Reference', url: 'http://example.org' }] }), TODAY), false);
  assert.equal(articles.validateArticle(article({ image: 'public/photos/cover.webp', imageAlt: '' }), TODAY), false);
  assert.equal(articles.validateArticle(article({ image: '../private/cover.webp', imageAlt: 'Cover' }), TODAY), false);
});

test('publishes only complete published articles and rejects duplicate ids or slugs', () => {
  const eligible = article();
  const result = articles.publishedArticles([
    eligible,
    article({ id: 'draft-1', slug: 'draft-article', status: 'draft' }),
    article({ id: 'archived-1', slug: 'archived-article', status: 'archived' }),
    article({ id: 'future-1', slug: 'future-article', publishedAt: '2026-12-09', lastReviewedAt: '2026-12-09' }),
    article({ id: 'invalid-1', slug: 'invalid-article', lastReviewedAt: '2026-11-30' })
  ], TODAY);
  assert.deepEqual(result.map((item) => item.slug), ['test-article']);
  assert.equal(articles.findPublishedArticle(result, 'test-article', TODAY).id, 'test-article-1');
  assert.equal(articles.findPublishedArticle(result, 'draft-article', TODAY), null);
  assert.equal(articles.findPublishedArticle(result, 'bad slug', TODAY), null);

  const duplicates = articles.publishedArticles([
    eligible,
    article({ id: 'test-article-1', slug: 'another-slug' }),
    article({ id: 'another-id', slug: 'test-article' })
  ], TODAY);
  assert.deepEqual(duplicates, []);
});

test('accepts only valid HTTPS source links', () => {
  assert.equal(articles.safeHttpsUrl('https://example.org/source'), 'https://example.org/source');
  assert.equal(articles.safeHttpsUrl('http://example.org/source'), '');
  assert.equal(articles.safeHttpsUrl('javascript:alert(1)'), '');
  assert.equal(articles.safeHttpsUrl('https://user:pass@example.org/source'), '');
  assert.equal(articles.safeHttpsUrl(' https://example.org/source '), '');
});

test('renders article text and source titles as text, never as HTML', () => {
  const body = new FakeElement('div');
  articles.renderBody(body, '<img src=x onerror=alert(1)>\n\n<strong>not markup</strong>', fakeDocument);
  assert.deepEqual(body.children.map((node) => node.textContent), [
    '<img src=x onerror=alert(1)>',
    '<strong>not markup</strong>'
  ]);
  assert.equal(body.children[0].children.length, 0);

  const sources = new FakeElement('ol');
  const count = articles.renderSources(sources, [
    { title: '<svg onload=alert(1)>', publisher: '<b>publisher</b>', url: 'https://example.org/source' },
    { title: 'Unsafe link', url: 'javascript:alert(1)' }
  ], fakeDocument);
  assert.equal(count, 1);
  assert.equal(sources.children.length, 1);
  assert.equal(sources.children[0].children[0].textContent, '<svg onload=alert(1)>');
  assert.equal(sources.children[0].children[0].href, 'https://example.org/source');
  assert.equal(sources.children[0].children[0].rel, 'noopener noreferrer');
  assert.equal(sources.children[0].children[1].textContent, '<b>publisher</b>');
});

test('public article data remains empty until approved content is supplied', () => {
  const context = { window: {} };
  const sourcePath = path.join(__dirname, 'content-data.js');
  vm.runInNewContext(fs.readFileSync(sourcePath, 'utf8'), context, { filename: sourcePath });
  const knowledge = context.window.MEHRYAR_CONTENT.knowledge;
  assert.equal(knowledge.length, 0);
  assert.equal(articles.publishedArticles(knowledge, TODAY).length, 0);
  assert.ok(knowledge.every((item) => item.status === 'published'));
});
