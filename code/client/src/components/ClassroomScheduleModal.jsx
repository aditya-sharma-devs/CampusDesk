import React, { useState, useEffect, useMemo } from 'react';
import {
  X,
  Calendar,
  Clock,
  BookOpen,
  User,
  Users,
  CheckCircle2,
  CalendarPlus
} from 'lucide-react';
import api from '../services/api';
import { formatTo12Hour, DAYS_OF_WEEK } from '../utils/timeFormat';

export default function ClassroomScheduleModal({ classroom, onClose, onBookRoom }) {
  const [loading, setLoading] = useState(true);
  const [scheduleData, setScheduleData] = useState(null);
  const [activeDay, setActiveDay] = useState('ALL');

  useEffect(() => {
    if (!classroom) return;
    setActiveDay('ALL');

    const fetchDetails = async () => {
      setLoading(true);
      try {
        const res = await api.get(`/classrooms/${classroom.roomNumber}`);
        if (res.data.success) {
          setScheduleData(res.data.data);
        }
      } catch (err) {
        console.error('Failed to load room details:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchDetails();
  }, [classroom]);

  const displayedEntries = useMemo(() => {
    const byDay = scheduleData?.scheduleByDay || {};
    if (activeDay === 'ALL') {
      const all = [];
      DAYS_OF_WEEK.forEach((d) => {
        const list = byDay[d] || [];
        list.forEach((entry) => all.push({ ...entry, day: entry.day || d }));
      });
      return all;
    }
    return (byDay[activeDay] || []).map((entry) => ({ ...entry, day: entry.day || activeDay }));
  }, [scheduleData, activeDay]);

  if (!classroom) return null;

  const scheduleByDay = scheduleData?.scheduleByDay || {};
  const totalWeekly = scheduleData?.totalWeeklyClasses ?? displayedEntries.length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-slate-900/65 backdrop-blur-sm">
      <div className="relative w-full max-w-3xl max-h-[90vh] flex flex-col rounded-3xl bg-white dark:bg-darkcard border border-slate-200 dark:border-darkborder shadow-2xl overflow-hidden">
        
        {/* Modal Header (Fixed) */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-slate-100 dark:border-darkborder shrink-0">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-12 h-12 rounded-2xl bg-thapar-100 dark:bg-thapar-950 text-thapar-600 dark:text-thapar-400 flex items-center justify-center font-black text-lg shrink-0 border border-thapar-200/70 dark:border-thapar-800/70">
              {classroom.roomNumber}
            </div>
            <div className="min-w-0">
              <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white tracking-tight truncate">
                Classroom Schedule Overview
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                {classroom.block} • {classroom.roomType} Hall • Capacity: {classroom.capacity || 60} seats
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Pinned Day Selector Bar (Never clips on scroll) */}
        <div className="px-6 py-3.5 bg-slate-50/80 dark:bg-slate-900/40 border-b border-slate-100 dark:border-darkborder shrink-0">
          <div className="flex items-center gap-2 overflow-x-auto pb-0.5 scrollbar-none">
            <button
              type="button"
              onClick={() => setActiveDay('ALL')}
              className={`px-3.5 py-2 rounded-xl text-xs font-extrabold transition-all whitespace-nowrap shrink-0 ${
                activeDay === 'ALL'
                  ? 'bg-thapar-600 text-white shadow-md shadow-thapar-500/20'
                  : 'bg-white dark:bg-darkcard text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              Full Week ({totalWeekly})
            </button>
            {DAYS_OF_WEEK.map((d) => {
              const dayCount = (scheduleByDay[d] || []).length;
              const isSelected = activeDay === d;
              return (
                <button
                  key={d}
                  type="button"
                  onClick={() => setActiveDay(d)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap shrink-0 ${
                    isSelected
                      ? 'bg-thapar-600 text-white shadow-md shadow-thapar-500/20'
                      : 'bg-white dark:bg-darkcard text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {d.slice(0, 3)}
                  {dayCount > 0 ? ` (${dayCount})` : ''}
                </button>
              );
            })}
          </div>
        </div>

        {/* Modal Body */}
        <div className="flex-1 min-h-0 overflow-y-auto p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200 flex items-center gap-2">
              <Calendar className="w-4 h-4 text-thapar-500" />
              {activeDay === 'ALL'
                ? `Full Weekly Timetable for ${classroom.roomNumber}`
                : `Timetable Entries for ${activeDay}`}
            </h3>
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              {displayedEntries.length} Scheduled {displayedEntries.length === 1 ? 'Slot' : 'Slots'}
            </span>
          </div>

          {loading ? (
            <div className="py-14 text-center text-slate-400 animate-pulse text-xs">
              Loading full classroom schedule...
            </div>
          ) : displayedEntries.length === 0 ? (
            <div className="p-8 rounded-2xl bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200/70 dark:border-emerald-800/40 text-center">
              <CheckCircle2 className="w-9 h-9 text-emerald-500 mx-auto mb-2.5" />
              <h4 className="text-sm font-extrabold text-emerald-800 dark:text-emerald-300">
                {activeDay === 'ALL' ? 'No Weekly Classes Scheduled' : 'Entirely Free Day'}
              </h4>
              <p className="text-xs text-emerald-700/80 dark:text-emerald-400/90 mt-1">
                {activeDay === 'ALL'
                  ? `No regular classes are scheduled in ${classroom.roomNumber} this week.`
                  : `No lectures or labs are scheduled for ${classroom.roomNumber} on ${activeDay}.`}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {displayedEntries.map((entry, idx) => (
                <div
                  key={entry._id || idx}
                  className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl border transition-colors ${
                    entry.isCancelled
                      ? 'bg-rose-50/60 dark:bg-rose-950/30 border-rose-200 dark:border-rose-900/60'
                      : 'bg-slate-50/90 dark:bg-slate-900/60 border-slate-200/80 dark:border-slate-800 hover:border-thapar-500/40'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                        entry.isCancelled
                          ? 'bg-rose-100 dark:bg-rose-900/60 text-rose-600 dark:text-rose-300'
                          : 'bg-thapar-100 dark:bg-thapar-900/50 text-thapar-600 dark:text-thapar-400'
                      }`}
                    >
                      <BookOpen className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="flex items-center flex-wrap gap-2">
                        {activeDay === 'ALL' && entry.day && (
                          <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-md bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300">
                            {entry.day}
                          </span>
                        )}
                        <span
                          className={`text-sm font-bold ${
                            entry.isCancelled
                              ? 'line-through text-slate-400 dark:text-slate-500'
                              : 'text-slate-900 dark:text-white'
                          }`}
                        >
                          {entry.subject}
                        </span>
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                          {entry.subjectCode}
                        </span>
                        {entry.type === 'LAB' && (
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-purple-100 dark:bg-purple-900/60 text-purple-700 dark:text-purple-300">
                            LAB
                          </span>
                        )}
                        {entry.isCancelled && (
                          <span className="text-[10px] font-black px-2 py-0.5 rounded-md bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 animate-pulse">
                            CANCELLED (THIS WEEK ONLY) • ROOM FREE
                          </span>
                        )}
                      </div>
                      <div className="flex items-center flex-wrap gap-4 mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                        <span className="flex items-center gap-1">
                          <Users className="w-3.5 h-3.5" /> Batch: {entry.batch}
                        </span>
                        <span className="flex items-center gap-1">
                          <User className="w-3.5 h-3.5" /> {entry.faculty || 'Faculty'}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold self-start sm:self-center shrink-0 ${
                      entry.isCancelled
                        ? 'bg-rose-100/70 dark:bg-rose-900/50 text-rose-800 dark:text-rose-200 border-rose-200 dark:border-rose-800'
                        : 'bg-white dark:bg-darkcard border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <Clock className="w-3.5 h-3.5 text-thapar-500" />
                    {formatTo12Hour(entry.startTime)} - {formatTo12Hour(entry.endTime)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-100 dark:border-darkborder bg-slate-50/70 dark:bg-slate-900/30 flex items-center justify-between gap-3 shrink-0">
          {onBookRoom ? (
            <button
              type="button"
              onClick={() => {
                onClose();
                onBookRoom(classroom);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-extrabold bg-thapar-600 hover:bg-thapar-700 text-white shadow-sm transition-colors"
            >
              <CalendarPlus className="w-3.5 h-3.5" />
              Book {classroom.roomNumber}
            </button>
          ) : (
            <span />
          )}

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-200/80 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-300/80 dark:hover:bg-slate-700 transition-colors"
          >
            Close Window
          </button>
        </div>

      </div>
    </div>
  );
}
