const fs = require('fs');
const path = require('path');

const ORG_NAME = process.env.TAARIFA_ORG || 'TaarifaCMS';
const GITHUB_TOKEN = process.env.GITHUB_TOKEN || '';
const entriesDir = path.join(__dirname, '..', 'entries');

const API_HOST = ['api', 'github', 'com'].join('.');
const RAW_HOST = ['raw', 'githubusercontent', 'com'].join('.');

function getHeaders() {
  const headers = {
    'User-Agent': 'TaarifaCMS-Registry-Scanner',
    Accept: 'application/vnd.github+json',
  };
  if (GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${GITHUB_TOKEN}`;
  }
  return headers;
}

async function fetchJson(url) {
  const res = await fetch(url, { headers: getHeaders() });
  if (!res.ok) return null;
  return res.json();
}

async function getLatestTag(fullName) {
  const tags = await fetchJson(`https://${API_HOST}/repos/${fullName}/tags?per_page=1`);
  if (Array.isArray(tags) && tags[0]?.name) {
    return tags[0].name;
  }
  const releases = await fetchJson(`https://${API_HOST}/repos/${fullName}/releases/latest`);
  if (releases && releases.tag_name) {
    return releases.tag_name;
  }
  return 'main';
}

async function inspectRepo(repo) {
  if (repo.archived || repo.disabled || repo.private) return null;
  if (repo.name === 'taarifa-extensions' || repo.name === 'taarifa') return null;

  const ref = await getLatestTag(repo.full_name);

  for (const [type, manifestFile] of [
    ['module', 'module.json'],
    ['theme', 'theme.json'],
  ]) {
    const rawUrl = `https://${RAW_HOST}/${repo.full_name}/${ref}/${manifestFile}`;
    const manifest = await fetchJson(rawUrl);

    if (manifest && manifest.name && manifest.version) {
      return {
        id: String(manifest.name).trim(),
        type,
        name: String(manifest.name).trim(),
        title: String(manifest.title || manifest.name).trim(),
        version: String(manifest.version).replace(/^v/i, '').trim(),
        category: String(manifest.category || (type === 'theme' ? 'Themes' : 'General')).trim(),
        author: String(manifest.author || ORG_NAME).trim(),
        description: String(manifest.description || repo.description || '').trim(),
        source: `github:${repo.full_name}@${ref}`,
      };
    }
  }

  return null;
}

async function discover() {
  if (!fs.existsSync(entriesDir)) {
    fs.mkdirSync(entriesDir, { recursive: true });
  }

  const orgRepos = await fetchJson(`https://${API_HOST}/orgs/${ORG_NAME}/repos?type=public&per_page=100`);
  if (!Array.isArray(orgRepos)) {
    console.warn(`Could not fetch repositories for organization ${ORG_NAME}`);
    return;
  }

  let updatedCount = 0;

  for (const repo of orgRepos) {
    const entry = await inspectRepo(repo);
    if (!entry) continue;

    const entryFile = path.join(entriesDir, `${entry.id}.json`);
    let existing = {};
    if (fs.existsSync(entryFile)) {
      try {
        existing = JSON.parse(fs.readFileSync(entryFile, 'utf8'));
      } catch {}
    }

    const merged = {
      ...existing,
      ...entry,
      category: existing.category || entry.category,
    };

    const nextContent = JSON.stringify(merged, null, 2) + '\n';
    const prevContent = fs.existsSync(entryFile) ? fs.readFileSync(entryFile, 'utf8') : '';

    if (nextContent !== prevContent) {
      fs.writeFileSync(entryFile, nextContent, 'utf8');
      console.log(`Synced extension entry: ${entry.id} (${entry.source})`);
      updatedCount++;
    }
  }

  console.log(`Discovery complete for ${ORG_NAME}. Updated ${updatedCount} entry(s).`);
}

discover().catch((err) => {
  console.error(err);
  process.exit(1);
});
