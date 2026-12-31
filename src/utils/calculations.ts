import {
  AudioBook,
  Book,
  DEFAULT_TARGET_WEIGHT_KG,
  HIFZ_TOTAL_PAGES,
  HifzPara,
  MONTH_SHORT,
  OutingEntry,
  PLANNER_YEAR,
  PRAYER_KEYS,
  ParentVisitEntry,
  PrayerDayLog,
  PrayerKey,
  PrayerStatus,
  PlannerData,
  SkillEntry,
  TARGET_AUDIO_BOOKS,
  TARGET_BOOKS,
  TARGET_SKILLS,
  WeightGoal,
} from '../types';
import { getDaysInMonth, getMonthDates, parseDateISO } from './dates';

export function isPrayerCompleted(status?: PrayerStatus): boolean {
  return status === 'prayed' || status === 'jamaah' || status === 'qaza';
}

export function isPrayerOnTime(status?: PrayerStatus): boolean {
  return status === 'prayed' || status === 'jamaah';
}

export function getBookPagesRead(book: Book): number {
  const total = book.logs.reduce((acc, log) => acc + log.pagesAdded, 0);
  return Math.max(0, Math.min(book.totalPages, total));
}

export function getBookPercent(book: Book): number {
  if (book.totalPages <= 0) return 0;
  return Math.round((getBookPagesRead(book) / book.totalPages) * 100);
}

export function getBooksSummary(books: Book[]) {
  const totalBooksAdded = books.length;
  const completedBooks = books.filter((b) => b.totalPages > 0 && getBookPagesRead(b) >= b.totalPages).length;
  const inProgressBooks = books.filter((b) => {
    const read = getBookPagesRead(b);
    return read > 0 && read < b.totalPages;
  }).length;
  const totalPagesPlanned = books.reduce((s, b) => s + b.totalPages, 0);
  const totalPagesRead = books.reduce((s, b) => s + getBookPagesRead(b), 0);

  // Overall annual goal progress combines completion across all 12 monthly slots
  const slotPercentSum = Array.from({ length: TARGET_BOOKS }, (_, i) => {
    const book = books.find((b) => b.month === i + 1);
    return book ? getBookPercent(book) : 0;
  }).reduce((a, b) => a + b, 0);
  const annualPercent = Math.round(slotPercentSum / TARGET_BOOKS);

  const monthlyPages = Array.from({ length: 12 }, (_, i) => {
    const month = i + 1;
    let pages = 0;
    for (const book of books) {
      for (const log of book.logs) {
        if (parseDateISO(log.date).month === month) {
          pages += log.pagesAdded;
        }
      }
    }
    return { month, label: MONTH_SHORT[i], pages: Math.max(0, pages) };
  });

  return {
    totalBooksAdded,
    completedBooks,
    inProgressBooks,
    totalPagesPlanned,
    totalPagesRead,
    annualPercent,
    monthlyPages,
  };
}

export function getDayPrayerCount(day?: PrayerDayLog): number {
  if (!day) return 0;
  return PRAYER_KEYS.reduce((count, k) => count + (isPrayerCompleted(day[k]) ? 1 : 0), 0);
}

export function getDayPrayerStatusCounts(day?: PrayerDayLog) {
  let prayed = 0;
  let jamaah = 0;
  let qaza = 0;
  let missed = 0;
  if (day) {
    for (const k of PRAYER_KEYS) {
      const s = day[k];
      if (s === 'prayed') prayed++;
      else if (s === 'jamaah') jamaah++;
      else if (s === 'qaza') qaza++;
      else if (s === 'missed') missed++;
    }
  }
  return { prayed, jamaah, qaza, missed, completed: prayed + jamaah + qaza };
}

export function getPrayerSummary(
  prayers: Record<string, PrayerDayLog>,
  selectedMonth: number | 'all' = 'all'
) {
  const daysLoggedList: string[] = [];
  let totalCompleted = 0;
  let totalJamaah = 0;
  let totalPrayedOnly = 0;
  let totalQaza = 0;
  let totalMissed = 0;
  let perfectDays = 0;

  const perPrayer: Record<PrayerKey, { completed: number; jamaah: number; qaza: number; missed: number; totalLogged: number }> = {
    fajr: { completed: 0, jamaah: 0, qaza: 0, missed: 0, totalLogged: 0 },
    dhuhr: { completed: 0, jamaah: 0, qaza: 0, missed: 0, totalLogged: 0 },
    asr: { completed: 0, jamaah: 0, qaza: 0, missed: 0, totalLogged: 0 },
    maghrib: { completed: 0, jamaah: 0, qaza: 0, missed: 0, totalLogged: 0 },
    isha: { completed: 0, jamaah: 0, qaza: 0, missed: 0, totalLogged: 0 },
  };

  const monthFilter = (dateStr: string) =>
    selectedMonth === 'all' || parseDateISO(dateStr).month === selectedMonth;

  for (const [dateStr, log] of Object.entries(prayers)) {
    if (!dateStr.startsWith(`${PLANNER_YEAR}-`) || !monthFilter(dateStr)) continue;
    const anyMarked = PRAYER_KEYS.some((k) => log[k] && log[k] !== 'none');
    if (!anyMarked) continue;

    daysLoggedList.push(dateStr);
    const counts = getDayPrayerStatusCounts(log);
    totalCompleted += counts.completed;
    totalJamaah += counts.jamaah;
    totalPrayedOnly += counts.prayed;
    totalQaza += counts.qaza;
    totalMissed += counts.missed;
    if (counts.completed === 5) perfectDays++;

    for (const k of PRAYER_KEYS) {
      const s = log[k];
      if (!s || s === 'none') continue;
      perPrayer[k].totalLogged++;
      if (isPrayerCompleted(s)) perPrayer[k].completed++;
      if (s === 'jamaah') perPrayer[k].jamaah++;
      if (s === 'qaza') perPrayer[k].qaza++;
      if (s === 'missed') perPrayer[k].missed++;
    }
  }

  const daysLogged = daysLoggedList.length;
  const maxPossibleLogged = daysLogged * 5;
  const consistencyPercent = maxPossibleLogged > 0 ? Math.round((totalCompleted / maxPossibleLogged) * 100) : 0;

  const yearTotalSlots = 365 * 5;
  const periodDays = selectedMonth === 'all' ? 365 : getDaysInMonth(PLANNER_YEAR, selectedMonth);
  const periodPercent = Math.round((totalCompleted / (periodDays * 5)) * 100);

  const monthlySeries = Array.from({ length: 12 }, (_, i) => {
    const m = i + 1;
    const dates = getMonthDates(PLANNER_YEAR, m);
    let completed = 0;
    let jamaah = 0;
    let qaza = 0;
    let missed = 0;
    let loggedDays = 0;
    for (const d of dates) {
      const dayLog = prayers[d];
      if (!dayLog) continue;
      const any = PRAYER_KEYS.some((k) => dayLog[k] && dayLog[k] !== 'none');
      if (!any) continue;
      loggedDays++;
      const c = getDayPrayerStatusCounts(dayLog);
      completed += c.completed;
      jamaah += c.jamaah;
      qaza += c.qaza;
      missed += c.missed;
    }
    const maxForLogged = loggedDays * 5;
    return {
      month: m,
      label: MONTH_SHORT[i],
      completed,
      jamaah,
      prayedSolo: completed - jamaah - qaza,
      qaza,
      missed,
      loggedDays,
      possible: dates.length * 5,
      percent: maxForLogged > 0 ? Math.round((completed / maxForLogged) * 100) : 0,
    };
  });

  // Daily series for selected month (used for granular prayer graph!)
  const dailyMonth = selectedMonth === 'all' ? 1 : selectedMonth;
  const dailySeries = getMonthDates(PLANNER_YEAR, dailyMonth).map((dateStr, idx) => {
    const c = getDayPrayerStatusCounts(prayers[dateStr]);
    return {
      day: idx + 1,
      date: dateStr,
      completed: c.completed,
      jamaah: c.jamaah,
      prayedSolo: c.prayed,
      qaza: c.qaza,
      missed: c.missed,
    };
  });

  // Longest perfect 5/5 streak in 2027
  let bestStreak = 0;
  let currentRun = 0;
  for (let m = 1; m <= 12; m++) {
    for (const d of getMonthDates(PLANNER_YEAR, m)) {
      if (getDayPrayerCount(prayers[d]) === 5) {
        currentRun++;
        if (currentRun > bestStreak) bestStreak = currentRun;
      } else {
        currentRun = 0;
      }
    }
  }

  return {
    daysLogged,
    totalCompleted,
    totalJamaah,
    totalPrayedOnly,
    totalQaza,
    totalMissed,
    perfectDays,
    consistencyPercent,
    periodPercent,
    yearCoveragePercent: Math.round((totalCompleted / yearTotalSlots) * 100),
    perPrayer,
    monthlySeries,
    dailySeries,
    bestStreak,
  };
}

export function getHifzSummary(hifz: HifzPara[]) {
  let memorizedPages = 0;
  let inProgressPages = 0;
  let completedParas = 0;
  let startedParas = 0;

  for (const para of hifz) {
    const mem = para.pages.filter((p) => p === 'memorized').length;
    const prog = para.pages.filter((p) => p === 'in_progress').length;
    memorizedPages += mem;
    inProgressPages += prog;
    if (mem === para.pages.length && para.pages.length > 0) completedParas++;
    if (mem > 0 || prog > 0) startedParas++;
  }

  const percent = Math.round((memorizedPages / HIFZ_TOTAL_PAGES) * 100);

  return {
    memorizedPages,
    inProgressPages,
    remainingPages: Math.max(0, HIFZ_TOTAL_PAGES - memorizedPages - inProgressPages),
    totalPages: HIFZ_TOTAL_PAGES,
    completedParas,
    startedParas,
    targetParas: hifz.length,
    percent,
  };
}

export function getAudioBookCounts(book: AudioBook) {
  const total = Math.max(0, book.chapters.length);
  const uploaded = book.chapters.filter((c) => c === 'uploaded').length;
  const recordedOnly = book.chapters.filter((c) => c === 'recorded').length;
  const recordedTotal = uploaded + recordedOnly;
  const pending = Math.max(0, total - recordedTotal);
  const uploadPercent = total > 0 ? Math.round((uploaded / total) * 100) : 0;
  const recordedPercent = total > 0 ? Math.round((recordedTotal / total) * 100) : 0;
  return { total, uploaded, recordedOnly, recordedTotal, pending, uploadPercent, recordedPercent };
}

export function getAudioSummary(audioBooks: AudioBook[]) {
  let booksAdded = 0;
  let booksCompleted = 0;
  let totalChapters = 0;
  let totalUploaded = 0;
  let totalRecordedOnly = 0;
  let slotPercentSum = 0;

  for (const b of audioBooks) {
    if (b.title.trim().length > 0) {
      booksAdded++;
      const c = getAudioBookCounts(b);
      totalChapters += c.total;
      totalUploaded += c.uploaded;
      totalRecordedOnly += c.recordedOnly;
      slotPercentSum += c.uploadPercent;
      if (c.total > 0 && c.uploaded === c.total) booksCompleted++;
    }
  }

  const annualPercent = Math.round(slotPercentSum / TARGET_AUDIO_BOOKS);

  return {
    booksAdded,
    booksCompleted,
    totalChapters,
    totalUploaded,
    totalRecordedOnly,
    totalRecorded: totalUploaded + totalRecordedOnly,
    annualPercent,
  };
}

export function getUniqueDates(items: { date: string }[]): Set<string> {
  return new Set(items.map((i) => i.date));
}

export function getMonthlyCountsFromDates(dates: { date: string }[]): number[] {
  const counts = Array(12).fill(0);
  const seenPerMonth = Array.from({ length: 12 }, () => new Set<string>());
  for (const item of dates) {
    const { year, month } = parseDateISO(item.date);
    if (year !== PLANNER_YEAR || month < 1 || month > 12) continue;
    seenPerMonth[month - 1].add(item.date);
  }
  for (let i = 0; i < 12; i++) counts[i] = seenPerMonth[i].size;
  return counts;
}

export function getBestStreakFromDates(items: { date: string }[]): number {
  const set = getUniqueDates(items);
  let best = 0;
  let run = 0;
  for (let m = 1; m <= 12; m++) {
    for (const d of getMonthDates(PLANNER_YEAR, m)) {
      if (set.has(d)) {
        run++;
        if (run > best) best = run;
      } else {
        run = 0;
      }
    }
  }
  return best;
}

export function getVisitDays(startDate: string, endDate: string): number {
  const s = new Date(`${startDate}T00:00:00`);
  const e = new Date(`${endDate}T00:00:00`);
  if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime())) return 0;
  const diff = Math.round((e.getTime() - s.getTime()) / (1000 * 60 * 60 * 24));
  return Math.max(1, diff + 1);
}

export function getWeightSummary(weight: WeightGoal) {
  const targetKg = weight.targetKg || DEFAULT_TARGET_WEIGHT_KG;
  const sorted = [...weight.logs].sort((a, b) => a.date.localeCompare(b.date));
  const firstKg = sorted.length > 0 ? sorted[0].weightKg : null;
  const startKg = weight.startKg !== null && weight.startKg > 0 ? weight.startKg : firstKg;
  const currentKg = sorted.length > 0 ? sorted[sorted.length - 1].weightKg : startKg;

  let progressPercent = 0;
  let changeKg = 0;
  let remainingKg = 0;
  let mode: 'lose' | 'gain' | 'maintain' = 'lose';

  if (startKg !== null && currentKg !== null) {
    changeKg = Number((currentKg - startKg).toFixed(1));
    const totalNeeded = targetKg - startKg;
    if (Math.abs(totalNeeded) < 0.05) {
      mode = 'maintain';
      progressPercent = Math.abs(currentKg - targetKg) <= 0.5 ? 100 : 0;
      remainingKg = Number(Math.abs(targetKg - currentKg).toFixed(1));
    } else if (totalNeeded < 0) {
      mode = 'lose';
      const lostSoFar = startKg - currentKg;
      progressPercent = Math.max(0, Math.min(100, Math.round((lostSoFar / Math.abs(totalNeeded)) * 100)));
      remainingKg = Number(Math.max(0, currentKg - targetKg).toFixed(1));
    } else {
      mode = 'gain';
      const gainedSoFar = currentKg - startKg;
      progressPercent = Math.max(0, Math.min(100, Math.round((gainedSoFar / totalNeeded) * 100)));
      remainingKg = Number(Math.max(0, targetKg - currentKg).toFixed(1));
    }
  }

  const lowestKg = sorted.length > 0 ? Math.min(...sorted.map((l) => l.weightKg)) : null;
  const highestKg = sorted.length > 0 ? Math.max(...sorted.map((l) => l.weightKg)) : null;

  const chartSeries = sorted.map((l) => ({
    date: l.date,
    label: `${l.date.slice(8)} ${MONTH_SHORT[parseDateISO(l.date).month - 1]}`,
    weightKg: l.weightKg,
    targetKg,
  }));

  return {
    startKg,
    currentKg,
    targetKg,
    changeKg,
    remainingKg,
    lowestKg,
    highestKg,
    mode,
    progressPercent,
    entriesCount: sorted.length,
    chartSeries,
    sortedLogs: sorted,
  };
}

export function getFamilySummary(outings: OutingEntry[], parentVisits: ParentVisitEntry[]) {
  const typeCountsMap: Record<string, number> = {};
  const outingsMonthly = Array(12).fill(0);
  const outingDates = new Set<string>();

  for (const o of outings) {
    typeCountsMap[o.type] = (typeCountsMap[o.type] || 0) + 1;
    const { year, month } = parseDateISO(o.date);
    if (year === PLANNER_YEAR && month >= 1 && month <= 12) {
      outingsMonthly[month - 1]++;
      outingDates.add(o.date);
    }
  }

  const typeBreakdown = Object.entries(typeCountsMap)
    .map(([type, count]) => ({ type, count }))
    .sort((a, b) => b.count - a.count);

  const visitDaysTotal = parentVisits.reduce((sum, v) => sum + getVisitDays(v.startDate, v.endDate), 0);
  const visitMonthlyDays = Array(12).fill(0);
  const visitDates = new Set<string>();

  for (const v of parentVisits) {
    const start = new Date(`${v.startDate}T00:00:00`);
    const end = new Date(`${v.endDate}T00:00:00`);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) continue;
    const cursor = new Date(start);
    let safety = 0;
    while (cursor <= end && safety < 400) {
      safety++;
      if (cursor.getFullYear() === PLANNER_YEAR) {
        const m = cursor.getMonth();
        visitMonthlyDays[m]++;
        visitDates.add(
          `${PLANNER_YEAR}-${String(m + 1).padStart(2, '0')}-${String(cursor.getDate()).padStart(2, '0')}`
        );
      }
      cursor.setDate(cursor.getDate() + 1);
    }
  }

  const monthlyChart = MONTH_SHORT.map((label, idx) => ({
    month: idx + 1,
    label,
    outings: outingsMonthly[idx],
    parentVisitDays: visitMonthlyDays[idx],
  }));

  return {
    totalOutings: outings.length,
    typeBreakdown,
    outingDates,
    totalVisits: parentVisits.length,
    visitDaysTotal,
    avgVisitDays: parentVisits.length > 0 ? Number((visitDaysTotal / parentVisits.length).toFixed(1)) : 0,
    visitDates,
    monthlyChart,
  };
}

export function getSkillsSummary(skills: SkillEntry[]) {
  const named = skills.filter((s) => s.name.trim().length > 0);
  const learnedCount = named.filter((s) => s.status === 'learned').length;
  const learningCount = named.filter((s) => s.status === 'learning').length;
  const plannedCount = named.filter((s) => s.status === 'planned').length;

  // Learned = 100%, Learning = 40% credit for smooth progress indication
  const scoreSum = skills.reduce((sum, s) => {
    if (!s.name.trim()) return sum;
    if (s.status === 'learned') return sum + 100;
    if (s.status === 'learning') return sum + 40;
    return sum;
  }, 0);

  const annualPercent = Math.round(scoreSum / TARGET_SKILLS);
  const completionPercent = Math.round((learnedCount / TARGET_SKILLS) * 100);

  const monthly = MONTH_SHORT.map((label, idx) => {
    const m = idx + 1;
    const slots = skills.filter((s) => s.month === m).sort((a, b) => a.slot - b.slot);
    return { month: m, label, slots };
  });

  return {
    totalNamed: named.length,
    learnedCount,
    learningCount,
    plannedCount,
    targetTotal: TARGET_SKILLS,
    annualPercent,
    completionPercent,
    monthly,
  };
}

export function getOverallDashboardMetrics(data: PlannerData) {
  const books = getBooksSummary(data.books);
  const prayers = getPrayerSummary(data.prayers, 'all');
  const hifz = getHifzSummary(data.hifz);
  const audio = getAudioSummary(data.audioBooks);
  const weight = getWeightSummary(data.weight);
  const family = getFamilySummary(data.outings, data.parentVisits);
  const skills = getSkillsSummary(data.skills);

  const tahajjudDates = getUniqueDates(data.tahajjud);
  const walkDates = getUniqueDates(data.walks);
  const darsDates = getUniqueDates(data.dars);

  const tahajjudMonthly = getMonthlyCountsFromDates(data.tahajjud);
  const walkMonthly = getMonthlyCountsFromDates(data.walks);
  const darsMonthly = getMonthlyCountsFromDates(data.dars);

  const habitsMonthlyChart = MONTH_SHORT.map((label, idx) => ({
    month: idx + 1,
    label,
    tahajjud: tahajjudMonthly[idx],
    walk: walkMonthly[idx],
    dars: darsMonthly[idx],
  }));

  // Weighted core 2027 annual progress across the 6 quantitative goals
  // (Books 12/yr, Prayers consistency, Hifz 10 Paras, Audio 6 Books, Weight 75kg, Skills 24/yr)
  const prayerScore = prayers.daysLogged > 0 ? prayers.consistencyPercent : 0;
  const weightScore = weight.entriesCount > 0 ? weight.progressPercent : 0;
  const overallPercent = Math.round(
    (books.annualPercent + hifz.percent + audio.annualPercent + prayerScore + weightScore + skills.annualPercent) / 6
  );

  return {
    overallPercent,
    books,
    prayers,
    hifz,
    audio,
    weight,
    family,
    skills,
    tahajjud: {
      totalNights: tahajjudDates.size,
      totalEntries: data.tahajjud.length,
      monthly: tahajjudMonthly,
      bestStreak: getBestStreakFromDates(data.tahajjud),
      dates: tahajjudDates,
    },
    walk: {
      totalDays: walkDates.size,
      totalEntries: data.walks.length,
      totalMins: data.walks.reduce((s, w) => s + (w.durationMins || 0), 0),
      totalKm: Number(data.walks.reduce((s, w) => s + (w.distanceKm || 0), 0).toFixed(1)),
      monthly: walkMonthly,
      bestStreak: getBestStreakFromDates(data.walks),
      dates: walkDates,
    },
    dars: {
      totalSessions: darsDates.size,
      totalEntries: data.dars.length,
      monthly: darsMonthly,
      bestStreak: getBestStreakFromDates(data.dars),
      dates: darsDates,
    },
    habitsMonthlyChart,
  };
}
