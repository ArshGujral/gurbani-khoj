/**
 * The website shows the animated logo from plain HTML and CSS (added to index.html by
 * scripts/finalize-web.ts) while the app's code downloads. Once the app is ready it fades that splash out.
 * It stays at least until the logo's intro has played, so the animation never cuts off halfway.
 */
import { Platform } from 'react-native';

const SPLASH_ID = 'gk-splash';
/** The splash's intro (the book opens, ੴ and the arc pop out) lasts about this long. */
const MIN_SHOWN_MS = 2300;
const FADE_MS = 350;

export function hideWebSplash(): void {
  if (Platform.OS !== 'web' || typeof document === 'undefined') return;
  const splash = document.getElementById(SPLASH_ID);
  if (!splash || splash.dataset.hiding) return;
  splash.dataset.hiding = 'true';
  const wait = Math.max(0, MIN_SHOWN_MS - performance.now());
  setTimeout(() => {
    splash.classList.add('gk-hide');
    setTimeout(() => splash.remove(), FADE_MS);
  }, wait);
}
