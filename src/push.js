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
export function pushState({ userAgent, hasPush, standalone, permission }) {
  const ios = /iPhone|iPad|iPod/.test(userAgent);
  if (ios && !standalone) return 'ios-install';
  if (!hasPush) return 'unsupported';
  return permission === 'denied' ? 'denied' : 'ready';
}

// pushState() for the running browser.
export function currentPushState() {
  return pushState({
    userAgent: navigator.userAgent,
    hasPush: 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window,
    standalone: window.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone === true,
    permission: typeof Notification === 'undefined' ? 'default' : Notification.permission,
  });
}
