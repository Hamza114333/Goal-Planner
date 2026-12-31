import React from 'react';
import {
  AlarmClock,
  BookOpen,
  CalendarHeart,
  CheckCircle2,
  Database,
  Download,
  GraduationCap,
  Headphones,
  Heart,
  LayoutDashboard,
  Moon,
  Scale,
  ScrollText,
  Settings,
  Sun,
  X,
} from 'lucide-react';
import { NavSection, PLANNER_YEAR } from '../../types';
import { formatTime12h } from '../../utils/reminder';
import { StorageBackend } from '../../utils/storage';

interface SidebarProps {
  active: NavSection;
  onSelect: (section: NavSection) => void;
  ownerName: string;
  darkMode: boolean;
  onToggleDark: () => void;
  backend: StorageBackend;
  saveState: 'idle' | 'saving' | 'saved';
  isDemoMode: boolean;
  isInstalled: boolean;
  reminderEnabled: boolean;
  reminderTime: string;
  onOpenCheckIn: () => void;
  onInstallApp: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const OVERVIEW_ITEMS: { id: NavSection; label: string; icon: React.ReactNode; desc: string }[] = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    icon: <LayoutDashboard className="w-[18px] h-[18px]" />,
    desc: 'All infographics',
  },
];

const ENTRY_ITEMS: { id: NavSection; label: string; icon: React.ReactNode; accent: string }[] = [
  {
    id: 'books',
    label: 'Books Reading',
    icon: <BookOpen className="w-[18px] h-[18px]" />,
    accent: 'text-sapphire-600 dark:text-sapphire-100',
  },
  {
    id: 'prayers',
    label: 'Daily Prayers',
    icon: <CheckCircle2 className="w-[18px] h-[18px]" />,
    accent: 'text-emeraldBrand-600 dark:text-emeraldBrand-200',
  },
  {
    id: 'hifz',
    label: 'Quran Hifz',
    icon: <ScrollText className="w-[18px] h-[18px]" />,
    accent: 'text-emeraldBrand-700 dark:text-emeraldBrand-200',
  },
  {
    id: 'habits',
    label: 'Tahajjud · Walk · Dars',
    icon: <CalendarHeart className="w-[18px] h-[18px]" />,
    accent: 'text-amberBrand-600 dark:text-amberBrand-100',
  },
  {
    id: 'audio',
    label: 'YouTube Audio',
    icon: <Headphones className="w-[18px] h-[18px]" />,
    accent: 'text-coral-600 dark:text-coral-100',
  },
  {
    id: 'weight',
    label: 'Weight Goal (75 kg)',
    icon: <Scale className="w-[18px] h-[18px]" />,
    accent: 'text-tealBrand-600 dark:text-tealBrand-100',
  },
  {
    id: 'family',
    label: 'Family & Outings',
    icon: <Heart className="w-[18px] h-[18px]" />,
    accent: 'text-[#B84A62] dark:text-[#F09BB0]',
  },
  {
    id: 'skills',
    label: 'New Skills (2/mo)',
    icon: <GraduationCap className="w-[18px] h-[18px]" />,
    accent: 'text-[#4A5596] dark:text-[#B9C1F2]',
  },
];

export const Sidebar: React.FC<SidebarProps> = ({
  active,
  onSelect,
  ownerName,
  darkMode,
  onToggleDark,
  backend,
  saveState,
  isDemoMode,
  isInstalled,
  reminderEnabled,
  reminderTime,
  onOpenCheckIn,
  onInstallApp,
  mobileOpen,
  onCloseMobile,
}) => {
  const handleSelect = (id: NavSection) => {
    onSelect(id);
    onCloseMobile();
  };

  const content = (
    <div className="h-full flex flex-col bg-surface border-r border-borderc select-none">
      {/* Brand header */}
      <div className="px-5 pt-6 pb-5 border-b border-borderc/80 flex items-center justify-between gap-2">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emeraldBrand-600 to-emeraldBrand-900 flex items-center justify-center shadow-sm shrink-0">
            <span className="font-display font-extrabold text-sm text-amberBrand-100 tracking-tight">27</span>
          </div>
          <div className="min-w-0">
            <div className="font-display font-bold text-[15px] text-ink truncate leading-tight">
              {ownerName}
            </div>
            <div className="text-[11px] font-medium text-ink-muted flex items-center gap-1.5 mt-0.5">
              <span>Year {PLANNER_YEAR}</span>
              <span className="w-1 h-1 rounded-full bg-amberBrand-500" />
              <span>Goals & Ibadah</span>
            </div>
          </div>
        </div>
        <button
          onClick={onCloseMobile}
          className="lg:hidden p-1.5 rounded-lg text-ink-muted hover:bg-surface-muted"
          aria-label="Close menu"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-5 space-y-6">
        <div>
          <div className="px-3 mb-2 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-ink-muted">
            Overview
          </div>
          <div className="space-y-1">
            {OVERVIEW_ITEMS.map((item) => {
              const isActive = active === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleSelect(item.id)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                    isActive
                      ? 'bg-emeraldBrand-600 text-white shadow-sm'
                      : 'text-ink hover:bg-surface-muted'
                  }`}
                >
                  <span className={isActive ? 'text-white' : 'text-emeraldBrand-600'}>{item.icon}</span>
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
            <button
              onClick={() => {
                onOpenCheckIn();
                onCloseMobile();
              }}
              className="w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-sm font-medium bg-emeraldBrand-50 text-emeraldBrand-800 dark:bg-emeraldBrand-900/40 dark:text-emeraldBrand-100 border border-emeraldBrand-200/80 dark:border-emeraldBrand-700/60 hover:opacity-95 transition-all"
            >
              <span className="flex items-center gap-3 min-w-0">
                <AlarmClock className="w-[18px] h-[18px] text-emeraldBrand-600 dark:text-emeraldBrand-200 shrink-0" />
                <span className="truncate">Daily Check-In</span>
              </span>
              {reminderEnabled && (
                <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-emeraldBrand-600 text-white shrink-0">
                  {formatTime12h(reminderTime)}
                </span>
              )}
            </button>
          </div>
        </div>

        <div>
          <div className="px-3 mb-2 flex items-center justify-between">
            <span className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-ink-muted">
              Data Entry
            </span>
            <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-surface-muted text-ink-muted">
              8 Modules
            </span>
          </div>
          <div className="space-y-1">
            {ENTRY_ITEMS.map((item) => {
              const isActive = active === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleSelect(item.id)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                    isActive
                      ? 'bg-emeraldBrand-50 text-emeraldBrand-700 dark:bg-emeraldBrand-900/40 dark:text-emeraldBrand-100 ring-1 ring-emeraldBrand-200 dark:ring-emeraldBrand-700/60'
                      : 'text-ink/85 hover:bg-surface-muted hover:text-ink'
                  }`}
                >
                  <span className={isActive ? 'text-emeraldBrand-600 dark:text-emeraldBrand-200' : item.accent}>
                    {item.icon}
                  </span>
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
            <button
              onClick={() => {
                onOpenCheckIn();
                onCloseMobile();
              }}
              className="w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-sm font-medium bg-emeraldBrand-50 text-emeraldBrand-800 dark:bg-emeraldBrand-900/40 dark:text-emeraldBrand-100 border border-emeraldBrand-200/80 dark:border-emeraldBrand-700/60 hover:opacity-95 transition-all"
            >
              <span className="flex items-center gap-3 min-w-0">
                <AlarmClock className="w-[18px] h-[18px] text-emeraldBrand-600 dark:text-emeraldBrand-200 shrink-0" />
                <span className="truncate">Daily Check-In</span>
              </span>
              {reminderEnabled && (
                <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-emeraldBrand-600 text-white shrink-0">
                  {formatTime12h(reminderTime)}
                </span>
              )}
            </button>
          </div>
        </div>

        <div>
          <div className="px-3 mb-2 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-ink-muted">
            System
          </div>
          <button
            onClick={() => handleSelect('settings')}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
              active === 'settings'
                ? 'bg-surface-muted text-ink ring-1 ring-borderc'
                : 'text-ink-muted hover:bg-surface-muted hover:text-ink'
            }`}
          >
            <Settings className="w-[18px] h-[18px]" />
            <span>Backup & Settings</span>
          </button>
        </div>
      </nav>

      {/* Footer status & theme toggle */}
      <div className="p-4 border-t border-borderc/80 space-y-3">
        <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-surface-muted/80 border border-borderc/70">
          <div className="flex items-center gap-2 min-w-0">
            <Database
              className={`w-3.5 h-3.5 shrink-0 ${
                isDemoMode
                  ? 'text-amberBrand-600'
                  : saveState === 'saving'
                  ? 'text-sapphire-500 animate-pulse'
                  : 'text-emeraldBrand-600'
              }`}
            />
            <span className="text-[11px] font-medium text-ink-muted truncate">
              {isDemoMode
                ? 'Demo preview (unsaved)'
                : saveState === 'saving'
                ? 'Saving changes…'
                : backend === 'mongodb'
                ? 'Synced to MongoDB'
                : backend === 'disk'
                ? 'Auto-saved to disk'
                : 'Saved in browser'}
            </span>
          </div>
        </div>

        <button
          onClick={onInstallApp}
          className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl transition-colors text-xs font-semibold shadow-sm ${
            isInstalled
              ? 'bg-emeraldBrand-50 text-emeraldBrand-700 border border-emeraldBrand-200 dark:bg-emeraldBrand-900/40 dark:text-emeraldBrand-200 dark:border-emeraldBrand-700/60'
              : 'bg-emeraldBrand-600 text-white hover:bg-emeraldBrand-700'
          }`}
        >
          <span>{isInstalled ? 'App Installed' : 'Install App'}</span>
          {isInstalled ? <CheckCircle2 className="w-4 h-4" /> : <Download className="w-4 h-4" />}
        </button>

        <button
          onClick={onToggleDark}
          className="w-full flex items-center justify-between px-3 py-2 rounded-xl border border-borderc hover:bg-surface-muted transition-colors text-xs font-medium text-ink-muted hover:text-ink"
        >
          <span>{darkMode ? 'Light Editorial Theme' : 'Calm Dark Theme'}</span>
          {darkMode ? <Sun className="w-4 h-4 text-amberBrand-500" /> : <Moon className="w-4 h-4" />}
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop fixed rail */}
      <aside className="hidden lg:block w-[264px] shrink-0 h-screen sticky top-0">{content}</aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-[2px]"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 w-[272px] max-w-[85vw] h-full shadow-2xl">{content}</div>
        </div>
      )}
    </>
  );
};
