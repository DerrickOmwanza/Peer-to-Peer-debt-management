/** Apple button appears only on Apple devices (per spec). */
export function isAppleDevice() {
  return /Mac|iPhone|iPad|iPod/i.test(navigator.userAgent || '');
}
