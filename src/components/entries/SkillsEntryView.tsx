import React, { useEffect, useState } from 'react';
import { GraduationCap } from 'lucide-react';
import {
  MONTH_NAMES,
  MONTH_SHORT,
  PLANNER_YEAR,
  SKILL_CATEGORIES,
  SkillCategory,
  SkillEntry,
  SkillStatus,
} from '../../types';
import { getSkillsSummary } from '../../utils/calculations';
import { ProgressRing } from '../ui/ProgressRing';
import { SectionCard } from '../ui/SectionCard';

interface SkillsEntryViewProps {
  skills: SkillEntry[];
  initialMonth?: number;
  onChange: (skills: SkillEntry[]) => void;
}

const STATUS_META: { value: SkillStatus; label: string; activeCls: string }[] = [
  {
    value: 'planned',
    label: 'Planned',
    activeCls: 'bg-surface-muted text-ink border-borderc ring-1 ring-ink/15',
  },
  {
    value: 'learning',
    label: 'Learning',
    activeCls: 'bg-amberBrand-500 text-white border-amberBrand-500',
  },
  {
    value: 'learned',
    label: 'Learned ✓',
    activeCls: 'bg-emeraldBrand-600 text-white border-emeraldBrand-600',
  },
];

export const SkillsEntryView: React.FC<SkillsEntryViewProps> = ({
  skills,
  initialMonth,
  onChange,
}) => {
  const [selectedMonth, setSelectedMonth] = useState<number>(initialMonth || 1);

  useEffect(() => {
    if (initialMonth && initialMonth >= 1 && initialMonth <= 12) {
      setSelectedMonth(initialMonth);
    }
  }, [initialMonth]);

  const summary = getSkillsSummary(skills);
  const monthSkills = skills
    .filter((s) => s.month === selectedMonth)
    .sort((a, b) => a.slot - b.slot);

  const updateSkill = (id: string, patch: Partial<SkillEntry>) => {
    onChange(
      skills.map((s) =>
        s.id === id
          ? { ...s, ...patch, updatedAt: new Date().toISOString().slice(0, 10) }
          : s
      )
    );
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-widest text-[#4A5596] dark:text-[#B9C1F2]">
            Data Entry · 2 New Skills Every Month
          </span>
          <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-ink mt-1">
            Monthly New Skills Tracker
          </h1>
          <p className="text-sm text-ink-muted mt-1">
            Record the 2 new skills you learn each month in {PLANNER_YEAR} and capture your key takeaways.
          </p>
        </div>

        <div className="flex items-center gap-3 bg-surface border border-borderc rounded-2xl px-4 py-2.5 shadow-sm">
          <ProgressRing
            percent={summary.annualPercent}
            size={48}
            strokeWidth={5}
            color="#4A5596"
            label={`${summary.annualPercent}%`}
          />
          <div className="text-xs tabular-nums">
            <div className="font-display font-bold text-ink text-sm">
              {summary.learnedCount} / {summary.targetTotal} Learned
            </div>
            <div className="text-ink-muted">{summary.learningCount} currently learning</div>
          </div>
        </div>
      </div>

      {/* 12-Month Selector Strip */}
      <div className="grid grid-cols-3 sm:grid-cols-6 lg:grid-cols-12 gap-2">
        {MONTH_SHORT.map((mLabel, idx) => {
          const m = idx + 1;
          const mSlots = skills.filter((s) => s.month === m && s.name.trim().length > 0);
          const done = mSlots.filter((s) => s.status === 'learned').length;
          const isSelected = selectedMonth === m;
          return (
            <button
              key={mLabel}
              type="button"
              onClick={() => setSelectedMonth(m)}
              className={`p-2.5 rounded-xl border text-center transition-all ${
                isSelected
                  ? 'bg-[#4A5596] text-white border-[#4A5596] shadow-sm'
                  : done === 2
                  ? 'bg-emeraldBrand-50 dark:bg-emeraldBrand-900/25 border-emeraldBrand-200 dark:border-emeraldBrand-700/60 text-ink'
                  : 'bg-surface border-borderc text-ink hover:bg-surface-muted'
              }`}
            >
              <div className="text-xs font-bold">{mLabel}</div>
              <div
                className={`text-[10.5px] mt-0.5 tabular-nums ${
                  isSelected ? 'text-white/85' : 'text-ink-muted'
                }`}
              >
                {done}/2
              </div>
            </button>
          );
        })}
      </div>

      {/* 2 Skill Cards for Selected Month */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {monthSkills.map((skill) => (
          <SectionCard key={skill.id} className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#EEF0F9] text-[#4A5596] dark:bg-[#4A5596]/30 dark:text-[#B9C1F2] flex items-center justify-center">
                  <GraduationCap className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="font-display font-bold text-base text-ink">
                    {MONTH_NAMES[selectedMonth - 1]} — Skill #{skill.slot}
                  </h2>
                  <p className="text-xs text-ink-muted">What new skill did you learn this month?</p>
                </div>
              </div>
              <span
                className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                  skill.status === 'learned'
                    ? 'bg-emeraldBrand-50 text-emeraldBrand-700 dark:bg-emeraldBrand-900/40 dark:text-emeraldBrand-200'
                    : skill.status === 'learning'
                    ? 'bg-amberBrand-50 text-amberBrand-700 dark:bg-amberBrand-700/25 dark:text-amberBrand-100'
                    : 'bg-surface-muted text-ink-muted'
                }`}
              >
                {skill.status === 'learned' ? 'Completed' : skill.status === 'learning' ? 'In Progress' : 'Planned'}
              </span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink mb-1">Skill Name</label>
              <input
                type="text"
                value={skill.name}
                onChange={(e) => updateSkill(skill.id, { name: e.target.value })}
                placeholder="e.g. Audio Editing, Touch Typing, Excel PivotTables…"
                className="w-full px-3.5 py-2.5 rounded-xl border border-borderc bg-canvas text-ink text-sm focus:outline-none focus:ring-2 focus:ring-[#4A5596]/35"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-semibold text-ink mb-1">Category</label>
                <select
                  value={skill.category}
                  onChange={(e) =>
                    updateSkill(skill.id, { category: e.target.value as SkillCategory })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-borderc bg-canvas text-ink text-sm focus:outline-none focus:ring-2 focus:ring-[#4A5596]/35"
                >
                  {SKILL_CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink mb-1">Status</label>
                <div className="grid grid-cols-3 gap-1.5">
                  {STATUS_META.map((st) => (
                    <button
                      key={st.value}
                      type="button"
                      onClick={() => updateSkill(skill.id, { status: st.value })}
                      className={`px-2 py-2 rounded-xl text-[11px] font-semibold border transition-all ${
                        skill.status === st.value
                          ? st.activeCls
                          : 'bg-surface text-ink-muted border-borderc hover:text-ink'
                      }`}
                    >
                      {st.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink mb-1">
                What I Learned / Key Takeaway
              </label>
              <textarea
                rows={3}
                value={skill.takeaway}
                onChange={(e) => updateSkill(skill.id, { takeaway: e.target.value })}
                placeholder="Write a short summary of what you practiced or learned…"
                className="w-full px-3.5 py-2.5 rounded-xl border border-borderc bg-canvas text-ink text-sm focus:outline-none focus:ring-2 focus:ring-[#4A5596]/35 resize-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink mb-1">Course / Resource Link (optional)</label>
              <input
                type="url"
                value={skill.resourceUrl || ''}
                onChange={(e) => updateSkill(skill.id, { resourceUrl: e.target.value })}
                placeholder="https://..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-borderc bg-canvas text-ink text-sm focus:outline-none focus:ring-2 focus:ring-[#4A5596]/35"
              />
            </div>
          </SectionCard>
        ))}
      </div>

      {/* Annual Summary List */}
      <SectionCard>
        <h3 className="font-display font-bold text-base text-ink mb-4">
          {PLANNER_YEAR} Skills Roadmap ({summary.totalNamed} / 24 filled)
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {summary.monthly.map((m) => (
            <button
              key={m.month}
              type="button"
              onClick={() => setSelectedMonth(m.month)}
              className={`text-left p-3.5 rounded-2xl border transition-all hover:shadow-card-hover ${
                selectedMonth === m.month
                  ? 'border-[#4A5596] bg-[#EEF0F9]/45 dark:bg-[#4A5596]/15'
                  : 'border-borderc bg-surface'
              }`}
            >
              <div className="text-[11px] font-bold uppercase tracking-wider text-ink-muted mb-2">
                {MONTH_NAMES[m.month - 1]}
              </div>
              <div className="space-y-1.5">
                {m.slots.map((s) => (
                  <div key={s.id} className="flex items-center gap-2 text-xs">
                    <span
                      className={`w-2 h-2 rounded-full shrink-0 ${
                        s.name.trim() && s.status === 'learned'
                          ? 'bg-emeraldBrand-600'
                          : s.name.trim() && s.status === 'learning'
                          ? 'bg-amberBrand-500'
                          : 'bg-[#DDD7CC] dark:bg-[#2B3B35]'
                      }`}
                    />
                    <span className={`truncate ${s.name.trim() ? 'text-ink font-medium' : 'text-ink-muted italic'}`}>
                      {s.name.trim() || `Skill ${s.slot} empty`}
                    </span>
                  </div>
                ))}
              </div>
            </button>
          ))}
        </div>
      </SectionCard>
    </div>
  );
};
