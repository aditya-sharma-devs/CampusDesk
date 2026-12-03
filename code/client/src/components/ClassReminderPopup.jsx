import React from 'react';
import { BellRing, Clock, Building2, User, X, ArrowRight } from 'lucide-react';
import { formatTo12Hour } from '../utils/timeFormat';
import { formatCountdown } from '../utils/studentScheduleUtils';

export default function ClassReminderPopup({
  classEntry,
  diffSeconds,
  onDismiss,
  onViewRoom
}) {
  if (!classEntry) return null;

  const minsRemaining = Math.max(1, Math.ceil(diffSeconds / 60));
  const countdownLabel = formatCountdown(diffSeconds);

  return (
    <div
      role="alert"
      aria-live="assertive"
      className="fixed bottom-4 inset-x-4 sm:inset-x-auto sm:bottom-5 sm:right-5 z-50 sm:w-full sm:max-w-sm animate-popup-in"
    >
      <div className="relative overflow-hidden rounded-3xl bg-white/95 dark:bg-darkcard/95 backdrop-blur-xl border border-emerald-400/50 dark:border-emerald-500/40 shadow-2xl shadow-emerald-950/20 p-5">
        {/* Top accent shimmer bar */}
        <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-emerald-500 via-teal-400 to-indigo-500" />

        {/* Header Row */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-emerald-100 dark:bg-emerald-950/80 border border-emerald-200 dark:border-emerald-800 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0 shadow-xs">
              <BellRing className="w-5 h-5 animate-bounce" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                  {`Starts in ${minsRemaining} min`}
                </span>
              </div>
              <h4 className="text-sm font-black text-slate-900 dark:text-white mt-1 truncate">
                Upcoming Class Reminder
              </h4>
            </div>
          </div>

          <button
            onClick={onDismiss}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
            aria-label="Dismiss class reminder"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Main Message */}
        <div className="mt-3.5 p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800/90 space-y-2.5">
          <div>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Your class{' '}
              <span className="font-extrabold text-slate-900 dark:text-white">
                {classEntry.subject}
              </span>
              {classEntry.subjectCode ? (
                <span className="ml-1.5 inline-block text-[10px] font-mono font-extrabold px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300">
                  {classEntry.subjectCode}
                </span>
              ) : null}{' '}
              starts in{' '}
              <span className="font-black text-emerald-600 dark:text-emerald-400 tabular-nums">
                {countdownLabel}
              </span>
              .
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-1 text-[11px]">
            <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white dark:bg-darkcard border border-slate-200/70 dark:border-slate-800 text-slate-700 dark:text-slate-200 font-bold">
              <Building2 className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
              <span className="truncate">
                {classEntry.classroom}
                {classEntry.block ? ` • ${classEntry.block}` : ''}
              </span>
            </div>
            <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white dark:bg-darkcard border border-slate-200/70 dark:border-slate-800 text-slate-700 dark:text-slate-200 font-bold tabular-nums">
              <Clock className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
              <span className="truncate">{formatTo12Hour(classEntry.startTime)}</span>
            </div>
          </div>

          {classEntry.faculty && (
            <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 pt-0.5">
              <User className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate font-medium">{classEntry.faculty}</span>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="mt-4 flex items-center gap-2.5">
          <button
            onClick={() => onViewRoom && onViewRoom(classEntry.classroom)}
            className="flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold shadow-md shadow-emerald-600/20 transition-all"
          >
            View Room {classEntry.classroom}
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={onDismiss}
            className="px-3.5 py-2.5 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold transition-colors"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
}
