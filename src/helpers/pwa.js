let deferredPrompt = null;
const listeners = new Set();

export function canInstallApp() {
  return !!deferredPrompt;
}

export function isStandaloneApp() {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(display-mode: standalone)').matches
    || window.navigator.standalone === true;
}

export function subscribeInstallPrompt(callback) {
  listeners.add(callback);
  callback(canInstallApp());
  return () => listeners.delete(callback);
}

function notify() {
  listeners.forEach((listener) => listener(canInstallApp()));
}

export function initPwa() {
  if (typeof window === 'undefined') return;

  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    deferredPrompt = event;
    notify();
  });

  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    notify();
  });
}

export async function promptInstallApp() {
  if (!deferredPrompt) return false;
  deferredPrompt.prompt();
  try {
    const choice = await deferredPrompt.userChoice;
    return choice?.outcome === 'accepted';
  } finally {
    deferredPrompt = null;
    notify();
  }
}

export function registerServiceWorker() {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
  if (!import.meta.env.PROD) return;

  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch((error) => {
      console.error('Service worker registration failed:', error);
    });
  });
}
