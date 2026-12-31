import React, { useMemo, useState } from 'react';
import { MONTH_SHORT, PLANNER_YEAR, PrayerDayLog } from '../../types';
import { getDayPrayerCount } from '../../utils/calculations';
import { formatDateISO, formatDisplayDate, getDaysInMonth } from '../../utils/dates';

interface PrayerHeatmapProps {
  prayers: Record<string, PrayerDayLog>;
  onSelectDate?: (date: string) => void;
}

const LEVEL_COLORS = [
  'bg-[#EAE5DC] dark:bg-[#24322D]', // 0 / unlogged
  'bg-[#F4D9A6] dark:bg-[#5E4A21]', // 1
  'bg-[#C8E4D7] dark:bg-[#195342]', // 2
  'bg-[#7AC4A8] dark:bg-[#1C7458]', // 3
  'bg-[#2A9875] dark:bg-[#249A74]', // 4
  'bg-[#0B5542] dark:bg-[#4AD1A1]', // 5/5 perfect!
];

export const PrayerHeatmap: React.FC<PrayerHeatmapProps> = ({ prayers, onSelectDate }) => {
  const [hovered, setHovered] = useState<{ date: string; count: number } | null>(null);

  // Build 53-week GitHub-style calendar grid for 2027 (Jan 1, 2027 is Friday -> offset 4 on Mon=0 or 5 on Sun=0)
  const { weeks, monthLabels } = useMemo(() => {
    const startOffset = new Date(PLANNER_YEAR, 0, 1).getDay(); // 0=Sun..6=Sat
    const cells: ({ date: string; count: number; month: number } | null)[] = [];

    for (let i = 0; i < startOffset; i++) cells.push(null);

    const monthFirstWeek: Record<number, number> = {};
    for (let m = 1; m <= 12; m++) {
      const dim = getDaysInMonth(PLANNER_YEAR, m);
      for (let d = 1; d <= dim; d++) {
        if (d === 1) {
          monthFirstWeek[m] = Math.floor(cells.length / 7);
        }
        const date = formatDateISO(PLANNER_YEAR, m, d);
        cells.push({ date, count: getDayPrayerCount(prayers[date]), month: m });
      }
    }

    while (cells.length % 7 !== 0) cells.push(null);

    const cols: ({ date: string; count: number; month: number } | null)[][] = [];
    for (let i = 0; i < cells.length; i += 7) {
      cols.push(cells.slice(i, i + 7));
    }

    const labels = Object.entries(monthFirstWeek).map(([m, weekIdx]) => ({
      label: MONTH_SHORT[Number(m) - 1],
      weekIdx,
    }));

    return { weeks: cols, monthLabels: labels };
  }, [prayers]);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
        <div className="font-medium min-h-[18px]">
          {hovered ? (
            <span className="text-ink font-semibold">
              {formatDisplayDate(hovered.date)} ·{' '}
              <span className="text-emeraldBrand-600 dark:text-emeraldBrand-200 tabular-nums">
                {hovered.count}/5 prayers
              </span>
            </span>
          ) : (
            <span>365-day prayer consistency map (hover a day or click to edit)</span>
          )}
        </div>
        <div className="flex items-center gap-1.5">
          <span>0</span>
          {LEVEL_COLORS.map((cls, i) => (
            <span key={i} className={`w-3 h-3 rounded-[3px] ${cls}`} title={`${i}/5 prayers`} />
          ))}
          <span>5</span>
        </div>
      </div>

      <div className="overflow-x-auto pb-1">
        <div className="min-w-[700px]">
          {/* Month labels row */}
          <div className="grid mb-1.5 ml-6" style={{ gridTemplateColumns: `repeat(${weeks.length}, minmax(0, 1fr))` }}>
            {weeks.map((_, wIdx) => {
              const found = monthLabels.find((ml) => ml.weekIdx === wIdx);
              return (
                <div key={wIdx} className="text-[10px] font-medium text-ink-muted overflow-visible whitespace-nowrap">
                  {found ? found.label : ''}
                </div>
              );
            })}
          </div>

          <div className="flex items-start gap-1.5">
            <div className="flex flex-col gap-[3px] text-[9.5px] font-medium text-ink-muted pr-1 w-5 shrink-0">
              <span className="h-[11px] leading-[11px]">S</span>
              <span className="h-[11px] leading-[11px]">M</span>
              <span className="h-[11px] leading-[11px]">T</span>
              <span className="h-[11px] leading-[11px]">W</span>
              <span className="h-[11px] leading-[11px]">T</span>
              <span className="h-[11px] leading-[11px]">F</span>
              <span className="h-[11px] leading-[11px]">S</span>
            </div>

            <div className="grid flex-1 gap-[3px]" style={{ gridTemplateColumns: `repeat(${weeks.length}, minmax(0, 1fr))` }}>
              {weeks.map((week, wIdx) => (
                <div key={wIdx} className="flex flex-col gap-[3px]">
                  {week.map((cell, dIdx) => {
                    if (!cell) {
                      return <div key={dIdx} className="aspect-square rounded-[3px] opacity-0" />;
                    }
                    return (
                      <button
                        key={cell.date}
                        type="button"
                        onMouseEnter={() => setHovered({ date: cell.date, count: cell.count })}
                        onMouseLeave={() => setHovered(null)}
                        onClick={() => onSelectDate?.(cell.date)}
                        className={`aspect-square w-full min-w-[9px] rounded-[3px] transition-transform hover:scale-125 hover:z-10 ${
                          LEVEL_COLORS[cell.count] || LEVEL_COLORS[0]
                        }`}
                        aria-label={`${cell.date}: ${cell.count} of 5 prayers`}
                      />
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
