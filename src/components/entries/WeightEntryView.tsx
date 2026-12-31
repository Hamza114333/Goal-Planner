import React, { useState } from 'react';
import { Plus, Scale, Trash2, TrendingDown, TrendingUp } from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { PLANNER_YEAR, WeightGoal } from '../../types';
import { getWeightSummary } from '../../utils/calculations';
import { formatDisplayDate, getDefaultDateIn2027, uid } from '../../utils/dates';
import { ProgressRing } from '../ui/ProgressRing';
import { SectionCard } from '../ui/SectionCard';

interface WeightEntryViewProps {
  weight: WeightGoal;
  onChange: (weight: WeightGoal) => void;
}

const CHART_TOOLTIP_STYLE = {
  backgroundColor: 'var(--bg-surface)',
  border: '1px solid var(--border-color)',
  borderRadius: '12px',
  boxShadow: '0 8px 24px rgba(15, 23, 20, 0.08)',
  color: 'var(--text-primary)',
  fontSize: '12px',
};

export const WeightEntryView: React.FC<WeightEntryViewProps> = ({ weight, onChange }) => {
  const summary = getWeightSummary(weight);

  const [logDate, setLogDate] = useState(getDefaultDateIn2027());
  const [logWeight, setLogWeight] = useState('');
  const [logNote, setLogNote] = useState('');

  const [startInput, setStartInput] = useState(weight.startKg ? String(weight.startKg) : '');
  const [targetInput, setTargetInput] = useState(String(weight.targetKg || 75));

  const handleSaveGoal = (e: React.FormEvent) => {
    e.preventDefault();
    const s = Number(startInput);
    const t = Number(targetInput);
    onChange({
      ...weight,
      startKg: startInput.trim() && s > 0 ? Number(s.toFixed(1)) : null,
      targetKg: t > 0 ? Number(t.toFixed(1)) : 75,
    });
  };

  const handleAddLog = (e: React.FormEvent) => {
    e.preventDefault();
    const kg = Number(logWeight);
    if (!kg || kg <= 20 || kg > 300 || !logDate) return;

    const entry = {
      id: uid('wt'),
      date: logDate,
      weightKg: Number(kg.toFixed(1)),
      note: logNote.trim() || undefined,
    };

    const nextLogs = [...weight.logs.filter((l) => l.date !== logDate), entry].sort((a, b) =>
      a.date.localeCompare(b.date)
    );

    onChange({
      ...weight,
      startKg: weight.startKg !== null ? weight.startKg : entry.weightKg,
      logs: nextLogs,
    });
    if (weight.startKg === null) setStartInput(String(entry.weightKg));
    setLogWeight('');
    setLogNote('');
  };

  const handleDeleteLog = (id: string) => {
    onChange({
      ...weight,
      logs: weight.logs.filter((l) => l.id !== id),
    });
  };

  const yDomain: [number | 'auto', number | 'auto'] =
    summary.chartSeries.length > 0
      ? [
          Math.floor(Math.min(summary.targetKg, ...summary.chartSeries.map((c) => c.weightKg)) - 2),
          Math.ceil(Math.max(summary.targetKg, ...summary.chartSeries.map((c) => c.weightKg)) + 2),
        ]
      : ['auto', 'auto'];

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-widest text-tealBrand-600 dark:text-tealBrand-100">
            Data Entry · Fitness Target
          </span>
          <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-ink mt-1">
            Weight Goal — Target {summary.targetKg} kg
          </h1>
          <p className="text-sm text-ink-muted mt-1">
            Log regular weigh-ins throughout 2027 to track your progress toward {summary.targetKg} kg.
          </p>
        </div>

        <div className="flex items-center gap-3 bg-surface border border-borderc rounded-2xl px-4 py-2.5 shadow-sm">
          <ProgressRing
            percent={summary.progressPercent}
            size={48}
            strokeWidth={5}
            color="#0F6E56"
            label={`${summary.progressPercent}%`}
          />
          <div className="text-xs tabular-nums">
            <div className="font-display font-bold text-ink text-sm">
              {summary.currentKg !== null ? `${summary.currentKg} kg` : 'No logs yet'}
            </div>
            <div className="text-ink-muted">
              {summary.currentKg !== null
                ? `${summary.remainingKg} kg to target`
                : `Goal: ${summary.targetKg} kg`}
            </div>
          </div>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
        {[
          { label: 'Starting Weight', val: summary.startKg !== null ? `${summary.startKg} kg` : '—' },
          { label: 'Current Weight', val: summary.currentKg !== null ? `${summary.currentKg} kg` : '—' },
          { label: 'Target Weight', val: `${summary.targetKg} kg` },
          {
            label: 'Total Change',
            val:
              summary.currentKg !== null && summary.startKg !== null
                ? `${summary.changeKg > 0 ? '+' : ''}${summary.changeKg} kg`
                : '—',
          },
        ].map((card) => (
          <SectionCard key={card.label} padding="sm">
            <div className="text-xs font-medium text-ink-muted">{card.label}</div>
            <div className="font-display font-bold text-2xl tabular-nums text-ink mt-1">
              {card.val}
            </div>
          </SectionCard>
        ))}
      </div>

      {/* Main Split: Forms + Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 space-y-6">
          {/* Log Weigh-In */}
          <SectionCard>
            <div className="flex items-center gap-2.5 mb-4">
              <div className="w-9 h-9 rounded-xl bg-tealBrand-50 text-tealBrand-600 dark:bg-tealBrand-600/25 dark:text-tealBrand-100 flex items-center justify-center">
                <Scale className="w-4 h-4" />
              </div>
              <div>
                <h2 className="font-display font-bold text-base text-ink">Log Weigh-In</h2>
                <p className="text-xs text-ink-muted">Record your current weight in kilograms (kg)</p>
              </div>
            </div>

            <form onSubmit={handleAddLog} className="space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-ink mb-1">Weight (kg) *</label>
                  <input
                    type="number"
                    step="0.1"
                    min={20}
                    max={300}
                    required
                    value={logWeight}
                    onChange={(e) => setLogWeight(e.target.value)}
                    placeholder="e.g. 84.5"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-borderc bg-canvas text-ink text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-tealBrand-500/35"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-ink mb-1">Date *</label>
                  <input
                    type="date"
                    min={`${PLANNER_YEAR}-01-01`}
                    max={`${PLANNER_YEAR}-12-31`}
                    required
                    value={logDate}
                    onChange={(e) => setLogDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-borderc bg-canvas text-ink text-sm focus:outline-none focus:ring-2 focus:ring-tealBrand-500/35"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink mb-1">Note (optional)</label>
                <input
                  type="text"
                  value={logNote}
                  onChange={(e) => setLogNote(e.target.value)}
                  placeholder="e.g. Morning empty stomach"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-borderc bg-canvas text-ink text-sm focus:outline-none focus:ring-2 focus:ring-tealBrand-500/35"
                />
              </div>

              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-tealBrand-600 text-white text-sm font-semibold hover:bg-tealBrand-500 transition-colors"
              >
                <Plus className="w-4 h-4" />
                Save Weight Entry
              </button>
            </form>
          </SectionCard>

          {/* Goal Settings */}
          <SectionCard>
            <h3 className="font-display font-bold text-sm text-ink mb-3">Goal Settings</h3>
            <form onSubmit={handleSaveGoal} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-ink mb-1">Start Weight (kg)</label>
                  <input
                    type="number"
                    step="0.1"
                    min={20}
                    max={300}
                    value={startInput}
                    onChange={(e) => setStartInput(e.target.value)}
                    placeholder="Auto from 1st log"
                    className="w-full px-3 py-2 rounded-xl border border-borderc bg-canvas text-ink text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-tealBrand-500/35"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-ink mb-1">Target Weight (kg)</label>
                  <input
                    type="number"
                    step="0.1"
                    min={20}
                    max={300}
                    required
                    value={targetInput}
                    onChange={(e) => setTargetInput(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-borderc bg-canvas text-ink text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-tealBrand-500/35"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl border border-borderc hover:bg-surface-muted text-xs font-semibold text-ink transition-colors"
              >
                Update Goal Targets
              </button>
            </form>
          </SectionCard>
        </div>

        {/* Right: Trend Chart */}
        <div className="lg:col-span-7">
          <SectionCard className="h-full flex flex-col">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div>
                <h2 className="font-display font-bold text-lg text-ink">Weight Trend Chart</h2>
                <p className="text-xs text-ink-muted">
                  Dashed emerald line marks your {summary.targetKg} kg target
                </p>
              </div>
              {summary.currentKg !== null && summary.startKg !== null && (
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full bg-tealBrand-50 text-tealBrand-600 dark:bg-tealBrand-600/25 dark:text-tealBrand-100">
                  {summary.changeKg <= 0 ? (
                    <TrendingDown className="w-3.5 h-3.5" />
                  ) : (
                    <TrendingUp className="w-3.5 h-3.5" />
                  )}
                  {summary.remainingKg} kg remaining
                </span>
              )}
            </div>

            {summary.chartSeries.length > 0 ? (
              <div className="h-[290px] w-full flex-1">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={summary.chartSeries} margin={{ top: 12, right: 16, left: -16, bottom: 0 }}>
                    <defs>
                      <linearGradient id="wtGradEntry" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#197575" stopOpacity={0.28} />
                        <stop offset="95%" stopColor="#197575" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" vertical={false} />
                    <XAxis dataKey="label" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis domain={yDomain} tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
                    <Tooltip
                      contentStyle={CHART_TOOLTIP_STYLE}
                      formatter={(val: number) => [`${val} kg`, 'Weight']}
                    />
                    <ReferenceLine
                      y={summary.targetKg}
                      stroke="#0F6E56"
                      strokeDasharray="6 4"
                      strokeWidth={2}
                      label={{
                        value: `Target ${summary.targetKg} kg`,
                        fill: '#0F6E56',
                        fontSize: 11,
                        position: 'insideTopRight',
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="weightKg"
                      stroke="#197575"
                      strokeWidth={2.5}
                      fill="url(#wtGradEntry)"
                      dot={{ r: 4, fill: '#197575', strokeWidth: 2, stroke: 'var(--bg-surface)' }}
                      activeDot={{ r: 6 }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="flex-1 min-h-[240px] rounded-2xl border border-dashed border-borderc flex items-center justify-center p-6 text-center text-sm text-ink-muted">
                Log your first weigh-in on the left to start drawing your {summary.targetKg} kg progress curve.
              </div>
            )}
          </SectionCard>
        </div>
      </div>

      {/* History List */}
      <SectionCard>
        <h3 className="font-display font-bold text-base text-ink mb-4">
          Weigh-In History ({summary.sortedLogs.length})
        </h3>
        {summary.sortedLogs.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {[...summary.sortedLogs].reverse().map((log) => (
              <div
                key={log.id}
                className="flex items-center justify-between gap-3 p-3 rounded-xl bg-surface-muted/55 border border-borderc/70"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-display font-bold text-base tabular-nums text-ink">
                      {log.weightKg} kg
                    </span>
                    <span className="text-[11px] text-ink-muted">· {formatDisplayDate(log.date)}</span>
                  </div>
                  {log.note && <div className="text-xs text-ink-muted truncate mt-0.5">{log.note}</div>}
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteLog(log.id)}
                  className="p-1.5 rounded-lg text-ink-muted hover:text-coral-600 hover:bg-coral-50 transition-colors shrink-0"
                  title="Delete entry"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-borderc p-8 text-center text-xs text-ink-muted">
            No weight entries recorded yet.
          </div>
        )}
      </SectionCard>
    </div>
  );
};
