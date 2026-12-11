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
 * The logo's intro, the same sequence the app plays (src/components/logo-mark.tsx; keep them in step):
 * a closed book drops in, its cover swings open on the spine with the pages following, sparks rise from
 * the fold, ੴ pops up out of the book and the arc springs open over it; then ੴ floats and the arc
 * breathes until the app is ready.
 */
const SPARKS = [
  [-34, -60],
  [-15, -81],
  [3, -92],
  [20, -74],
  [37, -55],
];

const SPLASH_STYLE = `<style>
      #gk-splash{position:fixed;inset:0;z-index:9999;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:20px;padding-bottom:48px;background:#EEE7DF;transition:opacity .35s ease}
      #gk-splash.gk-hide{opacity:0;pointer-events:none}
      .gk-m{position:relative;width:168px;height:133px}
      .gk-m img,.gk-book{position:absolute;left:0;top:0;width:100%;height:100%}
      .gk-book{animation:gk-drop .52s cubic-bezier(.22,1,.36,1) both}
      .gk-cr,.gk-pr{transform-origin:50% 98%;backface-visibility:visible}
      .gk-cr{animation:gk-swing .82s .48s cubic-bezier(.65,0,.35,1) both}
      .gk-pr{animation:gk-swing .82s .6s cubic-bezier(.65,0,.35,1) both}
      .gk-s{position:absolute;left:81px;top:104px;width:6px;height:6px;border-radius:3px;background:#EA8826;opacity:0;animation:gk-spark .9s 1.15s cubic-bezier(.33,1,.68,1) both}
      .gk-onk{animation:gk-pop .64s 1.18s cubic-bezier(.34,1.56,.64,1) both,gk-float 3.2s 1.9s ease-in-out infinite}
      .gk-arc{transform-origin:50% 98%;animation:gk-arc .72s 1.42s cubic-bezier(.34,1.4,.64,1) both,gk-breathe 3.2s 2.2s ease-in-out infinite}
      .gk-w{margin:0;font:300 30px/1.2 system-ui,-apple-system,"Segoe UI",sans-serif;letter-spacing:-.5px;color:#1E1B18;animation:gk-word .7s 1.6s cubic-bezier(.22,1,.36,1) both}
      .gk-w span{color:#A84B14;font-weight:400}
      @keyframes gk-drop{from{opacity:0;transform:translateY(-30px) scale(.9)}}
      @keyframes gk-swing{from{transform:perspective(700px) rotateY(180deg)}to{transform:perspective(700px) rotateY(0deg)}}
      @keyframes gk-spark{0%{opacity:0;transform:translate(0,0) scale(.2)}25%{opacity:1;transform:translate(calc(var(--dx) * .25),calc(var(--dy) * .25)) scale(1)}100%{opacity:0;transform:translate(var(--dx),var(--dy)) scale(.4)}}
      @keyframes gk-pop{0%{opacity:0;transform:translateY(42px) scale(.25)}30%{opacity:1}100%{opacity:1;transform:none}}
      @keyframes gk-float{50%{transform:translateY(-3px)}}
      @keyframes gk-arc{0%{opacity:0;transform:scale(.35) rotate(-14deg)}40%{opacity:1}100%{opacity:1;transform:none}}
      @keyframes gk-breathe{50%{opacity:.7}}
      @keyframes gk-word{from{opacity:0;transform:translateY(10px)}}
      @media (prefers-reduced-motion:reduce){#gk-splash *{animation:none!important}}
    </style>`;

const SPLASH = `<div id="gk-splash" role="status" aria-label="Opening Gurbani Khoj">
      <div class="gk-m">
        <img class="gk-arc" src="${BASE}/logo/arc.png" alt="" />
        <div class="gk-book">
          <img src="${BASE}/logo/pages-left.png" alt="" />
          <img src="${BASE}/logo/covers-left.png" alt="" />
          <img class="gk-pr" src="${BASE}/logo/pages-right.png" alt="" />
          <img class="gk-cr" src="${BASE}/logo/covers-right.png" alt="" />
        </div>
        ${SPARKS.map(([dx, dy]) => `<i class="gk-s" style="--dx:${dx}px;--dy:${dy}px"></i>`).join('')}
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
