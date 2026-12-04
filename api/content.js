import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';

const OWNER = 'aizgz';
const REPOSITORY = 'aizgz-concrete-mixer';
const BRANCH = process.env.VERCEL_ENV === 'preview' && process.env.VERCEL_GIT_COMMIT_REF === 'cms-test' ? 'cms-test' : 'main';
const ALLOWED_COLLECTIONS = new Set(['products', 'videos', 'cases']);
const GITHUB_API = `https://api.github.com/repos/${OWNER}/${REPOSITORY}`;
const RAW_BASE = `https://raw.githubusercontent.com/${OWNER}/${REPOSITORY}/${BRANCH}`;

async function githubJson(url) {
  const response = await fetch(url, {
    headers: {
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'AIZGZ-content-api'
    }
  });
  if (!response.ok) {
    const error = new Error(`GitHub content source HTTP ${response.status}`);
    error.status = response.status;
    throw error;
  }
  return response.json();
}

async function githubText(url) {
  const response = await fetch(url, {
    headers: { Accept: 'text/plain', 'User-Agent': 'AIZGZ-content-api' }
  });
  if (!response.ok) {
    const error = new Error(`GitHub content file HTTP ${response.status}`);
    error.status = response.status;
    throw error;
  }
  return response.text();
}

async function loadBundledFallback(collection) {
  if (collection === 'settings') {
    const raw = await readFile(path.join(process.cwd(), 'content', 'settings', 'general.json'), 'utf8');
    return { settings: JSON.parse(raw) };
  }
  const directory = path.join(process.cwd(), 'content', collection);
  let names;
  try {
    names = (await readdir(directory)).filter((name) => /\.md$/i.test(name)).sort();
  } catch (error) {
    // The cases section is optional until the site has published case studies.
    if (collection !== 'cases' || error.code !== 'ENOENT') throw error;
    names = [];
  }
  const files = await Promise.all(names.map(async (name) => ({
    name,
    content: await readFile(path.join(directory, name), 'utf8')
  })));
  return { files };
}

function setNoStore(res) {
  res.setHeader('Cache-Control', 'no-store, max-age=0');
}

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    setNoStore(res);
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const collection = typeof req.query.collection === 'string' ? req.query.collection : '';
  if (collection !== 'settings' && !ALLOWED_COLLECTIONS.has(collection)) {
    setNoStore(res);
    return res.status(400).json({ error: 'Unsupported content collection' });
  }

  try {
    // Read the current Git tree rather than files bundled into the last Vercel
    // deployment. CMS commits therefore become visible without redeploying code.
    const tree = await githubJson(`${GITHUB_API}/git/trees/${BRANCH}?recursive=1`);
    if (!Array.isArray(tree.tree) || tree.truncated) {
      throw new Error('GitHub content tree is unavailable or truncated');
    }

    const revision = String(tree.sha || '');
    if (!/^[a-f0-9]{40}$/i.test(revision)) {
      throw new Error('GitHub returned an invalid content revision');
    }

    if (collection === 'settings') {
      const settingsPath = 'content/settings/general.json';
      const entry = tree.tree.find((item) => item.type === 'blob' && item.path === settingsPath);
      if (!entry) return res.status(200).json({ settings: {}, revision });
      const raw = await githubText(`${RAW_BASE}/${settingsPath}?v=${revision}`);
      let settings;
      try {
        settings = JSON.parse(raw);
      } catch {
        throw new Error('Site settings contain invalid JSON');
      }
      res.setHeader('Cache-Control', 'public, s-maxage=20, stale-while-revalidate=40');
      res.setHeader('X-Content-Revision', revision);
      res.setHeader('X-Content-Type-Options', 'nosniff');
      return res.status(200).json({ settings, revision });
    }

    const prefix = `content/${collection}/`;
    const entries = tree.tree
      .filter((item) => item.type === 'blob' && item.path.startsWith(prefix) && /\.md$/i.test(item.path))
      .sort((a, b) => a.path.localeCompare(b.path));

    const files = await Promise.all(entries.map(async (entry) => ({
      name: entry.path.slice(prefix.length),
      content: await githubText(`${RAW_BASE}/${entry.path}?v=${revision}`)
    })));

    res.setHeader('Cache-Control', 'public, s-maxage=20, stale-while-revalidate=40');
    res.setHeader('X-Content-Revision', revision);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    return res.status(200).json({ files, revision });
  } catch (error) {
    console.error('Could not load live GitHub content:', error);
    try {
      // Keep the catalogue available if GitHub's API is temporarily rate-limited
      // or unreachable. This fallback is intentionally uncached and may be older.
      const fallback = await loadBundledFallback(collection);
      setNoStore(res);
      res.setHeader('X-Content-Source', 'deployment-fallback');
      return res.status(200).json({ ...fallback, source: 'deployment-fallback' });
    } catch (fallbackError) {
      console.error('Bundled content fallback is unavailable:', fallbackError);
      setNoStore(res);
      const status = error.status === 404 ? 502 : 503;
      return res.status(status).json({ error: 'Site content is temporarily unavailable' });
    }
  }
}
