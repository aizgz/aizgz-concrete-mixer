import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const PREVIEW_OAUTH_ORIGIN = 'https://aizgz-mixer-git-admin-simplified-product-entry-aimr2.vercel.app';

export default function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).send('Method not allowed');
  }

  const environment = String(process.env.VERCEL_ENV || 'unknown');
  const branch = String(process.env.VERCEL_GIT_COMMIT_REF || '');
  const isProduction = environment === 'production' && branch === 'main';
  const isApprovedPreview = environment === 'preview' && branch === 'admin/simplified-product-entry';

  if (!isProduction && !isApprovedPreview) {
    return res.status(403).send('CMS configuration is not available on this deployment.');
  }

  try {
    let config = readFileSync(join(process.cwd(), 'admin', 'config.yml'), 'utf8');
    if (isApprovedPreview) {
      config = config.replace(/^  branch: main$/m, '  branch: cms-preview-content');
      config = config.replace(
        '  auth_endpoint: /api/auth',
        '  auth_endpoint: /api/auth?origin=' + encodeURIComponent(PREVIEW_OAUTH_ORIGIN)
      );
    }
    res.setHeader('Cache-Control', 'no-store, max-age=0');
    res.setHeader('Content-Type', 'text/yaml; charset=utf-8');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    return res.status(200).send(config);
  } catch (error) {
    console.error('CMS config could not be loaded:', error);
    return res.status(500).send('CMS configuration is unavailable.');
  }
}
