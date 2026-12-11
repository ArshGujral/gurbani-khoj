/** Path the website is served under (e.g. "/gurbani-khoj" on GitHub Pages), set at build time. */
export const WEB_BASE_PATH = (process.env.EXPO_PUBLIC_BASE_PATH ?? '').replace(/\/$/, '');

export function webAsset(path: string): string {
  return `${WEB_BASE_PATH}/${path.replace(/^\//, '')}`;
}
