import assert from 'node:assert/strict';
import { parseLocalizedTranslations } from '../api/lib/product-translations.js';

const source = `---
title: Test Product
translations:
  es:
    title: Producto de prueba
    summary: |
      Resumen en español.
      Segunda línea.
    body: |
      ## Descripción
      Texto del producto.

      - Primera función
      - Segunda función
  ar:
    title: منتج تجريبي
    summary: ملخص باللغة العربية
    body: |
      ## وصف المنتج
      تفاصيل المنتج.
  ru:
    title: Тестовый продукт
    summary: Описание на русском языке
    body: |
      ## Описание
      Текст продукта.
---
English body.
`;

const translations = parseLocalizedTranslations(source);
assert.equal(translations.es.title, 'Producto de prueba');
assert.equal(translations.es.summary, 'Resumen en español.\nSegunda línea.');
assert.equal(translations.es.body, '## Descripción\nTexto del producto.\n\n- Primera función\n- Segunda función');
assert.equal(translations.ar.title, 'منتج تجريبي');
assert.equal(translations.ar.body, '## وصف المنتج\nتفاصيل المنتج.');
assert.equal(translations.ru.title, 'Тестовый продукт');
assert.equal(translations.ru.body, '## Описание\nТекст продукта.');
assert.deepEqual(parseLocalizedTranslations('---\ntitle: Legacy\n---\nBody'), {});

console.log('Product-localized frontmatter checks passed for ES, AR, RU and multiline Markdown.');
