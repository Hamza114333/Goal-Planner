export interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
  prompt(): Promise<void>;
}

export type InstallPlatform = 'ios-safari' | 'ios-other' | 'android' | 'desktop';

export const DEFAULT_APK_URL =
  'https://github.com/Hamza114333/Goal-Planner/releases/download/android-latest/goal-planner-2027.apk';

export function getApkDownloadUrl(): string {
  const configured = import.meta.env.VITE_APK_URL;
  if (typeof configured === 'string' && configured.trim()) {
    return configured.trim();
  }
  return DEFAULT_APK_URL;
}

export function triggerApkDownload(url: string): boolean {
  if (typeof document === 'undefined' || !url.trim()) return false;
  const anchor = document.createElement('a');
  anchor.href = url.trim();
  anchor.setAttribute('download', '');
  anchor.rel = 'noopener noreferrer';
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  return true;
}

const AUTO_INSTALL_DISMISS_KEY = 'planner_2027_install_dismissed_at';
const DISMISS_TTL_MS = 24 * 60 * 60 * 1000;

export function shouldAutoShowInstallBanner(): boolean {
  if (typeof window === 'undefined' || isStandaloneMode()) return false;
  try {
    const raw = localStorage.getItem(AUTO_INSTALL_DISMISS_KEY);
    if (!raw) return true;
    const ts = Number(raw);
    if (!Number.isFinite(ts)) return true;
    return Date.now() - ts > DISMISS_TTL_MS;
  } catch {
    return true;
  }
}

export function dismissAutoInstallBanner(): void {
  try {
    localStorage.setItem(AUTO_INSTALL_DISMISS_KEY, String(Date.now()));
  } catch {
    // ignore storage errors
  }
}

export function isStandaloneMode(): boolean {
  if (typeof window === 'undefined') return false;
  const mediaMatch = window.matchMedia?.('(display-mode: standalone)').matches;
  const iosStandalone = Boolean((window.navigator as { standalone?: boolean }).standalone);
  return Boolean(mediaMatch || iosStandalone);
}

export function isIosDevice(): boolean {
  if (typeof window === 'undefined') return false;
  const ua = window.navigator.userAgent || '';
  return (
    (/iPad|iPhone|iPod/.test(ua) ||
      (window.navigator.platform === 'MacIntel' && window.navigator.maxTouchPoints > 1)) &&
    !(window as unknown as { MSStream?: unknown }).MSStream
  );
}

export function detectInstallPlatform(): InstallPlatform {
  if (typeof window === 'undefined') return 'desktop';
  const ua = window.navigator.userAgent || '';
  if (isIosDevice()) {
    const isSafari = /Safari/i.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS/i.test(ua);
    return isSafari ? 'ios-safari' : 'ios-other';
  }
  if (/Android/i.test(ua)) {
    return 'android';
  }
  return 'desktop';
}

export function registerServiceWorker(): void {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
  if (!import.meta.env.PROD) return;

  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch((err) => {
      console.error('Service worker registration failed:', err);
    });
  });
}
