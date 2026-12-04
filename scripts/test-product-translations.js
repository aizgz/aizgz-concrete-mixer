import assert from 'node:assert/strict';
import { parseLocalizedTranslations } from '../api/lib/product-translations.js';
import productPageHandler from '../api/product-page.js';
import productSitemapHandler from '../api/product-sitemap.js';

const revision = 'b'.repeat(40);
const slug = 'test-cms-product';
const source = `---
title: Test CMS Product
url_slug: test-cms-product
summary: English product summary.
image: /uploads/test-product.jpg
translations:
  es:
    title: Producto de prueba CMS
    summary: |
      Resumen en español.
      Segunda línea.
    body: |
      ## Descripción del producto
      Texto del producto en español.
  ar:
    title: منتج CMS تجريبي
    summary: ملخص باللغة العربية
    body: |
      ## وصف المنتج
      تفاصيل المنتج بالعربية.
  ru:
    title: Тестовый продукт CMS
    summary: Описание на русском языке
    body: |
      ## Описание продукта
      Текст продукта на русском языке.
---
English product body.
`;

const parsed = parseLocalizedTranslations(source);
assert.equal(parsed.es.summary, 'Resumen en español.\nSegunda línea.');
assert.equal(parsed.es.body, '## Descripción del producto\nTexto del producto en español.');
assert.equal(parsed.ar.title, 'منتج CMS تجريبي');
assert.equal(parsed.ru.title, 'Тестовый продукт CMS');
assert.deepEqual(parseLocalizedTranslations('---\ntitle: Legacy\n---\nBody'), {});

const originalFetch = globalThis.fetch;
let includeResponsiveVariants = true;
globalThis.fetch = async (url) => {
  const value = String(url);
  if (value.includes('/git/trees/main?recursive=1')) {
    return {
      ok: true,
      json: async () => ({
        sha: revision,
        truncated: false,
        tree: [
          { type: 'blob', path: 'content/products/' + slug + '.md' },
          { type: 'blob', path: 'uploads/test-product.jpg' },
          ...(includeResponsiveVariants ? [
            { type: 'blob', path: 'uploads/test-product.jpg.400.webp' },
            { type: 'blob', path: 'uploads/test-product.jpg.800.webp' }
          ] : [])
        ]
      })
    };
  }
  if (value.includes('/content/products/' + slug + '.md?v=' + revision)) {
    return { ok: true, text: async () => source };
  }
  if (value.includes('/content/product-translations.json?v=' + revision)) {
    return { ok: true, json: async () => ({}) };
  }
  throw new Error('Unexpected test request: ' + value);
};

function response() {
  return {
    statusCode: 200,
    headers: {},
    body: '',
    status(code) { this.statusCode = code; return this; },
    setHeader(name, value) { this.headers[name.toLowerCase()] = value; },
    send(value) { this.body = value; return this; }
  };
}

try {
  for (const [language, expectedTitle, expectedBody] of [
    ['es', 'Producto de prueba CMS', 'Texto del producto en español.'],
    ['ar', 'منتج CMS تجريبي', 'تفاصيل المنتج بالعربية.'],
    ['ru', 'Тестовый продукт CMS', 'Текст продукта на русском языке.']
  ]) {
    const res = response();
    await productPageHandler({ method: 'GET', query: { slug, language } }, res);
    assert.equal(res.statusCode, 200, language + ' live product page should load');
    assert.ok(res.body.includes(expectedTitle), language + ' title should come from the CMS product record');
    assert.ok(res.body.includes(expectedBody), language + ' body should come from the CMS product record');
    assert.equal(res.headers['x-content-revision'], revision);
    assert.ok(res.body.includes('test-product.jpg.400.webp') && res.body.includes('test-product.jpg.800.webp'),
      language + ' should use responsive WebP sources when both variants exist');
  }

  includeResponsiveVariants = false;
  const originalOnly = response();
  await productPageHandler({ method: 'GET', query: { slug, language: 'en' } }, originalOnly);
  assert.equal(originalOnly.statusCode, 200);
  assert.ok(originalOnly.body.includes('test-product.jpg?v=' + revision), 'original image should remain available');
  assert.ok(!originalOnly.body.includes('test-product.jpg.400.webp') && !originalOnly.body.includes('test-product.jpg.800.webp'),
    'missing responsive variants must not be requested');

  const sitemap = response();
  await productSitemapHandler({ method: 'GET', query: {} }, sitemap);
  assert.equal(sitemap.statusCode, 200);
  for (const language of ['es', 'ar', 'ru']) {
    assert.ok(sitemap.body.includes('https://www.aizgz.com/' + language + '/products/' + slug + '/'),
      language + ' product URL should be included in the dynamic sitemap');
  }

  console.log('Product translation regression checks passed: CMS frontmatter, ES/AR/RU live detail pages, and sitemap alternates.');
} finally {
  globalThis.fetch = originalFetch;
}
