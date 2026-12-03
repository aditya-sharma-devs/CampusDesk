import React, { useState, useEffect, useMemo } from 'react';
import { 
  Search, 
  Calendar, 
  Clock, 
  Building2, 
  BookOpen, 
  GraduationCap,
  X,
  RefreshCw,
  TableProperties,
  User,
  Users,
  Bell,
  BellRing,
  Timer,
  ArrowUpRight,
  BarChart3,
  ChevronDown
} from 'lucide-react';
import api from '../services/api';
import Navbar from '../components/Navbar';
import TypingGreeting from '../components/TypingGreeting';
import ClassReminderPopup from '../components/ClassReminderPopup';
import { AnimatedNumber } from '../components/DashboardPrimitives';
import { useAuth } from '../context/AuthContext';
import { formatTo12Hour } from '../utils/timeFormat';
import { getStudentClassStatus, formatCountdown } from '../utils/studentScheduleUtils';

export default function StudentDashboardPage() {
  const { user } = useAuth();
  const studentBatch = (user?.batch || '3P14').trim().toUpperCase();

  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [allEntries, setAllEntries] = useState([]);
  const [now, setNow] = useState(() => new Date());
  const [dismissedKeys, setDismissedKeys] = useState(() => {
    try {
      const saved = sessionStorage.getItem('campusdesk_dismissed_class_alerts');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  
  // Search & filter state
  const [classroomQuery, setClassroomQuery] = useState('');
  const [subjectQuery, setSubjectQuery] = useState('');
  const [selectedDayFilter, setSelectedDayFilter] = useState('ALL');
  const [selectedTypeFilter, setSelectedTypeFilter] = useState('ALL');
  const [showMyBatchOnly, setShowMyBatchOnly] = useState(false);
  const [showWeeklyChart, setShowWeeklyChart] = useState(false);

  // Fetch timetable entries on load
  const fetchTimetable = async () => {
    setLoading(true);
    try {
      const res = await api.get('/timetable');
      if (res.data.success) {
        setAllEntries(res.data.data || []);
      }
    } catch (err) {
      console.error('Failed to fetch timetable:', err);
    } finally {
      setLoading(false);
      setInitialLoading(false);
    }
  };

  useEffect(() => {
    fetchTimetable();
  }, []);

  // 1-second clock tick for live upcoming class countdown & 15-min popup trigger
  useEffect(() => {
    const timer = setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Compute student's ongoing & next upcoming class for their batch
  const classStatus = useMemo(
    () => getStudentClassStatus(allEntries, studentBatch, now),
    [allEntries, studentBatch, now]
  );

  const { nextClass, diffSeconds, dayOffset, ongoingClass, ongoingEndsInSeconds } = classStatus;
  const isStartingSoon = Boolean(nextClass && diffSeconds > 0 && diffSeconds <= 15 * 60);

  const activeAlertKey = nextClass
    ? `${now.toDateString()}_${nextClass.subjectCode || nextClass.subject}_${nextClass.startTime}`
    : null;

  const showAutoPopup = Boolean(
    isStartingSoon && activeAlertKey && !dismissedKeys.includes(activeAlertKey)
  );

  const handleDismissPopup = () => {
    if (showAutoPopup && activeAlertKey) {
      setDismissedKeys((prev) => {
        const updated = prev.includes(activeAlertKey) ? prev : [...prev, activeAlertKey];
        try {
          sessionStorage.setItem('campusdesk_dismissed_class_alerts', JSON.stringify(updated));
        } catch {
          // Ignore storage errors in restricted environments
        }
        return updated;
      });
    }
  };

  const handleLocateRoom = (room) => {
    if (room) {
      setClassroomQuery(room);
      setSelectedDayFilter('ALL');
    }
    handleDismissPopup();
  };

  // Distinct lists for quick chips & datalists
  const { uniqueClassrooms, uniqueSubjects } = useMemo(() => {
    const classSet = new Set();
    const subjMap = new Map(); // code/name -> label

    allEntries.forEach(e => {
      if (e.classroom) classSet.add(e.classroom.toUpperCase());
      if (e.subject) {
        subjMap.set(e.subjectCode ? `${e.subject} (${e.subjectCode})` : e.subject, {
          name: e.subject,
          code: e.subjectCode || ''
        });
      }
    });

    const classrooms = Array.from(classSet).sort();
    const subjects = Array.from(subjMap.values());
    return { uniqueClassrooms: classrooms, uniqueSubjects: subjects };
  }, [allEntries]);

  // Is any search active?
  const hasSearch =
    showMyBatchOnly ||
    classroomQuery.trim() !== '' ||
    subjectQuery.trim() !== '' ||
    selectedTypeFilter !== 'ALL' ||
    selectedDayFilter !== 'ALL';

  // Filter entries based on classroom, subject, session type, day, and/or student's own batch
  const filteredEntries = useMemo(() => {
    if (!hasSearch) return [];

    const cQ = classroomQuery.trim().toLowerCase();
    const sQ = subjectQuery.trim().toLowerCase();

    const dayOrder = { 'monday': 1, 'tuesday': 2, 'wednesday': 3, 'thursday': 4, 'friday': 5, 'saturday': 6, 'sunday': 7 };

    return allEntries
      .filter(entry => {
        // My Batch filter
        if (showMyBatchOnly) {
          if ((entry.batch || '').trim().toUpperCase() !== studentBatch) return false;
        }

        // Classroom filter
        if (cQ) {
          const room = (entry.classroom || '').toLowerCase();
          const block = (entry.block || '').toLowerCase();
          if (!room.includes(cQ) && !block.includes(cQ)) return false;
        }

        // Subject filter
        if (sQ) {
          const subj = (entry.subject || '').toLowerCase();
          const code = (entry.subjectCode || '').toLowerCase();
          if (!subj.includes(sQ) && !code.includes(sQ)) return false;
        }

        // Session Type filter
        if (selectedTypeFilter !== 'ALL') {
          if ((entry.type || 'LECTURE').toUpperCase() !== selectedTypeFilter) return false;
        }

        // Day tab filter
        if (selectedDayFilter !== 'ALL') {
          if ((entry.day || '').toLowerCase() !== selectedDayFilter.toLowerCase()) return false;
        }

        return true;
      })
      .sort((a, b) => {
        const orderA = dayOrder[a.day?.toLowerCase()] || 8;
        const orderB = dayOrder[b.day?.toLowerCase()] || 8;
        if (orderA !== orderB) return orderA - orderB;
        return (a.startTime || '').localeCompare(b.startTime || '');
      });
  }, [allEntries, classroomQuery, subjectQuery, selectedDayFilter, selectedTypeFilter, showMyBatchOnly, studentBatch, hasSearch]);

  const resetSearch = () => {
    setClassroomQuery('');
    setSubjectQuery('');
    setSelectedDayFilter('ALL');
    setSelectedTypeFilter('ALL');
    setShowMyBatchOnly(false);
  };

  // Helper for type badges
  const renderTypeBadge = (type) => {
    const t = (type || 'LECTURE').toUpperCase();
    if (t === 'LAB') {
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-purple-100 text-purple-700 dark:bg-purple-950/80 dark:text-purple-300 border border-purple-200 dark:border-purple-800">
          LAB
        </span>
      );
    }
    if (t === 'TUTORIAL') {
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-100 text-amber-700 dark:bg-amber-950/80 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
          TUTORIAL
        </span>
      );
    }
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-blue-100 text-blue-700 dark:bg-blue-950/80 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
        LECTURE
      </span>
    );
  };

  const activeDaysPresent = useMemo(() => {
    const days = new Set(filteredEntries.map(e => e.day));
    return Array.from(days);
  }, [filteredEntries]);

  // Cancelled classes active this week specifically for the signed-in student's batch
  const cancelledBatchClasses = useMemo(
    () =>
      allEntries.filter(
        (e) =>
          e.isCancelled &&
          (e.batch || '').trim().toUpperCase() === studentBatch
      ),
    [allEntries, studentBatch]
  );

  // Weekly batch workload summary for interactive bar chart reveal
  const weeklyBatchBreakdown = useMemo(() => {
    const weekdays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const map = {};
    weekdays.forEach((day) => {
      map[day] = { day, lectures: 0, labs: 0, tutorials: 0, total: 0 };
    });

    let totalLectures = 0;
    let totalLabs = 0;
    let totalTutorials = 0;

    allEntries.forEach((entry) => {
      if ((entry.batch || '').trim().toUpperCase() !== studentBatch) return;
      if (entry.isCancelled) return;
      const dayKey = weekdays.find((d) => d.toLowerCase() === (entry.day || '').toLowerCase());
      if (!dayKey) return;

      const t = (entry.type || 'LECTURE').toUpperCase();
      if (t === 'LAB') {
        map[dayKey].labs += 1;
        totalLabs += 1;
      } else if (t === 'TUTORIAL') {
        map[dayKey].tutorials += 1;
        totalTutorials += 1;
      } else {
        map[dayKey].lectures += 1;
        totalLectures += 1;
      }
      map[dayKey].total += 1;
    });

    const days = weekdays.map((d) => map[d]);
    const maxDayTotal = Math.max(1, ...days.map((d) => d.total));
    return {
      days,
      maxDayTotal,
      totalClasses: totalLectures + totalLabs + totalTutorials,
      totalLectures,
      totalLabs,
      totalTutorials
    };
  }, [allEntries, studentBatch]);

  // Live progress percentage for currently ongoing class
  const ongoingProgressPct = useMemo(() => {
    if (!ongoingClass?.startTime || !ongoingClass?.endTime) return 0;
    const toMins = (hhmm) => {
      const [h, m] = hhmm.split(':').map(Number);
      return h * 60 + (m || 0);
    };
    const startMins = toMins(ongoingClass.startTime);
    const endMins = toMins(ongoingClass.endTime);
    const totalSecs = Math.max(60, (endMins - startMins) * 60);
    const elapsedSecs = Math.max(0, totalSecs - (ongoingEndsInSeconds || 0));
    return Math.min(100, Math.max(6, Math.round((elapsedSecs / totalSecs) * 100)));
  }, [ongoingClass, ongoingEndsInSeconds]);

  return (
    <div className="min-h-screen overflow-x-clip flex flex-col bg-slate-50 dark:bg-darkbg text-slate-900 dark:text-slate-100 transition-colors pb-24">
      <Navbar onRefreshData={fetchTimetable} />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 sm:pt-8 flex-1 w-full space-y-5 sm:space-y-7">
        
        {/* Elevated Student Hero Header + Persistent Upcoming Class Widget */}
        <section className="relative overflow-hidden rounded-3xl bg-white dark:bg-darkcard border border-slate-200/90 dark:border-darkborder p-5 sm:p-8 shadow-sm">
          {/* Subtle ambient glow accents */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -left-24 w-72 h-72 rounded-full bg-emerald-500/10 dark:bg-emerald-500/10 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 -right-24 w-80 h-80 rounded-full bg-indigo-500/10 dark:bg-indigo-500/10 blur-3xl"
          />

          <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
            
            {/* Left Column: Badges + Personalized Typing Greeting + Fancier Title + Actions */}
            <div className="lg:col-span-7 space-y-4 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex items-center px-3.5 py-1 rounded-full bg-emerald-100/90 dark:bg-emerald-950/80 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs font-bold shadow-xs">
                  <span>Student Schedule &amp; Timetable Explorer</span>
                </div>
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950/70 border border-indigo-200/80 dark:border-indigo-800/80 text-indigo-700 dark:text-indigo-300 text-xs font-bold">
                  <GraduationCap className="w-3.5 h-3.5" />
                  <span>Batch {studentBatch}</span>
                </div>
              </div>

              {/* Personalized Hi [Name] + Typing Transition Message (before Title) */}
              <TypingGreeting name={user?.name} batch={studentBatch} />

              {/* Fancier Display Title */}
              <h1 className="text-3xl sm:text-4xl lg:text-[2.6rem] font-black tracking-tight leading-[1.12] text-slate-900 dark:text-white">
                Campus{' '}
                <span className="bg-gradient-to-r from-emerald-500 via-teal-400 to-indigo-500 dark:from-emerald-400 dark:via-cyan-300 dark:to-indigo-400 bg-clip-text text-transparent">
                  Classroom &amp; Timetable
                </span>{' '}
                Explorer
              </h1>

              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-2xl leading-relaxed">
                Enter a classroom room number to view all its classes daywise and timewise, or enter a subject name to see where and when it takes place across campus.
              </p>

              <div className="pt-1 flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setShowMyBatchOnly(true);
                    setSelectedDayFilter('ALL');
                  }}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-2xl text-xs font-extrabold transition-all shadow-xs cursor-pointer ${
                    showMyBatchOnly
                      ? 'bg-emerald-600 text-white shadow-emerald-500/20'
                      : 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100 dark:hover:bg-emerald-900/60'
                  }`}
                >
                  <GraduationCap className="w-3.5 h-3.5" />
                  <span>My Batch Schedule ({weeklyBatchBreakdown.totalClasses})</span>
                </button>

                <button
                  onClick={fetchTimetable}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-2xl text-xs font-bold text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shadow-xs cursor-pointer"
                  title="Refresh Timetable Data"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-emerald-500' : 'text-slate-500 dark:text-slate-400'}`} />
                  Refresh Data
                </button>
              </div>
            </div>

            {/* Right Column: Persistent Live Upcoming Class Notification Card */}
            <div className="lg:col-span-5">
              <div
                className={`rounded-2xl p-5 border transition-all ${
                  isStartingSoon
                    ? 'bg-amber-50/70 dark:bg-amber-950/20 border-amber-300/80 dark:border-amber-600/50 shadow-md shadow-amber-500/10'
                    : 'bg-slate-50/90 dark:bg-slate-900/75 border-slate-200/90 dark:border-slate-800 shadow-xs'
                }`}
              >
                {/* Card Top Header */}
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-200/70 dark:border-slate-800/90">
                  <div className="flex items-center gap-2">
                    <span
                      className={`w-2.5 h-2.5 rounded-full animate-pulse ${
                        isStartingSoon ? 'bg-amber-500' : 'bg-emerald-500'
                      }`}
                    />
                    <span
                      className={`text-[11px] font-black uppercase tracking-wider ${
                        isStartingSoon
                          ? 'text-amber-700 dark:text-amber-300'
                          : 'text-emerald-700 dark:text-emerald-400'
                      }`}
                    >
                      {initialLoading
                        ? 'Checking Schedule...'
                        : isStartingSoon
                        ? 'Class Starting Soon'
                        : nextClass
                        ? dayOffset === 0
                          ? 'Next Class • Today'
                          : dayOffset === 1
                          ? 'Next Class • Tomorrow'
                          : `Next Class • ${nextClass.day}`
                        : `Batch ${studentBatch} Status`}
                    </span>
                  </div>

                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[10px] font-semibold text-slate-500 dark:text-slate-400 bg-white dark:bg-darkcard border border-slate-200/80 dark:border-slate-800">
                    <Bell className="w-3 h-3 text-emerald-500" />
                    <span>Auto-alert 15m prior</span>
                  </span>
                </div>

                {/* Card Body */}
                {initialLoading ? (
                  <div className="py-6 space-y-2.5 animate-pulse">
                    <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded-lg w-3/4" />
                    <div className="h-3 bg-slate-200 dark:bg-slate-800 rounded-lg w-1/2" />
                  </div>
                ) : nextClass ? (
                  <div className="pt-3.5 space-y-3.5">
                    {/* Ongoing class slim indicator + live elapsed bar */}
                    {ongoingClass && (
                      <div className="px-3 py-2 rounded-xl bg-indigo-50/90 dark:bg-indigo-950/50 border border-indigo-200/80 dark:border-indigo-800/70 space-y-1.5 text-[11px]">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-indigo-700 dark:text-indigo-300 truncate">
                            In progress: {ongoingClass.subjectCode || ongoingClass.subject} ({ongoingClass.classroom})
                          </span>
                          <span className="font-extrabold text-indigo-600 dark:text-indigo-400 shrink-0 tabular-nums">
                            {Math.max(1, Math.ceil(ongoingEndsInSeconds / 60))}m left
                          </span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-indigo-200/70 dark:bg-indigo-900/70 overflow-hidden">
                          <div
                            style={{ width: `${ongoingProgressPct}%` }}
                            className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-cyan-400 transition-all duration-1000"
                          />
                        </div>
                      </div>
                    )}

                    {/* Main Countdown Notification Line */}
                    <div className="space-y-1.5">
                      <p className="text-xs sm:text-[13px] font-medium text-slate-600 dark:text-slate-300 leading-relaxed">
                        You have{' '}
                        <span className="font-extrabold text-slate-900 dark:text-white">
                          {nextClass.subject}
                        </span>
                        {nextClass.subjectCode ? (
                          <span className="ml-1.5 inline-block text-[10px] font-mono font-extrabold px-1.5 py-0.5 rounded bg-slate-200/80 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                            {nextClass.subjectCode}
                          </span>
                        ) : null}{' '}
                        in
                      </p>

                      <div className="flex items-center justify-between gap-3 flex-wrap">
                        <div
                          className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl font-black text-sm sm:text-base tabular-nums border ${
                            isStartingSoon
                              ? 'bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-700'
                              : 'bg-emerald-100/80 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/80'
                          }`}
                        >
                          {isStartingSoon ? (
                            <BellRing className="w-4 h-4 shrink-0" />
                          ) : (
                            <Timer className="w-4 h-4 shrink-0" />
                          )}
                          <span>{formatCountdown(diffSeconds)}</span>
                        </div>

                        {renderTypeBadge(nextClass.type)}
                      </div>
                    </div>

                    {/* Room, Time & Faculty Details */}
                    <div className="pt-3 border-t border-slate-200/70 dark:border-slate-800/90 grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                      <button
                        type="button"
                        onClick={() => handleLocateRoom(nextClass.classroom)}
                        className="flex items-center justify-between gap-1.5 px-3 py-2 rounded-xl bg-white dark:bg-darkcard border border-slate-200/80 dark:border-slate-800 hover:border-indigo-400 dark:hover:border-indigo-500 text-left transition-colors group"
                        title={`View full schedule for ${nextClass.classroom}`}
                      >
                        <div className="flex items-center gap-1.5 min-w-0">
                          <Building2 className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                          <span className="font-extrabold text-slate-800 dark:text-slate-100 truncate">
                            {nextClass.classroom}
                          </span>
                        </div>
                        <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-indigo-500 shrink-0 transition-colors" />
                      </button>

                      <div className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white dark:bg-darkcard border border-slate-200/80 dark:border-slate-800 text-slate-700 dark:text-slate-200 font-semibold tabular-nums">
                        <Clock className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                        <span className="truncate text-[11px]">
                          {formatTo12Hour(nextClass.startTime)} - {formatTo12Hour(nextClass.endTime)}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                      <span className="inline-flex items-center gap-1.5 truncate">
                        <User className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate font-medium">{nextClass.faculty || 'Faculty Member'}</span>
                      </span>
                      <span className="font-semibold text-slate-400 dark:text-slate-500 shrink-0">
                        {nextClass.block}
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="pt-4 pb-2 space-y-2">
                    <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
                      No upcoming scheduled classes found for Batch {studentBatch}.
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                      Use the classroom or subject search below to explore any campus timetable.
                    </p>
                  </div>
                )}
              </div>
            </div>

          </div>
        </section>

        {/* Student-Only Active Class Cancellation Alert Strip */}
        {cancelledBatchClasses.length > 0 && (
          <section className="animate-in rounded-2xl bg-rose-50/90 dark:bg-rose-950/35 border border-rose-200 dark:border-rose-800/80 px-4 py-3 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="flex items-start sm:items-center gap-2.5 min-w-0">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse shrink-0 mt-1 sm:mt-0" />
              <div className="min-w-0">
                <p className="text-xs font-extrabold text-rose-800 dark:text-rose-200">
                  Class Cancellation Notice • Batch {studentBatch}
                </p>
                <p className="text-[11px] text-rose-700/90 dark:text-rose-300/90 truncate">
                  {cancelledBatchClasses.map((c) => `${c.subject} (${c.day} ${formatTo12Hour(c.startTime)}, Room ${c.classroom})`).join(' • ')} — Cancelled this week (room freed)
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setShowMyBatchOnly(true);
                setSelectedDayFilter(cancelledBatchClasses[0]?.day || 'ALL');
              }}
              className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-extrabold transition-colors shrink-0 cursor-pointer"
            >
              View Cancelled Schedule
            </button>
          </section>
        )}

        {/* Expandable Interactive Batch Weekly Workload Chart */}
        <section className="rounded-3xl bg-white dark:bg-darkcard border border-slate-200/90 dark:border-darkborder shadow-sm overflow-hidden transition-all">
          <div className="px-5 py-3.5 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                <BarChart3 className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                  Batch {studentBatch} Weekly Snapshot
                </p>
                <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  <span className="font-bold text-blue-600 dark:text-blue-400">
                    <AnimatedNumber value={weeklyBatchBreakdown.totalLectures} /> Lectures
                  </span>
                  <span>•</span>
                  <span className="font-bold text-purple-600 dark:text-purple-400">
                    <AnimatedNumber value={weeklyBatchBreakdown.totalLabs} /> Labs
                  </span>
                  <span>•</span>
                  <span className="font-bold text-amber-600 dark:text-amber-400">
                    <AnimatedNumber value={weeklyBatchBreakdown.totalTutorials} /> Tutorials
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowWeeklyChart((prev) => !prev)}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-2xl text-xs font-extrabold bg-slate-100 dark:bg-slate-800/90 hover:bg-slate-200/80 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 transition-all shrink-0 cursor-pointer"
            >
              <span>{showWeeklyChart ? 'Hide Week Chart' : 'Weekly Workload Chart'}</span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform duration-300 ${
                  showWeeklyChart ? 'rotate-180' : ''
                }`}
              />
            </button>
          </div>

          {showWeeklyChart && (
            <div className="animate-tab-enter px-5 pb-5 sm:px-6 sm:pb-6 pt-3 border-t border-slate-100 dark:border-darkborder space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                <span>Click any weekday bar to view Batch {studentBatch} classes for that day</span>
                <div className="flex items-center gap-3 font-bold">
                  <span className="inline-flex items-center gap-1 text-blue-600 dark:text-blue-400">
                    <span className="w-2 h-2 rounded-full bg-blue-500" /> Lecture
                  </span>
                  <span className="inline-flex items-center gap-1 text-purple-600 dark:text-purple-400">
                    <span className="w-2 h-2 rounded-full bg-purple-500" /> Lab
                  </span>
                  <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400">
                    <span className="w-2 h-2 rounded-full bg-amber-500" /> Tutorial
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5 sm:gap-3 pt-2">
                {weeklyBatchBreakdown.days.map((d) => {
                  const isFocused = showMyBatchOnly && selectedDayFilter === d.day;
                  const heightPct = d.total > 0 ? Math.max(18, Math.round((d.total / weeklyBatchBreakdown.maxDayTotal) * 100)) : 8;
                  const lecShare = d.total ? (d.lectures / d.total) * 100 : 0;
                  const labShare = d.total ? (d.labs / d.total) * 100 : 0;
                  const tutShare = d.total ? (d.tutorials / d.total) * 100 : 0;

                  return (
                    <button
                      key={d.day}
                      type="button"
                      onClick={() => {
                        setShowMyBatchOnly(true);
                        setSelectedDayFilter(isFocused ? 'ALL' : d.day);
                      }}
                      className={`p-3 rounded-2xl border flex flex-col items-center gap-2 transition-all duration-200 hover:-translate-y-0.5 cursor-pointer ${
                        isFocused
                          ? 'bg-emerald-50/80 dark:bg-emerald-950/35 border-emerald-500 ring-2 ring-emerald-500/20'
                          : 'bg-slate-50/80 dark:bg-slate-900/50 border-slate-200/80 dark:border-slate-800 hover:border-emerald-400/60'
                      }`}
                    >
                      <span className="text-[11px] font-black text-slate-700 dark:text-slate-200">
                        {d.day.slice(0, 3)}
                      </span>
                      <div className="h-20 w-7 rounded-xl bg-slate-200/70 dark:bg-slate-800 flex items-end p-1 overflow-hidden">
                        <div
                          style={{ height: `${heightPct}%` }}
                          className="w-full rounded-lg overflow-hidden flex flex-col-reverse transition-all duration-700 ease-out"
                        >
                          {d.total === 0 ? (
                            <div className="w-full h-full bg-slate-300/60 dark:bg-slate-700" />
                          ) : (
                            <>
                              {lecShare > 0 && <div style={{ height: `${lecShare}%` }} className="w-full bg-blue-500" />}
                              {labShare > 0 && <div style={{ height: `${labShare}%` }} className="w-full bg-purple-500" />}
                              {tutShare > 0 && <div style={{ height: `${tutShare}%` }} className="w-full bg-amber-500" />}
                            </>
                          )}
                        </div>
                      </div>
                      <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 tabular-nums">
                        {d.total} {d.total === 1 ? 'class' : 'classes'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </section>

        {/* Student Explorer Dual-Card Filter Panel (Visually distinct from Admin/Faculty console) */}
        <section className="p-5 sm:p-6 rounded-3xl bg-gradient-to-br from-white via-white to-emerald-50/40 dark:from-darkcard dark:via-darkcard dark:to-emerald-950/15 border border-emerald-200/70 dark:border-emerald-900/40 shadow-sm space-y-5">
          {/* Header Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3.5 border-b border-slate-100 dark:border-slate-800/80">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-2xl bg-emerald-100 dark:bg-emerald-950/70 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                <TableProperties className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-xs font-extrabold text-slate-900 dark:text-white uppercase tracking-wider">
                  Timetable Explorer &amp; Filters
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  Explore by your batch, room number, subject, session type, or weekday.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => setShowMyBatchOnly((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 text-xs font-extrabold px-3.5 py-2 rounded-2xl border transition-all ${
                  showMyBatchOnly
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-md shadow-emerald-500/20'
                    : 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200/80 dark:border-emerald-800/80 hover:bg-emerald-100 dark:hover:bg-emerald-900/60'
                }`}
              >
                <GraduationCap className="w-3.5 h-3.5" />
                My Batch ({studentBatch})
              </button>

              {hasSearch && (
                <button
                  onClick={resetSearch}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-rose-600 dark:text-rose-400 hover:text-rose-700 dark:hover:text-rose-300 transition-colors px-3 py-2 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200/80 dark:border-rose-800/80"
                >
                  <X className="w-3.5 h-3.5" />
                  Clear All
                </button>
              )}
            </div>
          </div>

          {/* Two Distinct Tinted Explorer Cards: Classroom & Subject */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
            
            {/* Explorer Card 1: By Classroom (Indigo Accent Card) */}
            <div className="p-4 sm:p-5 rounded-2xl bg-indigo-50/55 dark:bg-indigo-950/20 border border-indigo-200/70 dark:border-indigo-900/50 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <label className="text-[11px] font-extrabold text-indigo-900 dark:text-indigo-200 uppercase tracking-wider flex items-center gap-2">
                  <span className="w-6 h-6 rounded-lg bg-indigo-100 dark:bg-indigo-900/70 text-indigo-600 dark:text-indigo-300 flex items-center justify-center">
                    <Building2 className="w-3.5 h-3.5" />
                  </span>
                  1. Search by Classroom
                </label>
                <span className="text-[10px] font-semibold text-indigo-600/80 dark:text-indigo-400">
                  Daywise &amp; Timewise
                </span>
              </div>

              <div className="relative">
                <input
                  type="text"
                  value={classroomQuery}
                  onChange={(e) => setClassroomQuery(e.target.value)}
                  placeholder="Type classroom e.g. T106, LT303, F201, E104..."
                  className={`w-full pl-10 pr-10 py-3 rounded-2xl bg-white dark:bg-darkcard border text-slate-900 dark:text-white text-xs font-bold focus:outline-none focus:ring-2 transition-all ${
                    classroomQuery.trim()
                      ? 'border-indigo-500 ring-2 ring-indigo-500/20'
                      : 'border-indigo-200/70 dark:border-slate-800 focus:ring-indigo-500/20 focus:border-indigo-500'
                  }`}
                />
                <Building2 className="w-4 h-4 text-indigo-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                {classroomQuery && (
                  <button
                    onClick={() => setClassroomQuery('')}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Classroom Quick Suggestion Chips */}
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[10px] font-bold text-indigo-700/70 dark:text-indigo-300/70 mr-1">Rooms:</span>
                {['T106', 'LT303', 'F201', 'E104', 'L302', 'LP109', 'LT301', 'F202'].map(room => (
                  <button
                    key={room}
                    onClick={() => setClassroomQuery(room)}
                    className={`px-2.5 py-1 rounded-xl text-[11px] font-bold transition-all ${
                      classroomQuery.toUpperCase() === room
                        ? 'bg-indigo-600 text-white shadow-xs'
                        : 'bg-white/90 dark:bg-slate-800/90 text-slate-600 dark:text-slate-300 border border-indigo-200/50 dark:border-slate-700 hover:bg-indigo-100 dark:hover:bg-slate-700'
                    }`}
                  >
                    {room}
                  </button>
                ))}
              </div>
            </div>

            {/* Explorer Card 2: By Subject (Emerald Accent Card) */}
            <div className="p-4 sm:p-5 rounded-2xl bg-emerald-50/55 dark:bg-emerald-950/20 border border-emerald-200/70 dark:border-emerald-900/50 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <label className="text-[11px] font-extrabold text-emerald-900 dark:text-emerald-200 uppercase tracking-wider flex items-center gap-2">
                  <span className="w-6 h-6 rounded-lg bg-emerald-100 dark:bg-emerald-900/70 text-emerald-600 dark:text-emerald-300 flex items-center justify-center">
                    <BookOpen className="w-3.5 h-3.5" />
                  </span>
                  2. Search by Subject or Code
                </label>
                <span className="text-[10px] font-semibold text-emerald-600/80 dark:text-emerald-400">
                  Timewise &amp; Roomwise
                </span>
              </div>

              <div className="relative">
                <input
                  type="text"
                  value={subjectQuery}
                  onChange={(e) => setSubjectQuery(e.target.value)}
                  placeholder="Type subject e.g. Software Engineering, SE, CAO, DBMS..."
                  className={`w-full pl-10 pr-10 py-3 rounded-2xl bg-white dark:bg-darkcard border text-slate-900 dark:text-white text-xs font-bold focus:outline-none focus:ring-2 transition-all ${
                    subjectQuery.trim()
                      ? 'border-emerald-500 ring-2 ring-emerald-500/20'
                      : 'border-emerald-200/70 dark:border-slate-800 focus:ring-emerald-500/20 focus:border-emerald-500'
                  }`}
                />
                <BookOpen className="w-4 h-4 text-emerald-500/70 absolute left-3.5 top-1/2 -translate-y-1/2" />
                {subjectQuery && (
                  <button
                    onClick={() => setSubjectQuery('')}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Subject Quick Suggestion Chips */}
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[10px] font-bold text-emerald-700/70 dark:text-emerald-300/70 mr-1">Subjects:</span>
                {[
                  { label: 'SE', title: 'Software Engineering' },
                  { label: 'CAO', title: 'Computer Architecture and Organization' },
                  { label: 'CC', title: 'Cloud Computing' },
                  { label: 'CN', title: 'Computer Networks' },
                  { label: 'DBMS', title: 'Database Management Systems' },
                  { label: 'AI', title: 'Artificial Intelligence' },
                  { label: 'OS', title: 'Operating Systems' }
                ].map(sub => (
                  <button
                    key={sub.label}
                    onClick={() => setSubjectQuery(sub.label)}
                    className={`px-2.5 py-1 rounded-xl text-[11px] font-bold transition-all ${
                      subjectQuery.toUpperCase() === sub.label || subjectQuery.toLowerCase() === sub.title.toLowerCase()
                        ? 'bg-emerald-600 text-white shadow-xs'
                        : 'bg-white/90 dark:bg-slate-800/90 text-slate-600 dark:text-slate-300 border border-emerald-200/50 dark:border-slate-700 hover:bg-emerald-100 dark:hover:bg-slate-700'
                    }`}
                    title={sub.title}
                  >
                    {sub.label}
                  </button>
                ))}
              </div>
            </div>

          </div>

          {/* Session Type & Day Quick Filter Strips */}
          <div className="pt-3.5 border-t border-slate-100 dark:border-slate-800/80 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            {/* Session Type Segmented Filter */}
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mr-1">Session Type:</span>
              {[
                { label: 'All', value: 'ALL' },
                { label: 'Lectures', value: 'LECTURE' },
                { label: 'Labs', value: 'LAB' },
                { label: 'Tutorials', value: 'TUTORIAL' }
              ].map((t) => {
                const isSelected = selectedTypeFilter === t.value;
                return (
                  <button
                    key={t.value}
                    type="button"
                    onClick={() => setSelectedTypeFilter(t.value)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                      isSelected
                        ? 'bg-teal-600 text-white shadow-xs'
                        : 'bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                    }`}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>

            {/* Day of Week Filter Strip */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0 scrollbar-none">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mr-1 shrink-0">Day:</span>
              {['ALL', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'].map(d => {
                const isSelected = selectedDayFilter === d;
                return (
                  <button
                    key={d}
                    onClick={() => setSelectedDayFilter(d)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 ${
                      isSelected
                        ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-xs'
                        : 'bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                    }`}
                  >
                    {d === 'ALL' ? 'All Days' : d.slice(0, 3)}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Active Search Meta Banner */}
          {hasSearch && (
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-2 text-xs">
              <span className="text-slate-500 dark:text-slate-400 font-semibold">Active Criteria:</span>
              {showMyBatchOnly && (
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 font-bold">
                  <GraduationCap className="w-3.5 h-3.5" />
                  Batch: {studentBatch}
                </span>
              )}
              {classroomQuery && (
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 font-bold">
                  <Building2 className="w-3.5 h-3.5" />
                  Classroom: {classroomQuery.toUpperCase()}
                </span>
              )}
              {subjectQuery && (
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 font-bold">
                  <BookOpen className="w-3.5 h-3.5" />
                  Subject: {subjectQuery}
                </span>
              )}
              {selectedTypeFilter !== 'ALL' && (
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-xl bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800 font-bold">
                  Type: {selectedTypeFilter}
                </span>
              )}
              {selectedDayFilter !== 'ALL' && (
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 font-bold">
                  Day: {selectedDayFilter}
                </span>
              )}
            </div>
          )}
        </section>

        {/* Schedule Output Table Area */}
        <div className="rounded-3xl bg-white dark:bg-darkcard border border-slate-200/90 dark:border-darkborder shadow-sm overflow-hidden">
          
          {/* Table Header Row */}
          <div className="p-5 sm:p-6 border-b border-slate-100 dark:border-darkborder flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
                <Calendar className="w-5 h-5 text-emerald-500" />
                Schedule & Class Timetable
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {!hasSearch 
                  ? 'Table will populate once you select My Batch or input a Classroom / Subject above.'
                  : showMyBatchOnly && !classroomQuery && !subjectQuery
                  ? `Showing full weekly schedule for Batch ${studentBatch}`
                  : classroomQuery && !subjectQuery
                  ? `Showing full Daywise & Timewise schedule for Classroom ${classroomQuery.toUpperCase()}`
                  : subjectQuery && !classroomQuery
                  ? `Showing all Timewise & Classroomwise sessions for Subject "${subjectQuery}"`
                  : `Showing sessions matching your selected filters`}
              </p>
            </div>

            {hasSearch && (
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold px-3 py-1.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                  <AnimatedNumber value={filteredEntries.length} /> {filteredEntries.length === 1 ? 'Class' : 'Classes'} Scheduled
                </span>
              </div>
            )}
          </div>

          {/* Content: Empty State vs Loaded Schedule Table */}
          {!hasSearch ? (
            /* EMPTY INITIAL STATE */
            <div className="py-20 px-6 text-center space-y-4">
              <div className="w-16 h-16 rounded-3xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200/80 dark:border-emerald-800/80 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto shadow-sm">
                <TableProperties className="w-8 h-8" />
              </div>
              <div className="max-w-md mx-auto">
                <h3 className="text-lg font-black text-slate-900 dark:text-white">
                  Schedule Table is Currently Empty
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                  Enter a <strong>Classroom</strong> in the search bar above to see its complete daywise and timewise weekly classes, or enter a <strong>Subject name / code</strong> to see where and when it takes place across campus.
                </p>
              </div>

              {/* Sample Quick Action Triggers */}
              <div className="pt-2 flex flex-wrap items-center justify-center gap-2 max-w-2xl mx-auto">
                <button
                  onClick={() => setShowMyBatchOnly(true)}
                  className="px-4 py-2 rounded-2xl bg-purple-50 dark:bg-purple-950/60 hover:bg-purple-100 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800 text-xs font-extrabold transition-all flex items-center gap-1.5"
                >
                  <GraduationCap className="w-3.5 h-3.5" />
                  View My Batch ({studentBatch}) Schedule
                </button>
                <button
                  onClick={() => setClassroomQuery('T106')}
                  className="px-4 py-2 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 text-xs font-extrabold transition-all flex items-center gap-1.5"
                >
                  <Building2 className="w-3.5 h-3.5" />
                  View Classroom T106 Schedule
                </button>
                <button
                  onClick={() => setSubjectQuery('Software Engineering')}
                  className="px-4 py-2 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-xs font-extrabold transition-all flex items-center gap-1.5"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  View "Software Engineering" Classes
                </button>
                <button
                  onClick={() => setClassroomQuery('LT303')}
                  className="px-4 py-2 rounded-2xl bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 text-xs font-extrabold transition-all flex items-center gap-1.5"
                >
                  <Building2 className="w-3.5 h-3.5" />
                  View Classroom LT303 Schedule
                </button>
              </div>
            </div>
          ) : filteredEntries.length === 0 ? (
            /* NO RESULTS MATCHING SEARCH */
            <div className="py-16 px-6 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center mx-auto">
                <Search className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-slate-800 dark:text-slate-200">
                No Classes Found Matching Criteria
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
                No scheduled lectures or labs matched your current search. Try selecting a different classroom or subject name.
              </p>
              <button
                onClick={resetSearch}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 transition-colors mt-2"
              >
                Reset Search Filters
              </button>
            </div>
          ) : (
            /* ACTIVE POPULATED SCHEDULE (Mobile Cards + Desktop Table) */
            <>
              {/* Mobile Card Stack (< md) */}
              <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-800">
                {filteredEntries.map((entry, idx) => {
                  const isCancelled = entry.isCancelled;
                  return (
                    <div
                      key={idx}
                      className={`p-4 space-y-2.5 ${
                        isCancelled ? 'bg-rose-50/50 dark:bg-rose-950/20' : ''
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-slate-800 dark:text-slate-100">
                              <span
                                className={`w-2 h-2 rounded-full ${
                                  isCancelled ? 'bg-rose-500' : 'bg-emerald-500'
                                }`}
                              />
                              {entry.day}
                            </span>
                            <span
                              className={`text-[11px] font-mono font-semibold ${
                                isCancelled
                                  ? 'line-through text-slate-400'
                                  : 'text-slate-600 dark:text-slate-300'
                              }`}
                            >
                              {formatTo12Hour(entry.startTime)} - {formatTo12Hour(entry.endTime)}
                            </span>
                          </div>
                          <h4
                            className={`text-sm font-black mt-1 ${
                              isCancelled
                                ? 'line-through text-slate-400 dark:text-slate-500'
                                : 'text-slate-900 dark:text-white'
                            }`}
                          >
                            {entry.subject}
                          </h4>
                        </div>
                        <div className="shrink-0">
                          {isCancelled ? (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[9px] font-black bg-rose-100 text-rose-700 dark:bg-rose-950/80 dark:text-rose-300 border border-rose-200 dark:border-rose-800">
                              CANCELLED
                            </span>
                          ) : (
                            renderTypeBadge(entry.type)
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 text-[11px]">
                        <span
                          className={`px-2.5 py-0.5 rounded-lg font-extrabold border ${
                            isCancelled
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800'
                              : 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800'
                          }`}
                        >
                          {entry.classroom} • {entry.block}
                        </span>
                        {entry.subjectCode && (
                          <span className="font-mono font-extrabold px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                            {entry.subjectCode}
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold">
                          <Users className="w-3 h-3 text-slate-400" />
                          {entry.batch || 'All'}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                        <User className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{entry.faculty || 'Faculty Member'}</span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Desktop Table (>= md) */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full min-w-[720px] text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/50 text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                      <th className="py-3.5 px-5 sm:px-6">Day of Week</th>
                      <th className="py-3.5 px-4">Time Period / Slot</th>
                      <th className="py-3.5 px-4">Classroom</th>
                      <th className="py-3.5 px-5">Subject & Code</th>
                      <th className="py-3.5 px-4">Type</th>
                      <th className="py-3.5 px-5">Faculty / Instructor</th>
                      <th className="py-3.5 px-5 sm:px-6">Batch</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs font-medium">
                    {filteredEntries.map((entry, idx) => {
                      const isCancelled = entry.isCancelled;

                      return (
                        <tr
                          key={idx}
                          className={`transition-colors ${
                            isCancelled
                              ? 'bg-rose-50/50 dark:bg-rose-950/20 hover:bg-rose-100/60 dark:hover:bg-rose-950/40'
                              : 'hover:bg-slate-50/90 dark:hover:bg-slate-800/40'
                          }`}
                        >
                          {/* Day */}
                          <td className="py-3.5 px-5 sm:px-6 whitespace-nowrap">
                            <span className="inline-flex items-center gap-1.5 font-bold text-slate-800 dark:text-slate-200">
                              <span className={`w-2 h-2 rounded-full ${isCancelled ? 'bg-rose-500' : 'bg-emerald-500'}`}></span>
                              {entry.day}
                            </span>
                          </td>

                          {/* Time Slot */}
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <div className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300 font-semibold font-mono text-xs">
                              <Clock className={`w-3.5 h-3.5 shrink-0 ${isCancelled ? 'text-rose-500' : 'text-emerald-500'}`} />
                              <span className={isCancelled ? 'line-through text-slate-400' : ''}>
                                {formatTo12Hour(entry.startTime)} - {formatTo12Hour(entry.endTime)}
                              </span>
                            </div>
                          </td>

                          {/* Classroom (with block) */}
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <div className="flex items-center gap-2">
                              <span className={`px-2.5 py-1 rounded-xl font-extrabold border shadow-2xs ${
                                isCancelled
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800'
                                  : 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800'
                              }`}>
                                {entry.classroom}
                              </span>
                              <span className="text-[11px] text-slate-400 font-semibold">
                                {entry.block}
                              </span>
                              {isCancelled && (
                                <span className="text-[10px] font-black text-emerald-600 dark:text-emerald-400 uppercase">
                                  Unoccupied
                                </span>
                              )}
                            </div>
                          </td>

                          {/* Subject & Code */}
                          <td className="py-3.5 px-5">
                            <div>
                              <span className={`font-bold block ${isCancelled ? 'line-through text-slate-400 dark:text-slate-500' : 'text-slate-900 dark:text-white'}`}>
                                {entry.subject}
                              </span>
                              <div className="flex items-center gap-1.5 mt-0.5">
                                {entry.subjectCode && (
                                  <span className="inline-block text-[10px] font-mono font-extrabold px-1.5 py-0.2 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                                    {entry.subjectCode}
                                  </span>
                                )}
                                {isCancelled && (
                                  <span className="text-[10px] font-bold px-2 py-0.2 rounded-md bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300">
                                    Cancelled (This Week Only)
                                  </span>
                                )}
                              </div>
                            </div>
                          </td>

                          {/* Class Type */}
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            {isCancelled ? (
                              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-black bg-rose-100 text-rose-700 dark:bg-rose-950/80 dark:text-rose-300 border border-rose-200 dark:border-rose-800 animate-pulse">
                                CANCELLED (THIS WEEK)
                              </span>
                            ) : (
                              renderTypeBadge(entry.type)
                            )}
                          </td>

                          {/* Faculty */}
                          <td className="py-3.5 px-5 whitespace-nowrap">
                            <div className="text-slate-700 dark:text-slate-300">
                              <div className="flex items-center gap-1.5">
                                <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                <span className="font-medium">{entry.faculty || 'Faculty Member'}</span>
                              </div>
                              {entry.facultyId && (
                                <span className="text-[10px] font-mono text-slate-400 dark:text-slate-500 ml-5 block">
                                  ID: {entry.facultyId}
                                </span>
                              )}
                            </div>
                          </td>

                          {/* Batch */}
                          <td className="py-3.5 px-5 sm:px-6 whitespace-nowrap">
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 font-semibold text-[11px]">
                              <Users className="w-3 h-3 text-slate-400" />
                              {entry.batch || 'All'}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}

        </div>

      </main>

      {/* 15-Minute Pre-Class Reminder Popup (Auto-triggers strictly <= 15 mins before real class start) */}
      {showAutoPopup && nextClass && (
        <ClassReminderPopup
          classEntry={nextClass}
          diffSeconds={diffSeconds}
          onDismiss={handleDismissPopup}
          onViewRoom={handleLocateRoom}
        />
      )}
    </div>
  );
}
