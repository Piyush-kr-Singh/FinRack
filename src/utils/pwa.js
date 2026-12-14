import { useSyncExternalStore } from 'react';

function detectStandalone() {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia?.('(display-mode: standalone)').matches === true ||
    window.matchMedia?.('(display-mode: minimal-ui)').matches === true ||
    window.navigator.standalone === true
  );
}

function detectIos() {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  const isAppleMobile = /iPhone|iPad|iPod/i.test(ua);
  const isIpadOs = navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
  return isAppleMobile || isIpadOs;
}

function detectAndroid() {
  if (typeof navigator === 'undefined') return false;
  return /Android/i.test(navigator.userAgent || '');
}

let state = {
  isInstalled: detectStandalone(),
  canInstall: false,
  isIos: detectIos(),
  isAndroid: detectAndroid(),
  updateAvailable: false,
};

let deferredPrompt = null;
let swRegistration = null;
let reloadingForUpdate = false;
let initialized = false;
const listeners = new Set();

function emit() {
  for (const listener of listeners) {
    listener();
  }
}

function setState(patch) {
  const next = { ...state, ...patch };
  if (
    next.isInstalled === state.isInstalled &&
    next.canInstall === state.canInstall &&
    next.updateAvailable === state.updateAvailable
  ) {
    return;
  }
  state = next;
  emit();
}

export function initPWA() {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;

  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    deferredPrompt = event;
    setState({ canInstall: true, isInstalled: detectStandalone() });
  });

  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    setState({ canInstall: false, isInstalled: true });
  });

  const mq = window.matchMedia?.('(display-mode: standalone)');
  mq?.addEventListener?.('change', () => {
    setState({ isInstalled: detectStandalone() });
  });

  if ('serviceWorker' in navigator && window.isSecureContext) {
    window.addEventListener('load', () => {
      navigator.serviceWorker
        .register('/sw.js', { scope: '/' })
        .then(reg => {
          swRegistration = reg;
          if (reg.waiting && navigator.serviceWorker.controller) {
            setState({ updateAvailable: true });
          }
          reg.addEventListener('updatefound', () => {
            const installing = reg.installing;
            if (!installing) return;
            installing.addEventListener('statechange', () => {
              if (
                installing.state === 'installed' &&
                navigator.serviceWorker.controller
              ) {
                setState({ updateAvailable: true });
              }
            });
          });
        })
        .catch(() => {
          // Ignore registration errors in unsupported contexts
        });
    });

    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (reloadingForUpdate) {
        reloadingForUpdate = false;
        window.location.reload();
      }
    });
  }
}

export async function promptInstall() {
  if (!deferredPrompt) return 'unavailable';
  const promptEvent = deferredPrompt;
  deferredPrompt = null;
  setState({ canInstall: false });
  await promptEvent.prompt();
  const choice = await promptEvent.userChoice.catch(() => ({ outcome: 'dismissed' }));
  if (choice.outcome === 'accepted') {
    setState({ isInstalled: true });
  }
  return choice.outcome;
}

export function applyPwaUpdate() {
  const waiting = swRegistration?.waiting;
  if (!waiting) {
    window.location.reload();
    return;
  }
  reloadingForUpdate = true;
  waiting.postMessage({ type: 'SKIP_WAITING' });
}

export function syncThemeColor(isDark) {
  if (typeof document === 'undefined') return;
  const color = isDark ? '#090b11' : '#f3f4f7';
  const metas = document.querySelectorAll('meta[name="theme-color"]');
  if (!metas.length) {
    const meta = document.createElement('meta');
    meta.name = 'theme-color';
    meta.content = color;
    document.head.appendChild(meta);
    return;
  }
  metas.forEach(meta => {
    meta.setAttribute('content', color);
  });
}

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot() {
  return state;
}

export function usePwa() {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}
