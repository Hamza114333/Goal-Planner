import React, { useEffect, useState } from 'react';
import { BookOpen, Edit3, Plus, Trash2, Check, X } from 'lucide-react';
import { BOOK_COLORS, Book, MONTH_NAMES, MONTH_SHORT, PLANNER_YEAR } from '../../types';
import { getBookPagesRead, getBookPercent } from '../../utils/calculations';
import { formatDateISO, formatDisplayDate, getDefaultDateIn2027, uid } from '../../utils/dates';
import { ProgressRing } from '../ui/ProgressRing';
import { SectionCard } from '../ui/SectionCard';

interface BooksEntryViewProps {
  books: Book[];
  initialMonth?: number;
  onChange: (books: Book[]) => void;
}

export const BooksEntryView: React.FC<BooksEntryViewProps> = ({
  books,
  initialMonth,
  onChange,
}) => {
  const [selectedMonth, setSelectedMonth] = useState<number>(initialMonth || 1);
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [totalPages, setTotalPages] = useState('250');
  const [color, setColor] = useState(BOOK_COLORS[0]);
  const [editingBookId, setEditingBookId] = useState<string | null>(null);

  // Add reading progress log
  const [logMode, setLogMode] = useState<'add' | 'set'>('add');
  const [logValue, setLogValue] = useState('');
  const [logDate, setLogDate] = useState(getDefaultDateIn2027());
  const [logNote, setLogNote] = useState('');

  useEffect(() => {
    if (initialMonth && initialMonth >= 1 && initialMonth <= 12) {
      setSelectedMonth(initialMonth);
    }
  }, [initialMonth]);

  const activeBook = books.find((b) => b.month === selectedMonth);

  useEffect(() => {
    if (activeBook && editingBookId === activeBook.id) {
      setTitle(activeBook.title);
      setAuthor(activeBook.author);
      setTotalPages(String(activeBook.totalPages));
      setColor(activeBook.color);
    } else if (!activeBook) {
      setEditingBookId(null);
      setTitle('');
      setAuthor('');
      setTotalPages('250');
      setColor(BOOK_COLORS[(selectedMonth - 1) % BOOK_COLORS.length]);
    }
  }, [activeBook, editingBookId, selectedMonth]);

  const handleSelectMonth = (m: number) => {
    setSelectedMonth(m);
    setEditingBookId(null);
    setLogDate(formatDateISO(PLANNER_YEAR, m, 1));
    setLogValue('');
    setLogNote('');
  };

  const handleSaveBook = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    const pagesNum = Math.max(1, Math.round(Number(totalPages) || 0));
    if (!cleanTitle || pagesNum <= 0) return;

    if (activeBook && editingBookId === activeBook.id) {
      const updated = books.map((b) =>
        b.id === activeBook.id
          ? { ...b, title: cleanTitle, author: author.trim(), totalPages: pagesNum, color }
          : b
      );
      onChange(updated);
      setEditingBookId(null);
    } else if (!activeBook) {
      const newBook: Book = {
        id: uid('book'),
        month: selectedMonth,
        title: cleanTitle,
        author: author.trim(),
        totalPages: pagesNum,
        color,
        logs: [],
      };
      onChange([...books, newBook].sort((a, b) => a.month - b.month));
    }
    setTitle('');
    setAuthor('');
  };

  const handleDeleteBook = (bookId: string) => {
    if (!confirm('Remove this book and its reading logs?')) return;
    onChange(books.filter((b) => b.id !== bookId));
    setEditingBookId(null);
  };

  const handleAddLog = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeBook) return;
    const num = Math.round(Number(logValue) || 0);
    if (logMode === 'add' && num <= 0) return;

    const currentRead = getBookPagesRead(activeBook);
    const pagesAdded =
      logMode === 'add'
        ? Math.min(num, Math.max(0, activeBook.totalPages - currentRead))
        : Math.max(0, Math.min(activeBook.totalPages, num)) - currentRead;

    if (pagesAdded === 0) return;

    const nextLog = {
      id: uid('blog'),
      date: logDate,
      pagesAdded,
      note:
        logNote.trim() ||
        (logMode === 'set' ? `Updated total to ${currentRead + pagesAdded} pages` : undefined),
    };

    onChange(
      books.map((b) => (b.id === activeBook.id ? { ...b, logs: [nextLog, ...b.logs] } : b))
    );
    setLogValue('');
    setLogNote('');
  };

  const handleDeleteLog = (logId: string) => {
    if (!activeBook) return;
    onChange(
      books.map((b) =>
        b.id === activeBook.id ? { ...b, logs: b.logs.filter((l) => l.id !== logId) } : b
      )
    );
  };

  const pagesRead = activeBook ? getBookPagesRead(activeBook) : 0;
  const pct = activeBook ? getBookPercent(activeBook) : 0;
  const remaining = activeBook ? Math.max(0, activeBook.totalPages - pagesRead) : 0;

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-widest text-sapphire-600 dark:text-sapphire-100">
            Data Entry · 1 Book Per Month
          </span>
          <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-ink mt-1">
            Books Reading Manager
          </h1>
          <p className="text-sm text-ink-muted mt-1">
            Select a month to add its book &amp; total pages, then keep logging pages read over time.
          </p>
        </div>
        <div className="text-sm font-semibold text-ink-muted tabular-nums bg-surface border border-borderc rounded-xl px-4 py-2">
          {books.filter((b) => getBookPercent(b) >= 100).length} / 12 books completed
        </div>
      </div>

      {/* 12-Month Selector Pills */}
      <div className="grid grid-cols-3 sm:grid-cols-6 lg:grid-cols-12 gap-2">
        {MONTH_SHORT.map((mLabel, idx) => {
          const m = idx + 1;
          const b = books.find((item) => item.month === m);
          const mPct = b ? getBookPercent(b) : 0;
          const isSelected = selectedMonth === m;
          return (
            <button
              key={mLabel}
              type="button"
              onClick={() => handleSelectMonth(m)}
              className={`p-2.5 rounded-xl border text-center transition-all ${
                isSelected
                  ? 'bg-sapphire-600 text-white border-sapphire-600 shadow-sm'
                  : b
                  ? 'bg-surface border-borderc text-ink hover:bg-surface-muted'
                  : 'bg-surface-muted/50 border-dashed border-borderc text-ink-muted hover:bg-surface-muted'
              }`}
            >
              <div className="text-xs font-bold">{mLabel}</div>
              <div className={`text-[10.5px] mt-0.5 tabular-nums ${isSelected ? 'text-white/85' : 'text-ink-muted'}`}>
                {b ? `${mPct}%` : '—'}
              </div>
            </button>
          );
        })}
      </div>

      {/* Active Month Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Book Details / Add Form OR Live Progress + Add Pages */}
        <div className="lg:col-span-7 space-y-6">
          {!activeBook || editingBookId === activeBook.id ? (
            <SectionCard>
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-sapphire-50 text-sapphire-600 dark:bg-sapphire-700/25 dark:text-sapphire-100 flex items-center justify-center">
                    <BookOpen className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 className="font-display font-bold text-lg text-ink">
                      {editingBookId ? `Edit ${MONTH_NAMES[selectedMonth - 1]} Book` : `Add ${MONTH_NAMES[selectedMonth - 1]} ${PLANNER_YEAR} Book`}
                    </h2>
                    <p className="text-xs text-ink-muted">Enter the book name and total pages</p>
                  </div>
                </div>
                {editingBookId && (
                  <button
                    type="button"
                    onClick={() => setEditingBookId(null)}
                    className="p-1.5 rounded-lg hover:bg-surface-muted text-ink-muted"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              <form onSubmit={handleSaveBook} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-ink mb-1.5">Book Title *</label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Atomic Habits, The Productive Muslim…"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-borderc bg-canvas text-ink text-sm focus:outline-none focus:ring-2 focus:ring-sapphire-500/35"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-ink mb-1.5">Author (optional)</label>
                    <input
                      type="text"
                      value={author}
                      onChange={(e) => setAuthor(e.target.value)}
                      placeholder="Author name"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-borderc bg-canvas text-ink text-sm focus:outline-none focus:ring-2 focus:ring-sapphire-500/35"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-ink mb-1.5">Total Pages *</label>
                    <input
                      type="number"
                      min={1}
                      max={5000}
                      required
                      value={totalPages}
                      onChange={(e) => setTotalPages(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-borderc bg-canvas text-ink text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-sapphire-500/35"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-ink mb-2">Spine Color</label>
                  <div className="flex flex-wrap gap-2">
                    {BOOK_COLORS.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setColor(c)}
                        style={{ backgroundColor: c }}
                        className={`w-7 h-7 rounded-full transition-transform flex items-center justify-center ${
                          color === c ? 'scale-110 ring-2 ring-offset-2 ring-ink/40' : 'opacity-80 hover:opacity-100'
                        }`}
                      >
                        {color === c && <Check className="w-3.5 h-3.5 text-white" />}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-2.5 pt-2">
                  <button
                    type="submit"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-sapphire-600 text-white text-sm font-semibold hover:bg-sapphire-700 transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                    {editingBookId ? 'Save Changes' : 'Save Book'}
                  </button>
                </div>
              </form>
            </SectionCard>
          ) : (
            <>
              <SectionCard>
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex items-center gap-4 min-w-0">
                    <ProgressRing
                      percent={pct}
                      size={92}
                      strokeWidth={9}
                      color={pct >= 100 ? '#0F6E56' : activeBook.color}
                      sublabel="DONE"
                    />
                    <div className="min-w-0">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                        {MONTH_NAMES[activeBook.month - 1]} {PLANNER_YEAR}
                      </span>
                      <h2 className="font-display font-bold text-xl text-ink leading-tight mt-0.5">
                        {activeBook.title}
                      </h2>
                      {activeBook.author && (
                        <p className="text-sm text-ink-muted mt-0.5">{activeBook.author}</p>
                      )}
                      <div className="flex flex-wrap gap-3 mt-2 text-xs tabular-nums">
                        <span className="font-semibold text-ink">{pagesRead} read</span>
                        <span className="text-ink-muted">of {activeBook.totalPages} pages</span>
                        <span className="text-amberBrand-700 dark:text-amberBrand-100 font-semibold">
                          {remaining} remaining
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setEditingBookId(activeBook.id)}
                      className="p-2 rounded-xl border border-borderc hover:bg-surface-muted text-ink-muted hover:text-ink transition-colors"
                      title="Edit book details"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteBook(activeBook.id)}
                      className="p-2 rounded-xl border border-borderc hover:bg-coral-50 hover:text-coral-600 text-ink-muted transition-colors"
                      title="Delete book"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="mt-5 h-3 w-full rounded-full bg-surface-muted overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${pct}%`,
                      backgroundColor: pct >= 100 ? '#0F6E56' : activeBook.color,
                    }}
                  />
                </div>
              </SectionCard>

              {/* Log Pages Form */}
              <SectionCard>
                <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                  <div>
                    <h3 className="font-display font-bold text-base text-ink">Log Reading Progress</h3>
                    <p className="text-xs text-ink-muted">Add new pages read today or set your current page number</p>
                  </div>
                  <div className="inline-flex rounded-xl bg-surface-muted p-1 border border-borderc/70 text-xs font-semibold">
                    <button
                      type="button"
                      onClick={() => setLogMode('add')}
                      className={`px-3 py-1.5 rounded-lg transition-all ${
                        logMode === 'add' ? 'bg-surface text-ink shadow-sm' : 'text-ink-muted'
                      }`}
                    >
                      + Add Pages
                    </button>
                    <button
                      type="button"
                      onClick={() => setLogMode('set')}
                      className={`px-3 py-1.5 rounded-lg transition-all ${
                        logMode === 'set' ? 'bg-surface text-ink shadow-sm' : 'text-ink-muted'
                      }`}
                    >
                      Set Current Page
                    </button>
                  </div>
                </div>

                <form onSubmit={handleAddLog} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-ink mb-1.5">
                        {logMode === 'add' ? 'Pages Read' : 'Current Page #'}
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={activeBook.totalPages}
                        required
                        value={logValue}
                        onChange={(e) => setLogValue(e.target.value)}
                        placeholder={logMode === 'add' ? 'e.g. 25' : `0 – ${activeBook.totalPages}`}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-borderc bg-canvas text-ink text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-sapphire-500/35"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-ink mb-1.5">Date</label>
                      <input
                        type="date"
                        min={`${PLANNER_YEAR}-01-01`}
                        max={`${PLANNER_YEAR}-12-31`}
                        value={logDate}
                        onChange={(e) => setLogDate(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-borderc bg-canvas text-ink text-sm focus:outline-none focus:ring-2 focus:ring-sapphire-500/35"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-ink mb-1.5">Note (optional)</label>
                      <input
                        type="text"
                        value={logNote}
                        onChange={(e) => setLogNote(e.target.value)}
                        placeholder="e.g. Chapter 4"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-borderc bg-canvas text-ink text-sm focus:outline-none focus:ring-2 focus:ring-sapphire-500/35"
                      />
                    </div>
                  </div>

                  {/* Quick page increment pills */}
                  {logMode === 'add' && remaining > 0 && (
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[11px] font-medium text-ink-muted">Quick add:</span>
                      {[10, 20, 30, 50].map((val) => (
                        <button
                          key={val}
                          type="button"
                          onClick={() => setLogValue(String(Math.min(val, remaining)))}
                          className="px-2.5 py-1 rounded-lg bg-surface-muted hover:bg-sapphire-50 hover:text-sapphire-700 text-xs font-semibold text-ink transition-colors tabular-nums"
                        >
                          +{val} pg
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => setLogValue(String(remaining))}
                        className="px-2.5 py-1 rounded-lg bg-emeraldBrand-50 text-emeraldBrand-700 hover:bg-emeraldBrand-100 text-xs font-semibold transition-colors tabular-nums"
                      >
                        Finish (+{remaining})
                      </button>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={remaining === 0 && logMode === 'add'}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emeraldBrand-600 text-white text-sm font-semibold hover:bg-emeraldBrand-700 disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                    {logMode === 'add' ? 'Add Pages to Progress' : 'Update Progress'}
                  </button>
                </form>
              </SectionCard>
            </>
          )}
        </div>

        {/* Right: Reading Log History for selected book */}
        <div className="lg:col-span-5">
          <SectionCard className="h-full">
            <h3 className="font-display font-bold text-base text-ink mb-1">
              Reading Session History
            </h3>
            <p className="text-xs text-ink-muted mb-4">
              {activeBook
                ? `${activeBook.logs.length} entries logged for ${activeBook.title}`
                : `No book selected for ${MONTH_NAMES[selectedMonth - 1]}`}
            </p>

            {activeBook && activeBook.logs.length > 0 ? (
              <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
                {activeBook.logs.map((log) => (
                  <div
                    key={log.id}
                    className="flex items-center justify-between gap-3 p-3 rounded-xl bg-surface-muted/60 border border-borderc/70"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-display font-bold text-sm tabular-nums text-sapphire-700 dark:text-sapphire-100">
                          {log.pagesAdded > 0 ? `+${log.pagesAdded}` : log.pagesAdded} pages
                        </span>
                        <span className="text-[11px] text-ink-muted">· {formatDisplayDate(log.date)}</span>
                      </div>
                      {log.note && (
                        <div className="text-xs text-ink-muted truncate mt-0.5">{log.note}</div>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteLog(log.id)}
                      className="p-1.5 rounded-lg text-ink-muted hover:text-coral-600 hover:bg-coral-50 transition-colors shrink-0"
                      title="Delete log entry"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-borderc p-8 text-center text-xs text-ink-muted">
                {activeBook
                  ? 'Log your first reading session to see progress history here.'
                  : 'Add a book for this month first to start tracking pages.'}
              </div>
            )}
          </SectionCard>
        </div>
      </div>
    </div>
  );
};
