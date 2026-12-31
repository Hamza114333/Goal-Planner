import React, { useState } from 'react';
import {
  CheckCircle2,
  Download,
  Monitor,
  Share,
  Smartphone,
  SquarePlus,
  X,
} from 'lucide-react';
import { InstallPlatform, detectInstallPlatform, getApkDownloadUrl } from '../../utils/pwa';

interface InstallAppModalProps {
  open: boolean;
  onClose: () => void;
  canPromptInstall: boolean;
  isInstalled: boolean;
  apkDownloadStarted: boolean;
  onPromptInstall: () => Promise<void>;
  onDownloadApk: () => void;
}

const PLATFORM_TABS: { id: InstallPlatform; label: string; icon: React.ReactNode }[] = [
  { id: 'android', label: 'Android', icon: <Smartphone className="w-3.5 h-3.5" /> },
  { id: 'ios-safari', label: 'iPhone / iPad', icon: <Share className="w-3.5 h-3.5" /> },
  { id: 'desktop', label: 'Desktop', icon: <Monitor className="w-3.5 h-3.5" /> },
];

export const InstallAppModal: React.FC<InstallAppModalProps> = ({
  open,
  onClose,
  canPromptInstall,
  isInstalled,
  apkDownloadStarted,
  onPromptInstall,
  onDownloadApk,
}) => {
  const detected = detectInstallPlatform();
  const initialTab: InstallPlatform = detected === 'ios-other' ? 'ios-safari' : detected;
  const [tab, setTab] = useState<InstallPlatform>(initialTab);
  const [installing, setInstalling] = useState(false);
  const apkUrl = getApkDownloadUrl();

  if (!open) return null;

  const handleNativeInstall = async () => {
    setInstalling(true);
    try {
      await onPromptInstall();
    } finally {
      setInstalling(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="install-app-title"
    >
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-[2px]"
        onClick={onClose}
      />

      <div className="relative z-10 w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl bg-surface border border-borderc shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 px-5 pt-5 pb-4 border-b border-borderc/80">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="/icons/icon-192.png"
              alt="Goal Planner"
              className="w-12 h-12 rounded-2xl shadow-sm shrink-0"
            />
            <div className="min-w-0">
              <h2 id="install-app-title" className="font-display font-bold text-lg text-ink leading-tight">
                Install Goal Planner
              </h2>
              <p className="text-xs text-ink-muted mt-0.5">
                Use like a native mobile &amp; desktop app — full screen with home screen icon.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 -mr-1 rounded-xl text-ink-muted hover:bg-surface-muted hover:text-ink"
            aria-label="Close install guide"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-5 overflow-y-auto">
          {isInstalled ? (
            <div className="flex items-center gap-3 px-4 py-3.5 rounded-2xl bg-emeraldBrand-50 border border-emeraldBrand-200 text-emeraldBrand-800 dark:bg-emeraldBrand-900/40 dark:border-emeraldBrand-700/60 dark:text-emeraldBrand-100">
              <CheckCircle2 className="w-5 h-5 shrink-0" />
              <div className="text-sm font-medium">
                Goal Planner is already installed on this device. Open it anytime from your home screen or app drawer.
              </div>
            </div>
          ) : canPromptInstall ? (
            <button
              type="button"
              onClick={handleNativeInstall}
              disabled={installing}
              className="w-full flex items-center justify-center gap-2.5 px-5 py-3.5 rounded-2xl bg-emeraldBrand-600 hover:bg-emeraldBrand-700 text-white font-display font-bold text-sm shadow-sm transition-colors disabled:opacity-70"
            >
              <Download className="w-4 h-4" />
              {installing ? 'Opening Install Prompt…' : 'Install Now (1-Tap)'}
            </button>
          ) : null}

          {/* Platform selector */}
          <div className="space-y-3">
            <div className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
              Step-by-Step Install Guide
            </div>
            <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-surface-muted border border-borderc/70">
              {PLATFORM_TABS.map((item) => {
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTab(item.id)}
                    className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-xs font-semibold transition-all ${
                      active
                        ? 'bg-surface text-ink shadow-sm'
                        : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    {item.icon}
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>

            {tab === 'android' && (
              <ol className="space-y-2.5 text-sm text-ink bg-canvas border border-borderc rounded-2xl p-4">
                <li className="flex items-start gap-3">
                  <span className="w-6 h-6 rounded-full bg-emeraldBrand-600 text-white text-xs font-bold flex items-center justify-center shrink-0">1</span>
                  <span>Open this website in <strong>Chrome</strong>, <strong>Edge</strong>, or <strong>Samsung Internet</strong>.</span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="w-6 h-6 rounded-full bg-emeraldBrand-600 text-white text-xs font-bold flex items-center justify-center shrink-0">2</span>
                  <span>Tap the browser menu <strong>⋮</strong> (top-right or bottom-right).</span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="w-6 h-6 rounded-full bg-emeraldBrand-600 text-white text-xs font-bold flex items-center justify-center shrink-0">3</span>
                  <span>Tap <strong>Install app</strong> (or <strong>Add to Home screen</strong>), then tap <strong>Install</strong>.</span>
                </li>
              </ol>
            )}

            {tab === 'ios-safari' && (
              <ol className="space-y-2.5 text-sm text-ink bg-canvas border border-borderc rounded-2xl p-4">
                <li className="flex items-start gap-3">
                  <span className="w-6 h-6 rounded-full bg-emeraldBrand-600 text-white text-xs font-bold flex items-center justify-center shrink-0">1</span>
                  <span>Open this website in <strong>Safari</strong> (or Chrome on iPhone/iPad).</span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="w-6 h-6 rounded-full bg-emeraldBrand-600 text-white text-xs font-bold flex items-center justify-center shrink-0">2</span>
                  <span className="flex items-center gap-1.5 flex-wrap">
                    Tap the <strong>Share</strong> button <Share className="w-4 h-4 inline text-sapphire-600" /> in the toolbar.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="w-6 h-6 rounded-full bg-emeraldBrand-600 text-white text-xs font-bold flex items-center justify-center shrink-0">3</span>
                  <span className="flex items-center gap-1.5 flex-wrap">
                    Scroll down and tap <strong>Add to Home Screen</strong> <SquarePlus className="w-4 h-4 inline text-emeraldBrand-600" />, then tap <strong>Add</strong>.
                  </span>
                </li>
              </ol>
            )}

            {tab === 'desktop' && (
              <ol className="space-y-2.5 text-sm text-ink bg-canvas border border-borderc rounded-2xl p-4">
                <li className="flex items-start gap-3">
                  <span className="w-6 h-6 rounded-full bg-emeraldBrand-600 text-white text-xs font-bold flex items-center justify-center shrink-0">1</span>
                  <span>In <strong>Chrome</strong> or <strong>Edge</strong>, look for the <strong>Install</strong> icon inside the right side of the address bar.</span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="w-6 h-6 rounded-full bg-emeraldBrand-600 text-white text-xs font-bold flex items-center justify-center shrink-0">2</span>
                  <span>Or open the browser menu <strong>⋮ / ⋯</strong> → <strong>Save and share</strong> / <strong>Apps</strong> → <strong>Install Goal Planner</strong>.</span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="w-6 h-6 rounded-full bg-emeraldBrand-600 text-white text-xs font-bold flex items-center justify-center shrink-0">3</span>
                  <span>On macOS <strong>Safari</strong>, click <strong>File → Add to Dock</strong>.</span>
                </li>
              </ol>
            )}
          </div>

          {/* Android APK slot */}
          <div className="p-4 rounded-2xl border border-borderc bg-surface-muted/60 space-y-2.5">
            {apkDownloadStarted && apkUrl && (
              <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-emeraldBrand-50 border border-emeraldBrand-200 text-emeraldBrand-800 dark:bg-emeraldBrand-900/40 dark:border-emeraldBrand-700/60 dark:text-emeraldBrand-100 text-xs font-medium">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>APK download started automatically. Open the downloaded file and tap Install.</span>
              </div>
            )}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-0.5 min-w-0">
                <div className="text-sm font-semibold text-ink">Android APK File</div>
                <div className="text-xs text-ink-muted">
                  {apkUrl
                    ? 'Auto-downloads on Android — allow "Install unknown apps" if prompted.'
                    : 'APK link not configured yet. Set VITE_APK_URL once ready.'}
                </div>
              </div>
              {apkUrl ? (
                <button
                  type="button"
                  onClick={onDownloadApk}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-sapphire-600 text-white text-xs font-semibold hover:bg-sapphire-700 transition-colors shrink-0"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download APK
                </button>
              ) : (
                <span className="px-3 py-1 rounded-lg bg-surface text-ink-muted text-[11px] font-semibold border border-borderc shrink-0">
                  Pending APK
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
