import React, { useState } from 'react';
import { ExternalLink, Headphones, Minus, Plus, RotateCcw } from 'lucide-react';
import { AudioBook, AudioChapterStatus } from '../../types';
import { getAudioBookCounts, getAudioSummary } from '../../utils/calculations';
import { ProgressRing } from '../ui/ProgressRing';
import { SectionCard } from '../ui/SectionCard';

interface AudioBooksEntryViewProps {
  audioBooks: AudioBook[];
  onChange: (audioBooks: AudioBook[]) => void;
}

export const AudioBooksEntryView: React.FC<AudioBooksEntryViewProps> = ({
  audioBooks,
  onChange,
}) => {
  const [selectedSlot, setSelectedSlot] = useState<number>(1);
  const summary = getAudioSummary(audioBooks);
  const activeBook = audioBooks.find((b) => b.slot === selectedSlot) || audioBooks[0];
  const counts = getAudioBookCounts(activeBook);

  const updateBook = (slot: number, updater: (b: AudioBook) => AudioBook) => {
    onChange(
      audioBooks.map((b) =>
        b.slot === slot ? { ...updater(b), updatedAt: new Date().toISOString().slice(0, 10) } : b
      )
    );
  };

  const setTotalChapters = (newTotalRaw: number) => {
    const newTotal = Math.max(0, Math.min(120, Math.round(newTotalRaw)));
    updateBook(activeBook.slot, (b) => {
      const chapters: AudioChapterStatus[] = Array.from({ length: newTotal }, (_, i) =>
        b.chapters[i] || 'pending'
      );
      return { ...b, totalChapters: newTotal, chapters };
    });
  };

  const toggleChapter = (idx: number) => {
    updateBook(activeBook.slot, (b) => {
      const chapters = [...b.chapters];
      const cur = chapters[idx];
      chapters[idx] =
        cur === 'pending' ? 'recorded' : cur === 'recorded' ? 'uploaded' : 'pending';
      return { ...b, chapters };
    });
  };

  const setCountsBulk = (targetRecordedTotal: number, targetUploaded: number) => {
    updateBook(activeBook.slot, (b) => {
      const total = b.chapters.length;
      const uploaded = Math.max(0, Math.min(total, targetUploaded));
      const recordedTotal = Math.max(uploaded, Math.min(total, targetRecordedTotal));
      const chapters: AudioChapterStatus[] = Array.from({ length: total }, (_, idx) => {
        if (idx < uploaded) return 'uploaded';
        if (idx < recordedTotal) return 'recorded';
        return 'pending';
      });
      return { ...b, chapters };
    });
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-widest text-coral-600 dark:text-coral-100">
            Data Entry · 6 YouTube Audio Books
          </span>
          <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-ink mt-1">
            YouTube Audio Books Studio
          </h1>
          <p className="text-sm text-ink-muted mt-1">
            Enter each book&apos;s total chapters, then track how many are recorded &amp; uploaded to YouTube.
          </p>
        </div>

        <div className="flex items-center gap-3 bg-surface border border-borderc rounded-2xl px-4 py-2.5 shadow-sm">
          <ProgressRing
            percent={summary.annualPercent}
            size={48}
            strokeWidth={5}
            color="#BA5333"
            label={`${summary.annualPercent}%`}
          />
          <div className="text-xs tabular-nums">
            <div className="font-display font-bold text-ink text-sm">
              {summary.totalUploaded} / {summary.totalChapters} Uploaded
            </div>
            <div className="text-ink-muted">{summary.booksCompleted} of 6 books complete</div>
          </div>
        </div>
      </div>

      {/* 6 Book Slots Selector */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
        {audioBooks.map((b) => {
          const c = getAudioBookCounts(b);
          const isSelected = b.slot === activeBook.slot;
          const hasTitle = b.title.trim().length > 0;
          return (
            <button
              key={b.id}
              type="button"
              onClick={() => setSelectedSlot(b.slot)}
              className={`p-3 rounded-2xl border text-left transition-all ${
                isSelected
                  ? 'bg-coral-600 text-white border-coral-600 shadow-sm'
                  : hasTitle
                  ? 'bg-surface border-borderc text-ink hover:bg-surface-muted'
                  : 'bg-surface-muted/50 border-dashed border-borderc text-ink-muted hover:bg-surface-muted'
              }`}
            >
              <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider">
                <span className={isSelected ? 'text-white/80' : 'text-ink-muted'}>Book {b.slot}</span>
                <span className="tabular-nums">{hasTitle ? `${c.uploadPercent}%` : '—'}</span>
              </div>
              <div className="font-display font-bold text-sm truncate mt-1">
                {hasTitle ? b.title : 'Empty Slot'}
              </div>
              <div className={`text-[11px] tabular-nums mt-0.5 ${isSelected ? 'text-white/80' : 'text-ink-muted'}`}>
                {c.total > 0 ? `${c.uploaded}/${c.total} uploaded` : 'Set chapters'}
              </div>
            </button>
          );
        })}
      </div>

      {/* Active Audio Book Editor & Chapter Tracker */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Book Metadata */}
        <div className="lg:col-span-5">
          <SectionCard className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-coral-50 text-coral-600 dark:bg-coral-700/25 dark:text-coral-100 flex items-center justify-center">
                  <Headphones className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="font-display font-bold text-base text-ink">
                    Audio Book Slot {activeBook.slot}
                  </h2>
                  <p className="text-xs text-ink-muted">Book info &amp; total chapter count</p>
                </div>
              </div>
              {activeBook.youtubeUrl && (
                <a
                  href={activeBook.youtubeUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-coral-600 hover:underline"
                >
                  YouTube <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink mb-1">Book Title</label>
              <input
                type="text"
                value={activeBook.title}
                onChange={(e) =>
                  updateBook(activeBook.slot, (b) => ({ ...b, title: e.target.value }))
                }
                placeholder="e.g. Atomic Habits Audio Series"
                className="w-full px-3.5 py-2.5 rounded-xl border border-borderc bg-canvas text-ink text-sm focus:outline-none focus:ring-2 focus:ring-coral-500/30"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink mb-1">Author (optional)</label>
              <input
                type="text"
                value={activeBook.author}
                onChange={(e) =>
                  updateBook(activeBook.slot, (b) => ({ ...b, author: e.target.value }))
                }
                placeholder="Author name"
                className="w-full px-3.5 py-2.5 rounded-xl border border-borderc bg-canvas text-ink text-sm focus:outline-none focus:ring-2 focus:ring-coral-500/30"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink mb-1">Total Chapters</label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setTotalChapters(activeBook.totalChapters - 1)}
                  className="p-2.5 rounded-xl border border-borderc hover:bg-surface-muted text-ink"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <input
                  type="number"
                  min={0}
                  max={120}
                  value={activeBook.totalChapters}
                  onChange={(e) => setTotalChapters(Number(e.target.value) || 0)}
                  className="flex-1 text-center px-3.5 py-2.5 rounded-xl border border-borderc bg-canvas text-ink font-display font-bold text-base tabular-nums focus:outline-none focus:ring-2 focus:ring-coral-500/30"
                />
                <button
                  type="button"
                  onClick={() => setTotalChapters(activeBook.totalChapters + 1)}
                  className="p-2.5 rounded-xl border border-borderc hover:bg-surface-muted text-ink"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
              <p className="text-[11px] text-ink-muted mt-1">
                Changing chapters preserves progress on existing chapters.
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink mb-1">YouTube Playlist URL (optional)</label>
              <input
                type="url"
                value={activeBook.youtubeUrl || ''}
                onChange={(e) =>
                  updateBook(activeBook.slot, (b) => ({ ...b, youtubeUrl: e.target.value }))
                }
                placeholder="https://youtube.com/playlist?list=..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-borderc bg-canvas text-ink text-sm focus:outline-none focus:ring-2 focus:ring-coral-500/30"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink mb-1">Notes (optional)</label>
              <textarea
                rows={2}
                value={activeBook.note || ''}
                onChange={(e) =>
                  updateBook(activeBook.slot, (b) => ({ ...b, note: e.target.value }))
                }
                placeholder="Editing notes, schedule, thumbnail ideas…"
                className="w-full px-3.5 py-2.5 rounded-xl border border-borderc bg-canvas text-ink text-sm focus:outline-none focus:ring-2 focus:ring-coral-500/30 resize-none"
              />
            </div>
          </SectionCard>
        </div>

        {/* Right: Quick Counters & Interactive Chapter Grid */}
        <div className="lg:col-span-7">
          <SectionCard className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h3 className="font-display font-bold text-lg text-ink">
                  Chapter Production Tracker
                </h3>
                <p className="text-xs text-ink-muted">
                  Use quick counters OR click any chapter chip: Pending → Recorded → Uploaded
                </p>
              </div>
              <ProgressRing
                percent={counts.uploadPercent}
                size={70}
                strokeWidth={7}
                color={counts.uploadPercent === 100 ? '#0F6E56' : '#BA5333'}
                label={`${counts.uploadPercent}%`}
              />
            </div>

            {/* Dual Quick Counters */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="p-4 rounded-2xl bg-amberBrand-50/70 dark:bg-amberBrand-700/20 border border-amberBrand-500/25">
                <div className="text-[11px] font-bold uppercase tracking-wider text-amberBrand-700 dark:text-amberBrand-100">
                  Chapters Recorded (incl. Uploaded)
                </div>
                <div className="flex items-center justify-between mt-2.5 gap-2">
                  <button
                    type="button"
                    onClick={() => setCountsBulk(counts.recordedTotal - 1, Math.min(counts.uploaded, counts.recordedTotal - 1))}
                    disabled={counts.recordedTotal <= 0}
                    className="w-9 h-9 rounded-xl bg-surface border border-borderc flex items-center justify-center hover:bg-surface-muted disabled:opacity-40"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <div className="font-display font-extrabold text-2xl tabular-nums text-ink">
                    {counts.recordedTotal}{' '}
                    <span className="text-sm font-medium text-ink-muted">/ {counts.total}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setCountsBulk(counts.recordedTotal + 1, counts.uploaded)}
                    disabled={counts.recordedTotal >= counts.total}
                    className="w-9 h-9 rounded-xl bg-amberBrand-600 text-white flex items-center justify-center hover:bg-amberBrand-700 disabled:opacity-40"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-coral-50/80 dark:bg-coral-700/20 border border-coral-500/25">
                <div className="text-[11px] font-bold uppercase tracking-wider text-coral-700 dark:text-coral-100">
                  Uploaded to YouTube
                </div>
                <div className="flex items-center justify-between mt-2.5 gap-2">
                  <button
                    type="button"
                    onClick={() => setCountsBulk(counts.recordedTotal, counts.uploaded - 1)}
                    disabled={counts.uploaded <= 0}
                    className="w-9 h-9 rounded-xl bg-surface border border-borderc flex items-center justify-center hover:bg-surface-muted disabled:opacity-40"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <div className="font-display font-extrabold text-2xl tabular-nums text-ink">
                    {counts.uploaded}{' '}
                    <span className="text-sm font-medium text-ink-muted">/ {counts.total}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setCountsBulk(Math.max(counts.recordedTotal, counts.uploaded + 1), counts.uploaded + 1)}
                    disabled={counts.uploaded >= counts.total}
                    className="w-9 h-9 rounded-xl bg-coral-600 text-white flex items-center justify-center hover:bg-coral-700 disabled:opacity-40"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Dual-stage progress bar */}
            {counts.total > 0 && (
              <div className="space-y-2">
                <div className="h-3 w-full rounded-full bg-[#EAE5DC] dark:bg-[#23312C] overflow-hidden flex">
                  <div
                    className="h-full transition-all duration-500"
                    style={{
                      width: `${counts.uploadPercent}%`,
                      backgroundColor: counts.uploadPercent === 100 ? '#0F6E56' : '#BA5333',
                    }}
                  />
                  <div
                    className="h-full bg-amberBrand-500 transition-all duration-500"
                    style={{
                      width: `${Math.round((counts.recordedOnly / counts.total) * 100)}%`,
                    }}
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
                  <div className="flex items-center gap-4 tabular-nums">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-coral-500" />
                      Uploaded ({counts.uploaded})
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-amberBrand-500" />
                      Recorded ({counts.recordedOnly})
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#EAE5DC] dark:bg-[#23312C]" />
                      Pending ({counts.pending})
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setCountsBulk(0, 0)}
                    className="inline-flex items-center gap-1 text-ink-muted hover:text-ink font-semibold"
                  >
                    <RotateCcw className="w-3 h-3" /> Reset
                  </button>
                </div>
              </div>
            )}

            {/* Chapter Tiles Grid */}
            {counts.total > 0 ? (
              <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-6 gap-2 pt-1 max-h-[340px] overflow-y-auto pr-1">
                {activeBook.chapters.map((st, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => toggleChapter(idx)}
                    className={`p-2.5 rounded-xl border text-center transition-all active:scale-95 ${
                      st === 'uploaded'
                        ? counts.uploadPercent === 100
                          ? 'bg-emeraldBrand-600 text-white border-emeraldBrand-600'
                          : 'bg-coral-600 text-white border-coral-600'
                        : st === 'recorded'
                        ? 'bg-amberBrand-500 text-white border-amberBrand-500'
                        : 'bg-surface border-borderc text-ink hover:bg-surface-muted'
                    }`}
                  >
                    <div className="font-display font-bold text-xs tabular-nums">Ch {idx + 1}</div>
                    <div
                      className={`text-[10px] font-semibold uppercase mt-0.5 ${
                        st === 'pending' ? 'text-ink-muted' : 'text-white/90'
                      }`}
                    >
                      {st === 'uploaded' ? 'Live' : st === 'recorded' ? 'Rec' : 'Todo'}
                    </div>
                  </button>
                ))}
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-borderc p-10 text-center text-sm text-ink-muted">
                Set the <strong>Total Chapters</strong> count on the left to unlock chapter-by-chapter tracking.
              </div>
            )}
          </SectionCard>
        </div>
      </div>
    </div>
  );
};
