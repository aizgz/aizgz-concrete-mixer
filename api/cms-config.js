import { readFileSync } from 'node:fs';
import { join } from 'node:path';

export default function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).send('Method not allowed');
  }

  const environment = String(process.env.VERCEL_ENV || 'unknown');
  const branch = String(process.env.VERCEL_GIT_COMMIT_REF || '');
  const isProduction = environment === 'production' && branch === 'main';
  const isCmsTest = environment === 'preview' && branch === 'cms-test';

  if (!isProduction && !isCmsTest) {
    return res.status(403).send('CMS configuration is not available on this deployment.');
  }

  try {
    let config = readFileSync(join(process.cwd(), 'admin', 'config.yml'), 'utf8');
    const cmsOrigin = isProduction
      ? 'https://aizgz.com'
      : (process.env.VERCEL_BRANCH_URL ? 'https://' + process.env.VERCEL_BRANCH_URL : '');
    if (!cmsOrigin) return res.status(503).send('CMS test branch URL is unavailable.');
    config = config.replace(/^  branch:.*$/m, `  branch: ${isProduction ? 'main' : 'cms-test'}`);
    config = config.replace(/^  base_url:.*$/m, `  base_url: ${cmsOrigin}`);
    res.setHeader('Cache-Control', 'no-store, max-age=0');
    res.setHeader('Content-Type', 'text/yaml; charset=utf-8');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    return res.status(200).send(config);
  } catch (error) {
    console.error('CMS config could not be loaded:', error);
    return res.status(500).send('CMS configuration is unavailable.');
  }
}
