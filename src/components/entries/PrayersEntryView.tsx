import React, { useEffect, useState } from 'react';
import { Check, ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react';
import {
  MONTH_NAMES,
  PLANNER_YEAR,
  PRAYER_KEYS,
  PRAYER_LABELS,
  PrayerDayLog,
  PrayerKey,
  PrayerStatus,
} from '../../types';
import { getDayPrayerCount, getPrayerSummary } from '../../utils/calculations';
import {
  formatDisplayDate,
  getDefaultDateIn2027,
  getMonthDates,
  getWeekdayShort,
  parseDateISO,
  shiftDateISO,
} from '../../utils/dates';
import { SectionCard } from '../ui/SectionCard';

interface PrayersEntryViewProps {
  prayers: Record<string, PrayerDayLog>;
  initialDate?: string;
  onChange: (prayers: Record<string, PrayerDayLog>) => void;
}

const STATUS_OPTIONS: { value: PrayerStatus; label: string; short: string; className: string }[] = [
  {
    value: 'jamaah',
    label: "Jama'ah",
    short: 'J',
    className: 'bg-emeraldBrand-900 text-white border-emeraldBrand-900 dark:bg-emeraldBrand-200 dark:text-emeraldBrand-900',
  },
  {
    value: 'prayed',
    label: 'Prayed',
    short: '✓',
    className: 'bg-emeraldBrand-500 text-white border-emeraldBrand-500',
  },
  {
    value: 'qaza',
    label: 'Qaza',
    short: 'Q',
    className: 'bg-amberBrand-500 text-white border-amberBrand-500',
  },
  {
    value: 'missed',
    label: 'Missed',
    short: '×',
    className: 'bg-coral-500 text-white border-coral-500',
  },
  {
    value: 'none',
    label: 'Clear',
    short: '·',
    className: 'bg-surface-muted text-ink-muted border-borderc',
  },
];

const CYCLE_ORDER: PrayerStatus[] = ['none', 'prayed', 'jamaah', 'qaza', 'missed'];

function getMatrixCellStyle(status: PrayerStatus = 'none') {
  switch (status) {
    case 'jamaah':
      return 'bg-emeraldBrand-900 text-white dark:bg-emeraldBrand-200 dark:text-emeraldBrand-900';
    case 'prayed':
      return 'bg-emeraldBrand-500 text-white';
    case 'qaza':
      return 'bg-amberBrand-500 text-white';
    case 'missed':
      return 'bg-coral-500/85 text-white';
    default:
      return 'bg-surface-muted/70 text-ink-muted/60 hover:bg-surface-muted';
  }
}

export const PrayersEntryView: React.FC<PrayersEntryViewProps> = ({
  prayers,
  initialDate,
  onChange,
}) => {
  const [selectedDate, setSelectedDate] = useState<string>(initialDate || getDefaultDateIn2027());
  const selectedMonth = parseDateISO(selectedDate).month;

  useEffect(() => {
    if (initialDate && initialDate.startsWith(`${PLANNER_YEAR}-`)) {
      setSelectedDate(initialDate);
    }
  }, [initialDate]);

  const dayLog = prayers[selectedDate] || {};
  const dayCount = getDayPrayerCount(dayLog);
  const monthSummary = getPrayerSummary(prayers, selectedMonth);
  const monthDates = getMonthDates(PLANNER_YEAR, selectedMonth);

  const setPrayerStatus = (date: string, key: PrayerKey, status: PrayerStatus) => {
    const existing = { ...(prayers[date] || {}) };
    if (status === 'none') {
      delete existing[key];
    } else {
      existing[key] = status;
    }
    const next = { ...prayers };
    if (Object.keys(existing).length === 0) {
      delete next[date];
    } else {
      next[date] = existing;
    }
    onChange(next);
  };

  const cyclePrayer = (date: string, key: PrayerKey) => {
    const current = prayers[date]?.[key] || 'none';
    const nextIdx = (CYCLE_ORDER.indexOf(current) + 1) % CYCLE_ORDER.length;
    setPrayerStatus(date, key, CYCLE_ORDER[nextIdx]);
  };

  const setAllForDay = (status: PrayerStatus) => {
    const next = { ...prayers };
    if (status === 'none') {
      delete next[selectedDate];
    } else {
      next[selectedDate] = {
        fajr: status,
        dhuhr: status,
        asr: status,
        maghrib: status,
        isha: status,
      };
    }
    onChange(next);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-widest text-emeraldBrand-600 dark:text-emeraldBrand-200">
            Data Entry · Five Daily Prayers
          </span>
          <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-ink mt-1">
            Daily Prayers Logger
          </h1>
          <p className="text-sm text-ink-muted mt-1">
            Log a single day below or click directly across the full month matrix to update fast.
          </p>
        </div>

        <div className="flex items-center gap-3 bg-surface border border-borderc rounded-xl px-4 py-2 text-xs font-semibold tabular-nums">
          <span className="text-ink-muted">{MONTH_NAMES[selectedMonth - 1]}:</span>
          <span className="text-emeraldBrand-600 dark:text-emeraldBrand-200">
            {monthSummary.consistencyPercent}% consistency
          </span>
          <span className="text-borderc">|</span>
          <span className="text-ink">{monthSummary.totalCompleted} performed</span>
        </div>
      </div>

      {/* Selected Day Quick Entry */}
      <SectionCard>
        <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedDate(shiftDateISO(selectedDate, -1))}
              className="p-2 rounded-xl border border-borderc hover:bg-surface-muted text-ink"
              aria-label="Previous day"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <input
              type="date"
              min={`${PLANNER_YEAR}-01-01`}
              max={`${PLANNER_YEAR}-12-31`}
              value={selectedDate}
              onChange={(e) => e.target.value && setSelectedDate(e.target.value)}
              className="px-3.5 py-2 rounded-xl border border-borderc bg-canvas text-ink font-semibold text-sm focus:outline-none focus:ring-2 focus:ring-emeraldBrand-500/35"
            />
            <button
              type="button"
              onClick={() => setSelectedDate(shiftDateISO(selectedDate, 1))}
              className="p-2 rounded-xl border border-borderc hover:bg-surface-muted text-ink"
              aria-label="Next day"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <span className="hidden sm:inline text-xs font-semibold text-ink-muted ml-2">
              {getWeekdayShort(selectedDate)}, {formatDisplayDate(selectedDate)} · {dayCount}/5 done
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setAllForDay('prayed')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emeraldBrand-50 text-emeraldBrand-700 hover:bg-emeraldBrand-100 text-xs font-semibold transition-colors"
            >
              <Check className="w-3.5 h-3.5" />
              All 5 Prayed
            </button>
            <button
              type="button"
              onClick={() => setAllForDay('jamaah')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emeraldBrand-900 text-white hover:bg-emeraldBrand-700 text-xs font-semibold transition-colors"
            >
              All Jama&apos;ah
            </button>
            <button
              type="button"
              onClick={() => setAllForDay('none')}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-borderc text-ink-muted hover:bg-surface-muted text-xs font-semibold transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Clear Day
            </button>
          </div>
        </div>

        {/* 5 Prayer Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {PRAYER_KEYS.map((key) => {
            const current = dayLog[key] || 'none';
            return (
              <div
                key={key}
                className="rounded-2xl border border-borderc bg-surface-muted/35 p-4 flex flex-col justify-between gap-3"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-display font-bold text-base text-ink">
                      {PRAYER_LABELS[key].name}
                    </div>
                    <div className="font-arabic text-base text-ink-muted leading-none mt-0.5">
                      {PRAYER_LABELS[key].arabic}
                    </div>
                  </div>
                  <span
                    className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold ${getMatrixCellStyle(
                      current
                    )}`}
                  >
                    {STATUS_OPTIONS.find((o) => o.value === current)?.short}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  {STATUS_OPTIONS.filter((o) => o.value !== 'none').map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() =>
                        setPrayerStatus(
                          selectedDate,
                          key,
                          current === opt.value ? 'none' : opt.value
                        )
                      }
                      className={`px-2 py-1.5 rounded-lg text-[11px] font-semibold border transition-all ${
                        current === opt.value
                          ? opt.className
                          : 'bg-surface text-ink-muted border-borderc hover:border-ink/30 hover:text-ink'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </SectionCard>

      {/* Full Month Fast Matrix */}
      <SectionCard>
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="font-display font-bold text-lg text-ink">
              {MONTH_NAMES[selectedMonth - 1]} {PLANNER_YEAR} — Quick Matrix
            </h2>
            <p className="text-xs text-ink-muted">
              Click any cell to cycle: Blank → Prayed (✓) → Jama&apos;ah (J) → Qaza (Q) → Missed (×)
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {MONTH_NAMES.map((m, i) => (
              <button
                key={m}
                type="button"
                onClick={() =>
                  setSelectedDate(`${PLANNER_YEAR}-${String(i + 1).padStart(2, '0')}-01`)
                }
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors ${
                  selectedMonth === i + 1
                    ? 'bg-emeraldBrand-600 text-white'
                    : 'bg-surface-muted text-ink-muted hover:text-ink'
                }`}
              >
                {m.slice(0, 3)}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-separate border-spacing-y-1.5 text-sm min-w-[540px]">
            <thead>
              <tr className="text-[11px] uppercase tracking-wider text-ink-muted">
                <th className="text-left px-3 py-1 font-semibold">Date</th>
                {PRAYER_KEYS.map((k) => (
                  <th key={k} className="text-center px-2 py-1 font-semibold">
                    {PRAYER_LABELS[k].name}
                  </th>
                ))}
                <th className="text-right px-3 py-1 font-semibold">Score</th>
              </tr>
            </thead>
            <tbody>
              {monthDates.map((d) => {
                const log = prayers[d] || {};
                const cnt = getDayPrayerCount(log);
                const isSelected = d === selectedDate;
                return (
                  <tr
                    key={d}
                    className={`rounded-xl transition-colors ${
                      isSelected ? 'bg-emeraldBrand-50/70 dark:bg-emeraldBrand-900/25' : ''
                    }`}
                  >
                    <td className="px-3 py-1.5 rounded-l-xl">
                      <button
                        type="button"
                        onClick={() => setSelectedDate(d)}
                        className="text-left flex items-center gap-2 hover:text-emeraldBrand-600"
                      >
                        <span className="font-semibold tabular-nums text-ink text-xs">
                          {d.slice(8)} {MONTH_NAMES[selectedMonth - 1].slice(0, 3)}
                        </span>
                        <span className="text-[11px] text-ink-muted">{getWeekdayShort(d)}</span>
                      </button>
                    </td>
                    {PRAYER_KEYS.map((k) => {
                      const st = log[k] || 'none';
                      const short = STATUS_OPTIONS.find((o) => o.value === st)?.short || '·';
                      return (
                        <td key={k} className="px-1.5 py-1 text-center">
                          <button
                            type="button"
                            onClick={() => cyclePrayer(d, k)}
                            className={`w-10 h-8 rounded-lg text-xs font-bold transition-transform active:scale-95 ${getMatrixCellStyle(
                              st
                            )}`}
                            title={`${d} · ${PRAYER_LABELS[k].name}: ${st} (click to cycle)`}
                          >
                            {short}
                          </button>
                        </td>
                      );
                    })}
                    <td className="px-3 py-1.5 text-right rounded-r-xl tabular-nums text-xs font-bold">
                      <span
                        className={
                          cnt === 5
                            ? 'text-emeraldBrand-600 dark:text-emeraldBrand-200'
                            : cnt > 0
                            ? 'text-ink'
                            : 'text-ink-muted'
                        }
                      >
                        {cnt}/5
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </SectionCard>
    </div>
  );
};
