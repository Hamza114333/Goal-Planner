import { useEffect, useMemo, useRef, useState } from 'react';
import { Menu, Download } from 'lucide-react';
import { DashboardView } from './components/dashboard/DashboardView';
import { AudioBooksEntryView } from './components/entries/AudioBooksEntryView';
import { BooksEntryView } from './components/entries/BooksEntryView';
import { FamilyEntryView } from './components/entries/FamilyEntryView';
import { HabitsEntryView } from './components/entries/HabitsEntryView';
import { HifzEntryView } from './components/entries/HifzEntryView';
import { PrayersEntryView } from './components/entries/PrayersEntryView';
import { SkillsEntryView } from './components/entries/SkillsEntryView';
import { WeightEntryView } from './components/entries/WeightEntryView';
import { Sidebar } from './components/layout/Sidebar';
import { InstallAppModal } from './components/pwa/InstallAppModal';
import { DailyCheckInModal } from './components/reminder/DailyCheckInModal';
import { SettingsView } from './components/settings/SettingsView';
import { ProgressWidgetCard, isValidWidgetKey } from './components/widgets/ProgressWidgetCard';
import { getOverallDashboardMetrics } from './utils/calculations';
import {
  createDefaultReminderSettings,
  createDemoPlannerData,
  createEmptyPlannerData,
} from './data/defaults';
import {
  DashboardWidgetKey,
  FamilyTab,
  HabitTab,
  NavSection,
  PLANNER_YEAR,
  PlannerData,
  ReminderSettings,
} from './types';
import {
  BeforeInstallPromptEvent,
  detectInstallPlatform,
  dismissAutoInstallBanner,
  getApkDownloadUrl,
  isStandaloneMode,
  shouldAutoShowInstallBanner,
  triggerApkDownload,
} from './utils/pwa';
import {
  clearReminderStateToday,
  markReminderDoneToday,
  shouldTriggerReminderNow,
  showReminderNotification,
  snoozeReminder,
} from './utils/reminder';
import { StorageBackend, loadPlannerData, savePlannerData } from './utils/storage';

const SECTION_TITLES: Record<NavSection, string> = {
  dashboard: 'Dashboard',
  books: 'Books Reading',
  prayers: 'Daily Prayers',
  hifz: 'Quran Hifz',
  habits: 'Tahajjud · Walk · Dars',
  audio: 'YouTube Audio Books',
  weight: 'Weight Goal (75 kg)',
  family: 'Family & Outings',
  skills: 'Monthly New Skills',
  settings: 'Backup & Settings',
};

export function App() {
  const [data, setData] = useState<PlannerData>(() => createEmptyPlannerData());
  const [loaded, setLoaded] = useState(false);
  const [backend, setBackend] = useState<StorageBackend>('browser');
  const [authRequired, setAuthRequired] = useState(false);
  const [serverMessage, setServerMessage] = useState<string | null>(null);
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved'>('idle');
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState<boolean>(() => isStandaloneMode());
  const [installModalOpen, setInstallModalOpen] = useState(false);
  const [apkDownloadStarted, setApkDownloadStarted] = useState(false);
  const [showAutoPrompt, setShowAutoPrompt] = useState(false);
  const [checkInOpen, setCheckInOpen] = useState(false);
  const [standaloneWidgetKey, setStandaloneWidgetKey] = useState<DashboardWidgetKey | null>(() => {
    try {
      const w = new URLSearchParams(window.location.search).get('widget');
      return isValidWidgetKey(w) ? w : null;
    } catch {
      return null;
    }
  });
  const reminderSettings: ReminderSettings = data.reminder || createDefaultReminderSettings();
  const widgetMetrics = useMemo(() => getOverallDashboardMetrics(data), [data]);
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [realDataBackup, setRealDataBackup] = useState<PlannerData | null>(null);

  const [active, setActive] = useState<NavSection>('dashboard');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem('planner_2027_theme') === 'dark';
    } catch {
      return false;
    }
  });

  // Navigation context hints
  const [navMonth, setNavMonth] = useState<number | undefined>(undefined);
  const [navDate, setNavDate] = useState<string | undefined>(undefined);
  const [navHabitTab, setNavHabitTab] = useState<HabitTab | undefined>(undefined);
  const [navFamilyTab, setNavFamilyTab] = useState<FamilyTab | undefined>(undefined);

  const saveTimerRef = useRef<number | null>(null);
  const skipNextSaveRef = useRef(true);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    try {
      localStorage.setItem('planner_2027_theme', darkMode ? 'dark' : 'light');
    } catch {
      // ignore
    }
  }, [darkMode]);

  // Capture PWA install prompt
  useEffect(() => {
    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    const handleInstalled = () => {
      setInstallPrompt(null);
      setIsInstalled(true);
      setShowAutoPrompt(false);
    };
    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleInstalled);
    };
  }, []);

  // Automatically surface the compact install action banner shortly after load when not installed
  useEffect(() => {
    if (isInstalled || !shouldAutoShowInstallBanner()) return;
    const timer = window.setTimeout(() => {
      setShowAutoPrompt(true);
    }, 1500);
    return () => window.clearTimeout(timer);
  }, [isInstalled]);

  const handleDownloadApk = () => {
    const apkUrl = getApkDownloadUrl();
    if (!apkUrl) return;
    const started = triggerApkDownload(apkUrl);
    if (started) {
      setApkDownloadStarted(true);
      setInstallModalOpen(true);
    }
  };

  const handlePromptNativeInstall = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    if (choice.outcome === 'accepted') {
      setIsInstalled(true);
      setInstallModalOpen(false);
      setShowAutoPrompt(false);
    }
    setInstallPrompt(null);
  };

  const handleInstallApp = async () => {
    setShowAutoPrompt(false);
    if (installPrompt && !isInstalled) {
      await handlePromptNativeInstall();
      return;
    }
    const apkUrl = getApkDownloadUrl();
    if (!isInstalled && apkUrl && detectInstallPlatform() === 'android') {
      handleDownloadApk();
      return;
    }
    setInstallModalOpen(true);
  };

  const reloadFromApi = async () => {
    const res = await loadPlannerData();
    skipNextSaveRef.current = true;
    setData(res.data);
    setBackend(res.backend);
    setAuthRequired(Boolean(res.authRequired));
    setServerMessage(res.serverMessage || null);
    setLoaded(true);
  };

  // Initial load from API or localStorage
  useEffect(() => {
    let activeFlag = true;
    loadPlannerData().then((res) => {
      if (!activeFlag) return;
      skipNextSaveRef.current = true;
      setData(res.data);
      setBackend(res.backend);
      setAuthRequired(Boolean(res.authRequired));
      setServerMessage(res.serverMessage || null);
      setLoaded(true);
    });
    return () => {
      activeFlag = false;
    };
  }, []);

  // Debounced auto-save (never overwrites real backend during demo preview)
  useEffect(() => {
    if (!loaded || isDemoMode) return;
    if (skipNextSaveRef.current) {
      skipNextSaveRef.current = false;
      return;
    }
    setSaveState('saving');
    if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    saveTimerRef.current = window.setTimeout(() => {
      savePlannerData(data).then((res) => {
        setBackend(res.backend);
        if (typeof res.authRequired === 'boolean') {
          setAuthRequired(res.authRequired);
        }
        setSaveState('saved');
      });
    }, 300);

    return () => {
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    };
  }, [data, loaded, isDemoMode]);

  const handleNavigate = (
    section: NavSection,
    opts?: { month?: number; date?: string; habitTab?: HabitTab; familyTab?: FamilyTab }
  ) => {
    setNavMonth(opts?.month);
    setNavDate(opts?.date);
    setNavHabitTab(opts?.habitTab);
    setNavFamilyTab(opts?.familyTab);
    setActive(section);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleEnterDemo = () => {
    if (isDemoMode) return;
    setRealDataBackup(data);
    setIsDemoMode(true);
    setData(createDemoPlannerData());
  };

  const handleExitDemo = () => {
    if (!isDemoMode) return;
    skipNextSaveRef.current = true;
    setIsDemoMode(false);
    setData(realDataBackup || createEmptyPlannerData());
    setRealDataBackup(null);
  };

  // Handle PWA shortcut deep links (?section=prayers, ?checkin=1)
  useEffect(() => {
    if (!loaded || standaloneWidgetKey) return;
    try {
      const params = new URLSearchParams(window.location.search);
      const sec = params.get('section') as NavSection | null;
      if (sec && sec in SECTION_TITLES) {
        setActive(sec);
      }
      if (params.get('checkin') === '1') {
        setCheckInOpen(true);
      }
    } catch {
      // ignore URL parsing errors
    }
  }, [loaded, standaloneWidgetKey]);

  // Daily Check-In reminder scheduler (checks on load, every 20s, and on tab focus)
  useEffect(() => {
    if (!loaded || isDemoMode || !reminderSettings.enabled) return;

    const checkReminder = () => {
      if (checkInOpen) return;
      if (shouldTriggerReminderNow(reminderSettings, new Date())) {
        setCheckInOpen(true);
        showReminderNotification(reminderSettings, () => setCheckInOpen(true));
      }
    };

    checkReminder();
    const interval = window.setInterval(checkReminder, 20_000);
    const onFocus = () => checkReminder();
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onFocus);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onFocus);
    };
  }, [loaded, isDemoMode, reminderSettings, checkInOpen]);

  const handleOpenCheckIn = (isTest = false) => {
    if (isTest) {
      clearReminderStateToday();
      showReminderNotification(reminderSettings, () => setCheckInOpen(true));
    }
    setCheckInOpen(true);
  };

  const handleSaveCheckIn = (patch: Partial<PlannerData>) => {
    handleUpdate(patch);
    markReminderDoneToday();
    setCheckInOpen(false);
  };

  const handleSnoozeReminder = () => {
    snoozeReminder(15);
    setCheckInOpen(false);
  };

  const handleSkipReminderToday = () => {
    markReminderDoneToday();
    setCheckInOpen(false);
  };

  const handleUpdate = (patch: Partial<PlannerData>) => {
    setData((prev) => ({
      ...prev,
      ...patch,
      updatedAt: new Date().toISOString(),
    }));
  };

  const handleImportData = (imported: PlannerData) => {
    if (isDemoMode) {
      setIsDemoMode(false);
      setRealDataBackup(null);
    }
    setData(imported);
  };

  const handleResetAll = () => {
    setIsDemoMode(false);
    setRealDataBackup(null);
    setData(createEmptyPlannerData());
  };

  if (!loaded) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-canvas">
        <div className="flex flex-col items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-emeraldBrand-600 text-amberBrand-100 font-display font-extrabold flex items-center justify-center text-lg animate-pulse">
            27
          </div>
          <div className="text-sm font-medium text-ink-muted">Loading {PLANNER_YEAR} Planner…</div>
        </div>
      </div>
    );
  }

  // Standalone single-goal widget view (/?widget=prayers, /?widget=overall, etc.)
  if (standaloneWidgetKey) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-canvas text-ink p-4 gap-4">
        <ProgressWidgetCard
          widgetKey={standaloneWidgetKey}
          data={data}
          metrics={widgetMetrics}
          standalone
          onOpen={(section) => {
            setStandaloneWidgetKey(null);
            setActive(section);
            window.history.replaceState({}, '', '/');
          }}
        />
        <button
          type="button"
          onClick={() => handleOpenCheckIn(false)}
          className="px-4 py-2 rounded-xl bg-emeraldBrand-600 text-white text-xs font-semibold hover:bg-emeraldBrand-700"
        >
          Log Daily Check-In
        </button>
        <DailyCheckInModal
          open={checkInOpen}
          data={data}
          settings={reminderSettings}
          onSave={handleSaveCheckIn}
          onSnooze={handleSnoozeReminder}
          onSkipToday={handleSkipReminderToday}
          onClose={() => setCheckInOpen(false)}
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex bg-canvas text-ink">
      <Sidebar
        active={active}
        onSelect={(s) => handleNavigate(s)}
        ownerName={data.ownerName}
        darkMode={darkMode}
        onToggleDark={() => setDarkMode((v) => !v)}
        backend={backend}
        saveState={saveState}
        isDemoMode={isDemoMode}
        isInstalled={isInstalled}
        reminderEnabled={reminderSettings.enabled}
        reminderTime={reminderSettings.time}
        onOpenCheckIn={() => handleOpenCheckIn(false)}
        onInstallApp={handleInstallApp}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Mobile header bar */}
        <header className="lg:hidden sticky top-0 z-30 flex items-center justify-between px-4 py-3 bg-surface/95 backdrop-blur-sm border-b border-borderc">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="p-2 -ml-1 rounded-xl hover:bg-surface-muted text-ink"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="font-display font-bold text-base text-ink truncate">
              {SECTION_TITLES[active]}
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleInstallApp}
              className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1.5 rounded-lg transition-colors ${
                isInstalled
                  ? 'bg-emeraldBrand-50 text-emeraldBrand-700 dark:bg-emeraldBrand-900/50 dark:text-emeraldBrand-200'
                  : 'bg-emeraldBrand-600 text-white hover:bg-emeraldBrand-700'
              }`}
              aria-label="Install app"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{isInstalled ? 'Installed' : 'Install'}</span>
            </button>
            <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-emeraldBrand-50 text-emeraldBrand-700 dark:bg-emeraldBrand-900/50 dark:text-emeraldBrand-200">
              {PLANNER_YEAR}
            </span>
          </div>
        </header>

        {/* Main view container */}
        <main className={`flex-1 px-4 sm:px-6 lg:px-8 py-6 ${isInstalled ? 'pb-8' : 'pb-24'} lg:py-8 max-w-[1440px] w-full mx-auto`}>
          {active === 'dashboard' && (
            <DashboardView
              data={data}
              isDemoMode={isDemoMode}
              onEnterDemo={handleEnterDemo}
              onExitDemo={handleExitDemo}
              onUpdateWidgets={(pinnedWidgets) => handleUpdate({ pinnedWidgets })}
              onNavigate={handleNavigate}
            />
          )}

          {active === 'books' && (
            <BooksEntryView
              books={data.books}
              initialMonth={navMonth}
              onChange={(books) => handleUpdate({ books })}
            />
          )}

          {active === 'prayers' && (
            <PrayersEntryView
              prayers={data.prayers}
              initialDate={navDate}
              onChange={(prayers) => handleUpdate({ prayers })}
            />
          )}

          {active === 'hifz' && (
            <HifzEntryView
              hifz={data.hifz}
              onChange={(hifz) => handleUpdate({ hifz })}
            />
          )}

          {active === 'habits' && (
            <HabitsEntryView
              tahajjud={data.tahajjud}
              walks={data.walks}
              dars={data.dars}
              initialTab={navHabitTab}
              initialMonth={navMonth}
              onChangeTahajjud={(tahajjud) => handleUpdate({ tahajjud })}
              onChangeWalks={(walks) => handleUpdate({ walks })}
              onChangeDars={(dars) => handleUpdate({ dars })}
            />
          )}

          {active === 'audio' && (
            <AudioBooksEntryView
              audioBooks={data.audioBooks}
              onChange={(audioBooks) => handleUpdate({ audioBooks })}
            />
          )}

          {active === 'weight' && (
            <WeightEntryView
              weight={data.weight}
              onChange={(weight) => handleUpdate({ weight })}
            />
          )}

          {active === 'family' && (
            <FamilyEntryView
              outings={data.outings}
              parentVisits={data.parentVisits}
              initialTab={navFamilyTab}
              onChangeOutings={(outings) => handleUpdate({ outings })}
              onChangeParentVisits={(parentVisits) => handleUpdate({ parentVisits })}
            />
          )}

          {active === 'skills' && (
            <SkillsEntryView
              skills={data.skills}
              initialMonth={navMonth}
              onChange={(skills) => handleUpdate({ skills })}
            />
          )}

          {active === 'settings' && (
            <SettingsView
              data={data}
              backend={backend}
              darkMode={darkMode}
              isDemoMode={isDemoMode}
              authRequired={authRequired}
              serverMessage={serverMessage}
              canInstallApp={Boolean(installPrompt) && !isInstalled}
              isInstalled={isInstalled}
              onInstallApp={handleInstallApp}
              onUpdateReminder={(reminder) => handleUpdate({ reminder })}
              onUpdateWidgets={(pinnedWidgets) => handleUpdate({ pinnedWidgets })}
              onOpenCheckIn={handleOpenCheckIn}
              onReloadFromApi={reloadFromApi}
              onToggleDark={() => setDarkMode((v) => !v)}
              onUpdateOwnerName={(ownerName) => handleUpdate({ ownerName })}
              onImportData={handleImportData}
              onEnterDemo={handleEnterDemo}
              onExitDemo={handleExitDemo}
              onResetAll={handleResetAll}
            />
          )}
        </main>
      </div>

      {/* Fixed bottom Install App bar shown on all non-installed mobile/tablet screens */}
      {!isInstalled && (
        <div
          className={`lg:hidden fixed bottom-0 inset-x-0 z-40 px-4 pt-2.5 bg-surface/95 backdrop-blur-md border-t transition-shadow ${
            showAutoPrompt
              ? 'border-emeraldBrand-500 shadow-[0_-10px_32px_rgba(15,110,86,0.22)]'
              : 'border-borderc shadow-[0_-6px_24px_rgba(0,0,0,0.08)]'
          }`}
          style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}
        >
          <div className="flex items-center justify-between gap-3 max-w-xl mx-auto">
            <div className="flex items-center gap-2.5 min-w-0">
              <img
                src="/icons/icon-192.png"
                alt="Goal Planner"
                className="w-9 h-9 rounded-xl shadow-sm shrink-0"
              />
              <div className="min-w-0">
                <div className="text-xs font-display font-bold text-ink truncate">
                  {showAutoPrompt ? 'Install Goal Planner Now' : 'Install Goal Planner'}
                </div>
                <div className="text-[11px] text-ink-muted truncate">
                  {installPrompt
                    ? 'Tap to install automatically'
                    : getApkDownloadUrl() && detectInstallPlatform() === 'android'
                    ? 'Tap to auto-download Android APK'
                    : 'Add to home screen for app mode'}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {showAutoPrompt && (
                <button
                  type="button"
                  onClick={() => {
                    dismissAutoInstallBanner();
                    setShowAutoPrompt(false);
                  }}
                  className="px-2.5 py-2 rounded-xl text-[11px] font-semibold text-ink-muted hover:bg-surface-muted"
                >
                  Later
                </button>
              )}
              <button
                type="button"
                onClick={handleInstallApp}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emeraldBrand-600 hover:bg-emeraldBrand-700 text-white text-xs font-semibold shadow-sm shrink-0 transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                Install App
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Auto-shown compact bottom-right desktop prompt when not installed */}
      {!isInstalled && showAutoPrompt && (
        <div className="hidden lg:flex fixed bottom-5 right-5 z-40 items-center gap-3 p-3.5 rounded-2xl bg-surface border border-emeraldBrand-300 dark:border-emeraldBrand-700 shadow-2xl max-w-sm">
          <img src="/icons/icon-192.png" alt="Goal Planner" className="w-10 h-10 rounded-xl shrink-0" />
          <div className="min-w-0 flex-1">
            <div className="text-xs font-display font-bold text-ink">Install Goal Planner App</div>
            <div className="text-[11px] text-ink-muted">
              {installPrompt ? '1-click install for instant desktop access.' : 'Quick access without browser tabs.'}
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                dismissAutoInstallBanner();
                setShowAutoPrompt(false);
              }}
              className="px-2 py-1.5 rounded-lg text-[11px] font-semibold text-ink-muted hover:bg-surface-muted"
            >
              Later
            </button>
            <button
              type="button"
              onClick={handleInstallApp}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emeraldBrand-600 hover:bg-emeraldBrand-700 text-white text-xs font-semibold"
            >
              <Download className="w-3.5 h-3.5" />
              Install
            </button>
          </div>
        </div>
      )}

      <InstallAppModal
        open={installModalOpen}
        onClose={() => setInstallModalOpen(false)}
        canPromptInstall={Boolean(installPrompt)}
        isInstalled={isInstalled}
        apkDownloadStarted={apkDownloadStarted}
        onPromptInstall={handlePromptNativeInstall}
        onDownloadApk={handleDownloadApk}
      />

      <DailyCheckInModal
        open={checkInOpen}
        data={data}
        settings={reminderSettings}
        onSave={handleSaveCheckIn}
        onSnooze={handleSnoozeReminder}
        onSkipToday={handleSkipReminderToday}
        onClose={() => setCheckInOpen(false)}
      />
    </div>
  );
}

export default App;
