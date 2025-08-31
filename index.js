import { addonBuilder, getManifestHandler } from 'stremio-addon-sdk';

const M3U_URL = process.env.M3U_URL || '';
if (!M3U_URL) {
  console.warn('[WARN] M3U_URL not set. Set environment variable M3U_URL to your playlist URL.');
}

const manifest = {
  id: 'org.agustin.iptv',
  version: '1.0.0',
  name: 'IPTV (M3U) - Argentina',
  description: 'Add-on IPTV para Stremio. Lee una lista M3U desde M3U_URL (env).',
  types: ['tv'],
  idPrefixes: ['iptv:'],
  catalogs: [{
    type: 'tv',
    id: 'iptv-argentina',
    name: 'IPTV Argentina',
    extra: [{ name: 'search', isRequired: false }]
  }],
  resources: ['catalog', 'stream'],
  behaviorHints: { configurable: false }
};

const builder = new addonBuilder(manifest);

// Simple M3U parser
async function fetchM3U(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to fetch M3U: ${res.status}`);
  const text = await res.text();
  const lines = text.split('\n');
  const entries = [];
  let current = null;
  for (let line of lines) {
    line = line.trim();
    if (line.startsWith('#EXTINF:')) {
      const nameMatch = line.match(/,(.*)$/);
      const name = nameMatch ? nameMatch[1].trim() : 'Canal';
      const idMatch = line.match(/tvg-id="([^"]*)"/i);
      const tvgId = idMatch ? idMatch[1] : '';
      const logoMatch = line.match(/tvg-logo="([^"]*)"/i);
      const logo = logoMatch ? logoMatch[1] : '';
      const groupMatch = line.match(/group-title="([^"]*)"/i);
      const group = groupMatch ? groupMatch[1] : '';
      current = { name, tvgId, logo, group, url: '' };
    } else if (current && line && !line.startsWith('#')) {
      current.url = line;
      entries.push(current);
      current = null;
    }
  }
  return entries;
}

let cache = { ts: 0, entries: [] };
async function getEntries() {
  const now = Date.now();
  // cache for 5 minutes
  if (cache.entries.length && (now - cache.ts) < 5 * 60 * 1000) return cache.entries;
  if (!M3U_URL) return [];
  try {
    const entries = await fetchM3U(M3U_URL);
    cache = { ts: now, entries };
    return entries;
  } catch (e) {
    console.error('Error fetching M3U:', e.message);
    return [];
  }
}

function norm(s) {
  return (s || '').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, ' ').trim();
}

// Catalog handler
builder.defineCatalogHandler(async ({ type, id, extra }) => {
  if (type !== 'tv' || id !== 'iptv-argentina') return { metas: [] };
  const q = norm((extra && extra.search) || '');
  const entries = await getEntries();
  const metas = entries
    .filter(e => !q || norm(e.name).includes(q))
    .slice(0, 400) // limit to keep it responsive
    .map(e => ({
      id: 'iptv:' + e.name,
      type: 'tv',
      name: e.name,
      poster: e.logo || undefined,
      posterShape: 'square'
    }));
  return { metas };
});

// Stream handler
builder.defineStreamHandler(async ({ id, type }) => {
  if (type !== 'tv' || !id.startsWith('iptv:')) return { streams: [] };
  const chName = id.replace('iptv:', '');
  const entries = await getEntries();
  // Prefer exact, then fuzzy contains
  let match = entries.find(e => e.name.trim().toLowerCase() === chName.trim().toLowerCase());
  if (!match) {
    const target = norm(chName);
    match = entries.find(e => norm(e.name) === target) || entries.find(e => norm(e.name).includes(target));
  }
  if (!match) return { streams: [] };
  return {
    streams: [{
      url: match.url,
      title: match.name,
      availability: 1
    }]
  };
});

const addonInterface = builder.getInterface();

// HTTP server
import http from 'http';
const server = http.createServer((req, res) => {
  //: /manifest.json and /catalog/tv/iptv-argentina.json and /stream/tv/:id.json
  getManifestHandler(addonInterface)(req, res);
});

const PORT = process.env.PORT || 7000;
server.listen(PORT, () => {
  console.log(`Stremio IPTV add-on running on http://localhost:${PORT}/manifest.json`);
});
