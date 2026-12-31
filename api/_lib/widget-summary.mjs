const PLANNER_YEAR = 2027;
const TARGET_BOOKS = 12;
const TARGET_AUDIO_BOOKS = 6;
const TARGET_SKILLS = 24;
const HIFZ_TARGET_PARAS = 10;
const PAGES_PER_PARA = 18;
const HIFZ_TOTAL_PAGES = HIFZ_TARGET_PARAS * PAGES_PER_PARA; // 180
const DEFAULT_TARGET_WEIGHT_KG = 75;
const PRAYER_KEYS = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

function isPrayerCompleted(status) {
  return status === 'prayed' || status === 'jamaah' || status === 'qaza';
}

function getBookPagesRead(book) {
  const logs = Array.isArray(book?.logs) ? book.logs : [];
  const total = logs.reduce((acc, log) => acc + (Number(log?.pagesAdded) || 0), 0);
  const cap = Number(book?.totalPages) || 0;
  return Math.max(0, Math.min(cap, total));
}

function getBookPercent(book) {
  const cap = Number(book?.totalPages) || 0;
  if (cap <= 0) return 0;
  return Math.round((getBookPagesRead(book) / cap) * 100);
}

export function computeWidgetSummary(rawData, now = new Date()) {
  const data = rawData && typeof rawData === 'object' ? rawData : {};

  // Books
  const books = Array.isArray(data.books) ? data.books : [];
  const booksCompleted = books.filter(
    (b) => (Number(b?.totalPages) || 0) > 0 && getBookPagesRead(b) >= Number(b.totalPages)
  ).length;
  const pagesRead = books.reduce((s, b) => s + getBookPagesRead(b), 0);
  const bookSlotSum = Array.from({ length: TARGET_BOOKS }, (_, i) => {
    const book = books.find((b) => Number(b?.month) === i + 1);
    return book ? getBookPercent(book) : 0;
  }).reduce((a, b) => a + b, 0);
  const booksPercent = Math.round(bookSlotSum / TARGET_BOOKS);

  // Prayers
  const prayers = data.prayers && typeof data.prayers === 'object' ? data.prayers : {};
  let prayerDaysLogged = 0;
  let prayersCompleted = 0;
  let jamaahCount = 0;
  for (const [dateStr, log] of Object.entries(prayers)) {
    if (!dateStr.startsWith(`${PLANNER_YEAR}-`) || !log || typeof log !== 'object') continue;
    const anyMarked = PRAYER_KEYS.some((k) => log[k] && log[k] !== 'none');
    if (!anyMarked) continue;
    prayerDaysLogged++;
    for (const k of PRAYER_KEYS) {
      if (isPrayerCompleted(log[k])) prayersCompleted++;
      if (log[k] === 'jamaah') jamaahCount++;
    }
  }
  const prayersPercent =
    prayerDaysLogged > 0 ? Math.round((prayersCompleted / (prayerDaysLogged * 5)) * 100) : 0;

  // Quran Hifz
  const hifz = Array.isArray(data.hifz) ? data.hifz : [];
  let hifzPages = 0;
  let hifzCompletedParas = 0;
  for (const para of hifz.slice(0, HIFZ_TARGET_PARAS)) {
    const pages = Array.isArray(para?.pages) ? para.pages.slice(0, PAGES_PER_PARA) : [];
    const mem = pages.filter((s) => s === 'memorized').length;
    hifzPages += mem;
    if (mem >= PAGES_PER_PARA) hifzCompletedParas++;
  }
  const hifzPercent = Math.round((hifzPages / HIFZ_TOTAL_PAGES) * 100);

  // Audio Books
  const audioBooks = Array.isArray(data.audioBooks) ? data.audioBooks : [];
  let audioSlotSum = 0;
  for (const b of audioBooks.slice(0, TARGET_AUDIO_BOOKS)) {
    if (typeof b?.title !== 'string' || !b.title.trim()) continue;
    const total = Math.max(0, Number(b.totalChapters) || 0);
    if (total <= 0) continue;
    const chapters = Array.isArray(b.chapters) ? b.chapters.slice(0, total) : [];
    const uploaded = chapters.filter((c) => c === 'uploaded').length;
    audioSlotSum += Math.round((uploaded / total) * 100);
  }
  const audioPercent = Math.round(audioSlotSum / TARGET_AUDIO_BOOKS);

  // Weight
  const weight = data.weight && typeof data.weight === 'object' ? data.weight : {};
  const targetKg =
    typeof weight.targetKg === 'number' && weight.targetKg > 0
      ? weight.targetKg
      : DEFAULT_TARGET_WEIGHT_KG;
  const logs = Array.isArray(weight.logs)
    ? [...weight.logs]
        .filter((l) => l && typeof l.weightKg === 'number' && typeof l.date === 'string')
        .sort((a, b) => a.date.localeCompare(b.date))
    : [];
  const firstKg = logs.length > 0 ? logs[0].weightKg : null;
  const startKg =
    typeof weight.startKg === 'number' && weight.startKg > 0 ? weight.startKg : firstKg;
  const currentKg = logs.length > 0 ? logs[logs.length - 1].weightKg : startKg;
  let weightPercent = 0;
  if (startKg !== null && currentKg !== null) {
    const totalNeeded = targetKg - startKg;
    if (Math.abs(totalNeeded) < 0.05) {
      weightPercent = Math.abs(currentKg - targetKg) <= 0.5 ? 100 : 0;
    } else if (totalNeeded < 0) {
      weightPercent = Math.max(
        0,
        Math.min(100, Math.round(((startKg - currentKg) / Math.abs(totalNeeded)) * 100))
      );
    } else {
      weightPercent = Math.max(
        0,
        Math.min(100, Math.round(((currentKg - startKg) / totalNeeded) * 100))
      );
    }
  }

  // Skills
  const skills = Array.isArray(data.skills) ? data.skills : [];
  const skillsScoreSum = skills.reduce((sum, s) => {
    if (!s || typeof s.name !== 'string' || !s.name.trim()) return sum;
    if (s.status === 'learned') return sum + 100;
    if (s.status === 'learning') return sum + 40;
    return sum;
  }, 0);
  const skillsPercent = Math.round(skillsScoreSum / TARGET_SKILLS);
  const skillsLearned = skills.filter(
    (s) => s && typeof s.name === 'string' && s.name.trim() && s.status === 'learned'
  ).length;

  const weightScore = logs.length > 0 ? weightPercent : 0;
  const prayerScore = prayerDaysLogged > 0 ? prayersPercent : 0;
  const overallPercent = Math.round(
    (booksPercent + hifzPercent + audioPercent + prayerScore + weightScore + skillsPercent) / 6
  );

  // Habits summary counts
  const tahajjudNights = new Set(
    (Array.isArray(data.tahajjud) ? data.tahajjud : []).map((t) => t?.date).filter(Boolean)
  ).size;
  const walkDays = new Set(
    (Array.isArray(data.walks) ? data.walks : []).map((w) => w?.date).filter(Boolean)
  ).size;
  const darsSessions = new Set(
    (Array.isArray(data.dars) ? data.dars : []).map((d) => d?.date).filter(Boolean)
  ).size;

  const todayKey =
    now.getFullYear() === PLANNER_YEAR
      ? `${PLANNER_YEAR}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
      : `${PLANNER_YEAR}-01-01`;
  const todayPrayerLog = prayers[todayKey] || {};

  return {
    year: PLANNER_YEAR,
    ownerName:
      typeof data.ownerName === 'string' && data.ownerName.trim()
        ? data.ownerName.trim()
        : 'Goal Planner 2027',
    overallPercent,
    prayersPercent,
    prayerDaysLogged,
    jamaahCount,
    todayPrayers: {
      fajr: todayPrayerLog.fajr || 'none',
      dhuhr: todayPrayerLog.dhuhr || 'none',
      asr: todayPrayerLog.asr || 'none',
      maghrib: todayPrayerLog.maghrib || 'none',
      isha: todayPrayerLog.isha || 'none',
    },
    hifzPages,
    hifzTotal: HIFZ_TOTAL_PAGES,
    hifzCompletedParas,
    hifzPercent,
    booksCompleted,
    booksTotal: TARGET_BOOKS,
    booksPercent,
    pagesRead,
    weightCurrentKg: currentKg,
    weightTargetKg: targetKg,
    weightPercent,
    skillsLearned,
    skillsTotal: TARGET_SKILLS,
    tahajjudNights,
    walkDays,
    darsSessions,
    updatedAt: typeof data.updatedAt === 'string' ? data.updatedAt : null,
  };
}
