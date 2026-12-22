/**
 * Splash display rules.
 *  - Web: once per browser session (sessionStorage)
 *  - Standalone (installed PWA / Capacitor): every cold start
 *  - Never blocks on storage failures (try/catch)
 */

export function shouldShowSplash() {
  try {
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      window.Capacitor != null;
    if (standalone) return true;
    return sessionStorage.getItem('amani.splashShown') !== '1';
  } catch {
    return true;
  }
}

export function markSplashShown() {
  try {
    sessionStorage.setItem('amani.splashShown', '1');
  } catch {
    /* ignore */
  }
}
