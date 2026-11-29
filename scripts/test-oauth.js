import assert from 'node:assert/strict';
import authHandler from '../api/auth.js';
import callbackHandler from '../api/callback.js';

const STATE_COOKIE = 'aizgz_oauth_state';
const ORIGIN_COOKIE = 'aizgz_oauth_origin';
const PREVIEW_ORIGIN = 'https://aizgz-mixer-git-admin-simplified-product-entry-aimr2.vercel.app';
const originalEnv = {
  CMS_ORIGIN: process.env.CMS_ORIGIN,
  OAUTH_CLIENT_ID: process.env.OAUTH_CLIENT_ID,
  OAUTH_CLIENT_SECRET: process.env.OAUTH_CLIENT_SECRET
};
const originalFetch = globalThis.fetch;

function response() {
  return {
    statusCode: 200,
    headers: {},
    body: undefined,
    redirectLocation: undefined,
    status(code) { this.statusCode = code; return this; },
    setHeader(name, value) { this.headers[name.toLowerCase()] = value; },
    send(value) { this.body = value; return this; },
    redirect(code, location) {
      this.statusCode = code;
      this.redirectLocation = location;
      return this;
    }
  };
}

async function invoke(handler, { method = 'GET', query = {}, cookie = '' } = {}) {
  const req = { method, query, headers: cookie ? { cookie } : {} };
  const res = response();
  await handler(req, res);
  return res;
}

function cookieHeaders(header) {
  return Array.isArray(header) ? header : [header || ''];
}

function cookieValue(header) {
  const stateHeader = cookieHeaders(header).find((value) => value.startsWith(STATE_COOKIE + '='));
  const match = /^aizgz_oauth_state=([a-f0-9]{64});/.exec(stateHeader || '');
  assert.ok(match, 'OAuth state cookie should contain a 64-character hex state');
  return match[1];
}

function cookieByName(header, name) {
  return cookieHeaders(header).find((value) => value.startsWith(name + '=')) || '';
}

function assertClearedCookie(res) {
  const headers = cookieHeaders(res.headers['set-cookie']);
  assert.ok(headers.some((value) => value.startsWith('aizgz_oauth_state=; Path=/api/callback; Max-Age=0;')));
  assert.ok(headers.some((value) => value.startsWith('aizgz_oauth_origin=; Path=/api/callback; Max-Age=0;')));
}

function restoreEnvironment() {
  for (const [key, value] of Object.entries(originalEnv)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  globalThis.fetch = originalFetch;
}

try {
  process.env.CMS_ORIGIN = 'https://aizgz.vercel.app';
  process.env.OAUTH_CLIENT_ID = 'test-client-id';
  process.env.OAUTH_CLIENT_SECRET = 'test-client-secret';

  const wrongAuthMethod = await invoke(authHandler, { method: 'POST' });
  assert.equal(wrongAuthMethod.statusCode, 405);
  assert.equal(wrongAuthMethod.headers.allow, 'GET');

  const authOne = await invoke(authHandler);
  assert.equal(authOne.statusCode, 302);
  const authorizeUrl = new URL(authOne.redirectLocation);
  assert.equal(authorizeUrl.origin + authorizeUrl.pathname, 'https://github.com/login/oauth/authorize');
  assert.equal(authorizeUrl.searchParams.get('client_id'), 'test-client-id');
  assert.equal(authorizeUrl.searchParams.get('scope'), 'public_repo read:user');
  assert.equal(authorizeUrl.searchParams.get('redirect_uri'), 'https://aizgz.vercel.app/api/callback');
  const stateOne = cookieValue(authOne.headers['set-cookie']);
  assert.equal(authorizeUrl.searchParams.get('state'), stateOne);
  const authCookies = cookieHeaders(authOne.headers['set-cookie']).join('\n');
  assert.match(authCookies, /HttpOnly/);
  assert.match(authCookies, /Secure/);
  assert.match(authCookies, /SameSite=Lax/);
  assert.match(authCookies, /Max-Age=600/);
  const productionOriginCookie = cookieByName(authOne.headers['set-cookie'], ORIGIN_COOKIE);
  assert.match(productionOriginCookie, /https%3A%2F%2Faizgz\.vercel\.app/);
  assert.equal(authOne.headers['cache-control'], 'no-store');

  const authTwo = await invoke(authHandler);
  const stateTwo = cookieValue(authTwo.headers['set-cookie']);
  assert.notEqual(stateOne, stateTwo, 'each authorization attempt should use a fresh state');

  const previewAuth = await invoke(authHandler, { query: { origin: PREVIEW_ORIGIN } });
  assert.equal(previewAuth.statusCode, 302);
  const previewOriginCookie = cookieByName(previewAuth.headers['set-cookie'], ORIGIN_COOKIE);
  assert.match(previewOriginCookie, /aizgz-mixer-git-admin-simplified-product-entry-aimr2\.vercel\.app/);
  const previewAuthState = cookieValue(previewAuth.headers['set-cookie']);
  const rejectedPreviewAuth = await invoke(authHandler, { query: { origin: 'https://attacker.example' } });
  assert.equal(rejectedPreviewAuth.statusCode, 400);
  assert.equal(rejectedPreviewAuth.redirectLocation, undefined);

  let fetchCalls = 0;
  globalThis.fetch = async () => {
    fetchCalls += 1;
    throw new Error('Unexpected network call in a rejected OAuth flow');
  };

  const missingState = await invoke(callbackHandler, {
    query: { code: 'test-code', state: stateOne },
    cookie: ''
  });
  assert.equal(missingState.statusCode, 400);
  assert.match(missingState.body, /Invalid or expired OAuth state/);
  assertClearedCookie(missingState);
  assert.equal(fetchCalls, 0);

  const mismatchedState = await invoke(callbackHandler, {
    query: { code: 'test-code', state: '0'.repeat(64) },
    cookie: STATE_COOKIE + '=' + stateOne + '; ' + ORIGIN_COOKIE + '=' + encodeURIComponent('https://aizgz.vercel.app')
  });
  assert.equal(mismatchedState.statusCode, 400);
  assertClearedCookie(mismatchedState);
  assert.equal(fetchCalls, 0);

  const missingCode = await invoke(callbackHandler, {
    query: { state: stateOne },
    cookie: STATE_COOKIE + '=' + stateOne
  });
  assert.equal(missingCode.statusCode, 400);
  assert.match(missingCode.body, /authorization code/);
  assertClearedCookie(missingCode);
  assert.equal(fetchCalls, 0);

  delete process.env.OAUTH_CLIENT_SECRET;
  const missingSecret = await invoke(callbackHandler, {
    query: { code: 'test-code', state: stateOne },
    cookie: STATE_COOKIE + '=' + stateOne
  });
  assert.equal(missingSecret.statusCode, 500);
  assert.match(missingSecret.body, /credentials are not configured/);
  assertClearedCookie(missingSecret);
  assert.equal(fetchCalls, 0);
  process.env.OAUTH_CLIENT_SECRET = 'test-client-secret';

  process.env.CMS_ORIGIN = 'http://aizgz.vercel.app';
  const invalidOrigin = await invoke(authHandler);
  assert.equal(invalidOrigin.statusCode, 400);
  assert.equal(invalidOrigin.redirectLocation, undefined);
  process.env.CMS_ORIGIN = 'https://aizgz.vercel.app';

  let exchangeRequest;
  globalThis.fetch = async (url, options) => {
    fetchCalls += 1;
    exchangeRequest = { url, options };
    return {
      ok: true,
      status: 200,
      async json() { return { access_token: 'mock-access-token' }; }
    };
  };

  const success = await invoke(callbackHandler, {
    query: { code: 'mock-auth-code', state: stateOne },
    cookie: STATE_COOKIE + '=' + stateOne
  });
  assert.equal(success.statusCode, 200);
  assert.equal(fetchCalls, 1);
  assert.equal(exchangeRequest.url, 'https://github.com/login/oauth/access_token');
  assert.equal(exchangeRequest.options.method, 'POST');
  assert.equal(exchangeRequest.options.headers.Accept, 'application/json');
  assert.equal(exchangeRequest.options.headers['Content-Type'], 'application/json');
  assert.deepEqual(JSON.parse(exchangeRequest.options.body), {
    client_id: 'test-client-id',
    client_secret: 'test-client-secret',
    code: 'mock-auth-code'
  });
  assertClearedCookie(success);
  assert.equal(success.headers['cache-control'], 'no-store');
  assert.equal(success.headers['x-content-type-options'], 'nosniff');
  assert.equal(success.headers['referrer-policy'], 'no-referrer');
  assert.match(success.headers['content-security-policy'], /frame-ancestors 'none'/);
  assert.match(success.headers['content-type'], /text\/html/);
  assert.match(success.body, /https:\/\/aizgz\.vercel\.app/);
  assert.match(success.body, /event\.source !== opener/);
  assert.match(success.body, /event\.origin !== allowedOrigin/);
  assert.match(success.body, /mock-access-token/);

  globalThis.fetch = async () => ({
    ok: true,
    status: 200,
    async json() { return { error: 'bad_verification_code', error_description: 'private detail' }; }
  });
  const exchangeError = await invoke(callbackHandler, {
    query: { code: 'bad-code', state: stateOne },
    cookie: STATE_COOKIE + '=' + stateOne
  });
  assert.equal(exchangeError.statusCode, 502);
  assert.match(exchangeError.body, /could not be completed/);
  assert.doesNotMatch(exchangeError.body, /private detail/);
  assertClearedCookie(exchangeError);

  globalThis.fetch = async () => { throw new Error('mock network failure'); };
  const networkError = await invoke(callbackHandler, {
    query: { code: 'network-code', state: stateOne },
    cookie: STATE_COOKIE + '=' + stateOne
  });
  assert.equal(networkError.statusCode, 500);
  assert.match(networkError.body, /authorization failed/);
  assertClearedCookie(networkError);

  const wrongCallbackMethod = await invoke(callbackHandler, { method: 'POST' });
  assert.equal(wrongCallbackMethod.statusCode, 405);
  assert.equal(wrongCallbackMethod.headers.allow, 'GET');

  const previewSuccess = await invoke(callbackHandler, {
    query: { code: 'mock-auth-code', state: previewAuthState },
    cookie: STATE_COOKIE + '=' + previewAuthState + '; ' + ORIGIN_COOKIE + '=' + encodeURIComponent(PREVIEW_ORIGIN)
  });
  assert.equal(previewSuccess.statusCode, 200);
  assert.match(previewSuccess.body, new RegExp(PREVIEW_ORIGIN.replace(/[.*+?^${}()|[\\]\\\\]/g, '\\\\  console.log('OAuth regression checks passed: authorization redirect/state/cookie, invalid callbacks, missing configuration, token exchange, safe messaging headers, GitHub errors, network failures, and method restrictions. All GitHub requests were mocked; no real OAuth authorization was performed.');')));

  console.log('OAuth regression checks passed: production and allowlisted preview origins, state/cookie validation, invalid callbacks, token exchange, safe messaging headers, GitHub errors, network failures, and method restrictions. All GitHub requests were mocked; no real OAuth authorization was performed.');
} finally {
  restoreEnvironment();
}
