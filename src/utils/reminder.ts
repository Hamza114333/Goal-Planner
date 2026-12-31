import { PrayerKey, ReminderFieldKey, ReminderSettings } from '../types';

export type DayPeriod = 'morning' | 'afternoon' | 'evening' | 'night';

const DONE_DATE_KEY = 'planner_2027_reminder_done_date';
const SNOOZE_UNTIL_KEY = 'planner_2027_reminder_snooze_until';

export const REMINDER_FIELD_OPTIONS: {
  key: ReminderFieldKey;
  label: string;
  desc: string;
}[] = [
  { key: 'prayers', label: 'Daily Prayers', desc: 'Namaz log (Fajr–Isha)' },
  { key: 'hifz', label: 'Quran Hifz', desc: 'Memorized / revision pages' },
  { key: 'books', label: 'Book Reading', desc: 'Pages read today' },
  { key: 'habits', label: 'Tahajjud · Walk · Dars', desc: 'Daily ibadah & walk' },
  { key: 'weight', label: 'Weight Check-In', desc: 'Optional daily weigh-in' },
];

export const REMINDER_TIME_PRESETS: { label: string; time: string }[] = [
  { label: 'Morning', time: '07:00' },
  { label: 'Afternoon', time: '14:00' },
  { label: 'Evening', time: '18:30' },
  { label: 'Night', time: '21:00' },
];

export function getLocalTodayKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatTime12h(hhmm: string): string {
  const match = hhmm.match(/^([01]\d|2[0-3]):([0-5]\d)$/);
  if (!match) return hhmm;
  const h = Number(match[1]);
  const m = match[2];
  const suffix = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${m} ${suffix}`;
}

export function getDayPeriod(date: Date = new Date()): DayPeriod {
  const h = date.getHours();
  if (h >= 4 && h < 12) return 'morning';
  if (h >= 12 && h < 17) return 'afternoon';
  if (h >= 17 && h < 20) return 'evening';
  return 'night';
}

export function getPeriodMeta(period: DayPeriod): {
  title: string;
  subtitle: string;
  suggestedPrayers: PrayerKey[];
  habitOrder: ('tahajjud' | 'walk' | 'dars')[];
} {
  switch (period) {
    case 'morning':
      return {
        title: 'Morning Check-In',
        subtitle: 'Start the day with Fajr, Tahajjud, Quran & morning walk.',
        suggestedPrayers: ['fajr'],
        habitOrder: ['tahajjud', 'walk', 'dars'],
      };
    case 'afternoon':
      return {
        title: 'Afternoon Check-In',
        subtitle: 'Update your prayers so far, reading progress, and walk.',
        suggestedPrayers: ['fajr', 'dhuhr', 'asr'],
        habitOrder: ['walk', 'dars', 'tahajjud'],
      };
    case 'evening':
      return {
        title: 'Evening Check-In',
        subtitle: 'Wrap up Maghrib, Quran Hifz, book reading & daily habits.',
        suggestedPrayers: ['fajr', 'dhuhr', 'asr', 'maghrib'],
        habitOrder: ['walk', 'dars', 'tahajjud'],
      };
    case 'night':
    default:
      return {
        title: 'Night Daily Review',
        subtitle: 'Log all 5 prayers, Quran, book pages & today’s reflection before sleep.',
        suggestedPrayers: ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'],
        habitOrder: ['tahajjud', 'walk', 'dars'],
      };
  }
}

export function markReminderDoneToday(): void {
  try {
    localStorage.setItem(DONE_DATE_KEY, getLocalTodayKey());
    localStorage.removeItem(SNOOZE_UNTIL_KEY);
  } catch {
    // ignore storage errors
  }
}

export function snoozeReminder(minutes = 15): void {
  try {
    localStorage.setItem(SNOOZE_UNTIL_KEY, String(Date.now() + minutes * 60 * 1000));
  } catch {
    // ignore storage errors
  }
}

export function clearReminderStateToday(): void {
  try {
    localStorage.removeItem(DONE_DATE_KEY);
    localStorage.removeItem(SNOOZE_UNTIL_KEY);
  } catch {
    // ignore storage errors
  }
}

export function shouldTriggerReminderNow(
  settings: ReminderSettings | undefined,
  now: Date = new Date()
): boolean {
  if (!settings || !settings.enabled) return false;
  const match = settings.time.match(/^([01]\d|2[0-3]):([0-5]\d)$/);
  if (!match) return false;

  const targetMinutes = Number(match[1]) * 60 + Number(match[2]);
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  if (nowMinutes < targetMinutes) return false;

  try {
    if (localStorage.getItem(DONE_DATE_KEY) === getLocalTodayKey(now)) {
      return false;
    }
    const snoozeRaw = localStorage.getItem(SNOOZE_UNTIL_KEY);
    if (snoozeRaw) {
      const snoozeUntil = Number(snoozeRaw);
      if (Number.isFinite(snoozeUntil) && now.getTime() < snoozeUntil) {
        return false;
      }
    }
  } catch {
    return false;
  }

  return true;
}

export function getNotificationPermission(): NotificationPermission | 'unsupported' {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

export async function requestNotificationPermission(): Promise<NotificationPermission | 'unsupported'> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  try {
    return await Notification.requestPermission();
  } catch {
    return Notification.permission;
  }
}

export function showReminderNotification(
  settings: ReminderSettings,
  onClickOpen: () => void
): void {
  if (!settings.browserNotifications) return;
  if (getNotificationPermission() !== 'granted') return;

  const meta = getPeriodMeta(getDayPeriod());
  try {
    const notification = new Notification(`Goal Planner · ${meta.title}`, {
      body: meta.subtitle,
      icon: '/icons/icon-192.png',
      badge: '/icons/icon-192.png',
      tag: 'goal-planner-daily-checkin',
    });
    notification.onclick = () => {
      try {
        window.focus();
      } catch {
        // ignore
      }
      onClickOpen();
      notification.close();
    };
  } catch {
    // Fallback gracefully on browsers requiring SW-only notifications
  }
}
