import React, { useState, useEffect, useMemo } from 'react';
import {
  Search,
  Filter,
  Calendar,
  Clock,
  Building2,
  CheckCircle2,
  XCircle,
  RefreshCw,
  Layers,
  HelpCircle,
  X,
  Wrench,
  CalendarCheck2,
  ShieldCheck,
  SlidersHorizontal,
  BarChart3,
  LayoutGrid,
  List,
  ChevronDown,
  ArrowRight
} from 'lucide-react';
import api from '../services/api';
import Navbar from '../components/Navbar';
import ClassroomCard from '../components/ClassroomCard';
import ClassroomScheduleModal from '../components/ClassroomScheduleModal';
import TicketDetailModal from '../components/TicketDetailModal';
import TypingGreeting from '../components/TypingGreeting';
import CustomSelect from '../components/CustomSelect';
import { AnimatedNumber } from '../components/DashboardPrimitives';
import { STANDARD_SLOTS, DAYS_OF_WEEK, formatTo12Hour } from '../utils/timeFormat';
import { useAuth } from '../context/AuthContext';
import StudentDashboardPage from './StudentDashboardPage';

const FACULTY_MESSAGES = [
  'Locate open lecture halls across campus in real time.',
  'Check live room occupancy, bookings, and maintenance alerts before scheduling.',
  'Filter by academic block, day, time slot, or availability status instantly.'
];

const ADMIN_MESSAGES = [
  'Monitor live room occupancy, bookings, and facility maintenance across campus.',
  'Filter classrooms by status or maintenance tickets to resolve issues faster.',
  'Oversee approvals, active lectures, and all 6 academic blocks from one hub.'
];

export default function DashboardPage() {
  const { user } = useAuth();

  // If the logged in user is a Student, render the dedicated Student Dashboard
  if (user && user.role === 'STUDENT') {
    return <StudentDashboardPage />;
  }

  const isAdmin = user?.role === 'ADMIN';
  const isFaculty = !isAdmin;

  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);
  const [selectedDay, setSelectedDay] = useState('');
  const [selectedTime, setSelectedTime] = useState('');
  const [selectedBlock, setSelectedBlock] = useState('ALL');
  const [selectedStatus, setSelectedStatus] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedClassroomModal, setSelectedClassroomModal] = useState(null);
  const [selectedTicketModal, setSelectedTicketModal] = useState(null);
  const [bookModalClassroom, setBookModalClassroom] = useState(null);
  const [showBlockAnalytics, setShowBlockAnalytics] = useState(false);
  const [viewMode, setViewMode] = useState('grid');

  // Fetch availability data whenever filters change (supports seamless background updates)
  const fetchAvailability = async (isBackground = false) => {
    if (!isBackground) setLoading(true);
    try {
      const params = {};
      if (selectedDay) params.day = selectedDay;
      if (selectedTime) params.time = selectedTime;
      if (selectedBlock && selectedBlock !== 'ALL') params.block = selectedBlock;
      if (searchQuery) params.search = searchQuery;

      const res = await api.get('/classrooms/availability', { params });
      if (res.data.success) {
        setData(res.data.data);
      }
    } catch (err) {
      console.error('Failed to fetch availability report:', err);
    } finally {
      if (!isBackground) setLoading(false);
    }
  };

  useEffect(() => {
    fetchAvailability();
  }, [selectedDay, selectedTime, selectedBlock]);

  // Debounced search trigger
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchAvailability();
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Live Auto-Refresh Engine: polls in background every 8s & auto-refreshes on window focus / tab switch
  useEffect(() => {
    const interval = setInterval(() => {
      fetchAvailability(true);
    }, 8000);

    const handleFocus = () => {
      if (document.visibilityState === 'visible') {
        fetchAvailability(true);
      }
    };

    window.addEventListener('focus', handleFocus);
    document.addEventListener('visibilitychange', handleFocus);

    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleFocus);
    };
  }, [selectedDay, selectedTime, selectedBlock, searchQuery]);

  const resetFilters = () => {
    setSelectedDay('');
    setSelectedTime('');
    setSelectedBlock('ALL');
    setSelectedStatus('ALL');
    setSearchQuery('');
  };

  const hasActiveFilters =
    selectedDay !== '' ||
    selectedTime !== '' ||
    selectedBlock !== 'ALL' ||
    selectedStatus !== 'ALL' ||
    searchQuery !== '';

  const summary = data?.summary || {
    totalClassrooms: 0,
    availableCount: 0,
    occupiedCount: 0,
    bookedCount: 0,
    maintenanceCount: 0,
    pendingIssueCount: 0,
    blockSummary: {}
  };
  const classrooms = data?.classrooms || [];
  const meta = data?.meta || {};

  // Compute status counts from fetched classrooms so status pills stay accurate
  const statusCounts = useMemo(() => {
    let available = 0;
    let occupied = 0;
    let booked = 0;
    let issues = 0;
    classrooms.forEach((r) => {
      if (r.status === 'AVAILABLE') available += 1;
      else if (r.status === 'BOOKED') booked += 1;
      else occupied += 1;
      if (r.activeTicket) issues += 1;
    });
    return {
      ALL: classrooms.length,
      AVAILABLE: available,
      OCCUPIED: occupied,
      BOOKED: booked,
      ISSUES: issues
    };
  }, [classrooms]);

  const filteredClassrooms = useMemo(() => {
    if (selectedStatus === 'ALL') return classrooms;
    if (selectedStatus === 'AVAILABLE') {
      return classrooms.filter((r) => r.status === 'AVAILABLE');
    }
    if (selectedStatus === 'OCCUPIED') {
      return classrooms.filter((r) => r.status === 'OCCUPIED');
    }
    if (selectedStatus === 'BOOKED') {
      return classrooms.filter((r) => r.status === 'BOOKED');
    }
    if (selectedStatus === 'ISSUES') {
      return classrooms.filter((r) => Boolean(r.activeTicket));
    }
    return classrooms;
  }, [classrooms, selectedStatus]);

  const dayOptions = [
    { label: 'Current Today', value: '' },
    ...DAYS_OF_WEEK.map((d) => ({ label: d, value: d }))
  ];

  const availableBlocks = ['ALL', 'T Block', 'LT Block', 'F Block', 'E Block', 'L Block', 'LP Block'];

  const statusFilterOptions = [
    {
      id: 'ALL',
      label: 'All Rooms',
      count: statusCounts.ALL,
      activeClass: isAdmin
        ? 'bg-rose-600 text-white border-rose-600 shadow-md shadow-rose-500/20'
        : 'bg-thapar-600 text-white border-thapar-600 shadow-md shadow-thapar-500/20'
    },
    {
      id: 'AVAILABLE',
      label: 'Available',
      count: statusCounts.AVAILABLE,
      activeClass: 'bg-emerald-600 text-white border-emerald-600 shadow-md shadow-emerald-500/20'
    },
    {
      id: 'OCCUPIED',
      label: 'Occupied',
      count: statusCounts.OCCUPIED,
      activeClass: 'bg-rose-600 text-white border-rose-600 shadow-md shadow-rose-500/20'
    },
    ...(isAdmin
      ? [
          {
            id: 'BOOKED',
            label: 'Booked',
            count: statusCounts.BOOKED,
            activeClass: 'bg-indigo-600 text-white border-indigo-600 shadow-md shadow-indigo-500/20'
          },
          {
            id: 'ISSUES',
            label: 'Maintenance / Issues',
            count: statusCounts.ISSUES,
            activeClass: 'bg-amber-600 text-white border-amber-600 shadow-md shadow-amber-500/20'
          }
        ]
      : [])
  ];

  const toggleStatusFilter = (statusId) => {
    setSelectedStatus((prev) => (prev === statusId ? 'ALL' : statusId));
  };

  const availabilityPct =
    summary.totalClassrooms > 0
      ? Math.round((summary.availableCount / summary.totalClassrooms) * 100)
      : 0;
  const ringCircumference = 2 * Math.PI * 18;
  const ringOffset = ringCircumference - (availabilityPct / 100) * ringCircumference;

  // Live block-by-block metrics for expandable interactive chart panel
  const blockAnalytics = useMemo(() => {
    const blocks = ['T Block', 'LT Block', 'F Block', 'E Block', 'L Block', 'LP Block'];
    const map = {};
    blocks.forEach((b) => {
      map[b] = { block: b, total: 0, available: 0, occupied: 0, booked: 0, issues: 0 };
    });

    classrooms.forEach((room) => {
      const b = room.block;
      if (!map[b]) {
        map[b] = { block: b, total: 0, available: 0, occupied: 0, booked: 0, issues: 0 };
      }
      map[b].total += 1;
      if (room.status === 'AVAILABLE') map[b].available += 1;
      else if (room.status === 'BOOKED') map[b].booked += 1;
      else map[b].occupied += 1;
      if (room.activeTicket) map[b].issues += 1;
    });

    return Object.values(map).filter((item) => item.total > 0);
  }, [classrooms]);

  const occupiedPct =
    summary.totalClassrooms > 0
      ? Math.round((summary.occupiedCount / summary.totalClassrooms) * 100)
      : 0;
  const bookedPct =
    !isFaculty && summary.totalClassrooms > 0
      ? Math.round(((summary.bookedCount || 0) / summary.totalClassrooms) * 100)
      : 0;

  return (
    <div className="min-h-screen overflow-x-clip flex flex-col bg-slate-50 dark:bg-darkbg text-slate-900 dark:text-slate-100 transition-colors pb-16">
      <Navbar
        onRefreshData={fetchAvailability}
        bookModalInitialRoom={bookModalClassroom}
        onClearBookInitialRoom={() => setBookModalClassroom(null)}
      />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 sm:pt-8 flex-1 w-full space-y-5 sm:space-y-6">
        {/* Role-Distinct High-Craft Hero Headers */}
        {isAdmin ? (
          /* ADMIN: Rose/Amber Command Hero with Grid Texture & Live Bar */
          <section className="relative overflow-hidden rounded-3xl bg-white dark:bg-[#0e1523] border border-rose-200/70 dark:border-rose-900/40 p-6 sm:p-7 shadow-lg shadow-rose-950/5">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-hero-grid opacity-70 [mask-image:radial-gradient(ellipse_at_top_right,black_30%,transparent_80%)]"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-24 -left-24 w-72 h-72 rounded-full blur-3xl bg-rose-500/15"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-24 -right-24 w-80 h-80 rounded-full blur-3xl bg-amber-500/12"
            />

            <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
              <div className="lg:col-span-7 space-y-3 min-w-0">
                <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-rose-100/90 dark:bg-rose-950/80 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-300 text-xs font-bold shadow-xs">
                  <ShieldCheck className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
                  <span>Campus Administration &amp; Control</span>
                </div>

                <TypingGreeting
                  name={user?.name}
                  fallbackName="Admin"
                  badgeText="Admin Console"
                  accent="rose"
                  messages={ADMIN_MESSAGES}
                />

                <h1 className="text-3xl sm:text-4xl lg:text-[2.45rem] font-black tracking-tight leading-[1.12] text-slate-900 dark:text-white">
                  Campus{' '}
                  <span className="bg-gradient-to-r from-rose-500 via-amber-400 to-indigo-400 bg-clip-text text-transparent">
                    Operations &amp; Maintenance
                  </span>{' '}
                  Command
                </h1>

                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-2xl leading-relaxed">
                  Real-time institutional oversight across all lecture halls, room booking approvals, and active maintenance tickets.
                </p>
              </div>

              <div className="lg:col-span-5">
                <div className="rounded-2xl p-5 bg-white/85 dark:bg-slate-900/80 backdrop-blur-xl border border-slate-200/90 dark:border-slate-800 space-y-3.5 shadow-sm">
                  <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-200/70 dark:border-slate-800">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full animate-pulse bg-rose-500" />
                      <span className="text-[11px] font-black uppercase tracking-wider text-slate-600 dark:text-slate-300">
                        System Snapshot
                      </span>
                    </div>
                    <span className="text-xs font-extrabold text-rose-600 dark:text-rose-400">
                      {meta.day || 'Today'} • {meta.time ? formatTo12Hour(meta.time) : 'Current Time'} IST
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="p-2.5 rounded-xl bg-emerald-50/80 dark:bg-emerald-950/35 border border-emerald-200/80 dark:border-emerald-800/70 flex items-center justify-between">
                      <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-300 uppercase">Available</span>
                      <AnimatedNumber value={summary.availableCount} className="text-base font-black text-emerald-600 dark:text-emerald-400" />
                    </div>
                    <div className="p-2.5 rounded-xl bg-rose-50/80 dark:bg-rose-950/35 border border-rose-200/80 dark:border-rose-800/70 flex items-center justify-between">
                      <span className="text-[10px] font-bold text-rose-700 dark:text-rose-300 uppercase">Occupied</span>
                      <AnimatedNumber value={summary.occupiedCount} className="text-base font-black text-rose-600 dark:text-rose-400" />
                    </div>
                    <div className="p-2.5 rounded-xl bg-indigo-50/80 dark:bg-indigo-950/35 border border-indigo-200/80 dark:border-indigo-800/70 flex items-center justify-between">
                      <span className="text-[10px] font-bold text-indigo-700 dark:text-indigo-300 uppercase">Booked</span>
                      <AnimatedNumber value={summary.bookedCount || 0} className="text-base font-black text-indigo-600 dark:text-indigo-400" />
                    </div>
                    <div className="p-2.5 rounded-xl bg-amber-50/80 dark:bg-amber-950/35 border border-amber-200/80 dark:border-amber-800/70 flex items-center justify-between">
                      <span className="text-[10px] font-bold text-amber-700 dark:text-amber-300 uppercase">Issues</span>
                      <AnimatedNumber value={summary.maintenanceCount || 0} className="text-base font-black text-amber-600 dark:text-amber-400" />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>
        ) : (
          /* FACULTY / ORGANISATION: Atmospheric Glass Hero + Radial Availability Gauge */
          <section className="relative overflow-hidden rounded-3xl bg-white dark:bg-[#0d1422] border border-indigo-200/80 dark:border-indigo-900/50 p-6 sm:p-7 shadow-lg shadow-indigo-950/5 ring-1 ring-inset ring-white/40 dark:ring-white/5">
            {/* Architectural grid + dual radial glow */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-hero-grid opacity-80 [mask-image:radial-gradient(ellipse_at_top_right,black_25%,transparent_82%)]"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-24 -left-20 w-72 h-72 rounded-full blur-3xl bg-thapar-500/15"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-24 right-8 w-80 h-80 rounded-full blur-3xl bg-cyan-500/15"
            />

            <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div className="space-y-3 min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-gradient-to-r from-indigo-500/15 to-cyan-500/15 dark:from-indigo-500/20 dark:to-cyan-500/20 border border-indigo-300/60 dark:border-indigo-700/60 text-indigo-800 dark:text-indigo-200 text-xs font-bold shadow-xs">
                    <Building2 className="w-3.5 h-3.5 text-indigo-600 dark:text-cyan-400" />
                    <span>Faculty &amp; Organisation Portal</span>
                  </div>
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/85 dark:bg-slate-900/85 border border-slate-200/80 dark:border-slate-700/80 text-[11px] font-bold text-slate-700 dark:text-slate-200 shadow-2xs">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
                    <span>
                      {meta.day || 'Today'} • {meta.time ? formatTo12Hour(meta.time) : 'Current Time'} IST
                    </span>
                  </div>
                </div>

                <TypingGreeting
                  name={user?.name}
                  fallbackName="Faculty"
                  badgeText="Faculty Desk"
                  accent="indigo"
                  messages={FACULTY_MESSAGES}
                />

                <h1 className="text-2xl sm:text-3xl lg:text-[2.35rem] font-black tracking-tight leading-[1.12] text-slate-900 dark:text-white">
                  Campus{' '}
                  <span className="bg-gradient-to-r from-thapar-600 via-indigo-400 to-cyan-400 bg-clip-text text-transparent">
                    Room Availability &amp; Booking
                  </span>{' '}
                  Desk
                </h1>

                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-xl leading-relaxed">
                  Real-time occupancy status across all 6 academic blocks based on weekly timetable data.
                </p>
              </div>

              {/* Bespoke 2-Card Glass Telemetry Pod with SVG Availability Ring */}
              <div className="grid grid-cols-2 gap-3 w-full sm:w-auto lg:w-[340px] shrink-0">
                <div className="p-4 rounded-2xl bg-white/85 dark:bg-slate-900/80 backdrop-blur-xl border border-slate-200/90 dark:border-slate-800 shadow-sm flex flex-col justify-between gap-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">
                      Total Rooms
                    </span>
                    <div className="w-7 h-7 rounded-xl bg-indigo-50 dark:bg-indigo-950/70 text-indigo-600 dark:text-indigo-400 flex items-center justify-center border border-indigo-200/60 dark:border-indigo-800/60">
                      <Building2 className="w-3.5 h-3.5" />
                    </div>
                  </div>
                  <div>
                    <span className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white leading-none block">
                      <AnimatedNumber value={summary.totalClassrooms} />
                    </span>
                    <span className="text-[10px] font-semibold text-slate-400 mt-1 block">
                      6 Campus Blocks
                    </span>
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-gradient-to-br from-emerald-50/95 to-teal-50/80 dark:from-emerald-950/45 dark:to-teal-950/25 backdrop-blur-xl border border-emerald-200/90 dark:border-emerald-700/60 shadow-sm flex flex-col justify-between gap-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-extrabold text-emerald-700 dark:text-emerald-300 uppercase tracking-wider">
                      Available
                    </span>
                    <div className="relative w-9 h-9 flex items-center justify-center shrink-0">
                      <svg className="w-9 h-9 -rotate-90" viewBox="0 0 44 44">
                        <circle
                          cx="22"
                          cy="22"
                          r="18"
                          fill="none"
                          strokeWidth="4"
                          className="stroke-emerald-200/70 dark:stroke-emerald-900/70"
                        />
                        <circle
                          cx="22"
                          cy="22"
                          r="18"
                          fill="none"
                          strokeWidth="4"
                          strokeLinecap="round"
                          strokeDasharray={ringCircumference}
                          strokeDashoffset={ringOffset}
                          className="stroke-emerald-500 dark:stroke-emerald-400 transition-all duration-700 ease-out"
                        />
                      </svg>
                      <span className="absolute text-[9px] font-black text-emerald-700 dark:text-emerald-300">
                        <AnimatedNumber value={availabilityPct} />%
                      </span>
                    </div>
                  </div>
                  <div>
                    <span className="text-2xl sm:text-3xl font-black text-emerald-600 dark:text-emerald-400 leading-none block">
                      <AnimatedNumber value={summary.availableCount} />
                    </span>
                    <span className="text-[10px] font-semibold text-emerald-700/80 dark:text-emerald-400/80 mt-1 block">
                      Ready to Book
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* High-Craft Gradient-Framed Filter Console */}
        <section
          className={`relative z-30 p-[1.5px] rounded-3xl shadow-md bg-gradient-to-r ${
            isAdmin
              ? 'from-rose-500/45 via-amber-400/30 to-indigo-500/45 shadow-rose-950/10'
              : 'from-thapar-500/45 via-indigo-400/35 to-cyan-400/45 shadow-indigo-950/10'
          }`}
        >
          <div className="rounded-[calc(1.5rem-1.5px)] bg-white/95 dark:bg-[#0e1523]/95 backdrop-blur-2xl p-5 sm:p-6 space-y-4">
            {/* Console Header Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800/80">
              <div className="flex items-center gap-2.5">
                <div
                  className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 border ${
                    isAdmin
                      ? 'bg-gradient-to-br from-rose-500/15 to-amber-500/15 text-rose-600 dark:text-rose-400 border-rose-200/70 dark:border-rose-800/60'
                      : 'bg-gradient-to-br from-thapar-500/15 to-cyan-500/15 text-thapar-600 dark:text-cyan-400 border-indigo-200/70 dark:border-indigo-800/60'
                  }`}
                >
                  <SlidersHorizontal className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider leading-none">
                    {isAdmin ? 'Campus Command Filters' : 'Smart Availability Console'}
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-none">
                    Instant filtering across day, slot, room, block &amp; live occupancy
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-[11px] font-bold bg-slate-100/90 dark:bg-slate-900/90 text-slate-600 dark:text-slate-300 border border-slate-200/70 dark:border-slate-800 tabular-nums">
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      isAdmin ? 'bg-rose-500' : 'bg-cyan-500'
                    }`}
                  />
                  Showing {filteredClassrooms.length} of {classrooms.length} rooms
                </span>

                {hasActiveFilters && (
                  <button
                    onClick={resetFilters}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-600 dark:text-rose-400 hover:text-rose-700 dark:hover:text-rose-300 transition-colors px-3 py-1 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200/80 dark:border-rose-800/80"
                  >
                    <X className="w-3 h-3" />
                    Reset
                  </button>
                )}
              </div>
            </div>

            {/* Primary 3-Column Filter Controls */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
              <CustomSelect
                label="Day of Week"
                options={dayOptions}
                value={selectedDay}
                onChange={setSelectedDay}
                icon={Calendar}
                placeholder="Current Today"
              />

              <CustomSelect
                label="Time Slot"
                options={STANDARD_SLOTS}
                value={selectedTime}
                onChange={setSelectedTime}
                icon={Clock}
                placeholder="Current Time"
              />

              <div>
                <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">
                  Search Room or Subject
                </label>
                <div className="relative">
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="e.g. T106, LT303, CAO, SE..."
                    className={`w-full pl-10 pr-9 py-3 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 text-slate-900 dark:text-white text-xs font-bold focus:outline-none focus:ring-2 transition-all ${
                      isAdmin
                        ? 'focus:ring-rose-500/25 focus:border-rose-500'
                        : 'focus:ring-thapar-500/25 focus:border-thapar-500'
                    }`}
                  />
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Balanced Two-Zone Segmented Filter Bar */}
            <div className="pt-3.5 border-t border-slate-100 dark:border-slate-800/80 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              {/* Academic Block Track */}
              <div className="flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-2 min-w-0">
                <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider shrink-0">
                  Block
                </span>
                <div className="inline-flex items-center gap-1 p-1 rounded-2xl bg-slate-100/90 dark:bg-slate-900/85 border border-slate-200/80 dark:border-slate-800 overflow-x-auto scrollbar-none max-w-full">
                  {availableBlocks.map((b) => {
                    const isSelected = selectedBlock === b;
                    return (
                      <button
                        key={b}
                        onClick={() => setSelectedBlock(b)}
                        className={`px-3 py-1.5 rounded-xl text-[11px] font-extrabold transition-all shrink-0 ${
                          isSelected
                            ? isAdmin
                              ? 'bg-gradient-to-r from-rose-600 to-amber-500 text-white shadow-md shadow-rose-500/20'
                              : 'bg-gradient-to-r from-thapar-600 to-cyan-500 text-white shadow-md shadow-indigo-500/20'
                            : 'text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-darkcard hover:text-slate-900 dark:hover:text-white'
                        }`}
                      >
                        {b}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Room Status Track */}
              <div className="flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-2 min-w-0 lg:justify-end">
                <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider shrink-0">
                  Status
                </span>
                <div className="inline-flex items-center gap-1 p-1 rounded-2xl bg-slate-100/90 dark:bg-slate-900/85 border border-slate-200/80 dark:border-slate-800 overflow-x-auto scrollbar-none max-w-full">
                  {statusFilterOptions.map((opt) => {
                    const isSelected = selectedStatus === opt.id;
                    const dotColor =
                      opt.id === 'AVAILABLE'
                        ? 'bg-emerald-500'
                        : opt.id === 'OCCUPIED'
                        ? 'bg-rose-500'
                        : opt.id === 'BOOKED'
                        ? 'bg-indigo-500'
                        : opt.id === 'ISSUES'
                        ? 'bg-amber-500'
                        : 'bg-slate-400';

                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setSelectedStatus(opt.id)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-extrabold transition-all shrink-0 border ${
                          isSelected
                            ? opt.activeClass
                            : 'border-transparent text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-darkcard hover:text-slate-900 dark:hover:text-white'
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            isSelected ? 'bg-white' : dotColor
                          }`}
                        />
                        <span>{opt.label}</span>
                        <span
                          className={`px-1.5 py-0.2 rounded-md text-[10px] font-black tabular-nums ${
                            isSelected
                              ? 'bg-white/20 text-white'
                              : 'bg-white dark:bg-darkcard text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {opt.count}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Expandable Interactive Block Utilization & Data Storytelling Bar */}
        <section className="rounded-3xl bg-white dark:bg-darkcard border border-slate-200/90 dark:border-darkborder shadow-sm overflow-hidden transition-all">
          <div className="px-5 py-3.5 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                isAdmin
                  ? 'bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400'
                  : 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400'
              }`}>
                <BarChart3 className="w-4 h-4" />
              </div>
              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-extrabold text-slate-900 dark:text-white truncate">
                    Campus Occupancy Split
                  </span>
                  <span className="font-bold text-emerald-600 dark:text-emerald-400 shrink-0 tabular-nums">
                    {availabilityPct}% Free ({summary.availableCount}/{summary.totalClassrooms})
                  </span>
                </div>
                {/* Animated Segmented Occupancy Meter */}
                <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden flex">
                  <div
                    style={{ width: `${availabilityPct}%` }}
                    className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-700 ease-out"
                    title={`Available: ${summary.availableCount}`}
                  />
                  {!isFaculty && bookedPct > 0 && (
                    <div
                      style={{ width: `${bookedPct}%` }}
                      className="h-full bg-indigo-500 transition-all duration-700 ease-out"
                      title={`Booked: ${summary.bookedCount || 0}`}
                    />
                  )}
                  <div
                    style={{ width: `${occupiedPct}%` }}
                    className="h-full bg-rose-500 transition-all duration-700 ease-out"
                    title={`Occupied: ${summary.occupiedCount}`}
                  />
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowBlockAnalytics((prev) => !prev)}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-2xl text-xs font-extrabold bg-slate-100 dark:bg-slate-800/90 hover:bg-slate-200/80 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 transition-all shrink-0 cursor-pointer"
            >
              <span>{showBlockAnalytics ? 'Hide Block Chart' : 'Block Chart'}</span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform duration-300 ${
                  showBlockAnalytics ? 'rotate-180' : ''
                }`}
              />
            </button>
          </div>

          {showBlockAnalytics && (
            <div className="animate-tab-enter px-5 pb-5 sm:px-6 sm:pb-6 pt-3 border-t border-slate-100 dark:border-darkborder space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                <span>Click any academic block bar below to filter the directory</span>
                <div className="flex items-center gap-3 font-bold">
                  <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                    <span className="w-2 h-2 rounded-full bg-emerald-500" /> Available
                  </span>
                  {!isFaculty && (
                    <span className="inline-flex items-center gap-1 text-indigo-600 dark:text-indigo-400">
                      <span className="w-2 h-2 rounded-full bg-indigo-500" /> Booked
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400">
                    <span className="w-2 h-2 rounded-full bg-rose-500" /> Occupied
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {blockAnalytics.map((item) => {
                  const availW = item.total ? Math.round((item.available / item.total) * 100) : 0;
                  const bookedW = !isFaculty && item.total ? Math.round((item.booked / item.total) * 100) : 0;
                  const occW = item.total ? Math.round((item.occupied / item.total) * 100) : 0;
                  const isFocused = selectedBlock === item.block;

                  return (
                    <button
                      key={item.block}
                      type="button"
                      onClick={() => setSelectedBlock(isFocused ? 'ALL' : item.block)}
                      className={`p-3.5 rounded-2xl border text-left transition-all duration-200 hover:-translate-y-0.5 cursor-pointer ${
                        isFocused
                          ? 'bg-thapar-50/70 dark:bg-thapar-950/30 border-thapar-500 ring-2 ring-thapar-500/20'
                          : 'bg-slate-50/80 dark:bg-slate-900/50 border-slate-200/80 dark:border-slate-800 hover:border-indigo-400/60'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className="text-xs font-black text-slate-900 dark:text-white">
                          {item.block}
                        </span>
                        <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                          {item.available}/{item.total} free
                        </span>
                      </div>

                      <div className="h-2.5 w-full rounded-full bg-slate-200/80 dark:bg-slate-800 overflow-hidden flex">
                        <div
                          style={{ width: `${availW}%` }}
                          className="h-full bg-emerald-500 transition-all duration-700 ease-out"
                        />
                        {!isFaculty && bookedW > 0 && (
                          <div
                            style={{ width: `${bookedW}%` }}
                            className="h-full bg-indigo-500 transition-all duration-700 ease-out"
                          />
                        )}
                        <div
                          style={{ width: `${occW}%` }}
                          className="h-full bg-rose-500 transition-all duration-700 ease-out"
                        />
                      </div>

                      {!isFaculty && item.issues > 0 && (
                        <p className="text-[10px] font-bold text-amber-600 dark:text-amber-400 mt-1.5">
                          {item.issues} active maintenance {item.issues === 1 ? 'ticket' : 'tickets'}
                        </p>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </section>

        {/* Admin Interactive Summary Metric Cards */}
        {!isFaculty && (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 sm:gap-4">
            <button
              type="button"
              onClick={() => setSelectedStatus('ALL')}
              className={`p-3.5 sm:p-5 rounded-2xl sm:rounded-3xl bg-white dark:bg-darkcard border text-left shadow-sm hover:-translate-y-0.5 hover:shadow-md flex items-center justify-between gap-2 transition-all duration-200 ${
                selectedStatus === 'ALL'
                  ? 'border-slate-400 dark:border-slate-600 ring-2 ring-slate-400/20'
                  : 'border-slate-200/90 dark:border-darkborder hover:border-slate-300'
              }`}
            >
              <div className="min-w-0">
                <p className="text-[10px] sm:text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider truncate">
                  Total Classrooms
                </p>
                <p className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white mt-0.5 sm:mt-1">
                  <AnimatedNumber value={summary.totalClassrooms} />
                </p>
              </div>
              <div className="w-9 h-9 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 flex items-center justify-center shrink-0">
                <Building2 className="w-4 h-4 sm:w-6 sm:h-6" />
              </div>
            </button>

            <button
              type="button"
              onClick={() => toggleStatusFilter('AVAILABLE')}
              className={`p-3.5 sm:p-5 rounded-2xl sm:rounded-3xl bg-white dark:bg-darkcard border text-left shadow-sm hover:-translate-y-0.5 hover:shadow-md flex items-center justify-between gap-2 transition-all duration-200 ${
                selectedStatus === 'AVAILABLE'
                  ? 'border-emerald-500 ring-2 ring-emerald-500/20'
                  : 'border-slate-200/90 dark:border-darkborder hover:border-emerald-400/60'
              }`}
            >
              <div className="min-w-0">
                <p className="text-[10px] sm:text-xs font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider truncate">
                  Available Now
                </p>
                <p className="text-2xl sm:text-3xl font-black text-emerald-600 dark:text-emerald-400 mt-0.5 sm:mt-1">
                  <AnimatedNumber value={summary.availableCount} />
                </p>
              </div>
              <div className="w-9 h-9 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center border border-emerald-200 dark:border-emerald-800 shrink-0">
                <CheckCircle2 className="w-4 h-4 sm:w-6 sm:h-6" />
              </div>
            </button>

            <button
              type="button"
              onClick={() => toggleStatusFilter('OCCUPIED')}
              className={`p-3.5 sm:p-5 rounded-2xl sm:rounded-3xl bg-white dark:bg-darkcard border text-left shadow-sm hover:-translate-y-0.5 hover:shadow-md flex items-center justify-between gap-2 transition-all duration-200 ${
                selectedStatus === 'OCCUPIED'
                  ? 'border-rose-500 ring-2 ring-rose-500/20'
                  : 'border-slate-200/90 dark:border-darkborder hover:border-rose-400/60'
              }`}
            >
              <div className="min-w-0">
                <p className="text-[10px] sm:text-xs font-bold text-rose-600 dark:text-rose-400 uppercase tracking-wider truncate">
                  Occupied Now
                </p>
                <p className="text-2xl sm:text-3xl font-black text-rose-600 dark:text-rose-400 mt-0.5 sm:mt-1">
                  <AnimatedNumber value={summary.occupiedCount} />
                </p>
              </div>
              <div className="w-9 h-9 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 flex items-center justify-center border border-rose-200 dark:border-rose-800 shrink-0">
                <XCircle className="w-4 h-4 sm:w-6 sm:h-6" />
              </div>
            </button>

            <button
              type="button"
              onClick={() => toggleStatusFilter('BOOKED')}
              className={`p-3.5 sm:p-5 rounded-2xl sm:rounded-3xl bg-white dark:bg-darkcard border text-left shadow-sm hover:-translate-y-0.5 hover:shadow-md flex items-center justify-between gap-2 transition-all duration-200 ${
                selectedStatus === 'BOOKED'
                  ? 'border-indigo-500 ring-2 ring-indigo-500/20'
                  : 'border-slate-200/90 dark:border-darkborder hover:border-indigo-400/60'
              }`}
            >
              <div className="min-w-0">
                <p className="text-[10px] sm:text-xs font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider truncate">
                  Booked / Reserved
                </p>
                <p className="text-2xl sm:text-3xl font-black text-indigo-600 dark:text-indigo-400 mt-0.5 sm:mt-1">
                  <AnimatedNumber value={summary.bookedCount || 0} />
                </p>
              </div>
              <div className="w-9 h-9 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 flex items-center justify-center border border-indigo-200 dark:border-indigo-800 shrink-0">
                <CalendarCheck2 className="w-4 h-4 sm:w-6 sm:h-6" />
              </div>
            </button>

            <button
              type="button"
              onClick={() => toggleStatusFilter('ISSUES')}
              className={`p-3.5 sm:p-5 rounded-2xl sm:rounded-3xl bg-white dark:bg-darkcard border text-left shadow-sm hover:-translate-y-0.5 hover:shadow-md flex items-center justify-between gap-2 col-span-2 sm:col-span-1 transition-all duration-200 ${
                selectedStatus === 'ISSUES'
                  ? 'border-amber-500 ring-2 ring-amber-500/20'
                  : 'border-slate-200/90 dark:border-darkborder hover:border-amber-400/60'
              }`}
            >
              <div className="min-w-0">
                <p className="text-[10px] sm:text-xs font-bold text-amber-600 dark:text-amber-400 uppercase tracking-wider truncate">
                  Issues / Maintenance
                </p>
                <p className="text-2xl sm:text-3xl font-black text-amber-600 dark:text-amber-400 mt-0.5 sm:mt-1">
                  <AnimatedNumber value={summary.maintenanceCount || 0} />
                </p>
              </div>
              <div className="w-9 h-9 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 flex items-center justify-center border border-amber-200 dark:border-amber-800 shrink-0">
                <Wrench className="w-4 h-4 sm:w-6 sm:h-6" />
              </div>
            </button>
          </div>
        )}

        {/* Classrooms Grid Area */}
        <div>
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Layers className="w-5 h-5 text-thapar-500" />
              Classroom Directory
              {selectedStatus !== 'ALL' && (
                <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                  {filteredClassrooms.length} shown
                </span>
              )}
            </h2>
            <div className="flex items-center gap-2 flex-wrap">
              {/* View Switcher: Grid Cards vs Compact List */}
              <div className="inline-flex items-center p-1 rounded-2xl bg-white dark:bg-darkcard border border-slate-200 dark:border-darkborder shadow-xs">
                <button
                  type="button"
                  onClick={() => setViewMode('grid')}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-bold transition-all cursor-pointer ${
                    viewMode === 'grid'
                      ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-950'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                  title="Card Grid View"
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Grid</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('compact')}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-bold transition-all cursor-pointer ${
                    viewMode === 'compact'
                      ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-950'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                  title="Compact List View"
                >
                  <List className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">List</span>
                </button>
              </div>

              <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-800/80 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                <span>Live Sync Active</span>
              </div>
              <button
                onClick={() => fetchAvailability(false)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl text-xs font-bold text-slate-700 dark:text-slate-200 bg-white dark:bg-darkcard border border-slate-200 dark:border-darkborder hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shadow-sm cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                Refresh
              </button>
            </div>
          </div>

          {loading ? (
            <div className="py-20 text-center space-y-3">
              <div className="w-8 h-8 border-4 border-thapar-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Evaluating classroom occupancy and maintenance status...
              </p>
            </div>
          ) : filteredClassrooms.length === 0 ? (
            <div className="py-16 text-center bg-white dark:bg-darkcard border border-slate-200 dark:border-darkborder rounded-3xl p-8">
              <HelpCircle className="w-10 h-10 text-slate-400 mx-auto mb-3" />
              <h3 className="text-base font-bold text-slate-800 dark:text-slate-200">No Classrooms Found</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto">
                No classrooms match your active filters. Try selecting a different status, academic block, or clearing search criteria.
              </p>
              {hasActiveFilters && (
                <button
                  onClick={resetFilters}
                  className="mt-4 px-4 py-2 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
                >
                  Reset All Filters
                </button>
              )}
            </div>
          ) : viewMode === 'grid' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredClassrooms.map((room, idx) => (
                <ClassroomCard
                  key={room.id}
                  classroom={room}
                  animationDelay={Math.min(idx * 25, 220)}
                  onViewSchedule={(cls) => setSelectedClassroomModal(cls)}
                  onViewTicket={(tkt) => setSelectedTicketModal(tkt)}
                  onBookRoom={(cls) => setBookModalClassroom(cls.roomNumber)}
                />
              ))}
            </div>
          ) : (
            /* Compact Interactive Scan View */
            <div className="animate-tab-enter rounded-3xl bg-white dark:bg-darkcard border border-slate-200/90 dark:border-darkborder shadow-sm overflow-hidden divide-y divide-slate-100 dark:divide-slate-800">
              {filteredClassrooms.map((room) => {
                const isAvail = room.status === 'AVAILABLE';
                const isBooked = room.status === 'BOOKED';
                const activeSessions = (room.todaySchedule || []).filter((e) => !e.isCancelled);
                return (
                  <div
                    key={room.id}
                    className="p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/80 dark:hover:bg-slate-900/50 transition-colors"
                  >
                    <div className="flex items-start sm:items-center gap-3 min-w-0">
                      <span
                        className={`w-2.5 h-2.5 rounded-full shrink-0 mt-1.5 sm:mt-0 ${
                          isAvail ? 'bg-emerald-500' : isBooked ? 'bg-indigo-500' : 'bg-rose-500'
                        }`}
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-black text-slate-900 dark:text-white">
                            {room.roomNumber}
                          </span>
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                            {room.block}
                          </span>
                          <span className="text-[11px] text-slate-400">
                            Cap {room.capacity || 60}
                          </span>
                          {!isFaculty && room.activeTicket && (
                            <button
                              type="button"
                              onClick={() => setSelectedTicketModal(room.activeTicket)}
                              className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800 cursor-pointer"
                            >
                              {room.activeTicket.category} Issue
                            </button>
                          )}
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                          {isAvail
                            ? `Free right now • ${activeSessions.length} ${activeSessions.length === 1 ? 'session' : 'sessions'} today`
                            : isBooked && room.currentBooking
                            ? `Booked: ${room.currentBooking.description} (${room.currentBooking.category})`
                            : room.currentOccupancy
                            ? `${room.currentOccupancy.subject} • Batch ${room.currentOccupancy.batch}`
                            : room.status}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {isAvail && (
                        <button
                          type="button"
                          onClick={() => setBookModalClassroom(room.roomNumber)}
                          className="px-3 py-1.5 rounded-xl bg-thapar-600 hover:bg-thapar-700 text-white text-[11px] font-extrabold transition-colors cursor-pointer"
                        >
                          Book
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setSelectedClassroomModal(room)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-thapar-50 dark:hover:bg-thapar-950/40 text-slate-700 dark:text-slate-200 hover:text-thapar-600 text-[11px] font-bold transition-colors cursor-pointer"
                      >
                        <span>Schedule</span>
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </main>

      {/* Schedule Modal Drawer */}
      {selectedClassroomModal && (
        <ClassroomScheduleModal
          classroom={selectedClassroomModal}
          onClose={() => setSelectedClassroomModal(null)}
          onBookRoom={(cls) => setBookModalClassroom(cls.roomNumber)}
        />
      )}

      {/* Ticket Details View Modal */}
      {selectedTicketModal && (
        <TicketDetailModal
          ticket={selectedTicketModal}
          onClose={() => setSelectedTicketModal(null)}
        />
      )}
    </div>
  );
}
