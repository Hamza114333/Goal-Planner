import React, { useRef, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  Database,
  Download,
  KeyRound,
  Moon,
  Smartphone,
  Sparkles,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react';
import { PlannerData } from '../../types';
import { getApkDownloadUrl, isIosDevice } from '../../utils/pwa';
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
  const apkUrl = getApkDownloadUrl();
  const isIos = isIosDevice();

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
            <div className="text-sm font-semibold text-ink">Android APK</div>
            <p className="text-xs text-ink-muted">
              {apkUrl
                ? 'Download and install the Android APK package directly.'
                : 'No APK file is configured yet. Once you provide your APK file or release URL, set VITE_APK_URL to enable direct download.'}
            </p>
            {apkUrl ? (
              <a
                href={apkUrl}
                download
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-sapphire-600 text-white text-xs font-semibold hover:bg-sapphire-700 transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                Download Android APK
              </a>
            ) : (
              <span className="inline-flex items-center px-3 py-1.5 rounded-lg bg-surface-muted text-ink-muted text-[11px] font-semibold">
                Pending APK upload
              </span>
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
