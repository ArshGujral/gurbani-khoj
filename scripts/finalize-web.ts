/**
 * Prepares dist/ (from `expo export -p web`) for GitHub Pages:
 * - adds iPhone home-screen and manifest tags to index.html
 * - preload hints, so the browser fetches the app's code, fonts and database engine in parallel
 *   instead of one after another
 * - a service worker (sw.js) that keeps the app on the phone, so later visits open at once
 * - 404.html = index.html so links into the app (e.g. /shabad/...) open the app
 * - .nojekyll so Pages serves the _expo/ folder
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

const DIST = join(__dirname, '..', 'dist');
const BASE = (process.env.EXPO_PUBLIC_BASE_PATH ?? '').replace(/\/$/, '');

const HEAD_TAGS = [
  '<meta name="apple-mobile-web-app-capable" content="yes" />',
  '<meta name="mobile-web-app-capable" content="yes" />',
  '<meta name="apple-mobile-web-app-title" content="Gurbani Khoj" />',
  '<meta name="apple-mobile-web-app-status-bar-style" content="default" />',
  '<meta name="theme-color" content="#EEE7DF" />',
  // the app's sand behind everything from the first paint, so no white band shows at the top or bottom
  '<style>html,body{background-color:#EEE7DF}</style>',
  `<link rel="apple-touch-icon" href="${BASE}/apple-touch-icon.png" />`,
  `<link rel="manifest" href="${BASE}/manifest.webmanifest" />`,
].join('\n    ');

/** Every file under a folder, as paths relative to dist/ with forward slashes. */
function filesUnder(folder: string): string[] {
  const out: string[] = [];
  const walk = (dir: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else out.push(relative(DIST, full).split(sep).join('/'));
    }
  };
  walk(join(DIST, folder));
  return out;
}

/** Screens shown at start (the tabs) and the fonts the home and search screens draw with. */
const EARLY_SCRIPTS = /^_expo\/static\/js\/web\/(_layout|index|search|gutka|favorites)-[a-f0-9]+\.js$/;
const EARLY_FONTS = /\/(NotoSansGurmukhi_400Regular|NotoSansGurmukhi_700Bold|NotoSansDevanagari_400Regular|AmarLipi|GurbaniLipi|GurbaniHindi)\.[a-f0-9]+\.ttf$/;

function preloadTags(): string {
  const scripts = filesUnder('_expo').filter((f) => EARLY_SCRIPTS.test(f));
  const fonts = filesUnder('assets').filter((f) => EARLY_FONTS.test(f));
  const searchFiles = JSON.parse(readFileSync(join(DIST, 'search-index', 'index.json'), 'utf8')) as { files: Record<string, string> };
  return [
    ...scripts.map((f) => `<link rel="preload" as="script" href="${BASE}/${f}" />`),
    ...fonts.map((f) => `<link rel="preload" as="font" type="font/ttf" crossorigin href="${BASE}/${f}" />`),
    `<link rel="preload" as="script" href="${BASE}/sqljs/sql-wasm.js" />`,
    `<link rel="preload" as="fetch" crossorigin href="${BASE}/sqljs/sql-wasm.wasm" />`,
    // read inside the database worker, so warm the HTTP cache rather than the page's preload cache
    `<link rel="prefetch" href="${BASE}/sqlite.worker.js" />`,
    `<link rel="prefetch" href="${BASE}/sql-wasm-httpvfs.wasm" />`,
    `<link rel="prefetch" href="${BASE}/db/config.json" />`,
    `<link rel="prefetch" href="${BASE}/search-index/${searchFiles.files.sggs}" />`,
  ].join('\n    ');
}

const SERVICE_WORKER_TAG = `<script>
      if ('serviceWorker' in navigator) {
        window.addEventListener('load', function () {
          navigator.serviceWorker.register('${BASE}/sw.js', { scope: '${BASE}/' }).catch(function () {});
        });
      }
    </script>`;

const indexPath = join(DIST, 'index.html');
let html = readFileSync(indexPath, 'utf8');
if (!html.includes('apple-mobile-web-app-capable')) {
  html = html.replace('</head>', `    ${HEAD_TAGS}\n    ${preloadTags()}\n    ${SERVICE_WORKER_TAG}\n  </head>`);
}
html = html.replace(/<title>[^<]*<\/title>/, '<title>Gurbani Khoj</title>');
html = html.replace(/(<meta name="viewport" content=")[^"]*"/, '$1width=device-width, initial-scale=1, viewport-fit=cover"');
writeFileSync(indexPath, html);
writeFileSync(join(DIST, '404.html'), html);
writeFileSync(join(DIST, '.nojekyll'), '');
const serviceWorker = readFileSync(join(__dirname, 'sw.template.js'), 'utf8')
  .replaceAll('__BASE__', BASE)
  .replaceAll('__VERSION__', String(Date.now()));
writeFileSync(join(DIST, 'sw.js'), serviceWorker);
console.log('dist ready for GitHub Pages');
