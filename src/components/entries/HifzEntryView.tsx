import React, { useState } from 'react';
import { CheckCheck, RotateCcw, ScrollText } from 'lucide-react';
import {
  HifzPageStatus,
  HifzPara,
  JUZ_NAMES,
  PAGES_PER_PARA,
} from '../../types';
import { getHifzSummary } from '../../utils/calculations';
import { ProgressRing } from '../ui/ProgressRing';
import { SectionCard } from '../ui/SectionCard';

interface HifzEntryViewProps {
  hifz: HifzPara[];
  onChange: (hifz: HifzPara[]) => void;
}

export const HifzEntryView: React.FC<HifzEntryViewProps> = ({ hifz, onChange }) => {
  const [selectedSlot, setSelectedSlot] = useState<number>(1);
  const summary = getHifzSummary(hifz);
  const activePara = hifz.find((p) => p.slot === selectedSlot) || hifz[0];

  const updatePara = (slot: number, updater: (p: HifzPara) => HifzPara) => {
    onChange(
      hifz.map((p) =>
        p.slot === slot ? { ...updater(p), updatedAt: new Date().toISOString().slice(0, 10) } : p
      )
    );
  };

  const togglePage = (pageIdx: number) => {
    updatePara(activePara.slot, (p) => {
      const next = [...p.pages];
      const cur = next[pageIdx];
      next[pageIdx] =
        cur === 'pending' ? 'memorized' : cur === 'memorized' ? 'in_progress' : 'pending';
      return { ...p, pages: next };
    });
  };

  const markUpToPage = (count: number) => {
    const safe = Math.max(0, Math.min(PAGES_PER_PARA, count));
    updatePara(activePara.slot, (p) => ({
      ...p,
      pages: p.pages.map((_, idx) => (idx < safe ? 'memorized' : 'pending')),
    }));
  };

  const memorizedInActive = activePara.pages.filter((s) => s === 'memorized').length;
  const activePct = Math.round((memorizedInActive / PAGES_PER_PARA) * 100);

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-widest text-emeraldBrand-700 dark:text-emeraldBrand-200">
            Data Entry · 10 Paras × 18 Pages
          </span>
          <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-ink mt-1">
            Quran Hifz Tracker
          </h1>
          <p className="text-sm text-ink-muted mt-1">
            Customize which 10 Paras you are memorizing in 2027 and mark each of the 18 pages.
          </p>
        </div>

        <div className="flex items-center gap-3 bg-surface border border-borderc rounded-2xl px-4 py-2.5 shadow-sm">
          <ProgressRing
            percent={summary.percent}
            size={48}
            strokeWidth={5}
            color="#0F6E56"
            label={`${summary.percent}%`}
          />
          <div className="text-xs tabular-nums">
            <div className="font-display font-bold text-ink text-sm">
              {summary.memorizedPages} / 180 Pages
            </div>
            <div className="text-ink-muted">{summary.completedParas} of 10 Paras complete</div>
          </div>
        </div>
      </div>

      {/* 10 Para Selector Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
        {hifz.map((p) => {
          const mem = p.pages.filter((s) => s === 'memorized').length;
          const isSelected = p.slot === activePara.slot;
          const isDone = mem === PAGES_PER_PARA;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => setSelectedSlot(p.slot)}
              className={`p-3 rounded-2xl border text-left transition-all ${
                isSelected
                  ? 'bg-emeraldBrand-600 text-white border-emeraldBrand-600 shadow-sm'
                  : isDone
                  ? 'bg-emeraldBrand-50 dark:bg-emeraldBrand-900/25 border-emeraldBrand-200 dark:border-emeraldBrand-700/60 text-ink'
                  : 'bg-surface border-borderc text-ink hover:bg-surface-muted'
              }`}
            >
              <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider">
                <span className={isSelected ? 'text-white/75' : 'text-ink-muted'}>
                  Slot {p.slot}
                </span>
                <span className="tabular-nums">{mem}/18</span>
              </div>
              <div className="font-display font-bold text-sm mt-1">Para {p.paraNumber}</div>
              <div className={`text-[11px] truncate ${isSelected ? 'text-white/80' : 'text-ink-muted'}`}>
                {p.title}
              </div>
              <div className={`mt-2 h-1.5 rounded-full overflow-hidden ${isSelected ? 'bg-white/25' : 'bg-surface-muted'}`}>
                <div
                  className={`h-full rounded-full transition-all ${isSelected ? 'bg-white' : 'bg-emeraldBrand-600'}`}
                  style={{ width: `${Math.round((mem / PAGES_PER_PARA) * 100)}%` }}
                />
              </div>
            </button>
          );
        })}
      </div>

      {/* Selected Para Editor & 18-Page Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8">
          <SectionCard>
            <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emeraldBrand-50 text-emeraldBrand-700 dark:bg-emeraldBrand-900/40 dark:text-emeraldBrand-200 flex items-center justify-center">
                  <ScrollText className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-display font-bold text-xl text-ink">
                    Para {activePara.paraNumber} — {activePara.title}
                  </h2>
                  <p className="text-xs text-ink-muted">
                    Click any page tile to cycle: Pending → Memorized → In Progress
                  </p>
                </div>
              </div>
              <ProgressRing
                percent={activePct}
                size={68}
                strokeWidth={7}
                color="#0F6E56"
                label={`${activePct}%`}
              />
            </div>

            {/* Quick range slider */}
            <div className="mb-5 p-4 rounded-2xl bg-surface-muted/50 border border-borderc/80 flex flex-col sm:flex-row sm:items-center gap-4">
              <div className="flex-1">
                <div className="flex items-center justify-between text-xs font-semibold mb-1.5">
                  <span className="text-ink">Quick Set Memorized Pages (1 – 18)</span>
                  <span className="text-emeraldBrand-700 dark:text-emeraldBrand-200 tabular-nums">
                    {memorizedInActive} / 18 pages
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={PAGES_PER_PARA}
                  value={memorizedInActive}
                  onChange={(e) => markUpToPage(Number(e.target.value))}
                  className="w-full accent-emeraldBrand-600 cursor-pointer"
                />
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => markUpToPage(PAGES_PER_PARA)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emeraldBrand-600 text-white text-xs font-semibold hover:bg-emeraldBrand-700 transition-colors"
                >
                  <CheckCheck className="w-3.5 h-3.5" />
                  Complete Para
                </button>
                <button
                  type="button"
                  onClick={() => markUpToPage(0)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-borderc text-ink-muted hover:bg-surface-muted text-xs font-semibold transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset
                </button>
              </div>
            </div>

            {/* 18 Interactive Page Tiles */}
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
              {activePara.pages.map((state: HifzPageStatus, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => togglePage(idx)}
                  className={`p-3 rounded-xl border text-center transition-all active:scale-95 ${
                    state === 'memorized'
                      ? 'bg-emeraldBrand-600 text-white border-emeraldBrand-600 shadow-sm'
                      : state === 'in_progress'
                      ? 'bg-amberBrand-500 text-white border-amberBrand-500 shadow-sm'
                      : 'bg-surface border-borderc text-ink hover:bg-surface-muted'
                  }`}
                >
                  <div className="font-display font-bold text-base tabular-nums">
                    Pg {idx + 1}
                  </div>
                  <div
                    className={`text-[10px] font-semibold uppercase tracking-wide mt-0.5 ${
                      state === 'pending' ? 'text-ink-muted' : 'text-white/90'
                    }`}
                  >
                    {state === 'memorized' ? 'Done' : state === 'in_progress' ? 'Active' : 'Pending'}
                  </div>
                </button>
              ))}
            </div>
          </SectionCard>
        </div>

        {/* Right: Para Settings & Notes */}
        <div className="lg:col-span-4">
          <SectionCard className="space-y-4">
            <div>
              <h3 className="font-display font-bold text-base text-ink">
                Slot {activePara.slot} Details
              </h3>
              <p className="text-xs text-ink-muted">Choose any Para (1–30) for this slot</p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink mb-1.5">Quran Para (Juz)</label>
              <select
                value={activePara.paraNumber}
                onChange={(e) => {
                  const num = Number(e.target.value);
                  updatePara(activePara.slot, (p) => ({
                    ...p,
                    paraNumber: num,
                    title: JUZ_NAMES[num] || `Para ${num}`,
                  }));
                }}
                className="w-full px-3.5 py-2.5 rounded-xl border border-borderc bg-canvas text-ink text-sm focus:outline-none focus:ring-2 focus:ring-emeraldBrand-500/35"
              >
                {Array.from({ length: 30 }, (_, i) => i + 1).map((num) => (
                  <option key={num} value={num}>
                    Para {num} — {JUZ_NAMES[num]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink mb-1.5">Display Label</label>
              <input
                type="text"
                value={activePara.title}
                onChange={(e) =>
                  updatePara(activePara.slot, (p) => ({ ...p, title: e.target.value }))
                }
                className="w-full px-3.5 py-2.5 rounded-xl border border-borderc bg-canvas text-ink text-sm focus:outline-none focus:ring-2 focus:ring-emeraldBrand-500/35"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink mb-1.5">
                Sabaq / Revision Notes
              </label>
              <textarea
                rows={4}
                value={activePara.notes}
                onChange={(e) =>
                  updatePara(activePara.slot, (p) => ({ ...p, notes: e.target.value }))
                }
                placeholder="Write revision notes, tough ayahs, or target completion date…"
                className="w-full px-3.5 py-2.5 rounded-xl border border-borderc bg-canvas text-ink text-sm focus:outline-none focus:ring-2 focus:ring-emeraldBrand-500/35 resize-none"
              />
            </div>
          </SectionCard>
        </div>
      </div>
    </div>
  );
};
