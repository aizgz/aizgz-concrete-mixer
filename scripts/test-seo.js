import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const SITE_URL = 'https://aizgz.de5.net';
const LANGUAGES = ['en', 'es', 'ar', 'ru'];
const PRODUCT_ROOTS = [
  ['en', path.join(ROOT, 'products')],
  ...LANGUAGES.filter((language) => language !== 'en')
    .map((language) => [language, path.join(ROOT, language, 'products')])
];

function matchAll(text, pattern) {
  return [...text.matchAll(pattern)];
}

async function collectProductPages() {
  const pages = [];
  for (const [language, directory] of PRODUCT_ROOTS) {
    let entries;
    try {
      entries = await readdir(directory, { withFileTypes: true });
    } catch (error) {
      if (error.code === 'ENOENT') continue;
      throw error;
    }
    for (const entry of entries) {
      if (!entry.isDirectory()) continue;
      const file = path.join(directory, entry.name, 'index.html');
      try {
        await readFile(file, 'utf8');
        pages.push({ language, slug: entry.name, file });
      } catch (error) {
        if (error.code !== 'ENOENT') throw error;
      }
    }
  }
  return pages;
}

const homepage = await readFile(path.join(ROOT, 'index.html'), 'utf8');
const generatorSource = await readFile(path.join(ROOT, 'scripts/generate-product-pages.js'), 'utf8');
const productTemplateSource = await readFile(path.join(ROOT, 'templates/product.html'), 'utf8');
assert.match(productTemplateSource, /currentImagePath === imagePath/, 'CMS image refresh must not reload an image that the server already rendered');
assert.ok(productTemplateSource.includes('const preload = new Image();') && productTemplateSource.includes('preload.onload = () => {') && productTemplateSource.includes('image.src = imageUrl;'), 'CMS image refresh must preload a changed image before swapping it into the visible page');
assert.ok(productTemplateSource.includes('preload.onerror = () => {') && productTemplateSource.includes('A failed CMS refresh must not remove a working server-rendered image.'), 'A failed CMS image refresh must preserve the existing image');
assert.ok(generatorSource.includes('function responsiveImageSource(image, sizes)'), 'Product generator must check responsive image variants before emitting srcset');
assert.ok(!productTemplateSource.includes('source.srcset =') && productTemplateSource.includes("targetPicture.querySelector('source[type=\"image/webp\"]')?.remove()"), 'CMS image refresh must swap to a preloaded original without requesting stale responsive variants');
assert.ok(!/粘贴的图像/.test(productTemplateSource), 'Product template must not reject valid Chinese upload filenames');
assert.ok(productTemplateSource.includes('A failed CMS refresh must not remove a working server-rendered image.') && productTemplateSource.includes('if (previousSrc) image.src = previousSrc;'), 'CMS image refresh must preserve the previous image when a replacement fails');
assert.ok(productTemplateSource.includes("const imageUrl = `${imagePath}?v=${revision}`"), 'CMS image refresh must use the deployed upload path');
assert.match(homepage, /<title>[^<]+<\/title>/i, 'Homepage must have a title');
assert.match(homepage, /<meta\s+name="description"\s+content="[^"]+">/i, 'Homepage must have a meta description');
assert.ok(homepage.includes('<link rel="canonical" href="' + SITE_URL + '/">'), 'Homepage canonical must point to the production URL');
assert.ok(!homepage.includes("Ultrasonic Heat-Seal Bagging Machine"), 'Homepage must not contain stale product card title: Ultrasonic Heat-Seal Bagging Machine');
assert.ok(!homepage.includes("Twin-Shaft Paddle Mixer"), 'Homepage must not contain stale product card title: Twin-Shaft Paddle Mixer');
assert.ok(!homepage.includes("Dual-Shaft Gravity-Free Mixer"), 'Homepage must not contain stale product card title: Dual-Shaft Gravity-Free Mixer');
assert.ok(!homepage.includes("Plate-Chain Bucket Elevator"), 'Homepage must not contain stale product card title: Plate-Chain Bucket Elevator');
assert.ok(!homepage.includes("Gypsum Powder Mixer"), 'Homepage must not contain stale product card title: Gypsum Powder Mixer');
assert.ok(!homepage.includes("Dry-Mortar Screw-Belt Mixer"), 'Homepage must not contain stale product card title: Dry-Mortar Screw-Belt Mixer');
assert.ok(!homepage.includes("Dry-Mortar Packaging Machine"), 'Homepage must not contain stale product card title: Dry-Mortar Packaging Machine');
assert.ok(!homepage.includes("Powder Mixer, Screw Conveyor and Feeder"), 'Homepage must not contain stale product card title: Powder Mixer, Screw Conveyor and Feeder');
assert.ok(!homepage.includes("Dry Mortar Mixing Plant"), 'Homepage must not contain stale product card title: Dry Mortar Mixing Plant');
assert.ok(!homepage.includes("Automatic Valve-Bagging Machine"), 'Homepage must not contain stale product card title: Automatic Valve-Bagging Machine');
assert.ok(!homepage.includes("Automatic Screw-Fed Powder Packer"), 'Homepage must not contain stale product card title: Automatic Screw-Fed Powder Packer');
assert.ok(!homepage.includes("Putty and Bentonite Powder Mixer"), 'Homepage must not contain stale product card title: Putty and Bentonite Powder Mixer');
assert.ok(!homepage.includes("/products/ultrasonic-heat-sealing-bagging-machine/"), 'Homepage must not link to stale product URL: /products/ultrasonic-heat-sealing-bagging-machine/');
assert.ok(!homepage.includes("/products/twin-shaft-paddle-mixer/"), 'Homepage must not link to stale product URL: /products/twin-shaft-paddle-mixer/');
assert.ok(!homepage.includes("/products/dual-shaft-gravity-free-mixer/"), 'Homepage must not link to stale product URL: /products/dual-shaft-gravity-free-mixer/');
assert.ok(!homepage.includes("/products/plate-chain-bucket-elevator/"), 'Homepage must not link to stale product URL: /products/plate-chain-bucket-elevator/');
assert.ok(!homepage.includes("/products/gypsum-powder-mixer/"), 'Homepage must not link to stale product URL: /products/gypsum-powder-mixer/');
assert.ok(!homepage.includes("/products/horizontal-screw-belt-mixer/"), 'Homepage must not link to stale product URL: /products/horizontal-screw-belt-mixer/');
assert.ok(!homepage.includes("/products/dry-mortar-packaging-machine/"), 'Homepage must not link to stale product URL: /products/dry-mortar-packaging-machine/');
assert.ok(!homepage.includes("/products/powder-mixer-screw-conveyor-feeder/"), 'Homepage must not link to stale product URL: /products/powder-mixer-screw-conveyor-feeder/');
assert.ok(!homepage.includes("/products/dry-mortar-mixing-plant/"), 'Homepage must not link to stale product URL: /products/dry-mortar-mixing-plant/');
assert.ok(!homepage.includes("/products/automatic-valve-port-bagging-machine/"), 'Homepage must not link to stale product URL: /products/automatic-valve-port-bagging-machine/');
assert.ok(!homepage.includes("/products/automatic-screw-fed-powder-packaging-machine/"), 'Homepage must not link to stale product URL: /products/automatic-screw-fed-powder-packaging-machine/');
assert.ok(!homepage.includes("/products/horizontal-putty-bentonite-powder-mixer/"), 'Homepage must not link to stale product URL: /products/horizontal-putty-bentonite-powder-mixer/');

const pages = await collectProductPages();
assert.ok(pages.length > 0, 'Build must generate product detail pages');
assert.equal(pages.length, 36, 'Build must generate exactly 9 active products in four languages');
const contentDirectories = await readdir(path.join(ROOT, 'content'), { withFileTypes: true });
assert.ok(!contentDirectories.some((entry) => ['product-archive', 'product-review'].includes(entry.name)), 'Obsolete archive and review directories must not remain');
const productTranslations = JSON.parse(await readFile(path.join(ROOT, 'content', 'product-translations.json'), 'utf8'));
assert.equal(Object.keys(productTranslations).length, 9, 'All nine current products must have translation records');


const homepageRoutes = { en: '/', es: '/es/', ar: '/ar/', ru: '/ru/' };
const expectedUrls = new Set(Object.values(homepageRoutes).map((route) => SITE_URL + route));
for (const [language, route] of Object.entries(homepageRoutes)) {
  const file = path.join(ROOT, route === '/' ? 'index.html' : route.slice(1) + 'index.html');
  const html = await readFile(file, 'utf8');
  const canonical = html.match(/<link\s+rel="canonical"\s+href="([^"]+)"/i)?.[1] || '';
  assert.equal(canonical, SITE_URL + route, file + ': homepage canonical must match its language route');
  assert.match(html, new RegExp('<html lang="' + language + '"' + (language === 'ar' ? ' dir="rtl"' : '')), file + ': homepage language and direction must be correct');
  if (language !== 'en') {
  const title = html.match(/<title>([^<]+)<\/title>/i)?.[1] || '';
    const description = html.match(/<meta\s+name="description"\s+content="([^"]+)"/i)?.[1] || '';
    const ogTitle = html.match(/<meta\s+property="og:title"\s+content="([^"]+)"/i)?.[1] || '';
    const ogDescription = html.match(/<meta\s+property="og:description"\s+content="([^"]+)"/i)?.[1] || '';
    const twitterTitle = html.match(/<meta\s+name="twitter:title"\s+content="([^"]+)"/i)?.[1] || '';
    const twitterDescription = html.match(/<meta\s+name="twitter:description"\s+content="([^"]+)"/i)?.[1] || '';
    assert.ok(title.trim(), file + ': localized homepage title is required');
    assert.ok(description.trim() && description.length <= 160, file + ': localized homepage description must be concise');
    assert.equal(ogTitle, title, file + ': Open Graph title must match the localized title');
    assert.equal(ogDescription, description, file + ': Open Graph description must match the localized description');
    assert.equal(twitterTitle, title, file + ': Twitter title must match the localized title');
    assert.equal(twitterDescription, description, file + ': Twitter description must match the localized description');
    const focusTerms = {
      es: /maquinaria industrial|abastecimiento|suministro|equipos a medida/i,
      ar: /المعدات الصناعية|توريد|حسب الطلب/,
      ru: /промышленного оборудования|поставка|закупать|на заказ/i
    };
    assert.match(title + ' ' + description, focusTerms[language], file + ': localized SEO metadata must reflect the current dry-mortar and powder-equipment focus');
    assert.notEqual(title, 'Industrial Machinery Sourcing & Custom Solutions | AIZGZ Machinery', file + ': localized homepage title must not remain in English');
    const heroTitle = html.match(/<h1 id="hero-title"[^>]*>([\s\S]*?)<\/h1>/i)?.[1]?.trim() || '';
    const heroSubtitle = html.match(/<p id="hero-subtitle"[^>]*>([\s\S]*?)<\/p>/i)?.[1]?.trim() || '';
    assert.ok(heroTitle && heroSubtitle, file + ': localized static hero title and subtitle are required');
    assert.ok(!/fabricamos|نصنع|تقوم AIZGZ Machinery بتصنيع|мы производим/i.test(heroSubtitle), file + ': localized hero must not describe AIZGZ as the equipment manufacturer');

  }
  const alternates = matchAll(html, /<link\s+rel="alternate"\s+hreflang="([^"]+)"\s+href="([^"]+)"\s*>/gi)
    .map((match) => ({ language: match[1], url: match[2] }));
  assert.deepEqual(new Set(alternates.map((item) => item.language)), new Set(['en', 'es', 'ar', 'ru', 'x-default']), file + ': homepage hreflang set must be complete');
  assert.ok(alternates.some((item) => item.language === language && item.url === canonical), file + ': homepage self hreflang is required');
}
assert.match(homepage, /navigator\.languages/, 'First-visit language must use browser preferred languages');
assert.ok(!homepage.includes('countryLanguageChoice'), 'Country-based language override must not replace browser language');
const homepageUiTranslations = {
  en: { title: 'Industrial Machinery Sourcing & Custom Solutions', dry: 'Dry Mortar Production Systems', packaging: 'Packaging Equipment', mixing: 'Mixing & Blending Equipment' },
  es: { title: 'Suministro de maquinaria industrial y soluciones a medida', dry: 'Sistemas de producción de mortero seco', packaging: 'Equipos de envasado', mixing: 'Equipos de mezcla y homogeneización' },
  ar: { title: 'توريد المعدات الصناعية والحلول المخصصة', dry: 'أنظمة إنتاج الملاط الجاف', packaging: 'معدات التعبئة', mixing: 'معدات الخلط والمزج' },
  ru: { title: 'Поставка промышленного оборудования и индивидуальные решения', dry: 'Линии производства сухих смесей', packaging: 'Фасовочное оборудование', mixing: 'Оборудование для смешивания' }
};
for (const [language, labels] of Object.entries(homepageUiTranslations)) {
  const route = homepageRoutes[language];
  const file = path.join(ROOT, route === '/' ? 'index.html' : route.slice(1) + 'index.html');
  const html = await readFile(file, 'utf8');
  assert.ok(html.includes('"hero_title":"' + labels.title + '"'), file + ': hero title translation must match the current equipment focus');
  const expectedLocalizedHero = {
    en: 'Industrial Machinery Sourcing &amp; Custom Solutions',
    es: 'Suministro de maquinaria industrial y soluciones a medida',
    ar: 'توريد المعدات الصناعية والحلول المخصصة',
    ru: 'Поставка промышленного оборудования и индивидуальные решения'
  }[language];
  if (language !== 'en') assert.ok(html.includes('<h1 id="hero-title"') && html.includes('>' + expectedLocalizedHero + '</h1>'), file + ': static hero heading must be localized');

  for (const [key, value] of [['filter_dry_systems', labels.dry], ['filter_packaging', labels.packaging], ['filter_mixing', labels.mixing]]) {
    assert.ok(html.includes('"' + key + '":"' + value + '"'), file + ': localized category filter ' + key + ' is required');
  }
  assert.match(html, /id="product-filters" class="mb-8 flex flex-wrap gap-3"/, file + ': category filters must wrap on narrow screens');
}
const homepageSupplyLabels = {
  en: ['Supply Status', 'Available for Supply'],
  es: ['Disponibilidad', 'Disponible para suministro'],
  ar: ['حالة التوريد', 'متاح للتوريد'],
  ru: ['Статус поставки', 'Доступно для поставки']
};
const expectedSupplyStatusTranslations = [
  ['Sourcing on Request', 'Suministro bajo solicitud', 'التوريد حسب الطلب', 'Поставка по запросу'],
  ['Temporarily Unavailable', 'No disponible temporalmente', 'غير متاح مؤقتًا', 'Временно недоступно']
];
for (const translation of expectedSupplyStatusTranslations) {
  for (const value of translation) {
    assert.ok(homepage.includes(value), 'Dynamic homepage must include the correct localized supply status: ' + value);
  }
}
const productGenerator = await readFile(path.join(ROOT, 'scripts', 'generate-product-pages.js'), 'utf8');
for (const translation of expectedSupplyStatusTranslations) {
  for (const value of translation) {
    assert.ok(productGenerator.includes(value), 'Static product cards must include the correct localized supply status: ' + value);
  }
}
const detailSupplyStatusMap = [
  ['Available for Supply', 'Disponible para suministro', 'متاح للتوريد', 'Доступно для поставки'],
  ...expectedSupplyStatusTranslations
];
for (const translation of detailSupplyStatusMap) {
  for (const value of translation.slice(1)) {
    assert.ok(productGenerator.includes(value), 'Product detail pages must include the correct localized supply status: ' + value);
  }
}
assert.match(productGenerator, /supplyStatusValues\[String\(value\)\.trim\(\)\]\?\.\[language\]/, 'Product detail supply status must be translated from its actual stored value');

for (const [language, route] of Object.entries(homepageRoutes)) {
  const file = path.join(ROOT, route === '/' ? 'index.html' : route.slice(1) + 'index.html');
  const html = await readFile(file, 'utf8');
  assert.match(html, /id="product-title-translations" type="application\/json"/, file + ': product title translations must be embedded for dynamic catalog rendering');
  for (const [slug, languageEntries] of Object.entries(productTranslations)) {
    const translatedTitle = language === 'en'
      ? (html.match(new RegExp('<h3 class="text-xl font-bold text-slate-800">([^<]+)<\\/h3>'))?.[1] || '')
      : languageEntries[language]?.title;
    if (language !== 'en') assert.ok(translatedTitle && html.includes(translatedTitle), file + ': translated product title must appear in static homepage cards for ' + slug);
    const productPath = language === 'en' ? '/products/' + slug + '/' : '/' + language + '/products/' + slug + '/';
    assert.ok(html.includes('href="' + productPath + '"'), file + ': product card must link to the matching ' + language + ' detail page for ' + slug);
  }
  assert.ok(html.includes(homepageSupplyLabels[language][0]), file + ': homepage supply status label must be localized');
  assert.ok(html.includes(homepageSupplyLabels[language][1]), file + ': homepage supply status value must be localized');
}
assert.match(homepage, /parsed\.meta\.specifications\s*&&\s*typeof parsed\.meta\.specifications === 'object'[\s\S]*?\? parsed\.meta\.specifications/, 'Dynamic homepage catalog must flatten nested CMS specifications');
assert.match(homepage, /productTitleTranslations\[slug\]\?\.\[language\]/, 'Dynamic homepage catalog must use the shared product translation records');
assert.match(homepage, /meta\.supply_status/, 'Dynamic homepage cards must render the supplied supply status');
assert.match(homepage, /font-size:clamp\(1\.875rem,4vw,3\.75rem\)/, 'Hero heading must scale progressively across viewport sizes');
assert.match(homepage, /industrial machinery sourcing|sourcing and solutions provider|maquinaria industrial|توريد المعدات الصناعية|поставка промышленного оборудования/i, 'Homepage must identify AIZGZ as an industrial machinery sourcing and solutions provider');
const customMachineryPages = [];
for (const language of LANGUAGES) {
  const route = language === 'en' ? '/custom-machinery-solutions/' : '/' + language + '/custom-machinery-solutions/';
  const file = path.join(ROOT, route.replace(/^\//, ''), 'index.html');
  const html = await readFile(file, 'utf8');
  const canonical = html.match(/<link\s+rel="canonical"\s+href="([^"]+)"/i)?.[1] || '';
  const title = html.match(/<title>([^<]+)<\/title>/i)?.[1] || '';
  const description = html.match(/<meta\s+name="description"\s+content="([^"]+)"/i)?.[1] || '';
  assert.ok(title.trim(), file + ': title is required');
  assert.ok(description.trim(), file + ': meta description is required');
  assert.ok(description.length <= 160, file + ': homepage meta description should be concise (160 characters or fewer)');
  assert.equal(canonical, SITE_URL + route, file + ': canonical must match its language route');
  assert.match(html, new RegExp('<html lang="' + language + '" dir="' + (language === 'ar' ? 'rtl' : 'ltr') + '">'), file + ': language and text direction must be correct');
  const localizedHome = language === 'en' ? '/' : '/' + language + '/';
  const homeLabel = { en: 'Home', es: 'Inicio', ar: 'الرئيسية', ru: 'Главная' }[language];
  assert.ok(html.includes('<a class="brand" href="' + localizedHome + '">'), file + ': brand link must return to the current language homepage');
  assert.ok(html.includes('<a href="' + localizedHome + '">' + homeLabel + '</a>'), file + ': header home link must use the current language');
  assert.ok(html.includes('<a href="' + localizedHome + '#products">'), file + ': product navigation must use the current language homepage');
  assert.ok(html.includes('<footer><a href="' + localizedHome + '">AIZGZ Machinery</a></footer>'), file + ': footer home link must use the current language homepage');
  if (language !== 'en') {
    assert.ok(!html.includes('<a href="/#products">'), file + ': localized pages must not send product navigation to the English homepage');
  }
  assert.match(html, /Machinery|Maquinaria|المعدات|оборудования/i, file + ': localized page content is required');
  assert.match(html, /supplier network|red de proveedores|شبكة الموردين|сеть поставщиков/i, file + ': custom page must describe the supplier-network sourcing model');
  const manufacturerClaims = {
    en: /AIZGZ\s+(?:manufactures|produces)|manufactured by AIZGZ|our manufacturing/i,
    es: /AIZGZ\s+(?:fabrica|produce)|fabricada por AIZGZ|nuestra gama de fabricación/i,
    ar: /تصنع AIZGZ|تقوم AIZGZ بتصنيع|التي تصنعها AIZGZ/i,
    ru: /AIZGZ производит|производства AIZGZ|нашего производства/i
  };
  assert.ok(!manufacturerClaims[language].test(html), file + ': AIZGZ must not be presented as the equipment manufacturer');
  assert.match(html, /drawings|planos|الرسومات|чертеж/i, file + ': custom page must include the drawing/design stage');
  assert.match(html, /<section id="inquiry"/, file + ': an on-page inquiry section is required');
  assert.match(html, /<form id="custom-inquiry-form"/, file + ': an on-page inquiry form is required');
  assert.match(html, /const formspreeIdPromise = fetch\('\/api\/content\/\?collection=settings'/, file + ': inquiry settings must be loaded as a promise');
  assert.match(html, /const formspreeId = await formspreeIdPromise/, file + ': submission must wait for inquiry settings before checking configuration');
  assert.match(html, /button\.disabled = true;[\s\S]*?const formspreeId = await formspreeIdPromise/, file + ': submit control must be locked while settings load');
  for (const field of ['name', 'email', 'product_model', 'phone', 'message']) {
    assert.match(html, new RegExp('<(?:input|textarea)[^>]+name="' + field + '"'), file + ': inquiry field ' + field + ' is required');
  }
  assert.equal((html.match(/<a class="button" href="#inquiry">/g) || []).length, 3, file + ': all three inquiry calls to action must target the on-page form');
  assert.ok(!html.includes('href="/#contact"'), file + ': inquiry calls to action must not send visitors back to the homepage');
  assert.equal((html.match(/class="contact-method(?: whatsapp| wechat)?"/g) || []).length, 2, file + ': WhatsApp and WeChat contact methods are required');
  assert.ok(html.includes('https://wa.me/8615037113544'), file + ': WhatsApp link must use the supplied contact number');
  assert.ok(html.includes('+86 150 3711 3544'), file + ': WhatsApp and WeChat number must be displayed');
  assert.match(html, /\.cards\{display:grid;grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/, file + ': customization cards must use a two-column desktop grid');
  assert.match(html, /\.info-card:last-child\{grid-column:1\/-1\}/, file + ': the fifth customization card must span the full row');
  assert.equal((html.match(/class="option-icon"/g) || []).length, 5, file + ': all five customization cards must have an icon');
  const alternates = matchAll(html, /<link\s+rel="alternate"\s+hreflang="([^"]+)"\s+href="([^"]+)"\s*>/gi)
    .map((match) => ({ language: match[1], url: match[2] }));
  assert.equal(new Set(alternates.map((item) => item.language)).size, alternates.length, file + ': hreflang values must be unique');
  assert.ok(alternates.some((item) => item.language === language && item.url === canonical), file + ': self hreflang is required');
  assert.ok(alternates.some((item) => item.language === 'x-default' && item.url === SITE_URL + '/custom-machinery-solutions/'), file + ': x-default alternate is required');
  expectedUrls.add(canonical);
  customMachineryPages.push({ language, canonical, alternates });
}
const expectedStructuredSpecs = {
  '100000-tpy-pre-mixed-mortar-production-line': ['100,000 tons/year'],
  '300000-tpy-pre-mixed-mortar-production-line': ['300,000 tons/year', '6 m³', '6–8 tons/batch'],
  'automatic-weighing-valve-bagging-machine': ['Approximately 8 tons/hour', 'AC 380 V', '0.4–0.6 MPa'],
  'compact-standalone-dry-mortar-production-line': ['10–20 tons/day', '1 ton/batch'],
  'horizontal-ploughshare-mixer': ['LDH-0.1 to LDH-4', '40–2,400 kg/batch'],
  'horizontal-ribbon-mixer': ['HJJ300–HJJ5000', '300–5,000 kg/batch'],
  'twin-shaft-gravity-free-mixing-production-line': ['3–5 tons/hour', '18.5 kW main drive']
};
const expectedProductImages = {
  '100000-tpy-pre-mixed-mortar-production-line': { src: '/uploads/粘贴的图像.png', alt: '100,000 T/Y Pre-mixed Mortar Production Line' },
  'horizontal-ploughshare-mixer': { src: '/uploads/粘贴的图像-2-.png', alt: 'Ploughshare Mixer' },
  'pneumatic-valve-bagging-machine': { src: '/uploads/粘贴的图像-3-.png', alt: 'Ultrasonic Valve Bagging Machine' }
};
const productGroups = new Map();
for (const page of pages) {
  const html = await readFile(page.file, 'utf8');
  const responsiveSources = matchAll(html, /<source[^>]+srcset="([^"]+)"/gi);
  for (const source of responsiveSources) {
    for (const candidate of source[1].split(',').map((item) => item.trim().split(/\s+/)[0])) {
      const assetPath = path.join(ROOT, candidate.replace(/^\//, ''));
      assert.ok(existsSync(assetPath), page.file + ': responsive image source must reference an existing asset: ' + candidate);
    }
  }

  if (productTranslations[page.slug] && page.language !== 'en') {
    const translated = productTranslations[page.slug][page.language];
    assert.ok(translated && html.includes(translated.title), page.file + ': localized product title must be rendered');
    assert.ok(html.includes(translated.summary), page.file + ': localized product summary must be rendered');
    assert.ok(html.includes(translated.body.split('\n').find((line) => line && !line.startsWith('#'))), page.file + ': localized product body must be rendered');
    assert.match(html, new RegExp('<html lang="' + page.language + '"' + (page.language === 'ar' ? ' dir="rtl"' : '')), page.file + ': product language and direction must be correct');
    assert.ok(html.includes('aria-current="page"'), page.file + ': current language must be marked in the language switcher');
    assert.ok(!html.includes('<dt>Capacity / Throughput</dt>'), page.file + ': specification labels must be localized');
  }
  if (expectedStructuredSpecs[page.slug] && page.language === 'en') {
    for (const value of expectedStructuredSpecs[page.slug]) {
      assert.ok(html.includes(value), page.file + ': structured key specification "' + value + '" must be rendered from product data');
    }
  }
  if (page.language === 'en' && expectedProductImages[page.slug]) {
    const expectedImage = expectedProductImages[page.slug];
    assert.ok(html.includes('src="' + expectedImage.src + '"'), page.file + ': uploaded image filename must be accepted as a local asset path');
    assert.ok(html.includes('alt="' + expectedImage.alt + '"'), page.file + ': image alternative text must use the product title, not the local filename');
    assert.ok(html.includes('data-original-src="' + expectedImage.src + '"'), page.file + ': original upload must be retained as an explicit image fallback');
    assert.ok(html.includes("this.dataset.originalFallback!=='1'"), page.file + ': first image error must retry the original upload');
    assert.ok(html.includes("this.closest('picture')?.remove()"), page.file + ': image container must be removed only after fallback failure');
  }
  if (page.slug === 'pneumatic-valve-bagging-machine' && page.language === 'en') {
    assert.ok(html.includes('Ultrasonic Valve Bagging Machine'), page.file + ': ultrasonic product title must be rendered');
    assert.ok(!html.includes('0.4–0.8 MPa') && !html.includes('0.7 m³/min'), page.file + ': pneumatic air specifications must not be shown for the ultrasonic product');
    assert.ok(html.includes('require confirmation'), page.file + ': unverified ultrasonic specifications must be clearly marked as pending');
  }
  const title = html.match(/<title>([^<]+)<\/title>/i)?.[1] || '';
  const description = html.match(/<meta\s+name="description"\s+content="([^"]+)"/i)?.[1] || '';
  const canonical = html.match(/<link\s+rel="canonical"\s+href="([^"]+)"/i)?.[1] || '';
  assert.ok(title.trim(), page.file + ': title is required');
  assert.ok(description.trim(), page.file + ': meta description is required');
  const expectedCanonical = SITE_URL + (page.language === 'en' ? '' : '/' + page.language) + '/products/' + page.slug + '/';
  assert.equal(canonical, expectedCanonical, page.file + ': canonical must match its language route');
  assert.match(html, /<script\s+type="application\/ld\+json">[\s\S]*?"@type":"BreadcrumbList"[\s\S]*?<\/script>/i, page.file + ': BreadcrumbList structured data is required');
  const schemaText = html.match(/<script\s+type="application\/ld\+json">([\s\S]*?)<\/script>/i)?.[1] || '';
  const schema = JSON.parse(schemaText);
  assert.ok(!schema['@graph']?.some((item) => item['@type'] === 'Product'), page.file + ': inquiry-only products must not claim Google Product rich-result eligibility');
  const breadcrumb = schema['@graph']?.find((item) => item['@type'] === 'BreadcrumbList');
  const localizedHome = SITE_URL + (page.language === 'en' ? '/' : '/' + page.language + '/');
  assert.ok(breadcrumb, page.file + ': BreadcrumbList structured data is required');
  assert.equal(breadcrumb.itemListElement?.[0]?.item, localizedHome, page.file + ': breadcrumb home must use the current language');
  assert.equal(breadcrumb.itemListElement?.[1]?.item, localizedHome + '#products', page.file + ': breadcrumb product catalogue must use the current language');
  assert.ok(html.includes('<a class="brand" href="' + localizedHome + '">'), page.file + ': brand link must remain in the current language');
  assert.ok(html.includes('id="product-whatsapp-link"'), page.file + ': product detail must include a WhatsApp contact action');
  assert.ok(html.includes('id="product-whatsapp-link"') && html.includes('fixed bottom-6 right-6 z-40'), page.file + ': WhatsApp action must use the homepage fixed floating position');
  assert.ok(html.includes('#product-whatsapp-link{position:fixed!important;right:1.5rem;bottom:1.5rem;') && html.includes('z-index:40'), page.file + ': WhatsApp action must be fixed to the viewport corner even without Tailwind CSS');
  assert.ok(html.includes('id="product-whatsapp-label"'), page.file + ': floating WhatsApp action must retain its visible label');
  assert.ok(html.includes('#product-whatsapp-link{right:auto;left:1.5rem}'), page.file + ': floating WhatsApp action must move to the left in RTL layouts');
  assert.ok(html.includes("https://wa.me/' + number"), page.file + ': product WhatsApp action must use the configured international WhatsApp URL');
  assert.ok(html.includes("settings.whatsapp_number"), page.file + ': product WhatsApp action must read the number from CMS settings');
  assert.ok(html.includes("inquiryText.whatsapp"), page.file + ': product WhatsApp action must use the current language translation');


  const alternates = matchAll(html, /<link\s+rel="alternate"\s+hreflang="([^"]+)"\s+href="([^"]+)"\s*>/gi)
    .map((match) => ({ language: match[1], url: match[2] }));
  assert.ok(alternates.some((item) => item.language === 'x-default' && item.url === SITE_URL + '/products/' + page.slug + '/'), page.file + ': x-default alternate is required');
  assert.ok(alternates.some((item) => item.language === page.language && item.url === canonical), page.file + ': self hreflang is required');
  assert.equal(new Set(alternates.map((item) => item.language)).size, alternates.length, page.file + ': hreflang values must be unique');

  expectedUrls.add(canonical);
  const group = productGroups.get(page.slug) || [];
  group.push({ page, canonical, alternates });
  productGroups.set(page.slug, group);
}

const sitemap = await readFile(path.join(ROOT, 'sitemap.xml'), 'utf8');
  assert.ok(!sitemap.includes('www.aizgz.com'), 'Sitemap must use the configured canonical host');
assert.match(sitemap, /<urlset[^>]+xmlns:xhtml="http:\/\/www\.w3\.org\/1999\/xhtml"/, 'Sitemap must declare the XHTML namespace');
const sitemapEntries = matchAll(sitemap, /<url>([\s\S]*?)<\/url>/gi).map((match) => {
  const loc = match[1].match(/<loc>([^<]+)<\/loc>/i)?.[1] || '';
  const alternates = matchAll(match[1], /<xhtml:link[^>]+hreflang="([^"]+)"[^>]+href="([^"]+)"[^>]*\/>/gi)
    .map((item) => ({ language: item[1], url: item[2] }));
  return { loc, alternates };
});
const sitemapUrls = sitemapEntries.map((entry) => entry.loc);
assert.equal(new Set(sitemapUrls).size, sitemapUrls.length, 'Sitemap URLs must be unique');
assert.deepEqual(new Set(sitemapUrls), expectedUrls, 'Sitemap must contain all four homepage language URLs and every generated page, with no stale URLs');

for (const [slug, group] of productGroups) {
  const expectedLanguages = new Set(group.map((item) => item.page.language));
  for (const { canonical, alternates } of group) {
    const actualLanguages = new Set(alternates.filter((item) => item.language !== 'x-default').map((item) => item.language));
    assert.deepEqual(actualLanguages, expectedLanguages, slug + ': each page must advertise the same available languages');
    for (const alternate of alternates) {
      assert.ok(expectedUrls.has(alternate.url), slug + ': hreflang target must be included in generated pages');
    }
    const sitemapEntry = sitemapEntries.find((entry) => entry.loc === canonical);
    assert.ok(sitemapEntry, canonical + ': sitemap entry is required');
    assert.deepEqual(
      new Set(sitemapEntry.alternates.map((item) => item.language)),
      new Set([...expectedLanguages, 'x-default']),
      canonical + ': sitemap hreflang entries must match page alternates'
    );
  }
}


for (const { language, canonical, alternates } of customMachineryPages) {
  const actualLanguages = new Set(alternates.filter((item) => item.language !== 'x-default').map((item) => item.language));
  assert.deepEqual(actualLanguages, new Set(LANGUAGES), canonical + ': every custom machinery page must advertise all four languages');
  for (const alternate of alternates) {
    assert.ok(expectedUrls.has(alternate.url), canonical + ': hreflang target must be included in generated pages');
  }
  const sitemapEntry = sitemapEntries.find((entry) => entry.loc === canonical);
  assert.ok(sitemapEntry, canonical + ': sitemap entry is required');
  assert.deepEqual(
    new Set(sitemapEntry.alternates.map((item) => item.language)),
    new Set([...LANGUAGES, 'x-default']),
    canonical + ': sitemap hreflang entries must include all custom machinery languages'
  );
}

const vercelConfig = JSON.parse(await readFile(path.join(ROOT, 'vercel.json'), 'utf8'));
const dynamicRewrites = new Map(vercelConfig.rewrites.map((item) => [item.source, item.destination]));
assert.equal(dynamicRewrites.get('/products/:slug/'), '/api/product-page?slug=:slug&language=en', 'English product detail routes must use the live server renderer');
for (const language of ['es', 'ar', 'ru']) {
  assert.equal(dynamicRewrites.get('/' + language + '/products/:slug/'), '/api/product-page?slug=:slug&language=' + language, language + ' product detail routes must use the live server renderer');
}
assert.equal(dynamicRewrites.get('/sitemap.xml'), '/api/product-sitemap', 'Sitemap must use the live product index');
const dynamicProductPage = await readFile(path.join(ROOT, 'api', 'product-page.js'), 'utf8');
assert.match(dynamicProductPage, /Cache-Control.*s-maxage=20/, 'Dynamic product pages must use the short content cache');
assert.match(dynamicProductPage, /catalog_visible===false/, 'Hidden products must not be served as public detail pages');
const productTemplate = await readFile(path.join(ROOT, 'templates', 'product.html'), 'utf8');
assert.match(dynamicProductPage, /const SITE = 'https:\/\/aizgz\.de5\.net'/, 'Dynamic product pages must use the canonical production domain');
assert.doesNotMatch(dynamicProductPage, /'@type':'Product'/, 'Dynamic inquiry-only product pages must not emit Product rich-result markup');
assert.match(productTemplate, /application\/ld\+json/, 'Product template must expose JSON-LD structured data');
assert.match(dynamicProductPage, /X-Content-Revision/, 'Dynamic product pages must expose the source content revision');
const dynamicProductSitemap = await readFile(path.join(ROOT, 'api', 'product-sitemap.js'), 'utf8');
  assert.ok(dynamicProductSitemap.includes("SITE='https://aizgz.de5.net'") || dynamicProductSitemap.includes('SITE="https://aizgz.de5.net"'), 'Dynamic sitemap must use the apex canonical host');
assert.match(dynamicProductSitemap, /catalog_visible:\\s\*false/, 'Dynamic sitemap must exclude hidden products');
assert.match(dynamicProductSitemap, /x-default/, 'Dynamic product sitemap must preserve x-default language alternates');
assert.match(dynamicProductSitemap, /s-maxage=20/, 'Dynamic product sitemap must use the short content cache');

const robots = await readFile(path.join(ROOT, 'robots.txt'), 'utf8');
assert.match(robots, /^User-agent:\s*\*/m, 'robots.txt must contain a global user-agent rule');
assert.match(robots, /^Allow:\s*\//m, 'robots.txt must allow public crawling');
assert.ok(robots.includes('Sitemap: ' + SITE_URL + '/sitemap.xml'), 'robots.txt must reference the production sitemap');

console.log('SEO regression checks passed for homepage, ' + pages.length + ' product language pages, four custom machinery pages, sitemap, hreflang, structured data and robots.txt.');
