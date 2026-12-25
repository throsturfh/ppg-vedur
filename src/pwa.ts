import { appAssetUrl, appBasePath } from './lib/appBase';

export function registerServiceWorker(): void {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  window.addEventListener('load', () => {
    const scope = appBasePath();
    navigator.serviceWorker.register(appAssetUrl('sw.js'), { scope }).catch(() => {
      /* A failed registration must not break the forecast. */
    });
  });
}
