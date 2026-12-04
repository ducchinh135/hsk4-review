// Client helpers for the study reminder (Web Push). No DOM access here, so Node tests can use it.
export const DEFAULT_HOUR = 20;
export const HOURS = Array.from({ length: 24 }, (_, h) => h);
export const hourLabel = (h) => String(h).padStart(2, '0') + ':00';

// The VAPID public key (base64url) as the bytes pushManager.subscribe wants.
export function urlBase64ToUint8Array(s) {
  const b64 = String(s).replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

// What Settings offers: 'ready' (can subscribe), 'denied' (the browser blocked notifications),
// 'ios-install' (iPhone/iPad only gets push once the site is on the Home Screen) or 'unsupported'.
export function pushState({ userAgent, hasPush, standalone, permission, maxTouchPoints = 0 }) {
  const ios = /iPhone|iPad|iPod/.test(userAgent) || (/Macintosh/.test(userAgent) && maxTouchPoints > 1); // iPadOS says Macintosh
  if (ios && !standalone) return 'ios-install';
  if (!hasPush) return 'unsupported';
  return permission === 'denied' ? 'denied' : 'ready';
}

// pushState() for the running browser.
export function currentPushState() {
  return pushState({
    userAgent: navigator.userAgent,
    maxTouchPoints: navigator.maxTouchPoints || 0,
    hasPush: 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window,
    standalone: window.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone === true,
    permission: typeof Notification === 'undefined' ? 'default' : Notification.permission,
  });
}

// Stop reminders on this device (used when signing out, so the next account on a shared browser does
// not get this one's reminders). Best effort: never throws.
export async function unsubscribeThisDevice() {
  try {
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) return;
    const reg = await navigator.serviceWorker.getRegistration();
    const sub = await reg?.pushManager.getSubscription();
    if (!sub) return;
    await fetch('/api/push/unsubscribe', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ endpoint: sub.endpoint }) }).catch(() => {});
    await sub.unsubscribe();
  } catch {
    // nothing to do
  }
}
