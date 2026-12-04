import { randomBytes } from 'node:crypto';

const DEFAULT_CMS_ORIGIN = 'https://aizgz.com';
const STATE_COOKIE = 'aizgz_oauth_state';

function isCmsDeployment() {
  const environment = process.env.VERCEL_ENV;
  const branch = process.env.VERCEL_GIT_COMMIT_REF;
  return (environment === 'production' && branch === 'main')
    || (environment === 'preview' && branch === 'cms-test');
}

function getCmsOrigin() {
  if (process.env.VERCEL_ENV === 'production') return DEFAULT_CMS_ORIGIN;
  const branchUrl = String(process.env.VERCEL_BRANCH_URL || '');
  if (!branchUrl || !/^[a-z0-9.-]+$/i.test(branchUrl)) {
    throw new Error('The CMS test branch URL is unavailable.');
  }
  return new URL('https://' + branchUrl).origin;
}

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).send('Method not allowed');
  }
  if (!isCmsDeployment()) {
    return res.status(403).send('CMS authorization is available only on the production site or the isolated CMS test branch.');
  }
  const clientId = process.env.OAUTH_CLIENT_ID;
  if (!clientId) return res.status(500).send('OAuth is not configured.');
  try {
    const cmsOrigin = getCmsOrigin();
    const state = randomBytes(32).toString('hex');
    const redirectUri = new URL('/api/callback', cmsOrigin).toString();
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Set-Cookie', STATE_COOKIE + '=' + state + '; Path=/api/callback; Max-Age=600; HttpOnly; Secure; SameSite=Lax');
    const authorizeUrl = new URL('https://github.com/login/oauth/authorize');
    authorizeUrl.searchParams.set('client_id', clientId);
    authorizeUrl.searchParams.set('scope', 'public_repo read:user');
    authorizeUrl.searchParams.set('redirect_uri', redirectUri);
    authorizeUrl.searchParams.set('state', state);
    return res.redirect(302, authorizeUrl.toString());
  } catch (error) {
    console.error('OAuth initialization failed:', error);
    return res.status(500).send('Could not start GitHub authorization.');
  }
}
