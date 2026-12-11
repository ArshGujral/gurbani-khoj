/**
 * Prepares dist/ (from `expo export -p web`) for GitHub Pages:
 * - adds iPhone home-screen and manifest tags to index.html
 * - 404.html = index.html so links into the app (e.g. /shabad/...) open the app
 * - .nojekyll so Pages serves the _expo/ folder
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const DIST = join(__dirname, '..', 'dist');
const BASE = (process.env.EXPO_PUBLIC_BASE_PATH ?? '').replace(/\/$/, '');

const HEAD_TAGS = [
  '<meta name="apple-mobile-web-app-capable" content="yes" />',
  '<meta name="mobile-web-app-capable" content="yes" />',
  '<meta name="apple-mobile-web-app-title" content="Gurbani Khoj" />',
  '<meta name="apple-mobile-web-app-status-bar-style" content="default" />',
  '<meta name="theme-color" content="#FBF7F0" />',
  `<link rel="apple-touch-icon" href="${BASE}/apple-touch-icon.png" />`,
  `<link rel="manifest" href="${BASE}/manifest.webmanifest" />`,
].join('\n    ');

const indexPath = join(DIST, 'index.html');
let html = readFileSync(indexPath, 'utf8');
if (!html.includes('apple-mobile-web-app-capable')) html = html.replace('</head>', `    ${HEAD_TAGS}\n  </head>`);
html = html.replace(/<title>[^<]*<\/title>/, '<title>Gurbani Khoj</title>');
html = html.replace(/(<meta name="viewport" content=")[^"]*"/, '$1width=device-width, initial-scale=1, viewport-fit=cover"');
writeFileSync(indexPath, html);
writeFileSync(join(DIST, '404.html'), html);
writeFileSync(join(DIST, '.nojekyll'), '');
console.log('dist ready for GitHub Pages');
