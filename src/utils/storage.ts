import { refreshAndroidWidgets, syncAndroidApiToken } from './nativeAndroid';
import {
  createDefaultPinnedWidgets,
  createDefaultReminderSettings,
  createEmptyAudioBooks,
  createEmptyHifz,
  createEmptyPlannerData,
  createEmptySkills,
} from '../data/defaults';
import {
  DEFAULT_TARGET_WEIGHT_KG,
  DashboardWidgetKey,
  HIFZ_TARGET_PARAS,
  PAGES_PER_PARA,
  PlannerData,
  ReminderFieldKey,
  ReminderSettings,
  SkillStatus,
  TARGET_AUDIO_BOOKS,
} from '../types';

const VALID_WIDGET_KEYS: DashboardWidgetKey[] = [
  'overall',
  'prayers',
  'hifz',
  'books',
  'habits',
  'audio',
  'weight',
  'family',
  'skills',
];

function normalizePinnedWidgets(raw: unknown): DashboardWidgetKey[] {
  if (!Array.isArray(raw)) return createDefaultPinnedWidgets();
  return Array.from(
    new Set(raw.filter((k): k is DashboardWidgetKey => VALID_WIDGET_KEYS.includes(k as DashboardWidgetKey)))
  );
}

const VALID_REMINDER_FIELDS: ReminderFieldKey[] = ['prayers', 'hifz', 'books', 'habits', 'weight'];

function normalizeReminder(raw: unknown): ReminderSettings {
  const def = createDefaultReminderSettings();
  if (!raw || typeof raw !== 'object') return def;
  const r = raw as Partial<ReminderSettings>;
  const timeValid = typeof r.time === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(r.time);
  const fields = Array.isArray(r.fields)
    ? r.fields.filter((f): f is ReminderFieldKey => VALID_REMINDER_FIELDS.includes(f as ReminderFieldKey))
    : def.fields;
  const uniqueFields = Array.from(new Set(fields));
  return {
    enabled: typeof r.enabled === 'boolean' ? r.enabled : def.enabled,
    time: timeValid ? r.time! : def.time,
    smartByTime: typeof r.smartByTime === 'boolean' ? r.smartByTime : def.smartByTime,
    browserNotifications:
      typeof r.browserNotifications === 'boolean'
        ? r.browserNotifications
        : def.browserNotifications,
    fields: uniqueFields.length > 0 ? uniqueFields : def.fields,
  };
}

const LS_KEY = 'planner_2027_data_v1';
const API_TOKEN_KEY = 'planner_2027_api_token';

export type StorageBackend = 'mongodb' | 'disk' | 'browser';

export interface ApiHealthStatus {
  ok: boolean;
  status: string;
  storage: string;
  database: {
    configured: boolean;
    connected: boolean;
    name?: string;
    latencyMs?: number;
    error?: string;
    message?: string;
  };
  authRequired: boolean;
  timestamp?: string;
}

export function getApiToken(): string {
  try {
    return (localStorage.getItem(API_TOKEN_KEY) || '').trim();
  } catch {
    return '';
  }
}

export function setApiToken(token: string): void {
  try {
    const trimmed = token.trim();
    if (trimmed) {
      localStorage.setItem(API_TOKEN_KEY, trimmed);
    } else {
      localStorage.removeItem(API_TOKEN_KEY);
    }
    syncAndroidApiToken(trimmed);
  } catch {
    // ignore storage quota errors
  }
}

function buildApiHeaders(includeJson = false): Record<string, string> {
  const headers: Record<string, string> = {};
  if (includeJson) {
    headers['Content-Type'] = 'application/json';
  }
  const token = getApiToken();
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
}

export async function fetchApiHealth(): Promise<ApiHealthStatus> {
  const res = await fetch('/api/health', { cache: 'no-store' });
  const json = (await res.json()) as ApiHealthStatus;
  return json;
}

export function normalizePlannerData(raw: unknown): PlannerData {
  const empty = createEmptyPlannerData();
  if (!raw || typeof raw !== 'object') return empty;
  const r = raw as Partial<PlannerData>;

  // Ensure exactly 10 Hifz para slots, each with 18 pages
  const baseHifz = createEmptyHifz();
  const hifz = Array.isArray(r.hifz) && r.hifz.length > 0
    ? baseHifz.map((def, idx) => {
        const found = r.hifz?.[idx];
        if (!found) return def;
        const pages = Array.from({ length: PAGES_PER_PARA }, (_, pIdx) => {
          const val = found.pages?.[pIdx];
          return val === 'memorized' || val === 'in_progress' ? val : 'pending';
        });
        return {
          ...def,
          ...found,
          slot: idx + 1,
          pages,
        };
      })
    : baseHifz;

  // Ensure exactly 6 Audio book slots
  const baseAudio = createEmptyAudioBooks();
  const audioBooks = Array.isArray(r.audioBooks) && r.audioBooks.length > 0
    ? baseAudio.map((def, idx) => {
        const found = r.audioBooks?.[idx];
        if (!found) return def;
        const count = Math.max(0, Number(found.totalChapters) || 0);
        const chapters = Array.from({ length: count }, (_, cIdx) => {
          const val = found.chapters?.[cIdx];
          return val === 'uploaded' || val === 'recorded' ? val : 'pending';
        });
        return {
          ...def,
          ...found,
          slot: idx + 1,
          totalChapters: count,
          chapters,
        };
      })
    : baseAudio;

  // Ensure 24 monthly skill slots (2 per month)
  const baseSkills = createEmptySkills();
  const skills = baseSkills.map((def) => {
    const found = Array.isArray(r.skills)
      ? r.skills.find((s) => s.month === def.month && s.slot === def.slot)
      : undefined;
    if (!found) return def;
    const status: SkillStatus =
      found.status === 'learned' || found.status === 'learning' ? found.status : 'planned';
    return { ...def, ...found, status };
  });

  // Backwards-compatible weight goal normalization
  const rawWeight = r.weight;
  const weight = {
    startKg:
      rawWeight && typeof rawWeight.startKg === 'number' && rawWeight.startKg > 0
        ? rawWeight.startKg
        : null,
    targetKg:
      rawWeight && typeof rawWeight.targetKg === 'number' && rawWeight.targetKg > 0
        ? rawWeight.targetKg
        : DEFAULT_TARGET_WEIGHT_KG,
    logs: rawWeight && Array.isArray(rawWeight.logs) ? rawWeight.logs : [],
  };

  return {
    version: 1,
    year: 2027,
    ownerName: typeof r.ownerName === 'string' && r.ownerName.trim() ? r.ownerName : empty.ownerName,
    books: Array.isArray(r.books) ? r.books : [],
    prayers: r.prayers && typeof r.prayers === 'object' ? r.prayers : {},
    hifz: hifz.slice(0, HIFZ_TARGET_PARAS),
    tahajjud: Array.isArray(r.tahajjud) ? r.tahajjud : [],
    walks: Array.isArray(r.walks) ? r.walks : [],
    dars: Array.isArray(r.dars) ? r.dars : [],
    audioBooks: audioBooks.slice(0, TARGET_AUDIO_BOOKS),
    weight,
    outings: Array.isArray(r.outings) ? r.outings : [],
    parentVisits: Array.isArray(r.parentVisits) ? r.parentVisits : [],
    skills,
    reminder: normalizeReminder(r.reminder),
    pinnedWidgets: normalizePinnedWidgets(r.pinnedWidgets),
    updatedAt: typeof r.updatedAt === 'string' ? r.updatedAt : new Date().toISOString(),
  };
}

export async function loadPlannerData(): Promise<{
  data: PlannerData;
  backend: StorageBackend;
  authRequired?: boolean;
  serverMessage?: string;
}> {
  try {
    const res = await fetch('/api/data', {
      cache: 'no-store',
      headers: buildApiHeaders(false),
    });
    if (res.ok) {
      const json = (await res.json()) as {
        exists: boolean;
        data: unknown;
        storage?: string;
      };
      const resolvedBackend: StorageBackend =
        json.storage === 'mongodb' ? 'mongodb' : 'disk';
      if (json.exists && json.data) {
        const normalized = normalizePlannerData(json.data);
        try {
          localStorage.setItem(LS_KEY, JSON.stringify(normalized));
        } catch {
          // ignore storage quota
        }
        return { data: normalized, backend: resolvedBackend };
      }
      // Check if browser already had data before migrating to backend
      const lsRaw = localStorage.getItem(LS_KEY);
      if (lsRaw) {
        const normalized = normalizePlannerData(JSON.parse(lsRaw));
        return { data: normalized, backend: resolvedBackend };
      }
      return { data: createEmptyPlannerData(), backend: resolvedBackend };
    }
    if (res.status === 401) {
      const lsRaw = localStorage.getItem(LS_KEY);
      return {
        data: lsRaw ? normalizePlannerData(JSON.parse(lsRaw)) : createEmptyPlannerData(),
        backend: 'browser',
        authRequired: true,
        serverMessage: 'API access token required to sync with the cloud database.',
      };
    }
    if (res.status === 503) {
      const errJson = (await res.json().catch(() => null)) as { error?: string } | null;
      const lsRaw = localStorage.getItem(LS_KEY);
      return {
        data: lsRaw ? normalizePlannerData(JSON.parse(lsRaw)) : createEmptyPlannerData(),
        backend: 'browser',
        serverMessage: errJson?.error || 'External database is not configured yet.',
      };
    }
  } catch {
    // Fallback to localStorage below
  }

  try {
    const lsRaw = localStorage.getItem(LS_KEY);
    if (lsRaw) {
      return { data: normalizePlannerData(JSON.parse(lsRaw)), backend: 'browser' };
    }
  } catch {
    // ignore parse errors
  }

  return { data: createEmptyPlannerData(), backend: 'browser' };
}

export async function savePlannerData(data: PlannerData): Promise<{
  backend: StorageBackend;
  savedAt: string;
  authRequired?: boolean;
}> {
  const stamped: PlannerData = { ...data, updatedAt: new Date().toISOString() };
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(stamped));
  } catch {
    // ignore
  }

  try {
    const res = await fetch('/api/data', {
      method: 'POST',
      headers: buildApiHeaders(true),
      body: JSON.stringify(stamped),
    });
    if (res.ok) {
      const json = (await res.json().catch(() => ({}))) as {
        savedAt?: string;
        storage?: string;
      };
      const resolvedBackend: StorageBackend =
        json.storage === 'mongodb' ? 'mongodb' : 'disk';
      refreshAndroidWidgets();
      return { backend: resolvedBackend, savedAt: json.savedAt || stamped.updatedAt };
    }
    if (res.status === 401) {
      return { backend: 'browser', savedAt: stamped.updatedAt, authRequired: true };
    }
  } catch {
    // fallback
  }

  return { backend: 'browser', savedAt: stamped.updatedAt };
}

export function exportPlannerJson(data: PlannerData): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `planner-2027-backup-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
