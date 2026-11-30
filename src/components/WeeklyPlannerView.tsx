import React, { useEffect, useState, useMemo } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  setDoc,
} from 'firebase/firestore';
import {
  CalendarDays,
  Clock,
  Plus,
  Trash2,
  BookOpen,
  Briefcase,
  Activity,
  Wallet,
  Sparkles,
  X,
} from 'lucide-react';
import { db } from '../lib/firebase';

export type ScheduleCategory = 'Study' | 'Work' | 'Fitness' | 'Finance' | 'Personal';

export interface WeeklyScheduleBlock {
  id: string;
  userId: string;
  dayOfWeek: number; // 0 = Sun, 1 = Mon ... 6 = Sat
  title: string;
  startTime: string; // HH:mm
  endTime: string;   // HH:mm
  category?: ScheduleCategory;
  note?: string;
  createdAt?: string;
  updatedAt?: string;
}

interface WeeklyPlannerViewProps {
  userId: string;
}

const ORDERED_DAYS: { dayOfWeek: number; short: string; full: string }[] = [
  { dayOfWeek: 1, short: 'Mon', full: 'Monday' },
  { dayOfWeek: 2, short: 'Tue', full: 'Tuesday' },
  { dayOfWeek: 3, short: 'Wed', full: 'Wednesday' },
  { dayOfWeek: 4, short: 'Thu', full: 'Thursday' },
  { dayOfWeek: 5, short: 'Fri', full: 'Friday' },
  { dayOfWeek: 6, short: 'Sat', full: 'Saturday' },
  { dayOfWeek: 0, short: 'Sun', full: 'Sunday' },
];

const CATEGORIES: {
  id: ScheduleCategory;
  icon: React.ElementType;
  badgeClass: string;
}[] = [
  {
    id: 'Study',
    icon: BookOpen,
    badgeClass: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300 border-indigo-200/70 dark:border-indigo-900/60',
  },
  {
    id: 'Work',
    icon: Briefcase,
    badgeClass: 'bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 border-zinc-200 dark:border-zinc-700',
  },
  {
    id: 'Fitness',
    icon: Activity,
    badgeClass: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 border-emerald-200/70 dark:border-emerald-900/60',
  },
  {
    id: 'Finance',
    icon: Wallet,
    badgeClass: 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300 border-amber-200/70 dark:border-amber-900/60',
  },
  {
    id: 'Personal',
    icon: Sparkles,
    badgeClass: 'bg-purple-50 text-purple-700 dark:bg-purple-950/40 dark:text-purple-300 border-purple-200/70 dark:border-purple-900/60',
  },
];

function cacheKey(uid: string) {
  return `dh_weekly_schedule_v1_${uid}`;
}

function loadCachedBlocks(uid: string): WeeklyScheduleBlock[] {
  try {
    const raw = localStorage.getItem(cacheKey(uid));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveCachedBlocks(uid: string, blocks: WeeklyScheduleBlock[]): void {
  try {
    localStorage.setItem(cacheKey(uid), JSON.stringify(blocks));
  } catch {
    // ignore storage quota
  }
}

function formatTime12h(hhmm: string): string {
  const [hStr, mStr] = hhmm.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return hhmm;
  const suffix = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${suffix}`;
}

function getCategoryMeta(cat?: string) {
  return CATEGORIES.find((c) => c.id === cat) || CATEGORIES[0];
}

export const WeeklyPlannerView: React.FC<WeeklyPlannerViewProps> = ({ userId }) => {
  const todayDow = new Date().getDay();
  const [selectedDay, setSelectedDay] = useState<number>(todayDow);
  const [blocks, setBlocks] = useState<WeeklyScheduleBlock[]>(() => loadCachedBlocks(userId));
  const [isLoading, setIsLoading] = useState(false);

  // Add block form
  const [showAddForm, setShowAddForm] = useState(false);
  const [title, setTitle] = useState('');
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('10:30');
  const [category, setCategory] = useState<ScheduleCategory>('Study');
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setBlocks(loadCachedBlocks(userId));
    setIsLoading(true);
    getDocs(collection(db, 'users', userId, 'weeklySchedule'))
      .then((snap) => {
        if (cancelled) return;
        const fetched: WeeklyScheduleBlock[] = snap.docs.map((d) => {
          const data = d.data() as WeeklyScheduleBlock;
          return { ...data, id: data.id || d.id, userId };
        });
        setBlocks(fetched);
        saveCachedBlocks(userId, fetched);
      })
      .catch((err) => {
        console.warn('Weekly schedule fetch notice:', err);
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [userId]);

  const blocksByDay = useMemo(() => {
    const map: Record<number, WeeklyScheduleBlock[]> = {
      0: [],
      1: [],
      2: [],
      3: [],
      4: [],
      5: [],
      6: [],
    };
    for (const b of blocks) {
      if (map[b.dayOfWeek]) {
        map[b.dayOfWeek].push(b);
      }
    }
    for (const key of Object.keys(map)) {
      map[Number(key)].sort((a, b) => a.startTime.localeCompare(b.startTime));
    }
    return map;
  }, [blocks]);

  const selectedDayMeta =
    ORDERED_DAYS.find((d) => d.dayOfWeek === selectedDay) || ORDERED_DAYS[0];
  const dayBlocks = blocksByDay[selectedDay] || [];

  const handleAddBlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSaving) return;
    setError(null);

    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setError('Enter a session or block title.');
      return;
    }
    if (!startTime || !endTime || startTime >= endTime) {
      setError('End time must be after start time.');
      return;
    }

    const now = new Date().toISOString();
    const id = `blk_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const newBlock: WeeklyScheduleBlock = {
      id,
      userId,
      dayOfWeek: selectedDay,
      title: trimmedTitle.slice(0, 120),
      startTime,
      endTime,
      category,
      note: note.trim() ? note.trim().slice(0, 300) : undefined,
      createdAt: now,
      updatedAt: now,
    };

    setIsSaving(true);
    try {
      const next = [...blocks, newBlock];
      setBlocks(next);
      saveCachedBlocks(userId, next);

      const payload: Record<string, unknown> = {
        id: newBlock.id,
        userId: newBlock.userId,
        dayOfWeek: newBlock.dayOfWeek,
        title: newBlock.title,
        startTime: newBlock.startTime,
        endTime: newBlock.endTime,
        category: newBlock.category,
        createdAt: newBlock.createdAt,
        updatedAt: newBlock.updatedAt,
      };
      if (newBlock.note) {
        payload.note = newBlock.note;
      }

      await setDoc(doc(db, 'users', userId, 'weeklySchedule', newBlock.id), payload);
      setTitle('');
      setNote('');
      setShowAddForm(false);
    } catch (err: any) {
      setError(err?.message || 'Could not save time block.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteBlock = async (blockId: string) => {
    const next = blocks.filter((b) => b.id !== blockId);
    setBlocks(next);
    saveCachedBlocks(userId, next);
    try {
      await deleteDoc(doc(db, 'users', userId, 'weeklySchedule', blockId));
    } catch (err) {
      console.warn('Weekly block delete notice:', err);
    }
  };

  return (
    <div id="weekly-planner-view" className="space-y-4 animate-fadeIn">
      {/* Header Card */}
      <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-zinc-900/90 border border-zinc-200 dark:border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <CalendarDays className="w-4 h-4 text-zinc-500" />
            <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              Weekly Schedule &amp; Study Planner
            </h3>
          </div>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
            Optional recurring time blocks for deep study, work sessions, budget check-ins, and training.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setError(null);
            setShowAddForm((prev) => !prev);
          }}
          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-zinc-900 hover:bg-zinc-800 dark:bg-zinc-100 dark:hover:bg-white text-white dark:text-zinc-900 transition-colors cursor-pointer self-start sm:self-auto"
        >
          {showAddForm ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
          <span>{showAddForm ? 'Close' : 'Add Block'}</span>
        </button>
      </div>

      {/* Mon–Sun Selector Strip */}
      <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
        {ORDERED_DAYS.map((day) => {
          const isSelected = selectedDay === day.dayOfWeek;
          const isTodayDay = todayDow === day.dayOfWeek;
          const count = (blocksByDay[day.dayOfWeek] || []).length;
          return (
            <button
              key={day.dayOfWeek}
              type="button"
              onClick={() => setSelectedDay(day.dayOfWeek)}
              className={`py-2.5 px-1 rounded-xl border text-center transition-colors cursor-pointer ${
                isSelected
                  ? 'bg-zinc-900 text-white border-zinc-900 dark:bg-zinc-100 dark:text-zinc-900 dark:border-zinc-100'
                  : 'bg-white dark:bg-zinc-900/80 border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:border-zinc-300 dark:hover:border-zinc-700'
              }`}
            >
              <span className="text-[11px] sm:text-xs font-semibold block">{day.short}</span>
              <span
                className={`text-[10px] font-mono tabular-nums mt-0.5 block ${
                  isSelected
                    ? 'opacity-80'
                    : isTodayDay
                    ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                    : 'text-zinc-400'
                }`}
              >
                {count > 0 ? `${count}` : isTodayDay ? 'Today' : '—'}
              </span>
            </button>
          );
        })}
      </div>

      {/* Add Block Form */}
      {showAddForm && (
        <form
          onSubmit={handleAddBlock}
          className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              New Block for {selectedDayMeta.full}
            </h4>
          </div>

          {error && (
            <p className="text-xs text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 rounded-xl px-3 py-2">
              {error}
            </p>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-medium text-zinc-500 dark:text-zinc-400 mb-1">
                Session title
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., DSA Practice, Weekly Expense Review, Tempo Run"
                maxLength={120}
                className="w-full px-3 py-2 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-xs sm:text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-zinc-400 dark:focus:border-zinc-600"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-zinc-500 dark:text-zinc-400 mb-1">
                Start time
              </label>
              <input
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-xs sm:text-sm font-mono text-zinc-900 dark:text-zinc-100"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-zinc-500 dark:text-zinc-400 mb-1">
                End time
              </label>
              <input
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-xs sm:text-sm font-mono text-zinc-900 dark:text-zinc-100"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-[11px] font-medium text-zinc-500 dark:text-zinc-400 mb-1.5">
                Category
              </label>
              <div className="flex flex-wrap gap-1.5">
                {CATEGORIES.map((c) => {
                  const Icon = c.icon;
                  const active = category === c.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setCategory(c.id)}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                        active
                          ? 'bg-zinc-900 text-white border-zinc-900 dark:bg-zinc-100 dark:text-zinc-900 dark:border-zinc-100'
                          : 'bg-zinc-50 dark:bg-zinc-950 border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{c.id}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-[11px] font-medium text-zinc-500 dark:text-zinc-400 mb-1">
                Optional note
              </label>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Chapter goals, focus reminders, or checklist notes"
                maxLength={300}
                className="w-full px-3 py-2 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-xs text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-zinc-400 dark:focus:border-zinc-600"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="px-3.5 py-2 rounded-xl text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-zinc-900 hover:bg-zinc-800 dark:bg-zinc-100 dark:hover:bg-white text-white dark:text-zinc-900 disabled:opacity-50 cursor-pointer"
            >
              {isSaving ? 'Saving...' : 'Save Block'}
            </button>
          </div>
        </form>
      )}

      {/* Selected Day Schedule List */}
      <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-zinc-900/90 border border-zinc-200 dark:border-zinc-800 space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            {selectedDayMeta.full}
            {selectedDay === todayDow && (
              <span className="ml-2 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                Today
              </span>
            )}
          </h4>
          <span className="text-xs font-mono tabular-nums text-zinc-500 dark:text-zinc-400">
            {dayBlocks.length} {dayBlocks.length === 1 ? 'block' : 'blocks'}
          </span>
        </div>

        {isLoading && blocks.length === 0 ? (
          <p className="py-6 text-center text-xs text-zinc-400">Loading schedule...</p>
        ) : dayBlocks.length === 0 ? (
          <div className="py-8 text-center space-y-2 border border-dashed border-zinc-200 dark:border-zinc-800 rounded-xl">
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              No time blocks planned for {selectedDayMeta.full}.
            </p>
            <button
              type="button"
              onClick={() => setShowAddForm(true)}
              className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 underline cursor-pointer"
            >
              Add your first block
            </button>
          </div>
        ) : (
          <div className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
            {dayBlocks.map((block) => {
              const catMeta = getCategoryMeta(block.category);
              const CatIcon = catMeta.icon;
              return (
                <div
                  key={block.id}
                  className="py-3 flex items-start justify-between gap-3"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 text-xs font-mono tabular-nums font-semibold text-zinc-700 dark:text-zinc-300">
                        <Clock className="w-3.5 h-3.5 text-zinc-400" />
                        {formatTime12h(block.startTime)} – {formatTime12h(block.endTime)}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] font-medium ${catMeta.badgeClass}`}
                      >
                        <CatIcon className="w-3 h-3" />
                        {catMeta.id}
                      </span>
                    </div>
                    <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                      {block.title}
                    </p>
                    {block.note && (
                      <p className="text-xs text-zinc-500 dark:text-zinc-400">
                        {block.note}
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => handleDeleteBlock(block.id)}
                    aria-label={`Delete ${block.title}`}
                    className="p-1.5 rounded-lg text-zinc-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
