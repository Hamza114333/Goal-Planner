import React, { useRef, useState } from 'react';
import {
  Activity,
  AlarmClock,
  Bell,
  CheckCircle2,
  Copy,
  Database,
  Download,
  ExternalLink,
  KeyRound,
  LayoutGrid,
  Moon,
  Play,
  Smartphone,
  Sparkles,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react';
import { createDefaultPinnedWidgets, createDefaultReminderSettings } from '../../data/defaults';
import { DashboardWidgetKey, PlannerData, ReminderFieldKey, ReminderSettings } from '../../types';
import { WIDGET_CATALOG } from '../widgets/ProgressWidgetCard';
import {
  canPinAndroidWidget,
  isNativeAndroidApp,
  pinAndroidDashboardWidget,
} from '../../utils/nativeAndroid';
import { getApkDownloadUrl, isIosDevice } from '../../utils/pwa';
import {
  REMINDER_FIELD_OPTIONS,
  REMINDER_TIME_PRESETS,
  formatTime12h,
  getNotificationPermission,
  requestNotificationPermission,
} from '../../utils/reminder';
import {
  ApiHealthStatus,
  StorageBackend,
  exportPlannerJson,
  fetchApiHealth,
  getApiToken,
  normalizePlannerData,
  setApiToken,
} from '../../utils/storage';
import { SectionCard } from '../ui/SectionCard';

interface SettingsViewProps {
  data: PlannerData;
  backend: StorageBackend;
  darkMode: boolean;
  isDemoMode: boolean;
  authRequired: boolean;
  serverMessage: string | null;
  canInstallApp: boolean;
  isInstalled: boolean;
  onInstallApp: () => void;
  onUpdateReminder: (next: ReminderSettings) => void;
  onUpdateWidgets: (widgets: DashboardWidgetKey[]) => void;
  onOpenCheckIn: (isTest?: boolean) => void;
  onReloadFromApi: () => Promise<void>;
  onToggleDark: () => void;
  onUpdateOwnerName: (name: string) => void;
  onImportData: (data: PlannerData) => void;
  onEnterDemo: () => void;
  onExitDemo: () => void;
  onResetAll: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  data,
  backend,
  darkMode,
  isDemoMode,
  authRequired,
  serverMessage,
  canInstallApp,
  isInstalled,
  onInstallApp,
  onUpdateReminder,
  onUpdateWidgets,
  onOpenCheckIn,
  onReloadFromApi,
  onToggleDark,
  onUpdateOwnerName,
  onImportData,
  onEnterDemo,
  onExitDemo,
  onResetAll,
}) => {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [nameInput, setNameInput] = useState(data.ownerName);
  const [tokenInput, setTokenInput] = useState(() => getApiToken());
  const [health, setHealth] = useState<ApiHealthStatus | null>(null);
  const [checkingHealth, setCheckingHealth] = useState(false);
  const [notifPerm, setNotifPerm] = useState<NotificationPermission | 'unsupported'>(() =>
    getNotificationPermission()
  );
  const reminder: ReminderSettings = data.reminder || createDefaultReminderSettings();
  const pinnedWidgets: DashboardWidgetKey[] = data.pinnedWidgets ?? createDefaultPinnedWidgets();

  const togglePinnedWidget = (key: DashboardWidgetKey) => {
    const exists = pinnedWidgets.includes(key);
    onUpdateWidgets(exists ? pinnedWidgets.filter((k) => k !== key) : [...pinnedWidgets, key]);
  };

  const handleCopyWidgetUrl = async (key: DashboardWidgetKey) => {
    const url = `${window.location.origin}/?widget=${key}`;
    try {
      await navigator.clipboard.writeText(url);
      setStatusMsg(`Copied widget link: ${url}`);
    } catch {
      setStatusMsg(`Widget link: ${url}`);
    }
  };
  const apkUrl = getApkDownloadUrl();
  const isIos = isIosDevice();
  const isNativeApk = isNativeAndroidApp();
  const canPinWidget = canPinAndroidWidget();

  const toggleReminderField = (key: ReminderFieldKey) => {
    const exists = reminder.fields.includes(key);
    const nextFields = exists
      ? reminder.fields.filter((k) => k !== key)
      : [...reminder.fields, key];
    if (nextFields.length === 0) return;
    onUpdateReminder({ ...reminder, fields: nextFields });
  };

  const handleToggleBrowserNotifications = async () => {
    if (reminder.browserNotifications) {
      onUpdateReminder({ ...reminder, browserNotifications: false });
      return;
    }
    const perm = await requestNotificationPermission();
    setNotifPerm(perm);
    if (perm === 'granted') {
      onUpdateReminder({ ...reminder, browserNotifications: true });
      setStatusMsg('Browser notifications enabled for daily check-in reminders.');
    } else if (perm === 'denied') {
      setStatusMsg('Browser notifications are blocked in your browser settings. In-app reminder popup will still open.');
    } else {
      setStatusMsg('Browser notifications are not supported here. In-app reminder popup will still open.');
    }
  };

  const handleCheckHealth = async () => {
    setCheckingHealth(true);
    try {
      const result = await fetchApiHealth();
      setHealth(result);
    } catch {
      setHealth({
        ok: false,
        status: 'offline',
        storage: 'browser',
        database: { configured: false, connected: false, error: 'API endpoint unreachable' },
        authRequired: false,
      });
    } finally {
      setCheckingHealth(false);
    }
  };

  const handleSaveToken = async () => {
    setApiToken(tokenInput);
    await onReloadFromApi();
    setStatusMsg(tokenInput.trim() ? 'API access token saved & sync refreshed.' : 'API access token cleared.');
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const normalized = normalizePlannerData(parsed);
      onImportData(normalized);
      setStatusMsg('Backup imported successfully!');
    } catch {
      setStatusMsg('Could not import file — please choose a valid planner JSON backup.');
    }
    e.target.value = '';
  };

  return (
    <div className="space-y-6 animate-fade-in max-w-4xl">
      <div>
        <span className="text-xs font-semibold uppercase tracking-widest text-ink-muted">
          System &amp; Safety
        </span>
        <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-ink mt-1">
          Backup &amp; Settings
        </h1>
        <p className="text-sm text-ink-muted mt-1">
          Manage your planner profile, export/restore backups, and inspect storage health.
        </p>
      </div>

      {statusMsg && (
        <div className="flex items-center gap-2 px-4 py-3 rounded-xl bg-emeraldBrand-50 border border-emeraldBrand-200 text-emeraldBrand-700 text-sm font-medium">
          <CheckCircle2 className="w-4 h-4" />
          <span>{statusMsg}</span>
        </div>
      )}

      {/* Storage Status */}
      <SectionCard className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-emeraldBrand-50 text-emeraldBrand-600 dark:bg-emeraldBrand-900/40 dark:text-emeraldBrand-200 flex items-center justify-center">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <div className="font-display font-bold text-base text-ink">
                {backend === 'mongodb'
                  ? 'Synced to External MongoDB (goplanner)'
                  : backend === 'disk'
                  ? 'Saving Directly to Local Disk'
                  : 'Saving in Browser Storage'}
              </div>
              <div className="text-xs text-ink-muted mt-0.5">
                {backend === 'mongodb'
                  ? 'All entries auto-save to your external MongoDB Atlas database via /api/data.'
                  : backend === 'disk'
                  ? 'All entries auto-save to data/planner-2027.json inside your project folder.'
                  : serverMessage || 'Running in browser-only mode. Export JSON regularly for an extra backup.'}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCheckHealth}
              disabled={checkingHealth}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-borderc hover:bg-surface-muted text-xs font-semibold text-ink disabled:opacity-60"
            >
              <Activity className="w-3.5 h-3.5" />
              {checkingHealth ? 'Checking…' : 'Test API'}
            </button>
            <span className="text-[11px] font-semibold px-3 py-1 rounded-full bg-surface-muted text-ink-muted">
              Updated: {new Date(data.updatedAt).toLocaleString()}
            </span>
          </div>
        </div>

        {health && (
          <div className="text-xs rounded-xl border border-borderc bg-canvas px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
            <span className="font-semibold text-ink">
              API Status: <span className="uppercase">{health.status}</span> · Storage: {health.storage}
              {health.database.name ? ` (${health.database.name})` : ''}
              {typeof health.database.latencyMs === 'number' ? ` · ${health.database.latencyMs}ms` : ''}
            </span>
            <span className="text-ink-muted">
              {health.database.message ||
                health.database.error ||
                (health.database.connected ? 'External MongoDB connected' : 'Local / browser storage')}
            </span>
          </div>
        )}

        <div className="pt-3 border-t border-borderc/80 space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-ink">
            <KeyRound className="w-3.5 h-3.5 text-ink-muted" />
            <span>
              API Access Token {authRequired ? '(Required by server)' : '(Optional — only if API_ACCESS_TOKEN is set)'}
            </span>
          </div>
          <div className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="password"
              value={tokenInput}
              onChange={(e) => setTokenInput(e.target.value)}
              placeholder="Paste Bearer token to unlock protected /api/data"
              className="flex-1 px-3.5 py-2 rounded-xl border border-borderc bg-canvas text-ink text-xs focus:outline-none focus:ring-2 focus:ring-emeraldBrand-500/35"
            />
            <button
              type="button"
              onClick={handleSaveToken}
              className="px-4 py-2 rounded-xl border border-borderc hover:bg-surface-muted text-xs font-semibold text-ink"
            >
              Save &amp; Sync
            </button>
          </div>
        </div>
      </SectionCard>

      {/* Daily Check-In Reminder */}
      <SectionCard className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emeraldBrand-50 text-emeraldBrand-600 dark:bg-emeraldBrand-900/40 dark:text-emeraldBrand-200 flex items-center justify-center">
              <AlarmClock className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display font-bold text-lg text-ink">Daily Check-In Reminder</h2>
              <p className="text-xs text-ink-muted">
                Choose evening or any custom time — opens step-by-step daily entry (Prayers, Quran, Reading, Habits &amp; Weight).
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              const nextEnabled = !reminder.enabled;
              onUpdateReminder({ ...reminder, enabled: nextEnabled });
              setStatusMsg(
                nextEnabled
                  ? `Daily reminder turned on for ${formatTime12h(reminder.time)}.`
                  : 'Daily reminder turned off.'
              );
            }}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors ${
              reminder.enabled
                ? 'bg-emeraldBrand-600 text-white hover:bg-emeraldBrand-700'
                : 'border border-borderc text-ink hover:bg-surface-muted'
            }`}
          >
            {reminder.enabled ? `Enabled · ${formatTime12h(reminder.time)}` : 'Enable Reminder'}
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-borderc/80">
          <div className="space-y-2.5">
            <label className="block text-xs font-semibold text-ink">
              Reminder Time ({formatTime12h(reminder.time)})
            </label>
            <input
              type="time"
              value={reminder.time}
              onChange={(e) => {
                if (e.target.value) onUpdateReminder({ ...reminder, time: e.target.value });
              }}
              className="w-full px-3.5 py-2.5 rounded-xl border border-borderc bg-canvas text-ink text-sm font-semibold tabular-nums"
            />
            <div className="flex flex-wrap gap-1.5">
              {REMINDER_TIME_PRESETS.map((preset) => (
                <button
                  key={preset.time}
                  type="button"
                  onClick={() => onUpdateReminder({ ...reminder, time: preset.time })}
                  className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition-colors ${
                    reminder.time === preset.time
                      ? 'bg-emeraldBrand-600 text-white border-emeraldBrand-600'
                      : 'bg-surface border-borderc text-ink-muted hover:text-ink'
                  }`}
                >
                  {preset.label} ({formatTime12h(preset.time)})
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2 p-3 rounded-xl border border-borderc bg-canvas">
              <div>
                <div className="text-xs font-semibold text-ink">Smart by Time of Day</div>
                <div className="text-[11px] text-ink-muted">
                  Tailors greeting &amp; prayers (Morning → Night)
                </div>
              </div>
              <button
                type="button"
                onClick={() => onUpdateReminder({ ...reminder, smartByTime: !reminder.smartByTime })}
                className={`px-3 py-1 rounded-lg text-[11px] font-semibold ${
                  reminder.smartByTime
                    ? 'bg-emeraldBrand-600 text-white'
                    : 'bg-surface-muted text-ink-muted'
                }`}
              >
                {reminder.smartByTime ? 'On' : 'Off'}
              </button>
            </div>

            <div className="flex items-center justify-between gap-2 p-3 rounded-xl border border-borderc bg-canvas">
              <div className="flex items-center gap-2 min-w-0">
                <Bell className="w-4 h-4 text-ink-muted shrink-0" />
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-ink">Browser Notification</div>
                  <div className="text-[11px] text-ink-muted truncate">
                    Status: {notifPerm} (in-app wizard always works)
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={handleToggleBrowserNotifications}
                className={`px-3 py-1 rounded-lg text-[11px] font-semibold shrink-0 ${
                  reminder.browserNotifications && notifPerm === 'granted'
                    ? 'bg-emeraldBrand-600 text-white'
                    : 'bg-surface-muted text-ink-muted hover:text-ink'
                }`}
              >
                {reminder.browserNotifications && notifPerm === 'granted' ? 'On' : 'Allow'}
              </button>
            </div>
          </div>
        </div>

        <div className="space-y-2 pt-2 border-t border-borderc/80">
          <div className="text-xs font-semibold text-ink">Steps Opened at Reminder Time</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {REMINDER_FIELD_OPTIONS.map((opt) => {
              const selected = reminder.fields.includes(opt.key);
              return (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => toggleReminderField(opt.key)}
                  className={`p-2.5 rounded-xl border text-left transition-all ${
                    selected
                      ? 'bg-emeraldBrand-50 border-emeraldBrand-300 dark:bg-emeraldBrand-900/40 dark:border-emeraldBrand-700'
                      : 'bg-canvas border-borderc opacity-70 hover:opacity-100'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-ink">{opt.label}</span>
                    {selected && <CheckCircle2 className="w-3.5 h-3.5 text-emeraldBrand-600 shrink-0" />}
                  </div>
                  <div className="text-[11px] text-ink-muted mt-0.5">{opt.desc}</div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 pt-2">
          <button
            type="button"
            onClick={() => onOpenCheckIn(false)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emeraldBrand-600 text-white text-xs font-semibold hover:bg-emeraldBrand-700 transition-colors"
          >
            <Play className="w-3.5 h-3.5" />
            Start Daily Check-In Now
          </button>
          <button
            type="button"
            onClick={() => onOpenCheckIn(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-borderc hover:bg-surface-muted text-xs font-semibold text-ink transition-colors"
          >
            <Bell className="w-3.5 h-3.5" />
            Test Reminder Popup
          </button>
        </div>
      </SectionCard>

      {/* Home Screen Widgets & Shortcuts */}
      <SectionCard className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-sapphire-50 text-sapphire-600 dark:bg-sapphire-900/30 dark:text-sapphire-100 flex items-center justify-center">
              <LayoutGrid className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display font-bold text-lg text-ink">Mobile Home Screen Widget</h2>
              <p className="text-xs text-ink-muted">
                Add the live <strong>Goal Planner Dashboard</strong> progress widget straight onto your Android phone&apos;s home screen (Overall %, Prayers, Hifz, Books &amp; Weight).
              </p>
            </div>
          </div>
          {isNativeApk && canPinWidget && (
            <button
              type="button"
              onClick={() => {
                const ok = pinAndroidDashboardWidget();
                setStatusMsg(
                  ok
                    ? 'Opened Android widget prompt — tap "Add to Home screen" to place it!'
                    : 'Long-press your phone home screen → Widgets → Goal Planner Dashboard.'
                );
              }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emeraldBrand-600 text-white text-xs font-semibold hover:bg-emeraldBrand-700 shadow-sm"
            >
              <Smartphone className="w-4 h-4" />
              Add Widget to Phone Home Screen
            </button>
          )}
        </div>

        <div className="p-3.5 rounded-xl border border-emeraldBrand-200 dark:border-emeraldBrand-700/60 bg-emeraldBrand-50/70 dark:bg-emeraldBrand-900/30 text-xs text-ink space-y-1">
          <div className="font-semibold">
            {isNativeApk
              ? 'How to add the real widget on your Android phone home screen:'
              : 'Real Android Home Screen Widget (via Goal Planner APK):'}
          </div>
          <p className="text-ink-muted">
            {isNativeApk
              ? 'Tap "Add Widget to Phone Home Screen" above, OR long-press any empty space on your phone home screen → Widgets → Goal Planner 2027 → drag "Goal Planner Dashboard" onto your home screen.'
              : 'Browsers block websites from adding real OS home-screen widgets. Install the Goal Planner Android APK below, then long-press your phone home screen → Widgets → Goal Planner 2027 → "Goal Planner Dashboard" (or tap the 1-click button inside the APK).'}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {WIDGET_CATALOG.map((item) => {
            const pinned = pinnedWidgets.includes(item.key);
            return (
              <div
                key={item.key}
                className={`p-3 rounded-xl border space-y-2.5 transition-all ${
                  pinned
                    ? 'bg-emeraldBrand-50/70 border-emeraldBrand-300 dark:bg-emeraldBrand-900/30 dark:border-emeraldBrand-700'
                    : 'bg-canvas border-borderc'
                }`}
              >
                <div>
                  <div className="text-xs font-semibold text-ink">{item.label}</div>
                  <div className="text-[11px] text-ink-muted mt-0.5">{item.desc}</div>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => togglePinnedWidget(item.key)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold ${
                      pinned
                        ? 'bg-emeraldBrand-600 text-white'
                        : 'bg-surface border border-borderc text-ink hover:bg-surface-muted'
                    }`}
                  >
                    {pinned ? 'Pinned ✓' : '+ Pin'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCopyWidgetUrl(item.key)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-surface border border-borderc text-[11px] font-semibold text-ink-muted hover:text-ink"
                  >
                    <Copy className="w-3 h-3" />
                    Link
                  </button>
                  <a
                    href={`/?widget=${item.key}`}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-surface border border-borderc text-[11px] font-semibold text-ink-muted hover:text-ink"
                  >
                    <ExternalLink className="w-3 h-3" />
                    Open
                  </a>
                </div>
              </div>
            );
          })}
        </div>

        <p className="text-[11px] text-ink-muted">
          Tip: Installed Android/Desktop apps also get long-press quick shortcuts (<strong>Daily Check-In</strong>, <strong>Prayers</strong>, <strong>Hifz</strong>, <strong>Reading</strong>). Opening any <strong>Widget Link</strong> and using &ldquo;Add to Home Screen&rdquo; creates a live 1-card shortcut widget. (True resizable Android OS launcher widgets require wrapping the app in a native Android APK widget.)
        </p>
      </SectionCard>

      {/* Install App (PWA & Android APK) */}
      <SectionCard className="space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amberBrand-50 text-amberBrand-700 dark:bg-amberBrand-900/30 dark:text-amberBrand-200 flex items-center justify-center">
            <Smartphone className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-display font-bold text-lg text-ink">Install App (Website &amp; APK)</h2>
            <p className="text-xs text-ink-muted">
              Install this planner directly on your phone or desktop as a standalone app.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="p-4 rounded-xl border border-borderc bg-canvas space-y-2.5">
            <div className="text-sm font-semibold text-ink">Website App (PWA)</div>
            <p className="text-xs text-ink-muted">
              {isInstalled
                ? 'Goal Planner is already installed on this device.'
                : canInstallApp
                ? 'Ready to install with offline app shell and home screen icon.'
                : isIos
                ? 'In Safari, tap Share and choose "Add to Home Screen".'
                : 'Open your browser menu and choose "Install app" or "Add to Home Screen".'}
            </p>
            {!isInstalled && (
              <button
                type="button"
                onClick={onInstallApp}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emeraldBrand-600 text-white text-xs font-semibold hover:bg-emeraldBrand-700 transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                {canInstallApp ? 'Install Web App' : 'How to Install'}
              </button>
            )}
          </div>

          <div className="p-4 rounded-xl border border-borderc bg-canvas space-y-2.5">
            <div className="text-sm font-semibold text-ink">Android APK (with Home Screen Widget)</div>
            <p className="text-xs text-ink-muted">
              {isNativeApk
                ? 'Running inside the Goal Planner Android APK with native Home Screen Widget support.'
                : 'Download and install the Android APK (~3.1 MB) to add the live Goal Planner Dashboard widget to your phone home screen.'}
            </p>
            {isNativeApk ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emeraldBrand-50 text-emeraldBrand-700 dark:bg-emeraldBrand-900/40 dark:text-emeraldBrand-200 text-[11px] font-semibold">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Android APK Active
              </span>
            ) : (
              <a
                href={apkUrl}
                download
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-sapphire-600 text-white text-xs font-semibold hover:bg-sapphire-700 transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                Download Android APK
              </a>
            )}
          </div>
        </div>
      </SectionCard>

      {/* Profile & Appearance */}
      <SectionCard className="space-y-4">
        <h2 className="font-display font-bold text-lg text-ink">Planner Profile &amp; Theme</h2>
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={nameInput}
            onChange={(e) => setNameInput(e.target.value)}
            placeholder="Planner Title (e.g. Hamza's 2027 Planner)"
            className="flex-1 px-3.5 py-2.5 rounded-xl border border-borderc bg-canvas text-ink text-sm focus:outline-none focus:ring-2 focus:ring-emeraldBrand-500/35"
          />
          <button
            type="button"
            onClick={() => {
              onUpdateOwnerName(nameInput.trim() || 'My 2027 Planner');
              setStatusMsg('Planner title updated.');
            }}
            className="px-4 py-2.5 rounded-xl bg-emeraldBrand-600 text-white text-sm font-semibold hover:bg-emeraldBrand-700 transition-colors"
          >
            Save Title
          </button>
        </div>

        <div className="flex items-center justify-between pt-3 border-t border-borderc/80">
          <div>
            <div className="text-sm font-semibold text-ink">Color Theme</div>
            <div className="text-xs text-ink-muted">Switch between warm editorial light and calm dark theme</div>
          </div>
          <button
            type="button"
            onClick={onToggleDark}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-borderc hover:bg-surface-muted text-xs font-semibold text-ink"
          >
            {darkMode ? <Sun className="w-4 h-4 text-amberBrand-500" /> : <Moon className="w-4 h-4" />}
            {darkMode ? 'Switch to Light' : 'Switch to Dark'}
          </button>
        </div>
      </SectionCard>

      {/* Export / Import */}
      <SectionCard className="space-y-4">
        <h2 className="font-display font-bold text-lg text-ink">Backup &amp; Restore</h2>
        <p className="text-xs text-ink-muted">
          Download a complete JSON snapshot of your 2027 goals anytime, or restore from a previous backup.
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => exportPlannerJson(data)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-sapphire-600 text-white text-sm font-semibold hover:bg-sapphire-700 transition-colors"
          >
            <Download className="w-4 h-4" />
            Export JSON Backup
          </button>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-borderc hover:bg-surface-muted text-sm font-semibold text-ink transition-colors"
          >
            <Upload className="w-4 h-4" />
            Import Backup
          </button>
          <input
            ref={fileRef}
            type="file"
            accept=".json,application/json"
            onChange={handleImportFile}
            className="hidden"
          />
        </div>
      </SectionCard>

      {/* Preview Mode & Reset */}
      <SectionCard className="space-y-4">
        <h2 className="font-display font-bold text-lg text-ink">Sample Preview &amp; Reset</h2>
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-borderc/80">
          <div>
            <div className="text-sm font-semibold text-ink">Sample Infographic Preview</div>
            <div className="text-xs text-ink-muted">
              Temporarily explore realistic Jan–Apr 2027 charts without overwriting your real entries.
            </div>
          </div>
          {isDemoMode ? (
            <button
              type="button"
              onClick={onExitDemo}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amberBrand-600 text-white text-xs font-semibold hover:bg-amberBrand-700"
            >
              Exit Preview Mode
            </button>
          ) : (
            <button
              type="button"
              onClick={onEnterDemo}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-borderc hover:bg-surface-muted text-xs font-semibold text-ink"
            >
              <Sparkles className="w-4 h-4 text-amberBrand-500" />
              Preview Demo Data
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-sm font-semibold text-coral-600">Reset All Planner Data</div>
            <div className="text-xs text-ink-muted">
              Clears all saved books, prayers, Hifz pages, habits, and audio books back to blank.
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              if (confirm('Are you sure you want to clear all 2027 planner data? Export a backup first if needed.')) {
                onResetAll();
                setStatusMsg('All data cleared — ready for a fresh start!');
              }
            }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-coral-500/40 text-coral-600 hover:bg-coral-50 text-xs font-semibold transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Clear All Data
          </button>
        </div>
      </SectionCard>
    </div>
  );
};
