import {
  AudioBook,
  BOOK_COLORS,
  DEFAULT_TARGET_WEIGHT_KG,
  DashboardWidgetKey,
  HIFZ_TARGET_PARAS,
  HifzPara,
  JUZ_NAMES,
  PAGES_PER_PARA,
  PLANNER_YEAR,
  PRAYER_KEYS,
  PlannerData,
  PrayerDayLog,
  ReminderSettings,
  SKILLS_PER_MONTH,
  SkillEntry,
  TARGET_AUDIO_BOOKS,
} from '../types';

export function createDefaultReminderSettings(): ReminderSettings {
  return {
    enabled: false,
    time: '20:00',
    smartByTime: true,
    browserNotifications: false,
    fields: ['prayers', 'hifz', 'books', 'habits', 'weight'],
  };
}

export function createDefaultPinnedWidgets(): DashboardWidgetKey[] {
  return ['overall', 'prayers', 'hifz', 'books'];
}
import { formatDateISO, getDaysInMonth } from '../utils/dates';

export function createEmptyHifz(): HifzPara[] {
  return Array.from({ length: HIFZ_TARGET_PARAS }, (_, i) => {
    const paraNumber = i + 1;
    return {
      id: `hifz_slot_${i + 1}`,
      slot: i + 1,
      paraNumber,
      title: JUZ_NAMES[paraNumber] || `Para ${paraNumber}`,
      pages: Array(PAGES_PER_PARA).fill('pending'),
      notes: '',
    };
  });
}

export function createEmptyAudioBooks(): AudioBook[] {
  return Array.from({ length: TARGET_AUDIO_BOOKS }, (_, i) => ({
    id: `audio_slot_${i + 1}`,
    slot: i + 1,
    title: '',
    author: '',
    totalChapters: 0,
    chapters: [],
    youtubeUrl: '',
    color: BOOK_COLORS[(i + 3) % BOOK_COLORS.length],
    note: '',
  }));
}

export function createEmptySkills(): SkillEntry[] {
  const list: SkillEntry[] = [];
  for (let m = 1; m <= 12; m++) {
    for (let s = 1; s <= SKILLS_PER_MONTH; s++) {
      list.push({
        id: `skill_m${m}_s${s}`,
        month: m,
        slot: s,
        name: '',
        category: 'Tech / Digital',
        status: 'planned',
        takeaway: '',
        resourceUrl: '',
      });
    }
  }
  return list;
}

export function createEmptyPlannerData(): PlannerData {
  return {
    version: 1,
    year: PLANNER_YEAR,
    ownerName: 'My 2027 Planner',
    books: [],
    prayers: {},
    hifz: createEmptyHifz(),
    tahajjud: [],
    walks: [],
    dars: [],
    audioBooks: createEmptyAudioBooks(),
    weight: {
      startKg: null,
      targetKg: DEFAULT_TARGET_WEIGHT_KG,
      logs: [],
    },
    outings: [],
    parentVisits: [],
    skills: createEmptySkills(),
    reminder: createDefaultReminderSettings(),
    pinnedWidgets: createDefaultPinnedWidgets(),
    updatedAt: new Date().toISOString(),
  };
}

/** Deterministic rich sample preview dataset covering Jan–Apr 2027 for showcasing infographics */
export function createDemoPlannerData(): PlannerData {
  const prayers: Record<string, PrayerDayLog> = {};
  const tahajjud = [];
  const walks = [];
  const dars = [];

  for (let m = 1; m <= 4; m++) {
    const maxDay = m === 4 ? 18 : getDaysInMonth(PLANNER_YEAR, m);
    for (let d = 1; d <= maxDay; d++) {
      const date = formatDateISO(PLANNER_YEAR, m, d);
      const seed = m * 100 + d;
      const dayLog: PrayerDayLog = {};
      PRAYER_KEYS.forEach((key, idx) => {
        const r = (seed * 37 + idx * 19) % 23;
        if (key === 'fajr' && r < 2) dayLog[key] = 'qaza';
        else if (r === 0) dayLog[key] = 'missed';
        else if (r < 4) dayLog[key] = 'qaza';
        else if (r % 3 === 0) dayLog[key] = 'jamaah';
        else dayLog[key] = 'prayed';
      });
      prayers[date] = dayLog;

      if ((seed + d) % 3 === 0 || (m === 3 && d >= 10 && d <= 18)) {
        tahajjud.push({
          id: `demo_th_${date}`,
          date,
          rakats: seed % 2 === 0 ? 8 : 4,
          note: m === 3 ? 'Consistent pre-Fajr routine' : 'Quiet morning prayer',
        });
      }

      if ((seed * 3 + m) % 5 !== 0) {
        walks.push({
          id: `demo_wk_${date}`,
          date,
          durationMins: 30 + (seed % 25),
          distanceKm: Number((2.5 + (seed % 20) * 0.15).toFixed(1)),
          note: d % 2 === 0 ? 'Morning park walk' : 'Evening brisk walk',
        });
      }

      const dow = new Date(PLANNER_YEAR, m - 1, d).getDay();
      if (dow === 5 || (dow === 0 && d % 2 === 0)) {
        dars.push({
          id: `demo_dr_${date}`,
          date,
          topic: ['Surah Al-Baqarah Tafsir', 'Surah Yusuf Lessons', 'Prophetic Character', 'Surah Al-Kahf Reflections'][
            (m + d) % 4
          ],
          speaker: 'Local Masjid Scholar',
          location: 'Central Masjid',
        });
      }
    }
  }

  const hifz: HifzPara[] = Array.from({ length: HIFZ_TARGET_PARAS }, (_, i) => {
    const slot = i + 1;
    const paraNumber = i < 3 ? 30 - i : i - 2; // Demo: Juz 30, 29, 28 then 1..7
    const pages = Array.from({ length: PAGES_PER_PARA }, (__, pIdx) => {
      if (i < 3) return 'memorized' as const;
      if (i === 3) return pIdx < 11 ? ('memorized' as const) : pIdx < 14 ? ('in_progress' as const) : ('pending' as const);
      return 'pending' as const;
    });
    return {
      id: `demo_hifz_${slot}`,
      slot,
      paraNumber,
      title: JUZ_NAMES[paraNumber] || `Para ${paraNumber}`,
      pages,
      notes: i < 3 ? 'Completed & under weekly revision' : i === 3 ? 'Active sabaq in progress' : '',
      updatedAt: '2027-04-18',
    };
  });

  const audioBooks: AudioBook[] = [
    {
      id: 'demo_aud_1',
      slot: 1,
      title: 'The Sealed Nectar (Summary)',
      author: 'Safiur Rahman Mubarakpuri',
      totalChapters: 12,
      chapters: Array(12).fill('uploaded'),
      youtubeUrl: 'https://youtube.com',
      color: '#BA5333',
      note: 'Full playlist live on YouTube',
      updatedAt: '2027-02-14',
    },
    {
      id: 'demo_aud_2',
      slot: 2,
      title: 'Atomic Habits',
      author: 'James Clear',
      totalChapters: 10,
      chapters: [...Array(7).fill('uploaded'), ...Array(2).fill('recorded'), 'pending'],
      youtubeUrl: 'https://youtube.com',
      color: '#2B5B84',
      note: 'Ch 8–9 editing complete, ready to upload',
      updatedAt: '2027-04-15',
    },
    {
      id: 'demo_aud_3',
      slot: 3,
      title: 'In the Footsteps of the Prophet',
      author: 'Tariq Ramadan',
      totalChapters: 8,
      chapters: [...Array(2).fill('uploaded'), ...Array(3).fill('recorded'), ...Array(3).fill('pending')],
      youtubeUrl: '',
      color: '#0F6E56',
      note: 'Recording voiceover weekly',
      updatedAt: '2027-04-10',
    },
    {
      id: 'demo_aud_4',
      slot: 4,
      title: 'Deep Work',
      author: 'Cal Newport',
      totalChapters: 6,
      chapters: Array(6).fill('pending'),
      youtubeUrl: '',
      color: '#B07D24',
      note: 'Script preparation planned for June',
    },
    {
      id: 'demo_aud_5',
      slot: 5,
      title: 'Secrets of Divine Love',
      author: 'A. Helwa',
      totalChapters: 9,
      chapters: Array(9).fill('pending'),
      youtubeUrl: '',
      color: '#564585',
      note: 'Planned for Q3',
    },
    {
      id: 'demo_aud_6',
      slot: 6,
      title: '',
      author: '',
      totalChapters: 0,
      chapters: [],
      youtubeUrl: '',
      color: '#197575',
      note: '',
    },
  ];

  return {
    version: 1,
    year: PLANNER_YEAR,
    ownerName: 'My 2027 Planner',
    books: [
      {
        id: 'demo_b1',
        month: 1,
        title: 'The Productive Muslim',
        author: 'Mohammed Faris',
        totalPages: 256,
        color: '#0F6E56',
        logs: [
          { id: 'l1', date: '2027-01-05', pagesAdded: 65, note: 'Chapters 1–2' },
          { id: 'l2', date: '2027-01-12', pagesAdded: 80, note: 'Spiritual productivity' },
          { id: 'l3', date: '2027-01-20', pagesAdded: 60 },
          { id: 'l4', date: '2027-01-27', pagesAdded: 51, note: 'Finished book!' },
        ],
      },
      {
        id: 'demo_b2',
        month: 2,
        title: 'Atomic Habits',
        author: 'James Clear',
        totalPages: 320,
        color: '#2B5B84',
        logs: [
          { id: 'l5', date: '2027-02-04', pagesAdded: 90 },
          { id: 'l6', date: '2027-02-14', pagesAdded: 110 },
          { id: 'l7', date: '2027-02-26', pagesAdded: 120, note: 'Completed!' },
        ],
      },
      {
        id: 'demo_b3',
        month: 3,
        title: 'Don’t Be Sad',
        author: 'Aaidh ibn Abdullah al-Qarni',
        totalPages: 410,
        color: '#B07D24',
        logs: [
          { id: 'l8', date: '2027-03-06', pagesAdded: 115 },
          { id: 'l9', date: '2027-03-16', pagesAdded: 125 },
          { id: 'l10', date: '2027-03-29', pagesAdded: 170, note: 'Finished March goal' },
        ],
      },
      {
        id: 'demo_b4',
        month: 4,
        title: 'Deep Work',
        author: 'Cal Newport',
        totalPages: 296,
        color: '#BA5333',
        logs: [
          { id: 'l11', date: '2027-04-04', pagesAdded: 74 },
          { id: 'l12', date: '2027-04-12', pagesAdded: 68 },
          { id: 'l13', date: '2027-04-18', pagesAdded: 50, note: 'Part 2 rules' },
        ],
      },
      {
        id: 'demo_b5',
        month: 5,
        title: 'Purification of the Heart',
        author: 'Hamza Yusuf',
        totalPages: 230,
        color: '#564585',
        logs: [],
      },
      {
        id: 'demo_b6',
        month: 6,
        title: 'The 7 Habits of Highly Effective People',
        author: 'Stephen Covey',
        totalPages: 381,
        color: '#197575',
        logs: [],
      },
    ],
    prayers,
    hifz,
    tahajjud,
    walks,
    dars,
    audioBooks,
    weight: {
      startKg: 88,
      targetKg: DEFAULT_TARGET_WEIGHT_KG,
      logs: [
        { id: 'demo_wt_1', date: '2027-01-02', weightKg: 88.0, note: 'Starting weight for 2027' },
        { id: 'demo_wt_2', date: '2027-01-18', weightKg: 86.7, note: 'Cut late-night snacks' },
        { id: 'demo_wt_3', date: '2027-02-04', weightKg: 85.4, note: 'Consistent morning walk' },
        { id: 'demo_wt_4', date: '2027-02-21', weightKg: 84.1 },
        { id: 'demo_wt_5', date: '2027-03-08', weightKg: 83.2, note: 'Feeling lighter & energetic' },
        { id: 'demo_wt_6', date: '2027-03-25', weightKg: 82.0 },
        { id: 'demo_wt_7', date: '2027-04-10', weightKg: 81.2, note: 'Halfway mark!' },
        { id: 'demo_wt_8', date: '2027-04-18', weightKg: 80.5 },
      ],
    },
    outings: [
      { id: 'demo_out_1', date: '2027-01-09', type: 'Dinner', place: 'Riverside Grill', note: 'Weekend dinner out' },
      { id: 'demo_out_2', date: '2027-01-23', type: 'Shopping', place: 'City Mall', note: 'Winter clothes shopping' },
      { id: 'demo_out_3', date: '2027-02-06', type: 'Coffee / Tea', place: 'Artisan Cafe', note: 'Evening chai & talk' },
      { id: 'demo_out_4', date: '2027-02-19', type: 'Long Drive', place: 'Hillside Viewpoint', note: 'Sunset drive' },
      { id: 'demo_out_5', date: '2027-03-05', type: 'Dinner', place: 'BBQ Tonight', note: 'Monthly celebration' },
      { id: 'demo_out_6', date: '2027-03-14', type: 'Park / Picnic', place: 'Botanical Park' },
      { id: 'demo_out_7', date: '2027-03-28', type: 'Shopping', place: 'Downtown Market', note: 'Eid shopping' },
      { id: 'demo_out_8', date: '2027-04-11', type: 'Event / Celebration', place: 'Family Dinner', note: 'Anniversary outing' },
    ],
    parentVisits: [
      { id: 'demo_pv_1', startDate: '2027-01-14', endDate: '2027-01-17', note: 'Weekend stay with family' },
      { id: 'demo_pv_2', startDate: '2027-02-25', endDate: '2027-02-28', note: 'Sister’s dawat' },
      { id: 'demo_pv_3', startDate: '2027-03-30', endDate: '2027-04-04', note: 'Eid holidays stay' },
    ],
    skills: createEmptySkills().map((s) => {
      const demoMap: Record<string, Partial<SkillEntry>> = {
        '1_1': { name: 'Touch Typing (60 WPM)', category: 'Tech / Digital', status: 'learned', takeaway: 'Practiced 15 min daily on Monkeytype.' },
        '1_2': { name: 'Audio Editing & Noise Removal', category: 'Creative / Media', status: 'learned', takeaway: 'Mastered Audacity compression & EQ for YouTube audio books.' },
        '2_1': { name: 'Personal Budgeting System', category: 'Finance', status: 'learned', takeaway: 'Monthly expense tracking & savings buckets.' },
        '2_2': { name: 'Arabic Root Word Basics', category: 'Deen / Knowledge', status: 'learned', takeaway: 'Learned 120 frequent Quranic root words.' },
        '3_1': { name: 'Thumbnail Design (Canva)', category: 'Creative / Media', status: 'learned', takeaway: 'Cleaner contrast & typography for book thumbnails.' },
        '3_2': { name: 'Active Listening Habits', category: 'Communication', status: 'learning', takeaway: 'Focusing without interrupting during family conversations.' },
        '4_1': { name: 'Basic Excel Formulas', category: 'Career / Business', status: 'learning', takeaway: 'Learning PivotTables, XLOOKUP, and clean dashboards.' },
        '4_2': { name: 'Tajweed Makharij Revision', category: 'Deen / Knowledge', status: 'planned', takeaway: '' },
      };
      const found = demoMap[`${s.month}_${s.slot}`];
      return found ? { ...s, ...found, updatedAt: '2027-04-18' } : s;
    }),
    updatedAt: new Date().toISOString(),
  };
}
