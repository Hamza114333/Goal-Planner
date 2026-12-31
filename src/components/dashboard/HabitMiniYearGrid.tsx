import React, { useState } from 'react';
import { MONTH_SHORT, PLANNER_YEAR } from '../../types';
import { formatDateISO, formatDisplayDate, getDaysInMonth } from '../../utils/dates';

interface HabitMiniYearGridProps {
  dates: Set<string>;
  activeColor: string;
  labelSingular: string;
  onJumpMonth?: (month: number) => void;
}

export const HabitMiniYearGrid: React.FC<HabitMiniYearGridProps> = ({
  dates,
  activeColor,
  labelSingular,
  onJumpMonth,
}) => {
  const [hovered, setHovered] = useState<string | null>(null);

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-[11px] text-ink-muted min-h-[16px]">
        {hovered ? (
          <span className="font-semibold text-ink">
            {formatDisplayDate(hovered)}{' '}
            <span className="font-normal text-ink-muted">
              · {dates.has(hovered) ? `${labelSingular} logged` : 'Not logged'}
            </span>
          </span>
        ) : (
          <span>Jan – Dec {PLANNER_YEAR} activity calendar</span>
        )}
      </div>

      <div className="space-y-[5px]">
        {MONTH_SHORT.map((mLabel, mIdx) => {
          const month = mIdx + 1;
          const dim = getDaysInMonth(PLANNER_YEAR, month);
          let count = 0;
          for (let d = 1; d <= dim; d++) {
            if (dates.has(formatDateISO(PLANNER_YEAR, month, d))) count++;
          }

          return (
            <button
              key={mLabel}
              type="button"
              onClick={() => onJumpMonth?.(month)}
              className="w-full flex items-center gap-2 group text-left hover:opacity-100"
            >
              <span className="w-7 text-[10px] font-semibold text-ink-muted group-hover:text-ink shrink-0">
                {mLabel}
              </span>
              <div className="flex-1 grid gap-[2px]" style={{ gridTemplateColumns: 'repeat(31, minmax(0, 1fr))' }}>
                {Array.from({ length: 31 }, (_, dIdx) => {
                  const day = dIdx + 1;
                  if (day > dim) {
                    return <span key={day} className="h-[9px] rounded-[2px] opacity-0" />;
                  }
                  const iso = formatDateISO(PLANNER_YEAR, month, day);
                  const isActive = dates.has(iso);
                  return (
                    <span
                      key={day}
                      onMouseEnter={() => setHovered(iso)}
                      onMouseLeave={() => setHovered(null)}
                      style={isActive ? { backgroundColor: activeColor } : undefined}
                      className={`h-[9px] rounded-[2px] transition-transform hover:scale-125 ${
                        isActive ? '' : 'bg-[#ECE7DD] dark:bg-[#23312C]'
                      }`}
                    />
                  );
                })}
              </div>
              <span className="w-6 text-right text-[10px] font-semibold tabular-nums text-ink-muted group-hover:text-ink shrink-0">
                {count}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
