import { MONTH_SHORT, PLANNER_YEAR } from '../types';

export function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function formatDateISO(year: number, month1: number, day: number): string {
  return `${year}-${pad2(month1)}-${pad2(day)}`;
}

export function parseDateISO(dateStr: string): { year: number; month: number; day: number } {
  const [y, m, d] = dateStr.split('-').map(Number);
  return { year: y || PLANNER_YEAR, month: m || 1, day: d || 1 };
}

export function getDaysInMonth(year: number, month1: number): number {
  return new Date(year, month1, 0).getDate();
}

/** Monday = 0 ... Sunday = 6 */
export function getFirstWeekdayMon0(year: number, month1: number): number {
  const jsDay = new Date(year, month1 - 1, 1).getDay();
  return (jsDay + 6) % 7;
}

/** Sunday = 0 ... Saturday = 6 */
export function getFirstWeekdaySun0(year: number, month1: number): number {
  return new Date(year, month1 - 1, 1).getDay();
}

export function getAllDatesInYear(year: number = PLANNER_YEAR): string[] {
  const dates: string[] = [];
  for (let m = 1; m <= 12; m++) {
    const dim = getDaysInMonth(year, m);
    for (let d = 1; d <= dim; d++) {
      dates.push(formatDateISO(year, m, d));
    }
  }
  return dates;
}

export function getMonthDates(year: number, month1: number): string[] {
  const dim = getDaysInMonth(year, month1);
  return Array.from({ length: dim }, (_, idx) => formatDateISO(year, month1, idx + 1));
}

export function formatDisplayDate(dateStr: string): string {
  const { year, month, day } = parseDateISO(dateStr);
  return `${day} ${MONTH_SHORT[month - 1]} ${year}`;
}

export function formatShortDay(dateStr: string): string {
  const { month, day } = parseDateISO(dateStr);
  return `${day} ${MONTH_SHORT[month - 1]}`;
}

export function getWeekdayShort(dateStr: string): string {
  const { year, month, day } = parseDateISO(dateStr);
  return new Date(year, month - 1, day).toLocaleDateString('en-US', { weekday: 'short' });
}

export function getDefaultDateIn2027(): string {
  const now = new Date();
  if (now.getFullYear() === PLANNER_YEAR) {
    return formatDateISO(PLANNER_YEAR, now.getMonth() + 1, now.getDate());
  }
  return formatDateISO(PLANNER_YEAR, 1, 1);
}

export function getDefaultMonthIn2027(): number {
  const now = new Date();
  if (now.getFullYear() === PLANNER_YEAR) {
    return now.getMonth() + 1;
  }
  return 1;
}

export function shiftDateISO(dateStr: string, deltaDays: number): string {
  const { year, month, day } = parseDateISO(dateStr);
  const dt = new Date(year, month - 1, day + deltaDays);
  // Keep clamped inside 2027
  if (dt.getFullYear() < PLANNER_YEAR) return `${PLANNER_YEAR}-01-01`;
  if (dt.getFullYear() > PLANNER_YEAR) return `${PLANNER_YEAR}-12-31`;
  return formatDateISO(dt.getFullYear(), dt.getMonth() + 1, dt.getDate());
}

export function uid(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}
