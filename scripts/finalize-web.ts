/**
 * Prepares dist/ (from `expo export -p web`) for GitHub Pages:
 * - adds iPhone home-screen and manifest tags to index.html
 * - preload hints, so the browser fetches the app's code, fonts and database engine in parallel
 *   instead of one after another
 * - a service worker (sw.js) that keeps the app on the phone, so later visits open at once
 * - the animated logo as a plain HTML/CSS splash, shown while the app's code downloads
 *   (src/lib/web-splash.ts fades it out once the app is ready)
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

/**
 * The logo's intro, the same one the app plays (src/components/logo-mark.tsx): the book's covers rise,
 * its pages open, ੴ settles in, the arc sweeps over, then the arc breathes until the app is ready.
 */
const SPLASH_STYLE = `<style>
      #gk-splash{position:fixed;inset:0;z-index:9999;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:20px;padding-bottom:48px;background:#EEE7DF;transition:opacity .35s ease}
      #gk-splash.gk-hide{opacity:0;pointer-events:none}
      .gk-m{position:relative;width:168px;height:133px}
      .gk-m img{position:absolute;left:0;top:0;width:100%;height:100%}
      .gk-cov{animation:gk-rise .52s cubic-bezier(.2,.8,.2,1) both}
      .gk-pag{animation:gk-open .56s .28s cubic-bezier(.2,.8,.2,1) both}
      .gk-onk{animation:gk-onk .62s .64s cubic-bezier(.2,.8,.2,1) both}
      .gk-arc{animation:gk-sweep .9s .98s cubic-bezier(.3,.7,.2,1) both,gk-breathe 2.8s 1.9s ease-in-out infinite}
      .gk-w{margin:0;font:300 30px/1.2 system-ui,-apple-system,"Segoe UI",sans-serif;letter-spacing:-.5px;color:#1E1B18;animation:gk-rise .6s 1.2s both}
      .gk-w span{color:#A84B14;font-weight:400}
      @keyframes gk-rise{from{opacity:0;transform:translateY(14px)}}
      @keyframes gk-open{from{opacity:0;transform:scaleX(.55)}}
      @keyframes gk-onk{from{opacity:0;transform:translateY(8px) scale(.9)}}
      @keyframes gk-sweep{from{clip-path:inset(0 100% 0 0)}to{clip-path:inset(0 0 0 0)}}
      @keyframes gk-breathe{50%{opacity:.62}}
      @media (prefers-reduced-motion:reduce){#gk-splash *{animation:none!important}}
    </style>`;

const SPLASH = `<div id="gk-splash" role="status" aria-label="Opening Gurbani Khoj">
      <div class="gk-m">
        <img class="gk-arc" src="${BASE}/logo/arc.png" alt="" />
        <img class="gk-pag" src="${BASE}/logo/pages.png" alt="" />
        <img class="gk-cov" src="${BASE}/logo/covers.png" alt="" />
        <img class="gk-onk" src="${BASE}/logo/onkar.png" alt="" />
      </div>
      <p class="gk-w">Gurbani <span>Khoj</span></p>
    </div>`;

const indexPath = join(DIST, 'index.html');
let html = readFileSync(indexPath, 'utf8');
if (!html.includes('apple-mobile-web-app-capable')) {
  html = html.replace('</head>', `    ${HEAD_TAGS}\n    ${preloadTags()}\n    ${SERVICE_WORKER_TAG}\n  </head>`);
}
if (!html.includes('id="gk-splash"')) {
  html = html.replace('</head>', `    ${SPLASH_STYLE}\n  </head>`).replace(/<body([^>]*)>/, `<body$1>\n    ${SPLASH}`);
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
