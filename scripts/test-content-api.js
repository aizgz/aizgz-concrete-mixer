import assert from 'node:assert/strict';
import handler from '../api/content.js';

const originalFetch = globalThis.fetch;
const revision = 'a'.repeat(40);
const requests = [];

function createResponse() {
  return {
    statusCode: 200,
    headers: {},
    body: undefined,
    status(code) { this.statusCode = code; return this; },
    setHeader(name, value) { this.headers[name.toLowerCase()] = value; },
    json(value) { this.body = value; return this; },
    send(value) { this.body = value; return this; }
  };
}

async function request(method = 'GET', collection = '') {
  const req = { method, query: collection ? { collection } : {}, headers: {} };
  const res = createResponse();
  await handler(req, res);
  return res;
}

try {
  globalThis.fetch = async (url) => {
    requests.push(String(url));
    if (String(url).includes('/git/trees/main?recursive=1')) {
      return {
        ok: true,
        json: async () => ({
          sha: revision,
          truncated: false,
          tree: [
            { type: 'blob', path: 'content/products/zeta.md' },
            { type: 'blob', path: 'content/products/Alpha.MD' },
            { type: 'blob', path: 'content/products/notes.txt' },
            { type: 'blob', path: 'content/videos/demo.md' },
            { type: 'blob', path: 'content/settings/general.json' },
            { type: 'tree', path: 'content/products/nested' }
          ]
        })
      };
    }
    const urlText = String(url);
    const files = {
      '/content/products/Alpha.MD?': '---\ntitle: Alpha\n---\nAlpha details',
      '/content/products/zeta.md?': '---\ntitle: Zeta\n---\nZeta details',
      '/content/videos/demo.md?': '---\ntitle: Demo\n---\nVideo details',
      '/content/settings/general.json?': JSON.stringify({ brand_name: 'AIZGZ', contact_email: 'aimr@qq.com' })
    };
    const match = Object.keys(files).find((key) => urlText.includes(key.slice(0, -1)) && urlText.includes(`?v=${revision}`));
    if (match) return { ok: true, text: async () => files[match] };
    return { ok: false, status: 404 };
  };

  const products = await request('GET', 'products');
  assert.equal(products.statusCode, 200);
  assert.deepEqual(products.body.files.map((file) => file.name), ['Alpha.MD', 'zeta.md']);
  assert.match(products.body.files[0].content, /title: Alpha/);
  assert.equal(products.body.revision, revision);
  assert.equal(products.headers['cache-control'], 'public, s-maxage=20, stale-while-revalidate=40');
  assert.equal(products.headers['x-content-revision'], revision);
  assert.equal(requests.filter((url) => url.includes('/git/trees/')).length, 1);

  requests.length = 0;
  const settings = await request('GET', 'settings');
  assert.equal(settings.statusCode, 200);
  assert.deepEqual(settings.body.settings, { brand_name: 'AIZGZ', contact_email: 'aimr@qq.com' });
  assert.equal(settings.body.revision, revision);

  const videos = await request('GET', 'videos');
  assert.equal(videos.statusCode, 200);
  assert.equal(videos.body.files.length, 1);

  const cases = await request('GET', 'cases');
  assert.equal(cases.statusCode, 200);
  assert.deepEqual(cases.body.files, []);
  assert.equal(cases.body.revision, revision);

  const unsupported = await request('GET', '../settings');
  assert.equal(unsupported.statusCode, 400);
  assert.deepEqual(unsupported.body, { error: 'Unsupported content collection' });

  const wrongMethod = await request('POST', 'products');
  assert.equal(wrongMethod.statusCode, 405);
  assert.equal(wrongMethod.headers.allow, 'GET');

  globalThis.fetch = async () => ({ ok: false, status: 503 });
  const unavailable = await request('GET', 'products');
  assert.equal(unavailable.statusCode, 200);
  assert.equal(unavailable.headers['cache-control'], 'no-store, max-age=0');
  assert.equal(unavailable.headers['x-content-source'], 'deployment-fallback');
  assert.equal(unavailable.body.source, 'deployment-fallback');
  assert.ok(Array.isArray(unavailable.body.files));

  const casesFallback = await request('GET', 'cases');
  assert.equal(casesFallback.statusCode, 200);
  assert.deepEqual(casesFallback.body.files, []);
  assert.equal(casesFallback.body.source, 'deployment-fallback');

  console.log('Live content API checks passed: current Git tree, product/video/case/settings reads, empty optional cases, revision metadata, cache policy, unsupported collections, methods, and upstream failures.');
} finally {
  globalThis.fetch = originalFetch;
}
