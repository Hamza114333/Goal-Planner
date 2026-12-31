import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Footprints,
  GraduationCap,
  Headphones,
  Heart,
  Home,
  LayoutGrid,
  MoonStar,
  Plus,
  Scale,
  ScrollText,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  DashboardWidgetKey,
  FamilyTab,
  HabitTab,
  MONTH_NAMES,
  MONTH_SHORT,
  NavSection,
  PLANNER_YEAR,
  PRAYER_KEYS,
  PRAYER_LABELS,
  PlannerData,
} from '../../types';
import {
  getAudioBookCounts,
  getBookPagesRead,
  getBookPercent,
  getOverallDashboardMetrics,
  getPrayerSummary,
  getVisitDays,
} from '../../utils/calculations';
import { formatDisplayDate } from '../../utils/dates';
import { ProgressRing } from '../ui/ProgressRing';
import { SectionCard, SectionHeader } from '../ui/SectionCard';
import { createDefaultPinnedWidgets } from '../../data/defaults';
import { ProgressWidgetCard, WIDGET_CATALOG } from '../widgets/ProgressWidgetCard';
import { HabitMiniYearGrid } from './HabitMiniYearGrid';
import { PrayerHeatmap } from './PrayerHeatmap';

interface DashboardViewProps {
  data: PlannerData;
  isDemoMode: boolean;
  onEnterDemo: () => void;
  onExitDemo: () => void;
  onUpdateWidgets: (widgets: DashboardWidgetKey[]) => void;
  onNavigate: (
    section: NavSection,
    opts?: { month?: number; date?: string; habitTab?: HabitTab; familyTab?: FamilyTab }
  ) => void;
}

const CHART_TOOLTIP_STYLE = {
  backgroundColor: 'var(--bg-surface)',
  border: '1px solid var(--border-color)',
  borderRadius: '12px',
  boxShadow: '0 8px 24px rgba(15, 23, 20, 0.08)',
  color: 'var(--text-primary)',
  fontSize: '12px',
};

export const DashboardView: React.FC<DashboardViewProps> = ({
  data,
  isDemoMode,
  onEnterDemo,
  onExitDemo,
  onUpdateWidgets,
  onNavigate,
}) => {
  const [prayerScope, setPrayerScope] = useState<'all' | number>('all');
  const [editingWidgets, setEditingWidgets] = useState(false);
  const pinnedWidgets = data.pinnedWidgets ?? createDefaultPinnedWidgets();

  const toggleWidget = (key: DashboardWidgetKey) => {
    const exists = pinnedWidgets.includes(key);
    onUpdateWidgets(
      exists ? pinnedWidgets.filter((k) => k !== key) : [...pinnedWidgets, key]
    );
  };

  const metrics = useMemo(() => getOverallDashboardMetrics(data), [data]);
  const prayerView = useMemo(
    () => getPrayerSummary(data.prayers, prayerScope),
    [data.prayers, prayerScope]
  );

  const isBrandNew =
    !isDemoMode &&
    data.books.length === 0 &&
    metrics.prayers.daysLogged === 0 &&
    metrics.hifz.memorizedPages === 0 &&
    metrics.hifz.inProgressPages === 0 &&
    metrics.audio.booksAdded === 0 &&
    metrics.tahajjud.totalNights === 0 &&
    metrics.walk.totalDays === 0 &&
    metrics.dars.totalSessions === 0 &&
    metrics.weight.entriesCount === 0 &&
    metrics.family.totalOutings === 0 &&
    metrics.family.totalVisits === 0 &&
    metrics.skills.totalNamed === 0;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Demo mode banner */}
      {isDemoMode && (
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-amberBrand-50 dark:bg-amberBrand-700/20 border border-amberBrand-500/30 text-sm">
          <div className="flex items-center gap-2.5 text-amberBrand-700 dark:text-amberBrand-100">
            <Sparkles className="w-4 h-4 shrink-0" />
            <span>
              <strong>Preview Mode:</strong> Showing sample Jan–Apr 2027 progress. Your real saved data is untouched.
            </span>
          </div>
          <button
            onClick={onExitDemo}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amberBrand-600 text-white text-xs font-semibold hover:bg-amberBrand-700 transition-colors"
          >
            <X className="w-3.5 h-3.5" />
            Exit Preview
          </button>
        </div>
      )}

      {/* Pinned Home Screen Widgets */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-ink-muted">
            <LayoutGrid className="w-3.5 h-3.5 text-emeraldBrand-600" />
            <span>Pinned Progress Widgets</span>
          </div>
          <button
            type="button"
            onClick={() => setEditingWidgets((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold transition-colors ${
              editingWidgets
                ? 'bg-emeraldBrand-600 text-white border-emeraldBrand-600'
                : 'bg-surface border-borderc text-ink hover:bg-surface-muted'
            }`}
          >
            <Plus className="w-3.5 h-3.5" />
            {editingWidgets ? 'Done Editing' : 'Add / Customize Widgets'}
          </button>
        </div>

        {editingWidgets && (
          <div className="p-3.5 rounded-2xl bg-surface border border-borderc flex flex-wrap gap-2">
            {WIDGET_CATALOG.map((item) => {
              const pinned = pinnedWidgets.includes(item.key);
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => toggleWidget(item.key)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold transition-colors ${
                    pinned
                      ? 'bg-emeraldBrand-50 border-emeraldBrand-300 text-emeraldBrand-800 dark:bg-emeraldBrand-900/40 dark:border-emeraldBrand-700 dark:text-emeraldBrand-100'
                      : 'bg-canvas border-borderc text-ink-muted hover:text-ink'
                  }`}
                >
                  <span>{pinned ? '✓' : '+'}</span>
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        )}

        {pinnedWidgets.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
            {pinnedWidgets.map((wKey) => (
              <ProgressWidgetCard
                key={wKey}
                widgetKey={wKey}
                data={data}
                metrics={metrics}
                editing={editingWidgets}
                onRemove={() => toggleWidget(wKey)}
                onOpen={(section) => onNavigate(section)}
              />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-borderc bg-surface/60 px-4 py-5 text-center text-xs text-ink-muted">
            No widgets pinned yet. Click <strong>Add / Customize Widgets</strong> above to pin your Dashboard or any progress goal here.
          </div>
        )}
      </section>

      {/* Executive Hero */}
      <section className="relative overflow-hidden rounded-3xl bg-surface border border-borderc shadow-card p-6 sm:p-8 hero-lattice">
        <div className="absolute -right-16 -top-16 w-64 h-64 rounded-full bg-emeraldBrand-100/50 dark:bg-emeraldBrand-900/30 blur-3xl pointer-events-none" />
        <div className="absolute -left-16 -bottom-20 w-64 h-64 rounded-full bg-amberBrand-100/45 dark:bg-amberBrand-700/15 blur-3xl pointer-events-none" />

        <div className="relative flex flex-col xl:flex-row xl:items-center justify-between gap-8">
          <div className="space-y-4 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emeraldBrand-50 dark:bg-emeraldBrand-900/50 border border-emeraldBrand-200/80 dark:border-emeraldBrand-700/50 text-emeraldBrand-700 dark:text-emeraldBrand-200 text-xs font-semibold tracking-wide">
              <span className="w-2 h-2 rounded-full bg-emeraldBrand-500" />
              Annual Personal Growth Dashboard · {PLANNER_YEAR}
            </div>
            <div>
              <h1 className="font-display font-extrabold text-3xl sm:text-4xl text-ink tracking-tight leading-[1.15]">
                Your {PLANNER_YEAR} Journey at a Glance
              </h1>
              <p className="text-ink-muted text-sm sm:text-[15px] mt-2 leading-relaxed">
                Read 12 books, guard 5 daily prayers, memorize 10 Paras, reach {metrics.weight.targetKg} kg, publish 6 YouTube audio books, learn 24 new skills, and nurture Ibadah &amp; family time.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                onClick={() => onNavigate('prayers')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emeraldBrand-600 text-white text-sm font-semibold shadow-sm hover:bg-emeraldBrand-700 transition-all"
              >
                Log Today&apos;s Entry
                <ArrowRight className="w-4 h-4" />
              </button>
              {isBrandNew && (
                <button
                  onClick={onEnterDemo}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-surface border border-borderc text-ink text-sm font-semibold hover:bg-surface-muted transition-all"
                >
                  <Sparkles className="w-4 h-4 text-amberBrand-500" />
                  Preview Sample Infographics
                </button>
              )}
              {!isBrandNew && !isDemoMode && (
                <button
                  onClick={() => onNavigate('books')}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-surface border border-borderc text-ink text-sm font-semibold hover:bg-surface-muted transition-all"
                >
                  Manage Books &amp; Goals
                </button>
              )}
            </div>
          </div>

          {/* Overall score ring + 6 pillars */}
          <div className="flex flex-col sm:flex-row items-center gap-6 bg-surface/90 dark:bg-surface/80 backdrop-blur-sm border border-borderc rounded-2xl p-5 shrink-0">
            <ProgressRing
              percent={metrics.overallPercent}
              size={134}
              strokeWidth={12}
              color="#0F6E56"
              sublabel="2027 SCORE"
            />
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-5 gap-y-3 min-w-[240px]">
              {[
                { label: 'Books', val: `${metrics.books.annualPercent}%`, sub: `${metrics.books.completedBooks}/12 done`, color: 'bg-sapphire-500' },
                { label: 'Prayers', val: `${metrics.prayers.consistencyPercent}%`, sub: `${metrics.prayers.perfectDays} full days`, color: 'bg-emeraldBrand-600' },
                { label: 'Hifz', val: `${metrics.hifz.percent}%`, sub: `${metrics.hifz.memorizedPages}/180 pg`, color: 'bg-emeraldBrand-500' },
                { label: 'Audio Books', val: `${metrics.audio.annualPercent}%`, sub: `${metrics.audio.booksCompleted}/6 live`, color: 'bg-coral-500' },
                {
                  label: `Weight`,
                  val: `${metrics.weight.progressPercent}%`,
                  sub: metrics.weight.currentKg !== null ? `${metrics.weight.currentKg}→${metrics.weight.targetKg}kg` : `Goal ${metrics.weight.targetKg}kg`,
                  color: 'bg-tealBrand-500',
                },
                { label: 'Skills', val: `${metrics.skills.annualPercent}%`, sub: `${metrics.skills.learnedCount}/24 learned`, color: 'bg-[#4A5596]' },
              ].map((p) => (
                <div key={p.label}>
                  <div className="flex items-center gap-1.5 text-[11px] font-medium text-ink-muted">
                    <span className={`w-2 h-2 rounded-full ${p.color}`} />
                    {p.label}
                  </div>
                  <div className="font-display font-bold text-lg tabular-nums text-ink leading-tight mt-0.5">
                    {p.val}
                  </div>
                  <div className="text-[10.5px] text-ink-muted tabular-nums">{p.sub}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Top KPI Quick-Links Strip */}
      <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
        {[
          {
            label: 'Pages Read',
            value: metrics.books.totalPagesRead.toLocaleString(),
            hint: `${metrics.books.totalBooksAdded} books added`,
            icon: <BookOpen className="w-4 h-4" />,
            tone: 'bg-sapphire-50 text-sapphire-600 dark:bg-sapphire-700/25 dark:text-sapphire-100',
            onClick: () => onNavigate('books'),
          },
          {
            label: 'Prayers Logged',
            value: metrics.prayers.totalCompleted.toLocaleString(),
            hint: `${metrics.prayers.bestStreak}d best 5/5 streak`,
            icon: <CheckCircle2 className="w-4 h-4" />,
            tone: 'bg-emeraldBrand-50 text-emeraldBrand-600 dark:bg-emeraldBrand-900/40 dark:text-emeraldBrand-200',
            onClick: () => onNavigate('prayers'),
          },
          {
            label: 'Hifz Pages',
            value: `${metrics.hifz.memorizedPages}/180`,
            hint: `${metrics.hifz.completedParas}/10 Paras done`,
            icon: <ScrollText className="w-4 h-4" />,
            tone: 'bg-emeraldBrand-50 text-emeraldBrand-700 dark:bg-emeraldBrand-900/40 dark:text-emeraldBrand-200',
            onClick: () => onNavigate('hifz'),
          },
          {
            label: 'Tahajjud',
            value: String(metrics.tahajjud.totalNights),
            hint: `nights · ${metrics.tahajjud.bestStreak}d streak`,
            icon: <MoonStar className="w-4 h-4" />,
            tone: 'bg-amberBrand-50 text-amberBrand-600 dark:bg-amberBrand-700/25 dark:text-amberBrand-100',
            onClick: () => onNavigate('habits', { habitTab: 'tahajjud' }),
          },
          {
            label: 'Walk Days',
            value: String(metrics.walk.totalDays),
            hint: metrics.walk.totalKm > 0 ? `${metrics.walk.totalKm} km logged` : `${metrics.walk.bestStreak}d streak`,
            icon: <Footprints className="w-4 h-4" />,
            tone: 'bg-tealBrand-50 text-tealBrand-600 dark:bg-tealBrand-600/25 dark:text-tealBrand-100',
            onClick: () => onNavigate('habits', { habitTab: 'walk' }),
          },
          {
            label: 'Dars-e-Quran',
            value: String(metrics.dars.totalSessions),
            hint: `sessions attended`,
            icon: <Users className="w-4 h-4" />,
            tone: 'bg-plum-50 text-plum-600 dark:bg-plum-600/25 dark:text-plum-100',
            onClick: () => onNavigate('habits', { habitTab: 'dars' }),
          },
          {
            label: 'Audio Uploaded',
            value: `${metrics.audio.totalUploaded}`,
            hint: `${metrics.audio.booksCompleted}/6 books complete`,
            icon: <Headphones className="w-4 h-4" />,
            tone: 'bg-coral-50 text-coral-600 dark:bg-coral-700/25 dark:text-coral-100',
            onClick: () => onNavigate('audio'),
          },
          {
            label: `Weight (Goal ${metrics.weight.targetKg}kg)`,
            value: metrics.weight.currentKg !== null ? `${metrics.weight.currentKg}kg` : '—',
            hint: metrics.weight.currentKg !== null ? `${metrics.weight.remainingKg}kg left` : 'Add starting weight',
            icon: <Scale className="w-4 h-4" />,
            tone: 'bg-tealBrand-50 text-tealBrand-600 dark:bg-tealBrand-600/25 dark:text-tealBrand-100',
            onClick: () => onNavigate('weight'),
          },
          {
            label: 'Outings & Visits',
            value: String(metrics.family.totalOutings),
            hint: `${metrics.family.visitDaysTotal}d parents stay`,
            icon: <Heart className="w-4 h-4" />,
            tone: 'bg-[#FDF1F4] text-[#B84A62] dark:bg-[#B84A62]/25 dark:text-[#F09BB0]',
            onClick: () => onNavigate('family'),
          },
          {
            label: 'Skills Learned',
            value: `${metrics.skills.learnedCount}/24`,
            hint: `${metrics.skills.learningCount} in progress`,
            icon: <GraduationCap className="w-4 h-4" />,
            tone: 'bg-[#EEF0F9] text-[#4A5596] dark:bg-[#4A5596]/30 dark:text-[#B9C1F2]',
            onClick: () => onNavigate('skills'),
          },
        ].map((kpi) => (
          <button
            key={kpi.label}
            type="button"
            onClick={kpi.onClick}
            className="text-left bg-surface border border-borderc rounded-2xl p-4 shadow-card hover:shadow-card-hover hover:-translate-y-0.5 transition-all group"
          >
            <div className="flex items-center justify-between mb-3">
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${kpi.tone}`}>
                {kpi.icon}
              </div>
              <ArrowRight className="w-3.5 h-3.5 text-ink-muted opacity-0 group-hover:opacity-100 -translate-x-1 group-hover:translate-x-0 transition-all" />
            </div>
            <div className="font-display font-bold text-2xl tabular-nums text-ink leading-none">
              {kpi.value}
            </div>
            <div className="text-xs font-semibold text-ink/80 mt-1.5">{kpi.label}</div>
            <div className="text-[11px] text-ink-muted mt-0.5 truncate">{kpi.hint}</div>
          </button>
        ))}
      </section>

      {/* ==================== 1. BOOKS READING INFOGRAPHIC ==================== */}
      <SectionCard>
        <SectionHeader
          icon={<BookOpen className="w-5 h-5" />}
          iconBg="bg-sapphire-50 text-sapphire-600 dark:bg-sapphire-700/25 dark:text-sapphire-100"
          title="12-Month Reading Challenge"
          subtitle="One book every month — progress calculated live from pages logged"
          badge={
            <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-sapphire-50 text-sapphire-700 dark:bg-sapphire-700/30 dark:text-sapphire-100 tabular-nums">
              {metrics.books.completedBooks} / 12 Books Finished
            </span>
          }
          action={
            <button
              onClick={() => onNavigate('books')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-borderc hover:bg-surface-muted text-xs font-semibold text-ink transition-colors"
            >
              Add / Log Pages
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          }
        />

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          {/* 12 Monthly Infographic Book Cards */}
          <div className="xl:col-span-8 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {MONTH_SHORT.map((mLabel, idx) => {
              const month = idx + 1;
              const book = data.books.find((b) => b.month === month);
              const read = book ? getBookPagesRead(book) : 0;
              const pct = book ? getBookPercent(book) : 0;
              const isDone = book && pct >= 100;

              return (
                <button
                  key={mLabel}
                  type="button"
                  onClick={() => onNavigate('books', { month })}
                  className={`relative h-full flex flex-col justify-between text-left p-3.5 rounded-2xl border transition-all group overflow-hidden ${
                    book
                      ? 'bg-surface border-borderc hover:shadow-card-hover hover:-translate-y-0.5'
                      : 'bg-surface-muted/50 border-dashed border-borderc hover:bg-surface-muted'
                  }`}
                >
                  {/* Colored spine strip */}
                  <div
                    className="absolute left-0 top-0 bottom-0 w-1"
                    style={{ backgroundColor: book ? book.color : 'transparent' }}
                  />
                  <div className="flex items-center justify-between gap-2 mb-2.5 pl-1 w-full">
                    <span className="text-[10.5px] font-bold uppercase tracking-wider text-ink-muted">
                      {mLabel}
                    </span>
                    {book && (
                      <ProgressRing
                        percent={pct}
                        size={44}
                        strokeWidth={4}
                        color={isDone ? '#0F6E56' : book.color}
                        label={`${pct}%`}
                      />
                    )}
                  </div>
                  <div className="pl-1 min-h-[42px] w-full flex-1">
                    {book ? (
                      <>
                        <div className="font-semibold text-[13px] text-ink leading-snug line-clamp-2">
                          {book.title}
                        </div>
                        <div className="text-[11px] text-ink-muted tabular-nums mt-1">
                          {read} / {book.totalPages} pages
                        </div>
                      </>
                    ) : (
                      <div className="text-xs text-ink-muted/80 italic pt-1">
                        No book set yet
                      </div>
                    )}
                  </div>
                  {book && (
                    <div className="mt-2.5 pl-1">
                      <div className="h-1.5 w-full rounded-full bg-surface-muted overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{
                            width: `${pct}%`,
                            backgroundColor: isDone ? '#0F6E56' : book.color,
                          }}
                        />
                      </div>
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          {/* Reading Summary + Monthly Pages Chart */}
          <div className="xl:col-span-4 flex flex-col justify-between gap-4 bg-surface-muted/45 border border-borderc/80 rounded-2xl p-4">
            <div className="flex items-center gap-4">
              <ProgressRing
                percent={metrics.books.annualPercent}
                size={84}
                strokeWidth={8}
                color="#2B5B84"
                sublabel="YEAR"
              />
              <div className="space-y-1 text-sm">
                <div className="font-display font-bold text-ink">
                  {metrics.books.totalPagesRead.toLocaleString()} Pages Read
                </div>
                <div className="text-xs text-ink-muted tabular-nums">
                  {metrics.books.totalPagesPlanned > 0
                    ? `of ${metrics.books.totalPagesPlanned.toLocaleString()} planned across ${metrics.books.totalBooksAdded} books`
                    : 'Add your monthly books to track pages'}
                </div>
                <div className="flex flex-wrap gap-1.5 pt-1 text-[10.5px] font-semibold">
                  <span className="px-2 py-0.5 rounded-full bg-emeraldBrand-50 text-emeraldBrand-700 dark:bg-emeraldBrand-900/40 dark:text-emeraldBrand-200">
                    {metrics.books.completedBooks} Done
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-amberBrand-50 text-amberBrand-700 dark:bg-amberBrand-700/25 dark:text-amberBrand-100">
                    {metrics.books.inProgressBooks} Reading
                  </span>
                </div>
              </div>
            </div>

            <div className="h-[185px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={metrics.books.monthlyPages} margin={{ top: 8, right: 4, left: -24, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" vertical={false} />
                  <XAxis dataKey="label" tick={{ fill: 'var(--text-muted)', fontSize: 10 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 10 }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={CHART_TOOLTIP_STYLE} cursor={{ fill: 'rgba(43,91,132,0.08)' }} />
                  <Bar dataKey="pages" name="Pages Read" fill="#2B5B84" radius={[6, 6, 0, 0]} maxBarSize={22} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </SectionCard>

      {/* ==================== 2. DAILY PRAYERS GRAPH & HEATMAP ==================== */}
      <SectionCard>
        <SectionHeader
          icon={<CheckCircle2 className="w-5 h-5" />}
          title="Daily Prayers Consistency"
          subtitle="Five daily prayers — monthly trends, prayer-wise breakdown, and 365-day heatmap"
          badge={
            <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-emeraldBrand-50 text-emeraldBrand-700 dark:bg-emeraldBrand-900/40 dark:text-emeraldBrand-200 tabular-nums">
              {prayerView.consistencyPercent}% Consistency
            </span>
          }
          action={
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={prayerScope}
                onChange={(e) => setPrayerScope(e.target.value === 'all' ? 'all' : Number(e.target.value))}
                className="px-3 py-2 rounded-xl border border-borderc bg-surface text-xs font-semibold text-ink focus:outline-none focus:ring-2 focus:ring-emeraldBrand-500/30"
                aria-label="Filter prayer chart timeframe"
              >
                <option value="all">Full Year {PLANNER_YEAR}</option>
                {MONTH_NAMES.map((m, idx) => (
                  <option key={m} value={idx + 1}>
                    {m} {PLANNER_YEAR} (Daily)
                  </option>
                ))}
              </select>
              <button
                onClick={() => onNavigate('prayers')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-borderc hover:bg-surface-muted text-xs font-semibold text-ink transition-colors"
              >
                Log Prayers
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          }
        />

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 mb-6">
          {/* Stacked Bar Graph */}
          <div className="xl:col-span-8 bg-surface-muted/40 border border-borderc/80 rounded-2xl p-4">
            <div className="flex items-center justify-between mb-3">
              <div className="text-xs font-semibold text-ink">
                {prayerScope === 'all'
                  ? `Monthly Prayer Breakdown (${PLANNER_YEAR})`
                  : `Daily Prayers — ${MONTH_NAMES[prayerScope - 1]} ${PLANNER_YEAR}`}
              </div>
              <div className="text-[11px] text-ink-muted tabular-nums">
                {prayerView.totalCompleted} performed · {prayerView.totalJamaah} Jama&apos;ah · {prayerView.totalQaza} Qaza
              </div>
            </div>
            <div className="h-[250px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                {prayerScope === 'all' ? (
                  <BarChart key="prayers-monthly" data={prayerView.monthlySeries} margin={{ top: 8, right: 6, left: -18, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" vertical={false} />
                    <XAxis dataKey="label" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                    <Legend
                      wrapperStyle={{ fontSize: 11 }}
                      formatter={(value) => <span style={{ color: 'var(--text-primary)' }}>{value}</span>}
                    />
                    <Bar dataKey="jamaah" name="Jama'ah" stackId="a" fill="#137A5E" radius={[0, 0, 0, 0]} maxBarSize={32} />
                    <Bar dataKey="prayedSolo" name="Prayed On Time" stackId="a" fill="#49B996" maxBarSize={32} />
                    <Bar dataKey="qaza" name="Qaza" stackId="a" fill="#D6A03D" radius={[6, 6, 0, 0]} maxBarSize={32} />
                  </BarChart>
                ) : (
                  <BarChart key={`prayers-daily-${prayerScope}`} data={prayerView.dailySeries} margin={{ top: 8, right: 6, left: -24, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" vertical={false} />
                    <XAxis dataKey="day" tick={{ fill: 'var(--text-muted)', fontSize: 10 }} axisLine={false} tickLine={false} />
                    <YAxis domain={[0, 5]} ticks={[0, 1, 2, 3, 4, 5]} tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                    <Legend
                      wrapperStyle={{ fontSize: 11 }}
                      formatter={(value) => <span style={{ color: 'var(--text-primary)' }}>{value}</span>}
                    />
                    <Bar dataKey="jamaah" name="Jama'ah" stackId="a" fill="#137A5E" maxBarSize={18} isAnimationActive={false} />
                    <Bar dataKey="prayedSolo" name="Prayed" stackId="a" fill="#49B996" maxBarSize={18} isAnimationActive={false} />
                    <Bar dataKey="qaza" name="Qaza" stackId="a" fill="#D6A03D" radius={[4, 4, 0, 0]} maxBarSize={18} isAnimationActive={false} />
                  </BarChart>
                )}
              </ResponsiveContainer>
            </div>
          </div>

          {/* Per-Prayer Breakdown */}
          <div className="xl:col-span-4 bg-surface-muted/40 border border-borderc/80 rounded-2xl p-4 flex flex-col justify-between gap-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-ink">By Prayer</span>
              <span className="text-[11px] text-ink-muted tabular-nums">
                {prayerView.daysLogged} days logged
              </span>
            </div>

            <div className="space-y-3.5">
              {PRAYER_KEYS.map((key) => {
                const st = prayerView.perPrayer[key];
                const pct = st.totalLogged > 0 ? Math.round((st.completed / st.totalLogged) * 100) : 0;
                const jamPct = st.totalLogged > 0 ? Math.round((st.jamaah / st.totalLogged) * 100) : 0;
                return (
                  <div key={key} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2 font-semibold text-ink">
                        <span>{PRAYER_LABELS[key].name}</span>
                        <span className="font-arabic text-ink-muted text-[13px] font-normal">
                          {PRAYER_LABELS[key].arabic}
                        </span>
                      </div>
                      <div className="tabular-nums text-[11px]">
                        <span className="font-bold text-ink">{pct}%</span>
                        <span className="text-ink-muted ml-1.5">({st.completed}/{st.totalLogged})</span>
                      </div>
                    </div>
                    <div className="relative h-2.5 w-full rounded-full bg-[#E6E0D5] dark:bg-[#23312C] overflow-hidden">
                      <div
                        className="absolute left-0 top-0 bottom-0 bg-emeraldBrand-500 rounded-full transition-all duration-500"
                        style={{ width: `${pct}%` }}
                      />
                      <div
                        className="absolute left-0 top-0 bottom-0 bg-emeraldBrand-900 dark:bg-emeraldBrand-200 rounded-full transition-all duration-500"
                        style={{ width: `${jamPct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="pt-2 border-t border-borderc/80 grid grid-cols-3 gap-2 text-center">
              <div>
                <div className="font-display font-bold text-base tabular-nums text-ink">{prayerView.perfectDays}</div>
                <div className="text-[10.5px] text-ink-muted">5/5 Days</div>
              </div>
              <div>
                <div className="font-display font-bold text-base tabular-nums text-emeraldBrand-600 dark:text-emeraldBrand-200">{prayerView.totalJamaah}</div>
                <div className="text-[10.5px] text-ink-muted">Jama&apos;ah</div>
              </div>
              <div>
                <div className="font-display font-bold text-base tabular-nums text-amberBrand-600 dark:text-amberBrand-100">{prayerView.bestStreak}d</div>
                <div className="text-[10.5px] text-ink-muted">Best Streak</div>
              </div>
            </div>
          </div>
        </div>

        {/* 365-day Heatmap */}
        <div className="pt-4 border-t border-borderc/80">
          <PrayerHeatmap
            prayers={data.prayers}
            onSelectDate={(date) => onNavigate('prayers', { date })}
          />
        </div>
      </SectionCard>

      {/* ==================== 3. QURAN HIFZ (10 PARAS × 18 PAGES) ==================== */}
      <SectionCard>
        <SectionHeader
          icon={<ScrollText className="w-5 h-5" />}
          title="Quran Hifz — 10 Paras Goal"
          subtitle="10 Paras × 18 pages each = 180 total pages to memorize in 2027"
          badge={
            <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-emeraldBrand-50 text-emeraldBrand-700 dark:bg-emeraldBrand-900/40 dark:text-emeraldBrand-200 tabular-nums">
              {metrics.hifz.memorizedPages} / 180 Pages ({metrics.hifz.percent}%)
            </span>
          }
          action={
            <button
              onClick={() => onNavigate('hifz')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-borderc hover:bg-surface-muted text-xs font-semibold text-ink transition-colors"
            >
              Update Hifz Pages
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          }
        />

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-center">
          {/* Summary Ring Column */}
          <div className="xl:col-span-3 flex xl:flex-col items-center justify-center gap-5 bg-surface-muted/45 border border-borderc/80 rounded-2xl p-5 text-center">
            <ProgressRing
              percent={metrics.hifz.percent}
              size={128}
              strokeWidth={11}
              color="#0F6E56"
              sublabel="MEMORIZED"
            />
            <div className="space-y-1.5 text-left xl:text-center">
              <div className="font-arabic text-xl text-emeraldBrand-700 dark:text-emeraldBrand-200 leading-none">
                القرآن الكريم
              </div>
              <div className="text-xs text-ink-muted tabular-nums">
                <strong className="text-ink">{metrics.hifz.completedParas}</strong> of 10 Paras completed
              </div>
              <div className="flex flex-wrap xl:justify-center gap-2 text-[10.5px] font-semibold pt-1">
                <span className="inline-flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-[3px] bg-emeraldBrand-600" />
                  {metrics.hifz.memorizedPages} Done
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-[3px] bg-amberBrand-500" />
                  {metrics.hifz.inProgressPages} Active
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-[3px] bg-[#E6E0D5] dark:bg-[#23312C]" />
                  {metrics.hifz.remainingPages} Left
                </span>
              </div>
            </div>
          </div>

          {/* 10 Paras × 18 Page Blocks Grid */}
          <div className="xl:col-span-9 grid grid-cols-2 sm:grid-cols-5 gap-3">
            {data.hifz.map((para) => {
              const mem = para.pages.filter((p) => p === 'memorized').length;
              const pct = Math.round((mem / 18) * 100);
              const isComplete = mem === 18;
              return (
                <button
                  key={para.id}
                  type="button"
                  onClick={() => onNavigate('hifz')}
                  className={`text-left p-3.5 rounded-2xl border transition-all hover:shadow-card-hover hover:-translate-y-0.5 ${
                    isComplete
                      ? 'bg-emeraldBrand-50/70 dark:bg-emeraldBrand-900/25 border-emeraldBrand-200 dark:border-emeraldBrand-700/60'
                      : 'bg-surface border-borderc'
                  }`}
                >
                  <div className="flex items-start justify-between gap-1 mb-2">
                    <div className="min-w-0">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-ink-muted">
                        Target {para.slot}
                      </div>
                      <div className="font-display font-bold text-sm text-ink leading-tight mt-0.5">
                        Para {para.paraNumber}
                      </div>
                    </div>
                    <span
                      className={`text-[11px] font-bold tabular-nums px-1.5 py-0.5 rounded-md ${
                        isComplete
                          ? 'bg-emeraldBrand-600 text-white'
                          : 'bg-surface-muted text-ink-muted'
                      }`}
                    >
                      {pct}%
                    </span>
                  </div>

                  {/* 18 pages mini visual grid (6 x 3) */}
                  <div className="grid grid-cols-6 gap-1 my-2.5">
                    {para.pages.map((state, idx) => (
                      <div
                        key={idx}
                        title={`Page ${idx + 1}: ${state.replace('_', ' ')}`}
                        className={`h-3 rounded-[3px] transition-colors ${
                          state === 'memorized'
                            ? 'bg-emeraldBrand-600 dark:bg-emeraldBrand-400'
                            : state === 'in_progress'
                            ? 'bg-amberBrand-500'
                            : 'bg-[#E6E0D5] dark:bg-[#23312C]'
                        }`}
                      />
                    ))}
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-ink-muted tabular-nums">
                    <span className="truncate pr-1">{para.title}</span>
                    <span className="font-semibold text-ink shrink-0">{mem}/18</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </SectionCard>

      {/* ==================== 4. TAHAJJUD · WALK · DARS-E-QURAN ==================== */}
      <SectionCard>
        <SectionHeader
          icon={<MoonStar className="w-5 h-5" />}
          iconBg="bg-amberBrand-50 text-amberBrand-600 dark:bg-amberBrand-700/25 dark:text-amberBrand-100"
          title="Tahajjud · Walk · Dars-e-Quran"
          subtitle="Monthly trend comparison and full-year day-by-day activity map"
          action={
            <button
              onClick={() => onNavigate('habits')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-borderc hover:bg-surface-muted text-xs font-semibold text-ink transition-colors"
            >
              Log Activity Dates
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          }
        />

        {/* Grouped monthly bar chart */}
        <div className="bg-surface-muted/40 border border-borderc/80 rounded-2xl p-4 mb-5">
          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={metrics.habitsMonthlyChart} margin={{ top: 8, right: 6, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" vertical={false} />
                <XAxis dataKey="label" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                <Legend
                  wrapperStyle={{ fontSize: 11 }}
                  formatter={(value) => <span style={{ color: 'var(--text-primary)' }}>{value}</span>}
                />
                <Bar dataKey="tahajjud" name="Tahajjud (nights)" fill="#C99635" radius={[5, 5, 0, 0]} maxBarSize={18} />
                <Bar dataKey="walk" name="Walk (days)" fill="#219090" radius={[5, 5, 0, 0]} maxBarSize={18} />
                <Bar dataKey="dars" name="Dars-e-Quran (sessions)" fill="#7E6AB8" radius={[5, 5, 0, 0]} maxBarSize={18} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Three exact date-matrix cards */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="rounded-2xl border border-borderc bg-surface p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-amberBrand-50 text-amberBrand-600 dark:bg-amberBrand-700/25 dark:text-amberBrand-100 flex items-center justify-center">
                  <MoonStar className="w-4 h-4" />
                </div>
                <div>
                  <div className="font-display font-bold text-sm text-ink">Tahajjud</div>
                  <div className="text-[11px] text-ink-muted">Best streak: {metrics.tahajjud.bestStreak} nights</div>
                </div>
              </div>
              <div className="text-right">
                <div className="font-display font-bold text-2xl tabular-nums text-amberBrand-600 dark:text-amberBrand-100 leading-none">
                  {metrics.tahajjud.totalNights}
                </div>
                <div className="text-[10.5px] text-ink-muted mt-0.5">nights</div>
              </div>
            </div>
            <HabitMiniYearGrid
              dates={metrics.tahajjud.dates}
              activeColor="#B07D24"
              labelSingular="Tahajjud"
              onJumpMonth={(month) => onNavigate('habits', { habitTab: 'tahajjud', month })}
            />
          </div>

          <div className="rounded-2xl border border-borderc bg-surface p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-tealBrand-50 text-tealBrand-600 dark:bg-tealBrand-600/25 dark:text-tealBrand-100 flex items-center justify-center">
                  <Footprints className="w-4 h-4" />
                </div>
                <div>
                  <div className="font-display font-bold text-sm text-ink">Daily Walk</div>
                  <div className="text-[11px] text-ink-muted">
                    {metrics.walk.totalKm > 0 ? `${metrics.walk.totalKm} km · ` : ''}
                    {metrics.walk.totalMins > 0 ? `${metrics.walk.totalMins} min` : `Streak: ${metrics.walk.bestStreak}d`}
                  </div>
                </div>
              </div>
              <div className="text-right">
                <div className="font-display font-bold text-2xl tabular-nums text-tealBrand-600 dark:text-tealBrand-100 leading-none">
                  {metrics.walk.totalDays}
                </div>
                <div className="text-[10.5px] text-ink-muted mt-0.5">days</div>
              </div>
            </div>
            <HabitMiniYearGrid
              dates={metrics.walk.dates}
              activeColor="#197575"
              labelSingular="Walk"
              onJumpMonth={(month) => onNavigate('habits', { habitTab: 'walk', month })}
            />
          </div>

          <div className="rounded-2xl border border-borderc bg-surface p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-plum-50 text-plum-600 dark:bg-plum-600/25 dark:text-plum-100 flex items-center justify-center">
                  <Users className="w-4 h-4" />
                </div>
                <div>
                  <div className="font-display font-bold text-sm text-ink">Dars-e-Quran</div>
                  <div className="text-[11px] text-ink-muted">
                    {metrics.dars.totalEntries} recorded attendances
                  </div>
                </div>
              </div>
              <div className="text-right">
                <div className="font-display font-bold text-2xl tabular-nums text-plum-600 dark:text-plum-100 leading-none">
                  {metrics.dars.totalSessions}
                </div>
                <div className="text-[10.5px] text-ink-muted mt-0.5">sessions</div>
              </div>
            </div>
            <HabitMiniYearGrid
              dates={metrics.dars.dates}
              activeColor="#564585"
              labelSingular="Dars-e-Quran"
              onJumpMonth={(month) => onNavigate('habits', { habitTab: 'dars', month })}
            />
          </div>
        </div>
      </SectionCard>

      {/* ==================== 5. YOUTUBE AUDIO BOOKS (6 BOOKS) ==================== */}
      <SectionCard>
        <SectionHeader
          icon={<Headphones className="w-5 h-5" />}
          iconBg="bg-coral-50 text-coral-600 dark:bg-coral-700/25 dark:text-coral-100"
          title="YouTube Audio Books — 6 Book Pipeline"
          subtitle="Track chapters recorded vs uploaded to YouTube across all 6 target books"
          badge={
            <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-coral-50 text-coral-700 dark:bg-coral-700/30 dark:text-coral-100 tabular-nums">
              {metrics.audio.totalUploaded} / {metrics.audio.totalChapters} Chapters Uploaded
            </span>
          }
          action={
            <button
              onClick={() => onNavigate('audio')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-borderc hover:bg-surface-muted text-xs font-semibold text-ink transition-colors"
            >
              Manage Chapters
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          }
        />

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          {/* Overall Ring & Legend */}
          <div className="xl:col-span-3 flex xl:flex-col items-center justify-center gap-5 bg-surface-muted/45 border border-borderc/80 rounded-2xl p-5 text-center">
            <ProgressRing
              percent={metrics.audio.annualPercent}
              size={118}
              strokeWidth={11}
              color="#BA5333"
              sublabel="PUBLISHED"
            />
            <div className="space-y-2 text-left xl:text-center">
              <div className="font-display font-bold text-ink text-sm">
                {metrics.audio.booksCompleted} / 6 Books Complete
              </div>
              <div className="space-y-1 text-xs text-ink-muted tabular-nums">
                <div className="flex items-center xl:justify-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-coral-500" />
                  <span>{metrics.audio.totalUploaded} Uploaded</span>
                </div>
                <div className="flex items-center xl:justify-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-amberBrand-500" />
                  <span>{metrics.audio.totalRecordedOnly} Recorded (editing)</span>
                </div>
                <div className="flex items-center xl:justify-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#E6E0D5] dark:bg-[#23312C]" />
                  <span>{Math.max(0, metrics.audio.totalChapters - metrics.audio.totalRecorded)} Remaining</span>
                </div>
              </div>
            </div>
          </div>

          {/* 6 Audio Book Cards */}
          <div className="xl:col-span-9 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {data.audioBooks.map((book) => {
              const hasBook = book.title.trim().length > 0;
              const c = getAudioBookCounts(book);
              const recordedOnlyPct = c.total > 0 ? Math.round((c.recordedOnly / c.total) * 100) : 0;

              return (
                <button
                  key={book.id}
                  type="button"
                  onClick={() => onNavigate('audio')}
                  className={`text-left p-4 rounded-2xl border transition-all hover:shadow-card-hover hover:-translate-y-0.5 ${
                    hasBook
                      ? 'bg-surface border-borderc'
                      : 'bg-surface-muted/50 border-dashed border-borderc hover:bg-surface-muted'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <div className="min-w-0">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-ink-muted">
                        Audio Book {book.slot}
                      </span>
                      <div className="font-display font-bold text-sm text-ink truncate mt-0.5">
                        {hasBook ? book.title : 'Empty Slot — Add Book'}
                      </div>
                      {hasBook && book.author && (
                        <div className="text-[11px] text-ink-muted truncate">{book.author}</div>
                      )}
                    </div>
                    {hasBook && (
                      <ProgressRing
                        percent={c.uploadPercent}
                        size={48}
                        strokeWidth={4.5}
                        color={c.uploadPercent === 100 ? '#0F6E56' : '#BA5333'}
                        label={`${c.uploadPercent}%`}
                      />
                    )}
                  </div>

                  {hasBook ? (
                    <div className="space-y-2.5">
                      {/* Dual-stage progress bar */}
                      <div className="h-2.5 w-full rounded-full bg-[#EAE5DC] dark:bg-[#23312C] overflow-hidden flex">
                        <div
                          className="h-full transition-all duration-500"
                          style={{
                            width: `${c.uploadPercent}%`,
                            backgroundColor: c.uploadPercent === 100 ? '#0F6E56' : '#BA5333',
                          }}
                        />
                        <div
                          className="h-full bg-amberBrand-500 transition-all duration-500"
                          style={{ width: `${recordedOnlyPct}%` }}
                        />
                      </div>

                      {/* Chapter dot strip */}
                      {c.total > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {book.chapters.slice(0, 24).map((st, idx) => (
                            <span
                              key={idx}
                              title={`Chapter ${idx + 1}: ${st}`}
                              className={`w-2.5 h-2.5 rounded-[3px] ${
                                st === 'uploaded'
                                  ? c.uploadPercent === 100
                                    ? 'bg-emeraldBrand-600'
                                    : 'bg-coral-500'
                                  : st === 'recorded'
                                  ? 'bg-amberBrand-500'
                                  : 'bg-[#E6E0D5] dark:bg-[#23312C]'
                              }`}
                            />
                          ))}
                          {c.total > 24 && (
                            <span className="text-[10px] text-ink-muted self-center ml-0.5">
                              +{c.total - 24}
                            </span>
                          )}
                        </div>
                      )}

                      <div className="flex items-center justify-between text-[11px] tabular-nums pt-0.5">
                        <span className="text-ink-muted">
                          <strong className="text-ink">{c.uploaded}</strong>/{c.total} uploaded
                        </span>
                        <span className="text-amberBrand-700 dark:text-amberBrand-100 font-medium">
                          {c.recordedTotal} recorded
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="text-xs text-ink-muted/80 italic py-4">
                      Set book title &amp; total chapters in Audio Books entry page.
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </SectionCard>

      {/* ==================== 6. WEIGHT GOAL (75 KG) ==================== */}
      <SectionCard>
        <SectionHeader
          icon={<Scale className="w-5 h-5" />}
          iconBg="bg-tealBrand-50 text-tealBrand-600 dark:bg-tealBrand-600/25 dark:text-tealBrand-100"
          title={`Weight Goal — Target ${metrics.weight.targetKg} kg`}
          subtitle="Track your body weight trend across 2027 toward your target"
          badge={
            <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-tealBrand-50 text-tealBrand-600 dark:bg-tealBrand-600/25 dark:text-tealBrand-100 tabular-nums">
              {metrics.weight.currentKg !== null
                ? `${metrics.weight.currentKg} kg (${metrics.weight.progressPercent}%)`
                : `Target: ${metrics.weight.targetKg} kg`}
            </span>
          }
          action={
            <button
              onClick={() => onNavigate('weight')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-borderc hover:bg-surface-muted text-xs font-semibold text-ink transition-colors"
            >
              Log Weight
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          }
        />

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-center">
          <div className="xl:col-span-4 flex items-center gap-5 bg-surface-muted/45 border border-borderc/80 rounded-2xl p-5">
            <ProgressRing
              percent={metrics.weight.progressPercent}
              size={104}
              strokeWidth={10}
              color="#197575"
              sublabel="TO GOAL"
            />
            <div className="space-y-2 text-xs tabular-nums">
              <div>
                <span className="text-ink-muted block">Start → Current</span>
                <span className="font-display font-bold text-base text-ink">
                  {metrics.weight.startKg !== null ? `${metrics.weight.startKg}` : '—'} →{' '}
                  {metrics.weight.currentKg !== null ? `${metrics.weight.currentKg} kg` : '—'}
                </span>
              </div>
              <div className="flex flex-wrap gap-3">
                <div>
                  <span className="text-ink-muted block">Change</span>
                  <span className="font-bold text-tealBrand-600 dark:text-tealBrand-100">
                    {metrics.weight.currentKg !== null && metrics.weight.startKg !== null
                      ? `${metrics.weight.changeKg > 0 ? '+' : ''}${metrics.weight.changeKg} kg`
                      : '—'}
                  </span>
                </div>
                <div>
                  <span className="text-ink-muted block">Remaining</span>
                  <span className="font-bold text-ink">
                    {metrics.weight.currentKg !== null ? `${metrics.weight.remainingKg} kg` : '—'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="xl:col-span-8 bg-surface-muted/40 border border-borderc/80 rounded-2xl p-4">
            {metrics.weight.chartSeries.length > 0 ? (
              <div className="h-[220px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={metrics.weight.chartSeries} margin={{ top: 10, right: 16, left: -18, bottom: 0 }}>
                    <defs>
                      <linearGradient id="wtGradDash" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#197575" stopOpacity={0.28} />
                        <stop offset="95%" stopColor="#197575" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" vertical={false} />
                    <XAxis dataKey="label" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis
                      domain={[
                        Math.floor(
                          Math.min(metrics.weight.targetKg, ...metrics.weight.chartSeries.map((c) => c.weightKg)) - 2
                        ),
                        Math.ceil(
                          Math.max(metrics.weight.targetKg, ...metrics.weight.chartSeries.map((c) => c.weightKg)) + 2
                        ),
                      ]}
                      tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      contentStyle={CHART_TOOLTIP_STYLE}
                      formatter={(val: number) => [`${val} kg`, 'Weight']}
                    />
                    <ReferenceLine
                      y={metrics.weight.targetKg}
                      stroke="#0F6E56"
                      strokeDasharray="6 4"
                      strokeWidth={2}
                      label={{
                        value: `Target ${metrics.weight.targetKg} kg`,
                        fill: '#0F6E56',
                        fontSize: 11,
                        position: 'insideTopRight',
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="weightKg"
                      stroke="#197575"
                      strokeWidth={2.5}
                      fill="url(#wtGradDash)"
                      dot={{ r: 3.5, fill: '#197575' }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="h-[160px] flex items-center justify-center text-xs text-ink-muted italic">
                Log your first weigh-in to plot your trend toward {metrics.weight.targetKg} kg.
              </div>
            )}
          </div>
        </div>
      </SectionCard>

      {/* ==================== 7. FAMILY & OUTINGS ==================== */}
      <SectionCard>
        <SectionHeader
          icon={<Heart className="w-5 h-5" />}
          iconBg="bg-[#FDF1F4] text-[#B84A62] dark:bg-[#B84A62]/25 dark:text-[#F09BB0]"
          title="Family Time — Outings &amp; Parents Visits"
          subtitle="Outings with wife (type breakdown) and stays at her parents’ home"
          action={
            <button
              onClick={() => onNavigate('family')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-borderc hover:bg-surface-muted text-xs font-semibold text-ink transition-colors"
            >
              Log Outing / Visit
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          }
        />

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          {/* Monthly chart */}
          <div className="xl:col-span-6 bg-surface-muted/40 border border-borderc/80 rounded-2xl p-4">
            <div className="text-xs font-semibold text-ink mb-2">
              Monthly Outings &amp; Parents Visit Days ({PLANNER_YEAR})
            </div>
            <div className="h-[220px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={metrics.family.monthlyChart} margin={{ top: 8, right: 6, left: -22, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" vertical={false} />
                  <XAxis dataKey="label" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis allowDecimals={false} tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                  <Legend
                    wrapperStyle={{ fontSize: 11 }}
                    formatter={(value) => <span style={{ color: 'var(--text-primary)' }}>{value}</span>}
                  />
                  <Bar dataKey="outings" name="Outings (count)" fill="#B84A62" radius={[5, 5, 0, 0]} maxBarSize={18} />
                  <Bar dataKey="parentVisitDays" name="Parents Stay (days)" fill="#4C6382" radius={[5, 5, 0, 0]} maxBarSize={18} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Outing Types Breakdown */}
          <div className="xl:col-span-3 rounded-2xl border border-borderc bg-surface p-4 flex flex-col justify-between gap-3">
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Heart className="w-4 h-4 text-[#B84A62]" />
                  <span className="font-display font-bold text-sm text-ink">Outing Types</span>
                </div>
                <span className="font-display font-bold text-xl tabular-nums text-[#B84A62] dark:text-[#F09BB0]">
                  {metrics.family.totalOutings}
                </span>
              </div>
              {metrics.family.typeBreakdown.length > 0 ? (
                <div className="space-y-2">
                  {metrics.family.typeBreakdown.slice(0, 5).map((item) => {
                    const pct = Math.round((item.count / Math.max(1, metrics.family.totalOutings)) * 100);
                    return (
                      <div key={item.type} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-ink truncate">{item.type}</span>
                          <span className="tabular-nums text-ink-muted font-semibold">{item.count}</span>
                        </div>
                        <div className="h-1.5 rounded-full bg-surface-muted overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[#B84A62]"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-xs text-ink-muted italic py-6 text-center">
                  No outings logged yet
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => onNavigate('family', { familyTab: 'outings' })}
              className="text-xs font-semibold text-[#B84A62] dark:text-[#F09BB0] hover:underline text-left"
            >
              View / add outings →
            </button>
          </div>

          {/* Wife's Parents Stay Summary */}
          <div className="xl:col-span-3 rounded-2xl border border-borderc bg-surface p-4 flex flex-col justify-between gap-3">
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Home className="w-4 h-4 text-[#4C6382] dark:text-[#C8D8EC]" />
                  <span className="font-display font-bold text-sm text-ink">Parents Visits</span>
                </div>
                <span className="font-display font-bold text-xl tabular-nums text-[#4C6382] dark:text-[#C8D8EC]">
                  {metrics.family.visitDaysTotal}d
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 mb-3 text-center">
                <div className="rounded-xl bg-surface-muted/60 p-2">
                  <div className="font-display font-bold text-base tabular-nums text-ink">{metrics.family.totalVisits}</div>
                  <div className="text-[10.5px] text-ink-muted">Trips</div>
                </div>
                <div className="rounded-xl bg-surface-muted/60 p-2">
                  <div className="font-display font-bold text-base tabular-nums text-ink">{metrics.family.avgVisitDays}d</div>
                  <div className="text-[10.5px] text-ink-muted">Avg stay</div>
                </div>
              </div>
              {data.parentVisits.length > 0 ? (
                <div className="space-y-1.5">
                  {[...data.parentVisits]
                    .sort((a, b) => b.startDate.localeCompare(a.startDate))
                    .slice(0, 3)
                    .map((v) => (
                      <div key={v.id} className="flex items-center justify-between text-[11px] bg-surface-muted/45 rounded-lg px-2.5 py-1.5">
                        <span className="text-ink truncate pr-2">{formatDisplayDate(v.startDate).slice(0, 6)}</span>
                        <span className="font-bold tabular-nums text-[#4C6382] dark:text-[#C8D8EC] shrink-0">
                          {getVisitDays(v.startDate, v.endDate)}d
                        </span>
                      </div>
                    ))}
                </div>
              ) : (
                <div className="text-xs text-ink-muted italic py-3 text-center">
                  No visits recorded yet
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => onNavigate('family', { familyTab: 'parents' })}
              className="text-xs font-semibold text-[#4C6382] dark:text-[#C8D8EC] hover:underline text-left"
            >
              View / add visits →
            </button>
          </div>
        </div>
      </SectionCard>

      {/* ==================== 8. MONTHLY NEW SKILLS (2 / MONTH) ==================== */}
      <SectionCard>
        <SectionHeader
          icon={<GraduationCap className="w-5 h-5" />}
          iconBg="bg-[#EEF0F9] text-[#4A5596] dark:bg-[#4A5596]/30 dark:text-[#B9C1F2]"
          title="New Skills Roadmap — 2 Skills Per Month"
          subtitle="Track all 24 skills you learn across 2027 and capture what you learned"
          badge={
            <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#EEF0F9] text-[#4A5596] dark:bg-[#4A5596]/30 dark:text-[#B9C1F2] tabular-nums">
              {metrics.skills.learnedCount} / 24 Learned ({metrics.skills.annualPercent}%)
            </span>
          }
          action={
            <button
              onClick={() => onNavigate('skills')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-borderc hover:bg-surface-muted text-xs font-semibold text-ink transition-colors"
            >
              Log New Skills
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          }
        />

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-center">
          <div className="xl:col-span-3 flex xl:flex-col items-center justify-center gap-5 bg-surface-muted/45 border border-borderc/80 rounded-2xl p-5 text-center">
            <ProgressRing
              percent={metrics.skills.annualPercent}
              size={112}
              strokeWidth={10}
              color="#4A5596"
              sublabel="SKILLS"
            />
            <div className="space-y-1 text-left xl:text-center text-xs tabular-nums">
              <div className="font-display font-bold text-ink text-sm">
                {metrics.skills.learnedCount} / 24 Completed
              </div>
              <div className="text-ink-muted">{metrics.skills.learningCount} currently learning</div>
              <div className="text-ink-muted">{metrics.skills.plannedCount} planned</div>
            </div>
          </div>

          <div className="xl:col-span-9 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {metrics.skills.monthly.map((m) => (
              <button
                key={m.month}
                type="button"
                onClick={() => onNavigate('skills', { month: m.month })}
                className="h-full flex flex-col justify-between text-left p-3.5 rounded-2xl border border-borderc bg-surface hover:shadow-card-hover hover:-translate-y-0.5 transition-all"
              >
                <div className="flex items-center justify-between mb-2 w-full">
                  <span className="text-[10.5px] font-bold uppercase tracking-wider text-ink-muted">
                    {m.label}
                  </span>
                  <span className="text-[10.5px] font-bold tabular-nums text-[#4A5596] dark:text-[#B9C1F2]">
                    {m.slots.filter((s) => s.name.trim() && s.status === 'learned').length}/2
                  </span>
                </div>
                <div className="space-y-1.5 w-full flex-1">
                  {m.slots.map((s) => (
                    <div key={s.id} className="flex items-start gap-1.5 text-[11.5px] leading-snug">
                      <span
                        className={`w-2 h-2 rounded-full mt-1 shrink-0 ${
                          s.name.trim() && s.status === 'learned'
                            ? 'bg-emeraldBrand-600'
                            : s.name.trim() && s.status === 'learning'
                            ? 'bg-amberBrand-500'
                            : 'bg-[#DDD7CC] dark:bg-[#2B3B35]'
                        }`}
                      />
                      <span className={`line-clamp-1 ${s.name.trim() ? 'text-ink font-medium' : 'text-ink-muted italic'}`}>
                        {s.name.trim() || `Skill ${s.slot}`}
                      </span>
                    </div>
                  ))}
                </div>
              </button>
            ))}
          </div>
        </div>
      </SectionCard>
    </div>
  );
};
