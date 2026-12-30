const fs = require('fs');
const path = require('path');

const entriesDir = path.join(__dirname, '..', 'entries');
const rootDir = path.join(__dirname, '..');

const REQUIRED_FIELDS = ['id', 'type', 'name', 'title', 'version', 'description', 'source'];

function build() {
  if (!fs.existsSync(entriesDir)) {
    fs.mkdirSync(entriesDir, { recursive: true });
  }

  const files = fs.readdirSync(entriesDir).filter((f) => f.endsWith('.json')).sort();
  const items = [];

  for (const file of files) {
    const fullPath = path.join(entriesDir, file);
    const raw = fs.readFileSync(fullPath, 'utf8');
    let data;

    try {
      data = JSON.parse(raw);
    } catch (err) {
      throw new Error(`Invalid JSON in ${file}: ${err.message}`);
    }

    for (const field of REQUIRED_FIELDS) {
      if (!data[field] || typeof data[field] !== 'string') {
        throw new Error(`Missing or invalid required field "${field}" in ${file}`);
      }
    }

    if (!['module', 'theme'].includes(data.type)) {
      throw new Error(`Invalid "type" in ${file}: must be "module" or "theme"`);
    }

    items.push(data);
  }

  // 1. Write catalog.json
  const catalogJson = {
    updatedAt: new Date().toISOString(),
    count: items.length,
    items,
  };
  fs.writeFileSync(path.join(rootDir, 'catalog.json'), JSON.stringify(catalogJson, null, 2) + '\n');

  // 2. Generate CATALOG.md
  const lines = [
    '# Taarifa CMS Extensions Catalog',
    '',
    'Auto-generated registry of official and third-party extensions.',
    '',
    '| ID | Type | Title | Version | Category | Author | Source | Description |',
    '|---|---|---|---|---|---|---|---|',
  ];

  for (const item of items) {
    const row = [
      `\`${item.id}\``,
      item.type,
      item.title,
      `\`${item.version}\``,
      item.category || 'General',
      item.author || 'Community',
      `\`${item.source}\``,
      item.description.replace(/\|/g, '\\|'),
    ];
    lines.push(`| ${row.join(' | ')} |`);
  }

  if (items.length === 0) {
    lines.push('| — | — | — | — | — | — | — | No extensions published yet |');
  }

  fs.writeFileSync(path.join(rootDir, 'CATALOG.md'), lines.join('\n') + '\n');
  console.log(`Built catalog with ${items.length} extension(s).`);
}

build();
