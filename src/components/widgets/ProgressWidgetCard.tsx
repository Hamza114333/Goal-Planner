import React from 'react';
import {
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  GraduationCap,
  Headphones,
  Heart,
  LayoutDashboard,
  MoonStar,
  Scale,
  ScrollText,
  X,
} from 'lucide-react';
import {
  DashboardWidgetKey,
  NavSection,
  PRAYER_KEYS,
  PRAYER_LABELS,
  PlannerData,
} from '../../types';
import { getOverallDashboardMetrics } from '../../utils/calculations';
import { getDefaultDateIn2027 } from '../../utils/dates';
import { ProgressRing } from '../ui/ProgressRing';

export const WIDGET_CATALOG: {
  key: DashboardWidgetKey;
  label: string;
  desc: string;
  section: NavSection;
  color: string;
}[] = [
  { key: 'overall', label: 'Overall 2027 Score', desc: 'Combined progress ring across core goals', section: 'dashboard', color: '#0F6E56' },
  { key: 'prayers', label: 'Daily Prayers', desc: 'Consistency %, Jama’ah & today’s 5 prayers', section: 'prayers', color: '#0F6E56' },
  { key: 'hifz', label: 'Quran Hifz', desc: 'Memorized pages out of 180 (10 Paras)', section: 'hifz', color: '#197575' },
  { key: 'books', label: 'Books Reading', desc: 'Annual reading % & pages read', section: 'books', color: '#2B5B84' },
  { key: 'habits', label: 'Tahajjud · Walk · Dars', desc: 'Counts for all three daily habits', section: 'habits', color: '#B07D24' },
  { key: 'audio', label: 'YouTube Audio Books', desc: 'Chapters uploaded vs recorded', section: 'audio', color: '#BA5333' },
  { key: 'weight', label: 'Weight Goal', desc: 'Current weight vs target kg', section: 'weight', color: '#197575' },
  { key: 'family', label: 'Family & Outings', desc: 'Outings & parents visit days', section: 'family', color: '#B84A62' },
  { key: 'skills', label: 'New Skills (2/mo)', desc: 'Learned skills out of 24', section: 'skills', color: '#4A5596' },
];

export function isValidWidgetKey(value: string | null): value is DashboardWidgetKey {
  return Boolean(value && WIDGET_CATALOG.some((w) => w.key === value));
}

function getWidgetIcon(key: DashboardWidgetKey) {
  switch (key) {
    case 'overall':
      return <LayoutDashboard className="w-4 h-4" />;
    case 'prayers':
      return <CheckCircle2 className="w-4 h-4" />;
    case 'hifz':
      return <ScrollText className="w-4 h-4" />;
    case 'books':
      return <BookOpen className="w-4 h-4" />;
    case 'habits':
      return <MoonStar className="w-4 h-4" />;
    case 'audio':
      return <Headphones className="w-4 h-4" />;
    case 'weight':
      return <Scale className="w-4 h-4" />;
    case 'family':
      return <Heart className="w-4 h-4" />;
    case 'skills':
      return <GraduationCap className="w-4 h-4" />;
  }
}

interface ProgressWidgetCardProps {
  widgetKey: DashboardWidgetKey;
  data: PlannerData;
  metrics: ReturnType<typeof getOverallDashboardMetrics>;
  standalone?: boolean;
  editing?: boolean;
  onRemove?: () => void;
  onOpen?: (section: NavSection) => void;
}

export const ProgressWidgetCard: React.FC<ProgressWidgetCardProps> = ({
  widgetKey,
  data,
  metrics,
  standalone = false,
  editing = false,
  onRemove,
  onOpen,
}) => {
  const meta = WIDGET_CATALOG.find((w) => w.key === widgetKey)!;
  const todayKey = getDefaultDateIn2027();
  const todayPrayers = data.prayers[todayKey] || {};

  let valueText = '0%';
  let subText = '';
  let percent = 0;

  switch (widgetKey) {
    case 'overall':
      percent = metrics.overallPercent;
      valueText = `${metrics.overallPercent}%`;
      subText = `${metrics.books.completedBooks}/12 books · ${metrics.hifz.memorizedPages}/180 Hifz pages`;
      break;
    case 'prayers':
      percent = metrics.prayers.daysLogged > 0 ? metrics.prayers.consistencyPercent : 0;
      valueText = `${percent}%`;
      subText = `${metrics.prayers.daysLogged} days · ${metrics.prayers.totalJamaah} Jama'ah`;
      break;
    case 'hifz':
      percent = metrics.hifz.percent;
      valueText = `${metrics.hifz.memorizedPages}/180`;
      subText = `${metrics.hifz.completedParas}/10 Paras complete`;
      break;
    case 'books':
      percent = metrics.books.annualPercent;
      valueText = `${metrics.books.completedBooks}/12`;
      subText = `${metrics.books.totalPagesRead.toLocaleString()} pages read`;
      break;
    case 'habits': {
      const total =
        metrics.tahajjud.totalNights + metrics.walk.totalDays + metrics.dars.totalSessions;
      percent = Math.min(100, Math.round((total / 365) * 100));
      valueText = `${total}`;
      subText = `${metrics.tahajjud.totalNights}T · ${metrics.walk.totalDays}W · ${metrics.dars.totalSessions}D`;
      break;
    }
    case 'audio':
      percent = metrics.audio.annualPercent;
      valueText = `${metrics.audio.totalUploaded}/${metrics.audio.totalChapters || 0}`;
      subText = `${metrics.audio.booksAdded}/6 books planned`;
      break;
    case 'weight':
      percent = metrics.weight.progressPercent;
      valueText =
        metrics.weight.currentKg !== null ? `${metrics.weight.currentKg} kg` : `-- kg`;
      subText = `Target: ${metrics.weight.targetKg} kg`;
      break;
    case 'family': {
      const total = metrics.family.totalOutings + metrics.family.totalVisits;
      percent = Math.min(100, total * 5);
      valueText = `${metrics.family.totalOutings}`;
      subText = `Outings · ${metrics.family.visitDaysTotal} visit days`;
      break;
    }
    case 'skills':
      percent = metrics.skills.annualPercent;
      valueText = `${metrics.skills.learnedCount}/24`;
      subText = `${metrics.skills.learningCount} learning now`;
      break;
  }

  return (
    <div
      className={`relative rounded-2xl bg-surface border border-borderc shadow-card transition-all ${
        standalone ? 'p-6 max-w-sm w-full' : 'p-4 hover:border-emeraldBrand-300 dark:hover:border-emeraldBrand-700'
      }`}
    >
      {editing && onRemove && (
        <button
          type="button"
          onClick={onRemove}
          className="absolute top-2.5 right-2.5 p-1 rounded-lg bg-coral-50 text-coral-600 hover:bg-coral-100"
          aria-label={`Remove ${meta.label} widget`}
        >
          <X className="w-3.5 h-3.5" />
        </button>
      )}

      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-ink-muted">
            <span style={{ color: meta.color }}>{getWidgetIcon(widgetKey)}</span>
            <span className="truncate">{meta.label}</span>
          </div>
          <div className={`font-display font-extrabold text-ink tabular-nums ${standalone ? 'text-3xl' : 'text-xl'}`}>
            {valueText}
          </div>
          <div className="text-[11px] text-ink-muted truncate">{subText}</div>
        </div>
        <ProgressRing
          percent={percent}
          size={standalone ? 64 : 46}
          strokeWidth={standalone ? 6 : 5}
          color={meta.color}
          label={`${percent}%`}
        />
      </div>

      {widgetKey === 'prayers' && (
        <div className="flex items-center gap-1.5 mt-3 pt-2.5 border-t border-borderc/70">
          {PRAYER_KEYS.map((k) => {
            const st = todayPrayers[k];
            const cls =
              st === 'jamaah'
                ? 'bg-emeraldBrand-600 text-white'
                : st === 'prayed'
                ? 'bg-tealBrand-600 text-white'
                : st === 'qaza'
                ? 'bg-amberBrand-500 text-white'
                : st === 'missed'
                ? 'bg-coral-500 text-white'
                : 'bg-surface-muted text-ink-muted';
            return (
              <span
                key={k}
                title={`${PRAYER_LABELS[k].name}: ${st || 'none'}`}
                className={`flex-1 text-center py-0.5 rounded-md text-[10px] font-bold ${cls}`}
              >
                {PRAYER_LABELS[k].short}
              </span>
            );
          })}
        </div>
      )}

      {!editing && onOpen && (
        <button
          type="button"
          onClick={() => onOpen(meta.section)}
          className="mt-3 w-full inline-flex items-center justify-between text-[11px] font-semibold text-emeraldBrand-700 dark:text-emeraldBrand-200 hover:underline"
        >
          <span>{standalone ? 'Open Full Planner' : `Open ${meta.label}`}</span>
          <ArrowUpRight className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
};
