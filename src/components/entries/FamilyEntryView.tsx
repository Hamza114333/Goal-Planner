import React, { useEffect, useMemo, useState } from 'react';
import { Heart, Home, MapPin, Plus, Trash2 } from 'lucide-react';
import {
  FamilyTab,
  MONTH_NAMES,
  OUTING_TYPES,
  OutingEntry,
  OutingType,
  PLANNER_YEAR,
  ParentVisitEntry,
} from '../../types';
import { getFamilySummary, getVisitDays } from '../../utils/calculations';
import { formatDisplayDate, getDefaultDateIn2027, parseDateISO, uid } from '../../utils/dates';
import { SectionCard } from '../ui/SectionCard';

interface FamilyEntryViewProps {
  outings: OutingEntry[];
  parentVisits: ParentVisitEntry[];
  initialTab?: FamilyTab;
  onChangeOutings: (items: OutingEntry[]) => void;
  onChangeParentVisits: (items: ParentVisitEntry[]) => void;
}

export const FamilyEntryView: React.FC<FamilyEntryViewProps> = ({
  outings,
  parentVisits,
  initialTab,
  onChangeOutings,
  onChangeParentVisits,
}) => {
  const [tab, setTab] = useState<FamilyTab>(initialTab || 'outings');
  const [monthFilter, setMonthFilter] = useState<'all' | number>('all');

  // Outing form
  const [outingDate, setOutingDate] = useState(getDefaultDateIn2027());
  const [outingType, setOutingType] = useState<OutingType>('Dinner');
  const [outingPlace, setOutingPlace] = useState('');
  const [outingNote, setOutingNote] = useState('');

  // Wife's parents visit form
  const [visitStart, setVisitStart] = useState(getDefaultDateIn2027());
  const [visitEnd, setVisitEnd] = useState(getDefaultDateIn2027());
  const [visitNote, setVisitNote] = useState('');

  useEffect(() => {
    if (initialTab) setTab(initialTab);
  }, [initialTab]);

  const summary = useMemo(() => getFamilySummary(outings, parentVisits), [outings, parentVisits]);

  const filteredOutings = useMemo(() => {
    const sorted = [...outings].sort((a, b) => b.date.localeCompare(a.date));
    if (monthFilter === 'all') return sorted;
    return sorted.filter((o) => parseDateISO(o.date).month === monthFilter);
  }, [outings, monthFilter]);

  const filteredVisits = useMemo(() => {
    const sorted = [...parentVisits].sort((a, b) => b.startDate.localeCompare(a.startDate));
    if (monthFilter === 'all') return sorted;
    return sorted.filter((v) => parseDateISO(v.startDate).month === monthFilter);
  }, [parentVisits, monthFilter]);

  const handleAddOuting = (e: React.FormEvent) => {
    e.preventDefault();
    if (!outingDate) return;
    const entry: OutingEntry = {
      id: uid('out'),
      date: outingDate,
      type: outingType,
      place: outingPlace.trim() || undefined,
      note: outingNote.trim() || undefined,
    };
    onChangeOutings([...outings, entry]);
    setOutingPlace('');
    setOutingNote('');
  };

  const handleAddVisit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!visitStart || !visitEnd) return;
    const safeEnd = visitEnd < visitStart ? visitStart : visitEnd;
    const entry: ParentVisitEntry = {
      id: uid('pv'),
      startDate: visitStart,
      endDate: safeEnd,
      note: visitNote.trim() || undefined,
    };
    onChangeParentVisits([...parentVisits, entry]);
    setVisitNote('');
  };

  const previewDays = getVisitDays(visitStart, visitEnd < visitStart ? visitStart : visitEnd);

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-widest text-[#B84A62] dark:text-[#F09BB0]">
            Data Entry · Couple &amp; Family Time
          </span>
          <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-ink mt-1">
            Family &amp; Outings Tracker
          </h1>
          <p className="text-sm text-ink-muted mt-1">
            Track outings with your wife (type &amp; place) and her stays at her parents&apos; home.
          </p>
        </div>

        <div className="inline-flex rounded-2xl bg-surface border border-borderc p-1 shadow-sm">
          <button
            type="button"
            onClick={() => setTab('outings')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
              tab === 'outings'
                ? 'bg-[#B84A62] text-white'
                : 'text-ink-muted hover:text-ink'
            }`}
          >
            <Heart className="w-4 h-4" />
            Outings ({summary.totalOutings})
          </button>
          <button
            type="button"
            onClick={() => setTab('parents')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
              tab === 'parents'
                ? 'bg-[#4C6382] text-white'
                : 'text-ink-muted hover:text-ink'
            }`}
          >
            <Home className="w-4 h-4" />
            Parents Visits ({summary.visitDaysTotal}d)
          </button>
        </div>
      </div>

      {/* Main Content */}
      {tab === 'outings' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Outing Entry Form */}
          <div className="lg:col-span-5">
            <SectionCard>
              <div className="flex items-center gap-2.5 mb-4">
                <div className="w-9 h-9 rounded-xl bg-[#FDF1F4] text-[#B84A62] dark:bg-[#B84A62]/25 dark:text-[#F09BB0] flex items-center justify-center">
                  <Heart className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="font-display font-bold text-base text-ink">Log Outing with Wife</h2>
                  <p className="text-xs text-ink-muted">Choose date, outing type, and optional place</p>
                </div>
              </div>

              <form onSubmit={handleAddOuting} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-ink mb-1">Date *</label>
                  <input
                    type="date"
                    min={`${PLANNER_YEAR}-01-01`}
                    max={`${PLANNER_YEAR}-12-31`}
                    required
                    value={outingDate}
                    onChange={(e) => setOutingDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-borderc bg-canvas text-ink text-sm focus:outline-none focus:ring-2 focus:ring-[#B84A62]/30"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-ink mb-1.5">Outing Type *</label>
                  <div className="flex flex-wrap gap-1.5">
                    {OUTING_TYPES.map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setOutingType(t)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                          outingType === t
                            ? 'bg-[#B84A62] text-white border-[#B84A62] shadow-sm'
                            : 'bg-surface-muted/50 text-ink-muted border-borderc hover:text-ink'
                        }`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-ink mb-1">Place / Restaurant / Mall</label>
                  <input
                    type="text"
                    value={outingPlace}
                    onChange={(e) => setOutingPlace(e.target.value)}
                    placeholder="e.g. City Mall, Riverside Grill"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-borderc bg-canvas text-ink text-sm focus:outline-none focus:ring-2 focus:ring-[#B84A62]/30"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-ink mb-1">Note / Memory (optional)</label>
                  <input
                    type="text"
                    value={outingNote}
                    onChange={(e) => setOutingNote(e.target.value)}
                    placeholder="e.g. Anniversary dinner, Eid shopping"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-borderc bg-canvas text-ink text-sm focus:outline-none focus:ring-2 focus:ring-[#B84A62]/30"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#B84A62] text-white text-sm font-semibold hover:opacity-90 transition-opacity"
                >
                  <Plus className="w-4 h-4" />
                  Save Outing
                </button>
              </form>
            </SectionCard>
          </div>

          {/* Outings History & Breakdown */}
          <div className="lg:col-span-7 space-y-5">
            {summary.typeBreakdown.length > 0 && (
              <SectionCard padding="sm">
                <div className="text-xs font-semibold text-ink mb-2.5">Breakdown by Type</div>
                <div className="flex flex-wrap gap-2">
                  {summary.typeBreakdown.map((item) => (
                    <span
                      key={item.type}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FDF1F4] dark:bg-[#B84A62]/20 text-[#96364B] dark:text-[#F09BB0] text-xs font-semibold tabular-nums"
                    >
                      {item.type}
                      <span className="px-1.5 py-0.5 rounded-full bg-white/80 dark:bg-black/25 text-[10.5px]">
                        {item.count}
                      </span>
                    </span>
                  ))}
                </div>
              </SectionCard>
            )}

            <SectionCard>
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <h3 className="font-display font-bold text-base text-ink">
                  Outings Log ({filteredOutings.length})
                </h3>
                <select
                  value={monthFilter}
                  onChange={(e) => setMonthFilter(e.target.value === 'all' ? 'all' : Number(e.target.value))}
                  className="px-3 py-1.5 rounded-xl border border-borderc bg-surface text-xs font-semibold text-ink"
                >
                  <option value="all">All {PLANNER_YEAR}</option>
                  {MONTH_NAMES.map((m, i) => (
                    <option key={m} value={i + 1}>{m}</option>
                  ))}
                </select>
              </div>

              {filteredOutings.length > 0 ? (
                <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
                  {filteredOutings.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-start justify-between gap-3 p-3.5 rounded-xl bg-surface-muted/55 border border-borderc/70"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-display font-bold text-sm text-ink">
                            {formatDisplayDate(item.date)}
                          </span>
                          <span className="px-2 py-0.5 rounded-md bg-[#FDF1F4] dark:bg-[#B84A62]/25 text-[#96364B] dark:text-[#F09BB0] text-[11px] font-semibold">
                            {item.type}
                          </span>
                        </div>
                        {item.place && (
                          <div className="flex items-center gap-1 text-xs font-medium text-ink/80 mt-1">
                            <MapPin className="w-3 h-3 text-ink-muted shrink-0" />
                            <span>{item.place}</span>
                          </div>
                        )}
                        {item.note && <div className="text-xs text-ink-muted mt-0.5">{item.note}</div>}
                      </div>
                      <button
                        type="button"
                        onClick={() => onChangeOutings(outings.filter((o) => o.id !== item.id))}
                        className="p-1.5 rounded-lg text-ink-muted hover:text-coral-600 hover:bg-coral-50 transition-colors shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-borderc p-10 text-center text-xs text-ink-muted">
                  No outings logged yet for this period.
                </div>
              )}
            </SectionCard>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Parents Visit Form */}
          <div className="lg:col-span-5">
            <SectionCard>
              <div className="flex items-center gap-2.5 mb-4">
                <div className="w-9 h-9 rounded-xl bg-[#EEF2F7] text-[#4C6382] dark:bg-[#4C6382]/30 dark:text-[#C8D8EC] flex items-center justify-center">
                  <Home className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="font-display font-bold text-base text-ink">
                    Log Wife&apos;s Parents Visit
                  </h2>
                  <p className="text-xs text-ink-muted">
                    Select start &amp; return dates — stay days calculate automatically
                  </p>
                </div>
              </div>

              <form onSubmit={handleAddVisit} className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-ink mb-1">From Date *</label>
                    <input
                      type="date"
                      min={`${PLANNER_YEAR}-01-01`}
                      max={`${PLANNER_YEAR}-12-31`}
                      required
                      value={visitStart}
                      onChange={(e) => {
                        setVisitStart(e.target.value);
                        if (visitEnd < e.target.value) setVisitEnd(e.target.value);
                      }}
                      className="w-full px-3 py-2.5 rounded-xl border border-borderc bg-canvas text-ink text-sm focus:outline-none focus:ring-2 focus:ring-[#4C6382]/30"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-ink mb-1">To Date *</label>
                    <input
                      type="date"
                      min={visitStart}
                      max={`${PLANNER_YEAR}-12-31`}
                      required
                      value={visitEnd}
                      onChange={(e) => setVisitEnd(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl border border-borderc bg-canvas text-ink text-sm focus:outline-none focus:ring-2 focus:ring-[#4C6382]/30"
                    />
                  </div>
                </div>

                <div className="px-4 py-2.5 rounded-xl bg-[#EEF2F7] dark:bg-[#4C6382]/25 text-[#374B66] dark:text-[#C8D8EC] text-xs font-semibold flex items-center justify-between">
                  <span>Calculated Stay Duration</span>
                  <span className="font-display font-bold text-sm tabular-nums">
                    {previewDays} {previewDays === 1 ? 'day' : 'days'}
                  </span>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-ink mb-1">Occasion / Note (optional)</label>
                  <input
                    type="text"
                    value={visitNote}
                    onChange={(e) => setVisitNote(e.target.value)}
                    placeholder="e.g. Eid stay, wedding, weekend visit"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-borderc bg-canvas text-ink text-sm focus:outline-none focus:ring-2 focus:ring-[#4C6382]/30"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#4C6382] text-white text-sm font-semibold hover:opacity-90 transition-opacity"
                >
                  <Plus className="w-4 h-4" />
                  Save Visit Record
                </button>
              </form>
            </SectionCard>
          </div>

          {/* Parents Visits History */}
          <div className="lg:col-span-7 space-y-5">
            <div className="grid grid-cols-3 gap-3">
              <SectionCard padding="sm">
                <div className="text-[11px] font-medium text-ink-muted">Total Visits</div>
                <div className="font-display font-bold text-2xl tabular-nums text-ink mt-0.5">
                  {summary.totalVisits}
                </div>
              </SectionCard>
              <SectionCard padding="sm">
                <div className="text-[11px] font-medium text-ink-muted">Total Stay Days</div>
                <div className="font-display font-bold text-2xl tabular-nums text-[#4C6382] dark:text-[#C8D8EC] mt-0.5">
                  {summary.visitDaysTotal}
                </div>
              </SectionCard>
              <SectionCard padding="sm">
                <div className="text-[11px] font-medium text-ink-muted">Avg per Visit</div>
                <div className="font-display font-bold text-2xl tabular-nums text-ink mt-0.5">
                  {summary.avgVisitDays}d
                </div>
              </SectionCard>
            </div>

            <SectionCard>
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <h3 className="font-display font-bold text-base text-ink">
                  Parents Visit History ({filteredVisits.length})
                </h3>
                <select
                  value={monthFilter}
                  onChange={(e) => setMonthFilter(e.target.value === 'all' ? 'all' : Number(e.target.value))}
                  className="px-3 py-1.5 rounded-xl border border-borderc bg-surface text-xs font-semibold text-ink"
                >
                  <option value="all">All {PLANNER_YEAR}</option>
                  {MONTH_NAMES.map((m, i) => (
                    <option key={m} value={i + 1}>{m}</option>
                  ))}
                </select>
              </div>

              {filteredVisits.length > 0 ? (
                <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
                  {filteredVisits.map((v) => {
                    const days = getVisitDays(v.startDate, v.endDate);
                    return (
                      <div
                        key={v.id}
                        className="flex items-start justify-between gap-3 p-3.5 rounded-xl bg-surface-muted/55 border border-borderc/70"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-display font-bold text-sm text-ink">
                              {formatDisplayDate(v.startDate)}
                              {v.endDate !== v.startDate ? ` → ${formatDisplayDate(v.endDate)}` : ''}
                            </span>
                            <span className="px-2 py-0.5 rounded-md bg-[#EEF2F7] dark:bg-[#4C6382]/30 text-[#374B66] dark:text-[#C8D8EC] text-[11px] font-bold tabular-nums">
                              {days} {days === 1 ? 'day' : 'days'} stay
                            </span>
                          </div>
                          {v.note && <div className="text-xs text-ink-muted mt-1">{v.note}</div>}
                        </div>
                        <button
                          type="button"
                          onClick={() => onChangeParentVisits(parentVisits.filter((item) => item.id !== v.id))}
                          className="p-1.5 rounded-lg text-ink-muted hover:text-coral-600 hover:bg-coral-50 transition-colors shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-borderc p-10 text-center text-xs text-ink-muted">
                  No visits recorded yet for this period.
                </div>
              )}
            </SectionCard>
          </div>
        </div>
      )}
    </div>
  );
};
