export const PLANNER_YEAR = 2027;
export const HIFZ_TARGET_PARAS = 10;
export const PAGES_PER_PARA = 18;
export const HIFZ_TOTAL_PAGES = HIFZ_TARGET_PARAS * PAGES_PER_PARA; // 180
export const TARGET_BOOKS = 12;
export const TARGET_AUDIO_BOOKS = 6;
export const DEFAULT_TARGET_WEIGHT_KG = 75;
export const SKILLS_PER_MONTH = 2;
export const TARGET_SKILLS = 12 * SKILLS_PER_MONTH; // 24

export const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

export const MONTH_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

export type NavSection =
  | 'dashboard'
  | 'books'
  | 'prayers'
  | 'hifz'
  | 'habits'
  | 'audio'
  | 'weight'
  | 'family'
  | 'skills'
  | 'settings';

export type HabitTab = 'tahajjud' | 'walk' | 'dars';
export type FamilyTab = 'outings' | 'parents';

export interface BookLog {
  id: string;
  date: string; // YYYY-MM-DD
  pagesAdded: number; // positive (or negative adjustment if needed)
  note?: string;
}

export interface Book {
  id: string;
  month: number; // 1..12
  title: string;
  author: string;
  totalPages: number;
  color: string;
  logs: BookLog[];
}

export type PrayerKey = 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';

export const PRAYER_KEYS: PrayerKey[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

export const PRAYER_LABELS: Record<PrayerKey, { name: string; arabic: string; short: string }> = {
  fajr: { name: 'Fajr', arabic: 'فجر', short: 'F' },
  dhuhr: { name: 'Dhuhr', arabic: 'ظہر', short: 'D' },
  asr: { name: 'Asr', arabic: 'عصر', short: 'A' },
  maghrib: { name: 'Maghrib', arabic: 'مغرب', short: 'M' },
  isha: { name: 'Isha', arabic: 'عشاء', short: 'I' },
};

export type PrayerStatus = 'none' | 'prayed' | 'jamaah' | 'qaza' | 'missed';

export type PrayerDayLog = Partial<Record<PrayerKey, PrayerStatus>>;

export type HifzPageStatus = 'pending' | 'in_progress' | 'memorized';

export interface HifzPara {
  id: string;
  slot: number; // 1..10
  paraNumber: number; // 1..30
  title: string;
  pages: HifzPageStatus[]; // always length 18
  notes: string;
  updatedAt?: string;
}

export interface TahajjudEntry {
  id: string;
  date: string; // YYYY-MM-DD
  rakats?: number;
  note?: string;
}

export interface WalkEntry {
  id: string;
  date: string; // YYYY-MM-DD
  durationMins?: number;
  distanceKm?: number;
  note?: string;
}

export interface DarsEntry {
  id: string;
  date: string; // YYYY-MM-DD
  topic?: string;
  speaker?: string;
  location?: string;
  note?: string;
}

export type AudioChapterStatus = 'pending' | 'recorded' | 'uploaded';

export interface AudioBook {
  id: string;
  slot: number; // 1..6
  title: string;
  author: string;
  totalChapters: number;
  chapters: AudioChapterStatus[];
  youtubeUrl?: string;
  color: string;
  note?: string;
  updatedAt?: string;
}

export interface WeightLog {
  id: string;
  date: string; // YYYY-MM-DD
  weightKg: number;
  note?: string;
}

export interface WeightGoal {
  startKg: number | null;
  targetKg: number;
  logs: WeightLog[];
}

export const OUTING_TYPES = [
  'Dinner',
  'Shopping',
  'Coffee / Tea',
  'Movie',
  'Long Drive',
  'Park / Picnic',
  'Event / Celebration',
  'Family Visit',
  'Weekend Trip',
  'Other',
] as const;

export type OutingType = (typeof OUTING_TYPES)[number];

export interface OutingEntry {
  id: string;
  date: string; // YYYY-MM-DD
  type: OutingType;
  place?: string;
  note?: string;
}

export interface ParentVisitEntry {
  id: string;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  note?: string;
}

export const SKILL_CATEGORIES = [
  'Tech / Digital',
  'Career / Business',
  'Communication',
  'Deen / Knowledge',
  'Creative / Media',
  'Health / Fitness',
  'Finance',
  'Life / Personal',
  'Other',
] as const;

export type SkillCategory = (typeof SKILL_CATEGORIES)[number];
export type SkillStatus = 'planned' | 'learning' | 'learned';

export interface SkillEntry {
  id: string;
  month: number; // 1..12
  slot: number; // 1 | 2
  name: string;
  category: SkillCategory;
  status: SkillStatus;
  takeaway: string;
  resourceUrl?: string;
  updatedAt?: string;
}

export type ReminderFieldKey = 'prayers' | 'hifz' | 'books' | 'habits' | 'weight';

export interface ReminderSettings {
  enabled: boolean;
  time: string; // HH:MM (24-hour format)
  smartByTime: boolean;
  browserNotifications: boolean;
  fields: ReminderFieldKey[];
}

export type DashboardWidgetKey =
  | 'overall'
  | 'prayers'
  | 'hifz'
  | 'books'
  | 'habits'
  | 'audio'
  | 'weight'
  | 'family'
  | 'skills';

export interface PlannerData {
  version: 1;
  year: number;
  ownerName: string;
  books: Book[];
  prayers: Record<string, PrayerDayLog>;
  hifz: HifzPara[];
  tahajjud: TahajjudEntry[];
  walks: WalkEntry[];
  dars: DarsEntry[];
  audioBooks: AudioBook[];
  weight: WeightGoal;
  outings: OutingEntry[];
  parentVisits: ParentVisitEntry[];
  skills: SkillEntry[];
  reminder?: ReminderSettings;
  pinnedWidgets?: DashboardWidgetKey[];
  updatedAt: string;
}

export const BOOK_COLORS = [
  '#0F6E56',
  '#2B5B84',
  '#B07D24',
  '#BA5333',
  '#564585',
  '#197575',
  '#3D6B4F',
  '#7D4E57',
  '#3B5998',
  '#9A6324',
  '#2C6E7F',
  '#6E4C75',
];

export const JUZ_NAMES: Record<number, string> = {
  1: 'Alif-Lam-Meem',
  2: 'Sayaqool',
  3: 'Tilkal Rusul',
  4: 'Lan Tanaloo',
  5: 'Wal Mohsanat',
  6: 'La Yuhibbullah',
  7: 'Wa Iza Samiu',
  8: 'Wa Lau Annana',
  9: 'Qalal Malao',
  10: 'Wa A’lamoo',
  11: 'Yatazeroon',
  12: 'Wa Ma Min Dabbah',
  13: 'Wa Ma Ubarrio',
  14: 'Rubama',
  15: 'Subhanallazi',
  16: 'Qal Alam',
  17: 'Iqtaraba',
  18: 'Qad Aflaha',
  19: 'Wa Qalallazina',
  20: 'Amman Khalaqa',
  21: 'Utlu Ma Oohiya',
  22: 'Wa Man Yaqnut',
  23: 'Wa Mali',
  24: 'Faman Azlam',
  25: 'Elahe Yuruddu',
  26: 'Ha-Meem',
  27: 'Qala Fama Khatbukum',
  28: 'Qad Sami Allah',
  29: 'Tabarakallazi',
  30: 'Amma Yatasa’aloon',
};
