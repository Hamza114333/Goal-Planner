import React, { useEffect, useMemo, useState } from 'react';
import { Footprints, MoonStar, Plus, Trash2, Users } from 'lucide-react';
import {
  DarsEntry,
  HabitTab,
  MONTH_NAMES,
  MONTH_SHORT,
  PLANNER_YEAR,
  TahajjudEntry,
  WalkEntry,
} from '../../types';
import {
  formatDateISO,
  formatDisplayDate,
  getDefaultDateIn2027,
  getDaysInMonth,
  getFirstWeekdaySun0,
  parseDateISO,
  uid,
} from '../../utils/dates';
import { SectionCard } from '../ui/SectionCard';

interface HabitsEntryViewProps {
  tahajjud: TahajjudEntry[];
  walks: WalkEntry[];
  dars: DarsEntry[];
  initialTab?: HabitTab;
  initialMonth?: number;
  onChangeTahajjud: (items: TahajjudEntry[]) => void;
  onChangeWalks: (items: WalkEntry[]) => void;
  onChangeDars: (items: DarsEntry[]) => void;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const TAB_CONFIG: Record<
  HabitTab,
  {
    label: string;
    subtitle: string;
    icon: React.ReactNode;
    accentColor: string;
    activeBtn: string;
    activeCell: string;
    badgeCls: string;
    unit: string;
  }
> = {
  tahajjud: {
    label: 'Tahajjud',
    subtitle: 'Track every night you prayed Tahajjud across all months of 2027',
    icon: <MoonStar className="w-4 h-4" />,
    accentColor: '#B07D24',
    activeBtn: 'bg-amberBrand-600 text-white hover:bg-amberBrand-700',
    activeCell: 'bg-amberBrand-600 text-white border-amberBrand-600 shadow-sm',
    badgeCls: 'bg-amberBrand-50 text-amberBrand-700 dark:bg-amberBrand-700/25 dark:text-amberBrand-100',
    unit: 'nights',
  },
  walk: {
    label: 'Walk',
    subtitle: 'Log which month and day you went for a walk (with optional duration & km)',
    icon: <Footprints className="w-4 h-4" />,
    accentColor: '#197575',
    activeBtn: 'bg-tealBrand-600 text-white hover:bg-tealBrand-500',
    activeCell: 'bg-tealBrand-600 text-white border-tealBrand-600 shadow-sm',
    badgeCls: 'bg-tealBrand-50 text-tealBrand-600 dark:bg-tealBrand-600/25 dark:text-tealBrand-100',
    unit: 'days',
  },
  dars: {
    label: 'Dars-e-Quran',
    subtitle: 'Record every Dars-e-Quran session you attended throughout 2027',
    icon: <Users className="w-4 h-4" />,
    accentColor: '#564585',
    activeBtn: 'bg-plum-600 text-white hover:bg-plum-500',
    activeCell: 'bg-plum-600 text-white border-plum-600 shadow-sm',
    badgeCls: 'bg-plum-50 text-plum-600 dark:bg-plum-600/25 dark:text-plum-100',
    unit: 'sessions',
  },
};

export const HabitsEntryView: React.FC<HabitsEntryViewProps> = ({
  tahajjud,
  walks,
  dars,
  initialTab,
  initialMonth,
  onChangeTahajjud,
  onChangeWalks,
  onChangeDars,
}) => {
  const [tab, setTab] = useState<HabitTab>(initialTab || 'tahajjud');
  const [month, setMonth] = useState<number>(initialMonth || 1);
  const [logScope, setLogScope] = useState<'month' | 'all'>('month');

  // Form states
  const [date, setDate] = useState<string>(getDefaultDateIn2027());
  const [rakats, setRakats] = useState('4');
  const [durationMins, setDurationMins] = useState('30');
  const [distanceKm, setDistanceKm] = useState('');
  const [topic, setTopic] = useState('');
  const [speaker, setSpeaker] = useState('');
  const [location, setLocation] = useState('');
  const [note, setNote] = useState('');

  useEffect(() => {
    if (initialTab) setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (initialMonth && initialMonth >= 1 && initialMonth <= 12) {
      setMonth(initialMonth);
      setDate(formatDateISO(PLANNER_YEAR, initialMonth, 1));
    }
  }, [initialMonth]);

  const cfg = TAB_CONFIG[tab];

  const activeItems = tab === 'tahajjud' ? tahajjud : tab === 'walk' ? walks : dars;

  const loggedDateSet = useMemo(() => new Set(activeItems.map((i) => i.date)), [activeItems]);

  const filteredLogs = useMemo(() => {
    const sorted = [...activeItems].sort((a, b) => b.date.localeCompare(a.date));
    if (logScope === 'all') return sorted;
    return sorted.filter((item) => parseDateISO(item.date).month === month);
  }, [activeItems, logScope, month]);

  const monthLoggedCount = useMemo(() => {
    const s = new Set<string>();
    for (const item of activeItems) {
      if (parseDateISO(item.date).month === month) s.add(item.date);
    }
    return s.size;
  }, [activeItems, month]);

  const handleToggleDay = (iso: string) => {
    setDate(iso);
    if (tab === 'tahajjud') {
      const exists = tahajjud.find((t) => t.date === iso);
      if (exists) {
        onChangeTahajjud(tahajjud.filter((t) => t.date !== iso));
      } else {
        onChangeTahajjud([...tahajjud, { id: uid('th'), date: iso, rakats: Number(rakats) || undefined }]);
      }
    } else if (tab === 'walk') {
      const exists = walks.find((w) => w.date === iso);
      if (exists) {
        onChangeWalks(walks.filter((w) => w.date !== iso));
      } else {
        onChangeWalks([
          ...walks,
          {
            id: uid('wk'),
            date: iso,
            durationMins: Number(durationMins) || undefined,
            distanceKm: Number(distanceKm) || undefined,
          },
        ]);
      }
    } else {
      const exists = dars.find((d) => d.date === iso);
      if (exists) {
        onChangeDars(dars.filter((d) => d.date !== iso));
      } else {
        onChangeDars([...dars, { id: uid('dr'), date: iso, topic: 'Dars-e-Quran' }]);
      }
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!date) return;

    if (tab === 'tahajjud') {
      const next: TahajjudEntry = {
        id: uid('th'),
        date,
        rakats: Number(rakats) || undefined,
        note: note.trim() || undefined,
      };
      onChangeTahajjud([...tahajjud.filter((t) => t.date !== date), next]);
    } else if (tab === 'walk') {
      const next: WalkEntry = {
        id: uid('wk'),
        date,
        durationMins: Number(durationMins) || undefined,
        distanceKm: Number(distanceKm) || undefined,
        note: note.trim() || undefined,
      };
      onChangeWalks([...walks.filter((w) => w.date !== date), next]);
    } else {
      const next: DarsEntry = {
        id: uid('dr'),
        date,
        topic: topic.trim() || undefined,
        speaker: speaker.trim() || undefined,
        location: location.trim() || undefined,
        note: note.trim() || undefined,
      };
      onChangeDars([...dars, next]);
    }
    setNote('');
    setTopic('');
    setMonth(parseDateISO(date).month);
  };

  const handleDelete = (id: string) => {
    if (tab === 'tahajjud') onChangeTahajjud(tahajjud.filter((i) => i.id !== id));
    else if (tab === 'walk') onChangeWalks(walks.filter((i) => i.id !== id));
    else onChangeDars(dars.filter((i) => i.id !== id));
  };

  // Calendar math
  const startOffset = getFirstWeekdaySun0(PLANNER_YEAR, month);
  const dim = getDaysInMonth(PLANNER_YEAR, month);
  const cells: (number | null)[] = [
    ...Array(startOffset).fill(null),
    ...Array.from({ length: dim }, (_, i) => i + 1),
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-widest text-amberBrand-600 dark:text-amberBrand-100">
            Data Entry · Consistent Routine
          </span>
          <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-ink mt-1">
            Tahajjud · Walk · Dars-e-Quran
          </h1>
          <p className="text-sm text-ink-muted mt-1">{cfg.subtitle}</p>
        </div>

        {/* Tab Switcher */}
        <div className="inline-flex rounded-2xl bg-surface border border-borderc p-1 shadow-sm">
          {(['tahajjud', 'walk', 'dars'] as HabitTab[]).map((t) => {
            const c = TAB_CONFIG[t];
            const active = tab === t;
            const count =
              t === 'tahajjud'
                ? new Set(tahajjud.map((x) => x.date)).size
                : t === 'walk'
                ? new Set(walks.map((x) => x.date)).size
                : new Set(dars.map((x) => x.date)).size;
            return (
              <button
                key={t}
                type="button"
                onClick={() => setTab(t)}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all ${
                  active ? c.activeBtn : 'text-ink-muted hover:text-ink'
                }`}
              >
                {c.icon}
                <span>{c.label}</span>
                <span
                  className={`px-1.5 py-0.5 rounded-md text-[10.5px] tabular-nums ${
                    active ? 'bg-white/20 text-white' : 'bg-surface-muted text-ink-muted'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Month Picker Bar */}
      <div className="grid grid-cols-4 sm:grid-cols-6 lg:grid-cols-12 gap-2">
        {MONTH_SHORT.map((mLabel, idx) => {
          const m = idx + 1;
          const cnt = new Set(
            activeItems.filter((i) => parseDateISO(i.date).month === m).map((i) => i.date)
          ).size;
          const isSelected = month === m;
          return (
            <button
              key={mLabel}
              type="button"
              onClick={() => {
                setMonth(m);
                setDate(formatDateISO(PLANNER_YEAR, m, 1));
              }}
              className={`p-2 rounded-xl border text-center transition-all ${
                isSelected
                  ? `${cfg.activeCell}`
                  : 'bg-surface border-borderc text-ink hover:bg-surface-muted'
              }`}
            >
              <div className="text-xs font-bold">{mLabel}</div>
              <div
                className={`text-[10.5px] tabular-nums ${
                  isSelected ? 'text-white/85' : 'text-ink-muted'
                }`}
              >
                {cnt} {cnt === 1 ? 'd' : 'd'}
              </div>
            </button>
          );
        })}
      </div>

      {/* Main Split: Interactive Calendar + Entry Form */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7">
          <SectionCard>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div>
                <h2 className="font-display font-bold text-lg text-ink">
                  {MONTH_NAMES[month - 1]} {PLANNER_YEAR} — {cfg.label}
                </h2>
                <p className="text-xs text-ink-muted">
                  Click any date cell to quickly toggle logged / unlogged
                </p>
              </div>
              <span className={`px-3 py-1 rounded-full text-xs font-bold tabular-nums ${cfg.badgeCls}`}>
                {monthLoggedCount} {cfg.unit} in {MONTH_SHORT[month - 1]}
              </span>
            </div>

            <div className="grid grid-cols-7 gap-2 mb-2">
              {WEEKDAYS.map((w) => (
                <div key={w} className="text-center text-[11px] font-bold uppercase tracking-wider text-ink-muted py-1">
                  {w}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-2">
              {cells.map((day, idx) => {
                if (!day) return <div key={`empty_${idx}`} className="aspect-square" />;
                const iso = formatDateISO(PLANNER_YEAR, month, day);
                const isDone = loggedDateSet.has(iso);
                return (
                  <button
                    key={iso}
                    type="button"
                    onClick={() => handleToggleDay(iso)}
                    className={`aspect-square rounded-xl border flex flex-col items-center justify-center transition-all active:scale-95 ${
                      isDone
                        ? cfg.activeCell
                        : 'bg-surface-muted/40 border-borderc/80 text-ink hover:bg-surface-muted'
                    }`}
                    title={`${formatDisplayDate(iso)}: click to toggle ${cfg.label}`}
                  >
                    <span className="font-display font-bold text-sm tabular-nums">{day}</span>
                    {isDone && (
                      <span className="text-[9.5px] font-semibold uppercase tracking-wide text-white/90 mt-0.5">
                        ✓
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </SectionCard>
        </div>

        {/* Right: Detailed Entry Form */}
        <div className="lg:col-span-5 space-y-6">
          <SectionCard>
            <div className="flex items-center gap-2.5 mb-4">
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${cfg.badgeCls}`}>
                {cfg.icon}
              </div>
              <div>
                <h3 className="font-display font-bold text-base text-ink">
                  Add Detailed {cfg.label} Entry
                </h3>
                <p className="text-xs text-ink-muted">Save optional details alongside the date</p>
              </div>
            </div>

            <form onSubmit={handleFormSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-ink mb-1">Date *</label>
                <input
                  type="date"
                  min={`${PLANNER_YEAR}-01-01`}
                  max={`${PLANNER_YEAR}-12-31`}
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-borderc bg-canvas text-ink text-sm focus:outline-none focus:ring-2 focus:ring-emeraldBrand-500/30"
                />
              </div>

              {tab === 'tahajjud' && (
                <div>
                  <label className="block text-xs font-semibold text-ink mb-1">Rakats (optional)</label>
                  <input
                    type="number"
                    min={2}
                    max={20}
                    step={2}
                    value={rakats}
                    onChange={(e) => setRakats(e.target.value)}
                    placeholder="e.g. 4 or 8"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-borderc bg-canvas text-ink text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-amberBrand-500/30"
                  />
                </div>
              )}

              {tab === 'walk' && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-ink mb-1">Duration (mins)</label>
                    <input
                      type="number"
                      min={1}
                      max={300}
                      value={durationMins}
                      onChange={(e) => setDurationMins(e.target.value)}
                      placeholder="30"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-borderc bg-canvas text-ink text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-tealBrand-500/30"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-ink mb-1">Distance (km)</label>
                    <input
                      type="number"
                      min={0}
                      max={50}
                      step="0.1"
                      value={distanceKm}
                      onChange={(e) => setDistanceKm(e.target.value)}
                      placeholder="e.g. 3.5"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-borderc bg-canvas text-ink text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-tealBrand-500/30"
                    />
                  </div>
                </div>
              )}

              {tab === 'dars' && (
                <>
                  <div>
                    <label className="block text-xs font-semibold text-ink mb-1">Surah / Topic</label>
                    <input
                      type="text"
                      value={topic}
                      onChange={(e) => setTopic(e.target.value)}
                      placeholder="e.g. Surah Al-Kahf Tafsir"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-borderc bg-canvas text-ink text-sm focus:outline-none focus:ring-2 focus:ring-plum-500/30"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-ink mb-1">Scholar / Teacher</label>
                      <input
                        type="text"
                        value={speaker}
                        onChange={(e) => setSpeaker(e.target.value)}
                        placeholder="Optional"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-borderc bg-canvas text-ink text-sm focus:outline-none focus:ring-2 focus:ring-plum-500/30"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-ink mb-1">Location</label>
                      <input
                        type="text"
                        value={location}
                        onChange={(e) => setLocation(e.target.value)}
                        placeholder="Masjid / Online"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-borderc bg-canvas text-ink text-sm focus:outline-none focus:ring-2 focus:ring-plum-500/30"
                      />
                    </div>
                  </div>
                </>
              )}

              <div>
                <label className="block text-xs font-semibold text-ink mb-1">Note (optional)</label>
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Short reflection or reminder"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-borderc bg-canvas text-ink text-sm focus:outline-none focus:ring-2 focus:ring-emeraldBrand-500/30"
                />
              </div>

              <button
                type="submit"
                className={`w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors ${cfg.activeBtn}`}
              >
                <Plus className="w-4 h-4" />
                Save {cfg.label} Entry
              </button>
            </form>
          </SectionCard>
        </div>
      </div>

      {/* Log List */}
      <SectionCard>
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <h3 className="font-display font-bold text-base text-ink">
            Logged {cfg.label} History ({filteredLogs.length})
          </h3>
          <div className="inline-flex rounded-xl bg-surface-muted p-1 border border-borderc/70 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setLogScope('month')}
              className={`px-3 py-1 rounded-lg ${logScope === 'month' ? 'bg-surface text-ink shadow-sm' : 'text-ink-muted'}`}
            >
              {MONTH_SHORT[month - 1]} Only
            </button>
            <button
              type="button"
              onClick={() => setLogScope('all')}
              className={`px-3 py-1 rounded-lg ${logScope === 'all' ? 'bg-surface text-ink shadow-sm' : 'text-ink-muted'}`}
            >
              All {PLANNER_YEAR}
            </button>
          </div>
        </div>

        {filteredLogs.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-[340px] overflow-y-auto pr-1">
            {filteredLogs.map((item) => (
              <div
                key={item.id}
                className="flex items-start justify-between gap-2 p-3 rounded-xl bg-surface-muted/55 border border-borderc/70"
              >
                <div className="min-w-0 text-xs">
                  <div className="font-display font-bold text-ink text-sm">
                    {formatDisplayDate(item.date)}
                  </div>
                  {tab === 'tahajjud' && (item as TahajjudEntry).rakats && (
                    <div className="text-amberBrand-700 dark:text-amberBrand-100 font-semibold mt-0.5">
                      {(item as TahajjudEntry).rakats} rakats
                    </div>
                  )}
                  {tab === 'walk' && (
                    <div className="text-tealBrand-600 dark:text-tealBrand-100 font-semibold mt-0.5 tabular-nums">
                      {[
                        (item as WalkEntry).durationMins ? `${(item as WalkEntry).durationMins} min` : '',
                        (item as WalkEntry).distanceKm ? `${(item as WalkEntry).distanceKm} km` : '',
                      ]
                        .filter(Boolean)
                        .join(' · ') || 'Walk completed'}
                    </div>
                  )}
                  {tab === 'dars' && (
                    <div className="text-plum-600 dark:text-plum-100 font-semibold mt-0.5 truncate">
                      {(item as DarsEntry).topic || 'Dars-e-Quran attended'}
                      {(item as DarsEntry).location ? ` · ${(item as DarsEntry).location}` : ''}
                    </div>
                  )}
                  {item.note && <div className="text-ink-muted truncate mt-0.5">{item.note}</div>}
                </div>
                <button
                  type="button"
                  onClick={() => handleDelete(item.id)}
                  className="p-1.5 rounded-lg text-ink-muted hover:text-coral-600 hover:bg-coral-50 transition-colors shrink-0"
                  title="Remove entry"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-borderc p-8 text-center text-xs text-ink-muted">
            No {cfg.label} entries logged {logScope === 'month' ? `in ${MONTH_NAMES[month - 1]}` : `in ${PLANNER_YEAR}`} yet.
            Click any date on the calendar above to log instantly!
          </div>
        )}
      </SectionCard>
    </div>
  );
};
