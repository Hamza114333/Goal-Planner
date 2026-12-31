import React, { useEffect, useMemo, useState } from 'react';
import {
  AlarmClock,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Footprints,
  MoonStar,
  Plus,
  Scale,
  ScrollText,
  Users,
  X,
} from 'lucide-react';
import {
  BOOK_COLORS,
  Book,
  MONTH_NAMES,
  PAGES_PER_PARA,
  PLANNER_YEAR,
  PRAYER_KEYS,
  PRAYER_LABELS,
  PlannerData,
  PrayerDayLog,
  PrayerStatus,
  ReminderFieldKey,
  ReminderSettings,
} from '../../types';
import { getBookPagesRead } from '../../utils/calculations';
import {
  formatDateISO,
  formatDisplayDate,
  getDefaultDateIn2027,
  parseDateISO,
  uid,
} from '../../utils/dates';
import { formatTime12h, getDayPeriod, getPeriodMeta } from '../../utils/reminder';

type WizardStep = ReminderFieldKey | 'summary';

interface DailyCheckInModalProps {
  open: boolean;
  data: PlannerData;
  settings: ReminderSettings;
  onSave: (patch: Partial<PlannerData>) => void;
  onSnooze: () => void;
  onSkipToday: () => void;
  onClose: () => void;
}

const PRAYER_STATUS_OPTIONS: { value: PrayerStatus; label: string; activeCls: string }[] = [
  { value: 'jamaah', label: "Jama'ah", activeCls: 'bg-emeraldBrand-600 text-white border-emeraldBrand-600' },
  { value: 'prayed', label: 'Prayed', activeCls: 'bg-tealBrand-600 text-white border-tealBrand-600' },
  { value: 'qaza', label: 'Qaza', activeCls: 'bg-amberBrand-600 text-white border-amberBrand-600' },
  { value: 'missed', label: 'Missed', activeCls: 'bg-coral-600 text-white border-coral-600' },
];

const STEP_LABELS: Record<WizardStep, string> = {
  prayers: 'Prayers',
  hifz: 'Quran Hifz',
  books: 'Reading',
  habits: 'Habits',
  weight: 'Weight',
  summary: 'Save',
};

export const DailyCheckInModal: React.FC<DailyCheckInModalProps> = ({
  open,
  data,
  settings,
  onSave,
  onSnooze,
  onSkipToday,
  onClose,
}) => {
  const period = useMemo(() => getDayPeriod(new Date()), [open]);
  const meta = useMemo(() => getPeriodMeta(period), [period]);

  const steps: WizardStep[] = useMemo(() => {
    const active = settings.fields.length > 0 ? settings.fields : (['prayers', 'hifz', 'books', 'habits', 'weight'] as ReminderFieldKey[]);
    return [...active, 'summary'];
  }, [settings.fields]);

  const [stepIdx, setStepIdx] = useState(0);
  const [date, setDate] = useState(() => getDefaultDateIn2027());
  const [showAllPrayers, setShowAllPrayers] = useState(!settings.smartByTime);

  // Draft: Prayers
  const [prayerDraft, setPrayerDraft] = useState<PrayerDayLog>({});

  // Draft: Quran Hifz
  const [hifzDraft, setHifzDraft] = useState(data.hifz);
  const [activeParaSlot, setActiveParaSlot] = useState(1);

  // Draft: Book Reading
  const [booksDraft, setBooksDraft] = useState<Book[]>(data.books);
  const [bookPagesInput, setBookPagesInput] = useState('');
  const [bookNoteInput, setBookNoteInput] = useState('');
  const [newBookTitle, setNewBookTitle] = useState('');
  const [newBookAuthor, setNewBookAuthor] = useState('');
  const [newBookTotal, setNewBookTotal] = useState('250');

  // Draft: Habits
  const [tahajjudDone, setTahajjudDone] = useState(false);
  const [tahajjudRakats, setTahajjudRakats] = useState('4');
  const [walkDone, setWalkDone] = useState(false);
  const [walkMins, setWalkMins] = useState('30');
  const [walkKm, setWalkKm] = useState('');
  const [darsDone, setDarsDone] = useState(false);
  const [darsTopic, setDarsTopic] = useState('');
  const [darsSpeaker, setDarsSpeaker] = useState('');

  // Draft: Weight
  const [weightInput, setWeightInput] = useState('');

  const hydrateForDate = (targetDate: string) => {
    setPrayerDraft({ ...(data.prayers[targetDate] || {}) });
    const existingTh = data.tahajjud.find((t) => t.date === targetDate);
    setTahajjudDone(Boolean(existingTh));
    setTahajjudRakats(existingTh?.rakats ? String(existingTh.rakats) : '4');

    const existingWk = data.walks.find((w) => w.date === targetDate);
    setWalkDone(Boolean(existingWk));
    setWalkMins(existingWk?.durationMins ? String(existingWk.durationMins) : '30');
    setWalkKm(existingWk?.distanceKm ? String(existingWk.distanceKm) : '');

    const existingDr = data.dars.find((d) => d.date === targetDate);
    setDarsDone(Boolean(existingDr));
    setDarsTopic(existingDr?.topic || '');
    setDarsSpeaker(existingDr?.speaker || '');

    const existingWt = data.weight.logs.find((l) => l.date === targetDate);
    setWeightInput(existingWt ? String(existingWt.weightKg) : '');
  };

  useEffect(() => {
    if (!open) return;
    const defaultDate = getDefaultDateIn2027();
    setDate(defaultDate);
    setStepIdx(0);
    setShowAllPrayers(!settings.smartByTime);
    setHifzDraft(data.hifz.map((p) => ({ ...p, pages: [...p.pages] })));
    const firstIncomplete = data.hifz.find((p) => p.pages.some((s) => s !== 'memorized'));
    setActiveParaSlot(firstIncomplete?.slot || 1);
    setBooksDraft(data.books.map((b) => ({ ...b, logs: [...b.logs] })));
    setBookPagesInput('');
    setBookNoteInput('');
    setNewBookTitle('');
    setNewBookAuthor('');
    setNewBookTotal('250');
    hydrateForDate(defaultDate);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  if (!open) return null;

  const currentStep = steps[Math.min(stepIdx, steps.length - 1)];
  const { month: selectedMonth } = parseDateISO(date);
  const monthBook = booksDraft.find((b) => b.month === selectedMonth);
  const activePara = hifzDraft.find((p) => p.slot === activeParaSlot) || hifzDraft[0];

  const visiblePrayers =
    settings.smartByTime && !showAllPrayers ? meta.suggestedPrayers : PRAYER_KEYS;

  const handleDateChange = (nextDate: string) => {
    if (!nextDate) return;
    // Clamp year cleanly to planner year when user picks another day
    const { month, day } = parseDateISO(nextDate);
    const clamped = formatDateISO(PLANNER_YEAR, Math.min(12, Math.max(1, month)), Math.min(31, Math.max(1, day)));
    setDate(clamped);
    hydrateForDate(clamped);
  };

  const togglePrayer = (key: (typeof PRAYER_KEYS)[number], status: PrayerStatus) => {
    setPrayerDraft((prev) => ({
      ...prev,
      [key]: prev[key] === status ? 'none' : status,
    }));
  };

  const markAllVisiblePrayers = (status: PrayerStatus) => {
    setPrayerDraft((prev) => {
      const next = { ...prev };
      for (const k of PRAYER_KEYS) next[k] = status;
      return next;
    });
  };

  const toggleHifzPage = (pageIdx: number) => {
    if (!activePara) return;
    const todayIso = new Date().toISOString().slice(0, 10);
    setHifzDraft((prev) =>
      prev.map((p) => {
        if (p.slot !== activePara.slot) return p;
        const pages = [...p.pages];
        const cur = pages[pageIdx];
        pages[pageIdx] =
          cur === 'pending' ? 'memorized' : cur === 'memorized' ? 'in_progress' : 'pending';
        return { ...p, pages, updatedAt: todayIso };
      })
    );
  };

  const markNextHifzPageMemorized = () => {
    if (!activePara) return;
    const nextIdx = activePara.pages.findIndex((s) => s !== 'memorized');
    if (nextIdx === -1) return;
    const todayIso = new Date().toISOString().slice(0, 10);
    setHifzDraft((prev) =>
      prev.map((p) => {
        if (p.slot !== activePara.slot) return p;
        const pages = [...p.pages];
        pages[nextIdx] = 'memorized';
        return { ...p, pages, updatedAt: todayIso };
      })
    );
  };

  const updateActiveParaNote = (notes: string) => {
    if (!activePara) return;
    setHifzDraft((prev) =>
      prev.map((p) => (p.slot === activePara.slot ? { ...p, notes } : p))
    );
  };

  const handleAddInlineBook = () => {
    const cleanTitle = newBookTitle.trim();
    const total = Math.max(1, Math.round(Number(newBookTotal) || 0));
    if (!cleanTitle || total <= 0) return;
    const book: Book = {
      id: uid('book'),
      month: selectedMonth,
      title: cleanTitle,
      author: newBookAuthor.trim(),
      totalPages: total,
      color: BOOK_COLORS[(selectedMonth - 1) % BOOK_COLORS.length],
      logs: [],
    };
    setBooksDraft((prev) => [...prev, book].sort((a, b) => a.month - b.month));
    setNewBookTitle('');
    setNewBookAuthor('');
  };

  const handleApplyReadingLog = () => {
    if (!monthBook) return;
    const pages = Math.round(Number(bookPagesInput) || 0);
    if (pages <= 0) return;
    const entry = {
      id: uid('blog'),
      date,
      pagesAdded: pages,
      ...(bookNoteInput.trim() ? { note: bookNoteInput.trim() } : {}),
    };
    setBooksDraft((prev) =>
      prev.map((b) => (b.id === monthBook.id ? { ...b, logs: [...b.logs, entry] } : b))
    );
    setBookPagesInput('');
    setBookNoteInput('');
  };

  const handleSaveAll = () => {
    const patch: Partial<PlannerData> = {};

    if (settings.fields.includes('prayers')) {
      patch.prayers = { ...data.prayers, [date]: prayerDraft };
    }

    if (settings.fields.includes('hifz')) {
      patch.hifz = hifzDraft;
    }

    if (settings.fields.includes('books')) {
      // Also flush any pending number typed into bookPagesInput even if user forgot to click "+"
      let finalBooks = booksDraft;
      const pendingPages = Math.round(Number(bookPagesInput) || 0);
      if (monthBook && pendingPages > 0) {
        const entry = {
          id: uid('blog'),
          date,
          pagesAdded: pendingPages,
          ...(bookNoteInput.trim() ? { note: bookNoteInput.trim() } : {}),
        };
        finalBooks = booksDraft.map((b) =>
          b.id === monthBook.id ? { ...b, logs: [...b.logs, entry] } : b
        );
      }
      patch.books = finalBooks;
    }

    if (settings.fields.includes('habits')) {
      const restTh = data.tahajjud.filter((t) => t.date !== date);
      patch.tahajjud = tahajjudDone
        ? [
            ...restTh,
            {
              id: uid('th'),
              date,
              rakats: Math.max(2, Math.round(Number(tahajjudRakats) || 4)),
            },
          ].sort((a, b) => a.date.localeCompare(b.date))
        : restTh;

      const restWk = data.walks.filter((w) => w.date !== date);
      const kmVal = Number(walkKm);
      patch.walks = walkDone
        ? [
            ...restWk,
            {
              id: uid('wk'),
              date,
              ...(Number(walkMins) > 0 ? { durationMins: Math.round(Number(walkMins)) } : {}),
              ...(Number.isFinite(kmVal) && kmVal > 0 ? { distanceKm: Number(kmVal.toFixed(1)) } : {}),
            },
          ].sort((a, b) => a.date.localeCompare(b.date))
        : restWk;

      const restDr = data.dars.filter((d) => d.date !== date);
      patch.dars = darsDone
        ? [
            ...restDr,
            {
              id: uid('dr'),
              date,
              ...(darsTopic.trim() ? { topic: darsTopic.trim() } : {}),
              ...(darsSpeaker.trim() ? { speaker: darsSpeaker.trim() } : {}),
            },
          ].sort((a, b) => a.date.localeCompare(b.date))
        : restDr;
    }

    if (settings.fields.includes('weight') && weightInput.trim()) {
      const kg = Number(weightInput);
      if (Number.isFinite(kg) && kg > 0 && kg <= 500) {
        const restLogs = data.weight.logs.filter((l) => l.date !== date);
        const nextLogs = [...restLogs, { id: uid('wt'), date, weightKg: Number(kg.toFixed(1)) }].sort(
          (a, b) => a.date.localeCompare(b.date)
        );
        patch.weight = {
          ...data.weight,
          startKg: data.weight.startKg ?? Number(kg.toFixed(1)),
          logs: nextLogs,
        };
      }
    }

    onSave(patch);
  };

  // Summary helpers
  const loggedPrayersCount = PRAYER_KEYS.filter(
    (k) => prayerDraft[k] && prayerDraft[k] !== 'none'
  ).length;
  const hifzBefore = data.hifz.reduce(
    (acc, p) => acc + p.pages.filter((s) => s === 'memorized').length,
    0
  );
  const hifzAfter = hifzDraft.reduce(
    (acc, p) => acc + p.pages.filter((s) => s === 'memorized').length,
    0
  );
  const hifzDelta = hifzAfter - hifzBefore;
  const pagesAddedToday =
    booksDraft
      .flatMap((b) => b.logs)
      .filter((l) => l.date === date)
      .reduce((sum, l) => sum + l.pagesAdded, 0) +
    (monthBook && Number(bookPagesInput) > 0 ? Math.round(Number(bookPagesInput)) : 0);

  const lastWeightLog = [...data.weight.logs].sort((a, b) => b.date.localeCompare(a.date))[0];
  const progressPct = Math.round(((stepIdx + 1) / steps.length) * 100);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="daily-checkin-title"
    >
      <div className="fixed inset-0 bg-black/55 backdrop-blur-[2px]" onClick={onClose} />

      <div className="relative z-10 w-full sm:max-w-xl rounded-t-3xl sm:rounded-3xl bg-surface border border-borderc shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="px-5 pt-5 pb-3.5 border-b border-borderc/80 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emeraldBrand-50 text-emeraldBrand-700 dark:bg-emeraldBrand-900/40 dark:text-emeraldBrand-200 text-[11px] font-semibold">
                <AlarmClock className="w-3.5 h-3.5" />
                <span>{meta.title}</span>
                {settings.enabled && <span>· {formatTime12h(settings.time)}</span>}
              </div>
              <h2 id="daily-checkin-title" className="font-display font-bold text-lg text-ink mt-1.5">
                Step-by-Step Daily Entry
              </h2>
              <p className="text-xs text-ink-muted mt-0.5">{meta.subtitle}</p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-2 -mr-1 rounded-xl text-ink-muted hover:bg-surface-muted hover:text-ink"
              aria-label="Close daily check-in"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs">
              <span className="font-semibold text-ink-muted">Date:</span>
              <input
                type="date"
                value={date}
                min={`${PLANNER_YEAR}-01-01`}
                max={`${PLANNER_YEAR}-12-31`}
                onChange={(e) => handleDateChange(e.target.value)}
                className="px-2.5 py-1 rounded-lg border border-borderc bg-canvas text-ink text-xs font-medium"
              />
            </div>
            <span className="text-[11px] font-semibold text-ink-muted tabular-nums">
              Step {stepIdx + 1} of {steps.length}
            </span>
          </div>

          {/* Progress bar */}
          <div className="h-1.5 rounded-full bg-surface-muted overflow-hidden">
            <div
              className="h-full bg-emeraldBrand-600 rounded-full transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>

          {/* Step pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {steps.map((s, idx) => {
              const active = idx === stepIdx;
              const done = idx < stepIdx;
              return (
                <button
                  key={s}
                  type="button"
                  onClick={() => setStepIdx(idx)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-emeraldBrand-600 text-white'
                      : done
                      ? 'bg-emeraldBrand-50 text-emeraldBrand-700 dark:bg-emeraldBrand-900/40 dark:text-emeraldBrand-200'
                      : 'bg-surface-muted text-ink-muted hover:text-ink'
                  }`}
                >
                  {done && <Check className="w-3 h-3" />}
                  {STEP_LABELS[s]}
                </button>
              );
            })}
          </div>
        </div>

        {/* Step Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {currentStep === 'prayers' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-display font-bold text-base text-ink">
                    Daily Prayers (Namaz)
                  </h3>
                  <p className="text-xs text-ink-muted">
                    Tap how you offered each prayer on {formatDisplayDate(date)}.
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => markAllVisiblePrayers('jamaah')}
                    className="px-2.5 py-1 rounded-lg bg-emeraldBrand-50 text-emeraldBrand-700 dark:bg-emeraldBrand-900/40 dark:text-emeraldBrand-200 text-[11px] font-semibold hover:opacity-90"
                  >
                    All Jama&apos;ah
                  </button>
                  <button
                    type="button"
                    onClick={() => markAllVisiblePrayers('prayed')}
                    className="px-2.5 py-1 rounded-lg bg-surface-muted text-ink text-[11px] font-semibold hover:opacity-90"
                  >
                    All Prayed
                  </button>
                </div>
              </div>

              <div className="space-y-2.5">
                {visiblePrayers.map((pKey) => {
                  const current = prayerDraft[pKey] || 'none';
                  const info = PRAYER_LABELS[pKey];
                  return (
                    <div
                      key={pKey}
                      className="p-3 rounded-2xl border border-borderc bg-canvas flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5"
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-display font-bold text-sm text-ink">{info.name}</span>
                        <span className="text-sm text-ink-muted" dir="rtl">
                          {info.arabic}
                        </span>
                      </div>
                      <div className="grid grid-cols-4 gap-1.5">
                        {PRAYER_STATUS_OPTIONS.map((opt) => {
                          const active = current === opt.value;
                          return (
                            <button
                              key={opt.value}
                              type="button"
                              onClick={() => togglePrayer(pKey, opt.value)}
                              className={`px-2 py-1.5 rounded-xl border text-[11px] font-semibold transition-all ${
                                active
                                  ? opt.activeCls
                                  : 'bg-surface border-borderc text-ink-muted hover:text-ink'
                              }`}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>

              {settings.smartByTime && visiblePrayers.length < PRAYER_KEYS.length && (
                <button
                  type="button"
                  onClick={() => setShowAllPrayers(true)}
                  className="text-xs font-semibold text-emeraldBrand-700 dark:text-emeraldBrand-200 hover:underline"
                >
                  + Show all 5 prayers for today
                </button>
              )}
            </div>
          )}

          {currentStep === 'hifz' && activePara && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <ScrollText className="w-5 h-5 text-emeraldBrand-600" />
                  <div>
                    <h3 className="font-display font-bold text-base text-ink">Quran Hifz Progress</h3>
                    <p className="text-xs text-ink-muted">
                      Tap pages you memorized or revised (Pending → Memorized → In Progress).
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={markNextHifzPageMemorized}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emeraldBrand-600 text-white text-xs font-semibold hover:bg-emeraldBrand-700"
                >
                  <Plus className="w-3.5 h-3.5" />
                  +1 Page
                </button>
              </div>

              <div className="flex items-center gap-2">
                <label className="text-xs font-semibold text-ink-muted shrink-0">Active Para:</label>
                <select
                  value={activePara.slot}
                  onChange={(e) => setActiveParaSlot(Number(e.target.value))}
                  className="flex-1 px-3 py-2 rounded-xl border border-borderc bg-canvas text-ink text-xs font-semibold"
                >
                  {hifzDraft.map((p) => {
                    const mem = p.pages.filter((s) => s === 'memorized').length;
                    return (
                      <option key={p.slot} value={p.slot}>
                        Para {p.paraNumber} — {p.title} ({mem}/{PAGES_PER_PARA})
                      </option>
                    );
                  })}
                </select>
              </div>

              <div className="grid grid-cols-6 sm:grid-cols-9 gap-2">
                {activePara.pages.map((status, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => toggleHifzPage(idx)}
                    className={`aspect-square rounded-xl border text-xs font-bold tabular-nums transition-all ${
                      status === 'memorized'
                        ? 'bg-emeraldBrand-600 text-white border-emeraldBrand-600 shadow-sm'
                        : status === 'in_progress'
                        ? 'bg-amberBrand-500 text-white border-amberBrand-500'
                        : 'bg-canvas text-ink-muted border-borderc hover:border-emeraldBrand-400'
                    }`}
                  >
                    {idx + 1}
                  </button>
                ))}
              </div>

              <input
                type="text"
                value={activePara.notes}
                onChange={(e) => updateActiveParaNote(e.target.value)}
                placeholder="Today's sabaq / sabqi / manzil revision note (optional)"
                className="w-full px-3.5 py-2.5 rounded-xl border border-borderc bg-canvas text-ink text-xs focus:outline-none focus:ring-2 focus:ring-emeraldBrand-500/35"
              />
            </div>
          )}

          {currentStep === 'books' && (
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-sapphire-600" />
                <div>
                  <h3 className="font-display font-bold text-base text-ink">
                    {MONTH_NAMES[selectedMonth - 1]} Book Reading
                  </h3>
                  <p className="text-xs text-ink-muted">
                    Log how many pages you read on {formatDisplayDate(date)}.
                  </p>
                </div>
              </div>

              {monthBook ? (
                <div className="p-4 rounded-2xl border border-borderc bg-canvas space-y-3">
                  <div>
                    <div className="font-display font-bold text-sm text-ink">{monthBook.title}</div>
                    <div className="text-xs text-ink-muted">
                      {monthBook.author || 'No author'} ·{' '}
                      <span className="font-semibold text-ink tabular-nums">
                        {getBookPagesRead(monthBook)} / {monthBook.totalPages} pages
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {[10, 20, 30, 50].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setBookPagesInput(String(preset))}
                        className={`px-3 py-1.5 rounded-xl border text-xs font-semibold tabular-nums transition-colors ${
                          bookPagesInput === String(preset)
                            ? 'bg-sapphire-600 text-white border-sapphire-600'
                            : 'bg-surface border-borderc text-ink hover:bg-surface-muted'
                        }`}
                      >
                        +{preset} pages
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input
                      type="number"
                      min={1}
                      value={bookPagesInput}
                      onChange={(e) => setBookPagesInput(e.target.value)}
                      placeholder="Pages read"
                      className="px-3.5 py-2.5 rounded-xl border border-borderc bg-surface text-ink text-xs"
                    />
                    <input
                      type="text"
                      value={bookNoteInput}
                      onChange={(e) => setBookNoteInput(e.target.value)}
                      placeholder="Chapter / takeaway (optional)"
                      className="sm:col-span-2 px-3.5 py-2.5 rounded-xl border border-borderc bg-surface text-ink text-xs"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={handleApplyReadingLog}
                    disabled={!(Number(bookPagesInput) > 0)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sapphire-600 text-white text-xs font-semibold hover:bg-sapphire-700 disabled:opacity-50"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Reading Session
                  </button>
                </div>
              ) : (
                <div className="p-4 rounded-2xl border border-borderc bg-canvas space-y-3">
                  <div className="text-xs font-semibold text-ink">
                    No book set for {MONTH_NAMES[selectedMonth - 1]} yet — add one quickly or skip this step:
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={newBookTitle}
                      onChange={(e) => setNewBookTitle(e.target.value)}
                      placeholder="Book title"
                      className="sm:col-span-2 px-3.5 py-2.5 rounded-xl border border-borderc bg-surface text-ink text-xs"
                    />
                    <input
                      type="text"
                      value={newBookAuthor}
                      onChange={(e) => setNewBookAuthor(e.target.value)}
                      placeholder="Author"
                      className="px-3.5 py-2.5 rounded-xl border border-borderc bg-surface text-ink text-xs"
                    />
                    <input
                      type="number"
                      min={1}
                      value={newBookTotal}
                      onChange={(e) => setNewBookTotal(e.target.value)}
                      placeholder="Total pages"
                      className="px-3.5 py-2.5 rounded-xl border border-borderc bg-surface text-ink text-xs"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleAddInlineBook}
                    disabled={!newBookTitle.trim()}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sapphire-600 text-white text-xs font-semibold hover:bg-sapphire-700 disabled:opacity-50"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Book for {MONTH_NAMES[selectedMonth - 1]}
                  </button>
                </div>
              )}
            </div>
          )}

          {currentStep === 'habits' && (
            <div className="space-y-3">
              <div>
                <h3 className="font-display font-bold text-base text-ink">
                  Tahajjud · Walk · Dars-e-Quran
                </h3>
                <p className="text-xs text-ink-muted">
                  Toggle what you completed on {formatDisplayDate(date)}.
                </p>
              </div>

              {meta.habitOrder.map((h) => {
                if (h === 'tahajjud') {
                  return (
                    <div key={h} className="p-3.5 rounded-2xl border border-borderc bg-canvas space-y-2.5">
                      <button
                        type="button"
                        onClick={() => setTahajjudDone((v) => !v)}
                        className="w-full flex items-center justify-between gap-3 text-left"
                      >
                        <div className="flex items-center gap-2.5">
                          <MoonStar className={`w-4 h-4 ${tahajjudDone ? 'text-amberBrand-600' : 'text-ink-muted'}`} />
                          <span className="text-sm font-semibold text-ink">Prayed Tahajjud</span>
                        </div>
                        <span
                          className={`px-3 py-1 rounded-full text-[11px] font-semibold ${
                            tahajjudDone
                              ? 'bg-amberBrand-600 text-white'
                              : 'bg-surface-muted text-ink-muted'
                          }`}
                        >
                          {tahajjudDone ? 'Done ✓' : 'Mark Done'}
                        </span>
                      </button>
                      {tahajjudDone && (
                        <input
                          type="number"
                          min={2}
                          step={2}
                          value={tahajjudRakats}
                          onChange={(e) => setTahajjudRakats(e.target.value)}
                          placeholder="Rakats (e.g. 4, 8)"
                          className="w-full px-3 py-2 rounded-xl border border-borderc bg-surface text-ink text-xs"
                        />
                      )}
                    </div>
                  );
                }

                if (h === 'walk') {
                  return (
                    <div key={h} className="p-3.5 rounded-2xl border border-borderc bg-canvas space-y-2.5">
                      <button
                        type="button"
                        onClick={() => setWalkDone((v) => !v)}
                        className="w-full flex items-center justify-between gap-3 text-left"
                      >
                        <div className="flex items-center gap-2.5">
                          <Footprints className={`w-4 h-4 ${walkDone ? 'text-tealBrand-600' : 'text-ink-muted'}`} />
                          <span className="text-sm font-semibold text-ink">Went for a Walk</span>
                        </div>
                        <span
                          className={`px-3 py-1 rounded-full text-[11px] font-semibold ${
                            walkDone
                              ? 'bg-tealBrand-600 text-white'
                              : 'bg-surface-muted text-ink-muted'
                          }`}
                        >
                          {walkDone ? 'Done ✓' : 'Mark Done'}
                        </span>
                      </button>
                      {walkDone && (
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            type="number"
                            min={1}
                            value={walkMins}
                            onChange={(e) => setWalkMins(e.target.value)}
                            placeholder="Minutes (e.g. 30)"
                            className="px-3 py-2 rounded-xl border border-borderc bg-surface text-ink text-xs"
                          />
                          <input
                            type="number"
                            min={0.1}
                            step={0.1}
                            value={walkKm}
                            onChange={(e) => setWalkKm(e.target.value)}
                            placeholder="Distance km (optional)"
                            className="px-3 py-2 rounded-xl border border-borderc bg-surface text-ink text-xs"
                          />
                        </div>
                      )}
                    </div>
                  );
                }

                return (
                  <div key={h} className="p-3.5 rounded-2xl border border-borderc bg-canvas space-y-2.5">
                    <button
                      type="button"
                      onClick={() => setDarsDone((v) => !v)}
                      className="w-full flex items-center justify-between gap-3 text-left"
                    >
                      <div className="flex items-center gap-2.5">
                        <Users className={`w-4 h-4 ${darsDone ? 'text-plum-600' : 'text-ink-muted'}`} />
                        <span className="text-sm font-semibold text-ink">Attended Dars-e-Quran</span>
                      </div>
                      <span
                        className={`px-3 py-1 rounded-full text-[11px] font-semibold ${
                          darsDone
                            ? 'bg-plum-600 text-white'
                            : 'bg-surface-muted text-ink-muted'
                        }`}
                      >
                        {darsDone ? 'Done ✓' : 'Mark Done'}
                      </span>
                    </button>
                    {darsDone && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <input
                          type="text"
                          value={darsTopic}
                          onChange={(e) => setDarsTopic(e.target.value)}
                          placeholder="Topic / Surah (optional)"
                          className="px-3 py-2 rounded-xl border border-borderc bg-surface text-ink text-xs"
                        />
                        <input
                          type="text"
                          value={darsSpeaker}
                          onChange={(e) => setDarsSpeaker(e.target.value)}
                          placeholder="Speaker (optional)"
                          className="px-3 py-2 rounded-xl border border-borderc bg-surface text-ink text-xs"
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {currentStep === 'weight' && (
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <Scale className="w-5 h-5 text-tealBrand-600" />
                <div>
                  <h3 className="font-display font-bold text-base text-ink">Weight Check-In (Optional)</h3>
                  <p className="text-xs text-ink-muted">
                    Goal: <strong>{data.weight.targetKg} kg</strong>
                    {lastWeightLog ? ` · Last logged: ${lastWeightLog.weightKg} kg` : ''}
                  </p>
                </div>
              </div>

              <div className="p-4 rounded-2xl border border-borderc bg-canvas space-y-2.5">
                <input
                  type="number"
                  min={20}
                  max={300}
                  step={0.1}
                  value={weightInput}
                  onChange={(e) => setWeightInput(e.target.value)}
                  placeholder="Today's weight in kg (e.g. 81.5)"
                  className="w-full px-4 py-3 rounded-xl border border-borderc bg-surface text-ink text-sm font-semibold tabular-nums"
                />
                {weightInput && Number(weightInput) > 0 && (
                  <div className="text-xs text-ink-muted">
                    Difference from target ({data.weight.targetKg} kg):{' '}
                    <strong className="text-ink tabular-nums">
                      {(Number(weightInput) - data.weight.targetKg).toFixed(1)} kg
                    </strong>
                  </div>
                )}
              </div>
            </div>
          )}

          {currentStep === 'summary' && (
            <div className="space-y-4">
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="w-5 h-5 text-emeraldBrand-600" />
                <div>
                  <h3 className="font-display font-bold text-base text-ink">
                    Ready to Save ({formatDisplayDate(date)})
                  </h3>
                  <p className="text-xs text-ink-muted">
                    Review today&apos;s check-in below. Saving syncs automatically to your planner &amp; MongoDB.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                {settings.fields.includes('prayers') && (
                  <div className="p-3.5 rounded-2xl border border-borderc bg-canvas">
                    <div className="text-ink-muted font-medium">Prayers Logged</div>
                    <div className="font-display font-bold text-base text-ink mt-0.5 tabular-nums">
                      {loggedPrayersCount} / 5
                    </div>
                  </div>
                )}
                {settings.fields.includes('hifz') && (
                  <div className="p-3.5 rounded-2xl border border-borderc bg-canvas">
                    <div className="text-ink-muted font-medium">Quran Hifz</div>
                    <div className="font-display font-bold text-base text-ink mt-0.5 tabular-nums">
                      {hifzAfter} / 180 pages{' '}
                      {hifzDelta > 0 ? <span className="text-emeraldBrand-600 text-xs">(+{hifzDelta})</span> : ''}
                    </div>
                  </div>
                )}
                {settings.fields.includes('books') && (
                  <div className="p-3.5 rounded-2xl border border-borderc bg-canvas">
                    <div className="text-ink-muted font-medium">Book Reading</div>
                    <div className="font-display font-bold text-base text-ink mt-0.5 tabular-nums">
                      {pagesAddedToday > 0 ? `${pagesAddedToday} pages logged` : 'No pages added'}
                    </div>
                  </div>
                )}
                {settings.fields.includes('habits') && (
                  <div className="p-3.5 rounded-2xl border border-borderc bg-canvas">
                    <div className="text-ink-muted font-medium">Daily Habits</div>
                    <div className="font-display font-bold text-sm text-ink mt-1">
                      {[
                        tahajjudDone ? 'Tahajjud' : null,
                        walkDone ? 'Walk' : null,
                        darsDone ? 'Dars' : null,
                      ]
                        .filter(Boolean)
                        .join(' · ') || 'None marked'}
                    </div>
                  </div>
                )}
                {settings.fields.includes('weight') && (
                  <div className="p-3.5 rounded-2xl border border-borderc bg-canvas sm:col-span-2">
                    <div className="text-ink-muted font-medium">Weight Check-In</div>
                    <div className="font-display font-bold text-base text-ink mt-0.5 tabular-nums">
                      {weightInput && Number(weightInput) > 0 ? `${Number(weightInput).toFixed(1)} kg` : 'Skipped'}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div
          className="px-5 pt-3.5 border-t border-borderc/80 bg-surface flex flex-wrap items-center justify-between gap-2"
          style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom))' }}
        >
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onSnooze}
              className="px-3 py-2 rounded-xl border border-borderc text-[11px] font-semibold text-ink-muted hover:bg-surface-muted hover:text-ink"
            >
              Snooze 15m
            </button>
            <button
              type="button"
              onClick={onSkipToday}
              className="px-3 py-2 rounded-xl text-[11px] font-semibold text-ink-muted hover:bg-surface-muted hover:text-ink"
            >
              Skip Today
            </button>
          </div>

          <div className="flex items-center gap-2">
            {stepIdx > 0 && (
              <button
                type="button"
                onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
                className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl border border-borderc text-xs font-semibold text-ink hover:bg-surface-muted"
              >
                <ChevronLeft className="w-4 h-4" />
                Back
              </button>
            )}
            {currentStep === 'summary' ? (
              <button
                type="button"
                onClick={handleSaveAll}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-emeraldBrand-600 hover:bg-emeraldBrand-700 text-white text-xs font-semibold shadow-sm"
              >
                <Check className="w-4 h-4" />
                Save Daily Entry
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setStepIdx((i) => Math.min(steps.length - 1, i + 1))}
                className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-emeraldBrand-600 hover:bg-emeraldBrand-700 text-white text-xs font-semibold shadow-sm"
              >
                Next
                <ChevronRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
