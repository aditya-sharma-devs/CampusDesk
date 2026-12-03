import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  School,
  Search,
  Clock,
  ShieldCheck,
  ArrowRight,
  CheckCircle2,
  CalendarDays,
  CalendarCheck2,
  Users,
  Wrench,
  ArrowDown,
  Building2,
  Check,
  Megaphone,
  Lock,
  BellRing,
  FlaskConical,
  LayoutGrid,
  SlidersHorizontal,
  GraduationCap,
  XCircle,
  BookOpen,
  Ban,
  ChevronDown,
  RefreshCw,
  HelpCircle,
  Layers
} from 'lucide-react';
import Navbar from '../components/Navbar';
import { useAuth } from '../context/AuthContext';

const TOUR_PREVIEW_ROOMS = [
  {
    id: 'T106',
    roomNumber: 'T106',
    block: 'T Block',
    roomType: 'Lecture Hall',
    capacity: 80,
    status: 'AVAILABLE',
    note: 'Open across morning slots • Ready for lecture or seminar'
  },
  {
    id: 'LT303',
    roomNumber: 'LT303',
    block: 'LT Block',
    roomType: 'Lecture Theatre',
    capacity: 200,
    status: 'OCCUPIED',
    note: 'Computer Architecture (UCS503) • Batch 3P14'
  },
  {
    id: 'E102',
    roomNumber: 'E102',
    block: 'E Block',
    roomType: 'Instructional Hall',
    capacity: 65,
    status: 'BOOKED',
    note: 'Reserved • Guest Seminar by IEEE Student Chapter'
  },
  {
    id: 'F201',
    roomNumber: 'F201',
    block: 'F Block',
    roomType: 'Tutorial & Lecture',
    capacity: 70,
    status: 'AVAILABLE',
    note: 'Free for makeup class, study group, or workshop'
  },
  {
    id: 'L301',
    roomNumber: 'L301',
    block: 'L Block',
    roomType: 'Lecture Hall',
    capacity: 90,
    status: 'OCCUPIED',
    note: 'Software Engineering (UCS503) • Batch 3P12'
  },
  {
    id: 'LP104',
    roomNumber: 'LP104',
    block: 'LP Block',
    roomType: 'Seminar Hall',
    capacity: 60,
    status: 'AVAILABLE',
    note: 'Projector & podium active • Available for booking'
  }
];

const BLOCK_FILTERS = ['ALL', 'T Block', 'LT Block', 'F Block', 'E Block', 'L Block', 'LP Block'];

const BLOCK_METADATA = [
  {
    block: 'T Block',
    prefix: 'T101 – T206',
    tag: 'Core Lecture Halls',
    desc: 'High-frequency CSE and core engineering classrooms equipped with smart projectors.',
    accent: 'from-thapar-500 to-indigo-500',
    icon: Building2,
    iconBg: 'bg-thapar-100 dark:bg-thapar-950/70 text-thapar-600 dark:text-thapar-400'
  },
  {
    block: 'LT Block',
    prefix: 'LT101 – LT303',
    tag: 'Lecture Theatres',
    desc: 'Tiered large-capacity auditoriums up to 200 seats for combined batches & guest talks.',
    accent: 'from-indigo-500 to-cyan-500',
    icon: Users,
    iconBg: 'bg-indigo-100 dark:bg-indigo-950/70 text-indigo-600 dark:text-indigo-400'
  },
  {
    block: 'F Block',
    prefix: 'F101 – F205',
    tag: 'Department Rooms',
    desc: 'Medium-capacity seminar and tutorial classrooms designed for interactive sessions.',
    accent: 'from-emerald-500 to-teal-500',
    icon: BookOpen,
    iconBg: 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-600 dark:text-emerald-400'
  },
  {
    block: 'E Block',
    prefix: 'E101 – E204',
    tag: 'Event & Classrooms',
    desc: 'Flexible academic rooms commonly booked for society workshops and extra lectures.',
    accent: 'from-cyan-500 to-blue-500',
    icon: CalendarCheck2,
    iconBg: 'bg-cyan-100 dark:bg-cyan-950/70 text-cyan-600 dark:text-cyan-400'
  },
  {
    block: 'L Block',
    prefix: 'L101 – L304',
    tag: 'Tutorials & Classes',
    desc: 'Structured lecture & tutorial rooms synced across batchwise weekly schedules.',
    accent: 'from-violet-500 to-purple-500',
    icon: Layers,
    iconBg: 'bg-violet-100 dark:bg-violet-950/70 text-violet-600 dark:text-violet-400'
  },
  {
    block: 'LP Block',
    prefix: 'LP101 – LP109',
    tag: 'Activity & Labs',
    desc: 'Instructional halls and lab-adjacent spaces built for practical 1h 40m coursework.',
    accent: 'from-amber-500 to-orange-500',
    icon: FlaskConical,
    iconBg: 'bg-amber-100 dark:bg-amber-950/70 text-amber-600 dark:text-amber-400'
  }
];

const PREVIEW_TABS = [
  { id: 'availability', label: 'Availability Engine', icon: Building2 },
  { id: 'student', label: 'Student Portal', icon: GraduationCap },
  { id: 'faculty', label: 'Faculty Schedule', icon: CalendarDays },
  { id: 'admin', label: 'Admin Ops', icon: ShieldCheck }
];

const TIET_TIME_ARCHITECTURE = [
  { slot: '08:00 – 08:50 AM', label: 'Slot 1 • Morning Lecture / Tutorial', badge: '50m Slot', kind: 'class' },
  { slot: '08:50 – 01:00 PM', label: 'Slots 2–6 • Forenoon Academic Windows', badge: '5 × 50m', kind: 'class' },
  { slot: '01:00 – 01:50 PM', label: 'Free Time • Lunch Break (No Classes/Labs)', badge: 'Reserved Break', kind: 'free' },
  { slot: '01:50 – 05:10 PM', label: 'Afternoon Classes & Manual-Time Labs', badge: '50m / 1h 40m', kind: 'lab' }
];

const CORE_CAPABILITIES = [
  {
    title: 'Real-Time Background Sync',
    desc: 'Classrooms refresh automatically inside the app with instant focus-aware syncing and zero manual reloads.',
    icon: RefreshCw,
    tint: 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-600 dark:text-emerald-400'
  },
  {
    title: 'Password-Gated Teacher Portal',
    desc: 'Faculty unlock their weekly class builder with a portal password on each open, saving 50m classes & 1h 40m manual-time labs cleanly.',
    icon: Lock,
    tint: 'bg-indigo-100 dark:bg-indigo-950/70 text-indigo-600 dark:text-indigo-400'
  },
  {
    title: '15-Min Pre-Class Student Alerts',
    desc: 'Students see live Next-Class countdowns, ongoing lecture progress bars, and automatic 15-minute prior reminders.',
    icon: BellRing,
    tint: 'bg-teal-100 dark:bg-teal-950/70 text-teal-600 dark:text-teal-400'
  },
  {
    title: 'One-Click Week Cancellation',
    desc: 'Cancelling a class for the week notifies the target batch and automatically frees the classroom for others.',
    icon: Ban,
    tint: 'bg-rose-100 dark:bg-rose-950/70 text-rose-600 dark:text-rose-400'
  },
  {
    title: 'Conflict-Free Room Bookings',
    desc: 'Faculty and Student Organisations request open lecture halls for events or seminars with live Admin approval tracking.',
    icon: CalendarCheck2,
    tint: 'bg-thapar-100 dark:bg-thapar-950/70 text-thapar-600 dark:text-thapar-400'
  },
  {
    title: 'Infrastructure Issue Ticketing',
    desc: 'Log projector flickers, podium mics, or AC faults directly on rooms; active tickets clear automatically when resolved.',
    icon: Wrench,
    tint: 'bg-amber-100 dark:bg-amber-950/70 text-amber-600 dark:text-amber-400'
  }
];

const PLATFORM_FAQS = [
  {
    q: 'Why is the Faculty Weekly Class Schedule password-protected every time?',
    a: 'Since Faculty members and Student Organisations share Faculty/Org accounts on CampusDesk, the Weekly Class Schedule portal requires the Faculty Access Password on every open (kept only in memory) so official batch timetables remain strictly teacher-managed.'
  },
  {
    q: 'How are the 01:00 PM – 01:50 PM lunch break and lab timings handled?',
    a: 'The 01:00 PM – 01:50 PM window is treated strictly as Free Time and excluded from all classes and labs. Standard lectures and tutorials follow 50-minute TIET slots, while Labs let faculty enter custom manual times and span across two grid cells cleanly.'
  },
  {
    q: 'What happens when a teacher cancels a class for this week?',
    a: 'Sending a batch broadcast with Week Cancellation marks that session as Cancelled (This Week Only) on the student portal AND automatically opens the room in the Live Availability Directory for that slot.'
  },
  {
    q: 'Do students see their specific batch timetable automatically after login?',
    a: 'Yes. Students register with their academic batch (such as 3P14), unlocking their personal timetable, Next-Class countdown, Lecture/Lab/Tutorial filters, batch teacher announcements, and interactive weekly workload view inside the portal.'
  }
];

function Reveal({ children, className = '', delay = 0 }) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return undefined;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.1, rootMargin: '0px 0px -24px 0px' }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delay}ms` }}
      className={`transition-all duration-700 ease-out will-change-transform ${
        visible ? 'opacity-100 translate-y-0 scale-100' : 'opacity-0 translate-y-5 scale-[0.99]'
      } ${className}`}
    >
      {children}
    </div>
  );
}

export default function LandingPage() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('availability');
  const [previewBlock, setPreviewBlock] = useState('ALL');
  const [openFaq, setOpenFaq] = useState(0);

  const previewRooms = useMemo(() => {
    const filtered =
      previewBlock === 'ALL'
        ? TOUR_PREVIEW_ROOMS
        : TOUR_PREVIEW_ROOMS.filter((room) => room.block === previewBlock);
    return filtered.slice(0, 3);
  }, [previewBlock]);

  const scrollToPreview = (targetTab, targetBlock) => {
    if (targetTab) setActiveTab(targetTab);
    if (targetBlock) setPreviewBlock(targetBlock);
    const el = document.getElementById('preview-section');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const primaryPortalPath = user
    ? user.role === 'STUDENT'
      ? '/student-dashboard'
      : '/dashboard'
    : '/login';

  const primaryPortalLabel = user ? 'Open Your Portal' : 'Sign In to CampusDesk';

  return (
    <div className="min-h-screen flex flex-col overflow-x-clip bg-slate-50 dark:bg-darkbg text-slate-900 dark:text-slate-100 transition-colors duration-300 selection:bg-thapar-500 selection:text-white">
      <Navbar />

      {/* =========================================================
          1. ARCHITECTURAL HERO & PRODUCT WORKSPACE SHOWCASE
         ========================================================= */}
      <section className="relative overflow-hidden pt-6 pb-12 sm:pt-9 sm:pb-14">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-hero-grid opacity-75 [mask-image:radial-gradient(ellipse_at_top,black_18%,transparent_76%)] -z-10"
        />
        <div
          aria-hidden="true"
          className="animate-orb-drift pointer-events-none absolute -top-24 left-[16%] w-[340px] sm:w-[480px] h-[340px] sm:h-[480px] rounded-full bg-thapar-500/18 dark:bg-thapar-500/16 blur-[96px] -z-10"
        />
        <div
          aria-hidden="true"
          className="animate-orb-drift-slow pointer-events-none absolute top-14 right-[12%] w-[260px] sm:w-[390px] h-[260px] sm:h-[390px] rounded-full bg-cyan-500/14 dark:bg-indigo-500/15 blur-[92px] -z-10"
        />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          {/* Institutional Identity Badge (No internal DB counts leaked publicly) */}
          <div
            className="animate-hero-rise inline-flex flex-wrap items-center justify-center gap-2.5 px-3.5 py-1 rounded-full bg-white/85 dark:bg-slate-900/75 border border-slate-200/90 dark:border-slate-700/70 shadow-sm backdrop-blur-md text-[11px] sm:text-xs font-bold text-slate-700 dark:text-slate-200 mb-3.5"
            style={{ animationDelay: '0ms' }}
          >
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-thapar-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-thapar-500" />
            </span>
            <span className="text-thapar-600 dark:text-thapar-400 font-extrabold">
              Thapar Institute of Engineering &amp; Technology
            </span>
            <span className="text-slate-300 dark:text-slate-700 hidden sm:inline">•</span>
            <span className="text-slate-500 dark:text-slate-400">CampusDesk Platform</span>
          </div>

          {/* Balanced Display Headline */}
          <h1
            className="animate-hero-rise text-3xl sm:text-5xl lg:text-[3.55rem] font-black text-slate-950 dark:text-white tracking-tight leading-[1.08] max-w-4xl mx-auto"
            style={{ animationDelay: '70ms' }}
          >
            Campus Classrooms &amp; Schedules.{' '}
            <span className="bg-gradient-to-r from-thapar-600 via-indigo-500 to-cyan-500 animate-gradient-flow bg-clip-text text-transparent">
              Synchronized Live.
            </span>
          </h1>

          {/* Concise Product Narrative */}
          <p
            className="animate-hero-rise mt-3 text-xs sm:text-[15px] text-slate-600 dark:text-slate-300 max-w-2xl mx-auto leading-relaxed font-medium"
            style={{ animationDelay: '130ms' }}
          >
            Students track batch timetables with 15-minute class alerts, while faculty locate open halls, build weekly schedules, reserve rooms, and broadcast updates across TIET.
          </p>

          {/* Clean 2-Button Hero Action Row */}
          <div
            className="animate-hero-rise mt-6 flex flex-col sm:flex-row items-center justify-center gap-3 max-w-md sm:max-w-none mx-auto"
            style={{ animationDelay: '190ms' }}
          >
            <button
              type="button"
              onClick={() => scrollToPreview()}
              className="group relative overflow-hidden w-full sm:w-auto px-6 py-3.5 rounded-2xl text-xs sm:text-sm font-extrabold text-white bg-gradient-to-r from-thapar-600 to-indigo-600 shadow-lg shadow-thapar-500/25 hover:shadow-thapar-500/40 transition-all duration-300 hover:-translate-y-0.5 flex items-center justify-center gap-2 cursor-pointer"
            >
              <span className="absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-700 bg-gradient-to-r from-transparent via-white/20 to-transparent" />
              <span className="relative">Explore Product Tour</span>
              <ArrowDown className="relative w-4 h-4 transition-transform duration-300 group-hover:translate-y-0.5" />
            </button>

            <Link
              to={primaryPortalPath}
              className="group w-full sm:w-auto px-6 py-3.5 rounded-2xl text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100 bg-white/90 dark:bg-darkcard/90 backdrop-blur-md border border-slate-200/90 dark:border-darkborder hover:border-thapar-400/70 transition-all duration-300 hover:-translate-y-0.5 shadow-sm flex items-center justify-center gap-2"
            >
              <span>{primaryPortalLabel}</span>
              <ArrowRight className="w-4 h-4 text-thapar-500 transition-transform duration-300 group-hover:translate-x-1" />
            </Link>
          </div>

          {/* Interactive Workspace Showcase Console (Illustrative Tour — live room data strictly inside app) */}
          <div
            id="preview-section"
            className="animate-hero-rise mt-8 sm:mt-9 relative max-w-6xl mx-auto text-left scroll-mt-20"
            style={{ animationDelay: '260ms' }}
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -inset-2.5 rounded-[32px] bg-gradient-to-r from-thapar-500/15 via-indigo-500/15 to-emerald-500/15 blur-2xl -z-10"
            />

            <div className="p-[1px] rounded-[26px] bg-gradient-to-br from-thapar-500/40 via-slate-300/40 dark:via-slate-700/60 to-emerald-500/40 shadow-2xl shadow-slate-950/10">
              <div className="rounded-[25px] bg-white/95 dark:bg-darkcard/95 backdrop-blur-xl p-4 sm:p-6 space-y-5">
                {/* Console Header */}
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5 pb-4 border-b border-slate-200/80 dark:border-darkborder">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="hidden sm:flex items-center gap-1.5 shrink-0">
                      <span className="w-2.5 h-2.5 rounded-full bg-rose-400/85" />
                      <span className="w-2.5 h-2.5 rounded-full bg-amber-400/85" />
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-400/85" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h2 className="text-sm sm:text-base font-black text-slate-900 dark:text-white tracking-tight">
                          Inside CampusDesk • Interactive Feature Tour
                        </h2>
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800/80">
                          4 Role Modules
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        Preview how CampusDesk looks inside once you sign in with your campus role.
                      </p>
                    </div>
                  </div>

                  {/* Interactive Switcher Pills */}
                  <div className="flex items-center gap-1 p-1 rounded-2xl bg-slate-100/90 dark:bg-slate-900/90 border border-slate-200/90 dark:border-slate-800 overflow-x-auto scrollbar-none">
                    {PREVIEW_TABS.map((tab) => {
                      const Icon = tab.icon;
                      const isActive = activeTab === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setActiveTab(tab.id)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-bold whitespace-nowrap transition-all duration-200 cursor-pointer ${
                            isActive
                              ? 'bg-gradient-to-r from-thapar-600 to-indigo-600 text-white shadow-sm'
                              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-white/70 dark:hover:bg-slate-800/70'
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5 shrink-0" />
                          <span>{tab.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* TAB 1: AVAILABILITY ENGINE PREVIEW */}
                {activeTab === 'availability' && (
                  <div key={`availability-${previewBlock}`} className="animate-tab-enter space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {BLOCK_FILTERS.map((blk) => (
                          <button
                            key={blk}
                            type="button"
                            onClick={() => setPreviewBlock(blk)}
                            className={`px-2.5 py-1 rounded-xl text-[11px] font-extrabold transition-all duration-200 cursor-pointer ${
                              previewBlock === blk
                                ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-950 shadow-xs'
                                : 'bg-slate-100/90 dark:bg-slate-900/70 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-800 hover:border-thapar-400/70'
                            }`}
                          >
                            {blk}
                          </button>
                        ))}
                      </div>

                      <Link
                        to={primaryPortalPath}
                        className="group inline-flex items-center gap-1 text-xs font-extrabold text-thapar-600 dark:text-thapar-400 hover:underline"
                      >
                        <span>{user ? 'Open Live Directory' : 'Sign In for Live Room Data'}</span>
                        <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-1" />
                      </Link>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      {previewRooms.map((room) => {
                        const isAvail = room.status === 'AVAILABLE';
                        const isBooked = room.status === 'BOOKED';
                        const accent = isAvail
                          ? 'from-emerald-400 via-teal-500 to-emerald-500'
                          : isBooked
                          ? 'from-indigo-400 via-violet-500 to-indigo-500'
                          : 'from-rose-400 via-pink-500 to-rose-500';
                        const badgeClass = isAvail
                          ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                          : isBooked
                          ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800'
                          : 'bg-rose-50 text-rose-700 dark:bg-rose-950/70 dark:text-rose-300 border-rose-200 dark:border-rose-800';

                        return (
                          <div
                            key={room.id}
                            className="group relative overflow-hidden rounded-2xl bg-slate-50/90 dark:bg-slate-900/65 border border-slate-200/90 dark:border-slate-800 p-4 sm:p-5 flex flex-col justify-between gap-3.5 hover:border-thapar-400/70 hover:-translate-y-1 hover:shadow-md transition-all duration-300"
                          >
                            <div className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${accent}`} />

                            <div className="flex items-start justify-between gap-2 pt-0.5">
                              <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                  <span className="text-lg font-black text-slate-900 dark:text-white tracking-tight">
                                    {room.roomNumber}
                                  </span>
                                  <span className="px-2 py-0.5 rounded-md bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[10px] font-bold text-slate-600 dark:text-slate-300">
                                    {room.block}
                                  </span>
                                </div>
                                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                                  {room.roomType} • Cap: {room.capacity} seats
                                </p>
                              </div>

                              <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold border shrink-0 ${badgeClass}`}>
                                {isAvail ? (
                                  <CheckCircle2 className="w-3 h-3" />
                                ) : isBooked ? (
                                  <CalendarCheck2 className="w-3 h-3" />
                                ) : (
                                  <XCircle className="w-3 h-3" />
                                )}
                                {room.status}
                              </span>
                            </div>

                            <div className="p-2.5 rounded-xl bg-white dark:bg-darkcard border border-slate-200/70 dark:border-slate-800 text-[11px]">
                              <p
                                className={`font-bold truncate ${
                                  isAvail
                                    ? 'text-emerald-600 dark:text-emerald-400'
                                    : isBooked
                                    ? 'text-indigo-600 dark:text-indigo-300'
                                    : 'text-rose-600 dark:text-rose-300'
                                }`}
                              >
                                {room.note}
                              </p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* TAB 2: STUDENT PORTAL */}
                {activeTab === 'student' && (
                  <div key="student" className="animate-tab-enter grid grid-cols-1 lg:grid-cols-3 gap-4">
                    <div className="lg:col-span-2 p-5 rounded-2xl bg-gradient-to-br from-emerald-500/10 via-teal-500/5 to-transparent border border-emerald-500/25 space-y-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 text-[11px] font-black">
                          <GraduationCap className="w-3.5 h-3.5" />
                          Personalized Batch Timetable View
                        </div>
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-100 dark:bg-amber-950/70 text-amber-700 dark:text-amber-300 text-[10px] font-extrabold border border-amber-200 dark:border-amber-800">
                          <BellRing className="w-3 h-3" />
                          15-Min Auto Reminder
                        </span>
                      </div>

                      <div className="p-4 rounded-2xl bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
                        <div className="space-y-1">
                          <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                            Next Scheduled Session
                          </span>
                          <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                            Software Engineering (UCS503)
                          </h3>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            Room <strong className="text-slate-800 dark:text-slate-200">LT101 (LT Block)</strong> • 11:20 AM – 12:10 PM
                          </p>
                        </div>
                        <div className="px-4 py-2 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white text-center shrink-0">
                          <p className="text-[10px] font-bold uppercase opacity-85">Live Countdown</p>
                          <p className="text-lg sm:text-xl font-black font-mono">14m 20s</p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 text-[11px]">
                        <span className="px-2.5 py-1 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 font-bold">
                          Session Filter: All · Lectures · Labs · Tutorials
                        </span>
                        <span className="px-2.5 py-1 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 font-bold text-slate-500">
                          Interactive Weekly Workload Chart
                        </span>
                      </div>
                    </div>

                    <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 flex flex-col justify-between gap-3.5">
                      <div className="space-y-2.5">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-xl bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                            <Megaphone className="w-4 h-4" />
                          </div>
                          <div>
                            <h4 className="text-xs font-black text-slate-900 dark:text-white">Teacher Broadcast Inbox</h4>
                            <p className="text-[10px] text-slate-500">My Batch | All Batches | Custom</p>
                          </div>
                        </div>

                        <div className="p-3 rounded-xl bg-rose-50/80 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/60 space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[10px] font-black text-rose-700 dark:text-rose-300 uppercase">Cancelled This Week</span>
                            <span className="text-[10px] font-mono text-slate-400">Batch Alert</span>
                          </div>
                          <p className="text-xs font-bold text-slate-900 dark:text-white">
                            Afternoon Tutorial Rescheduled
                          </p>
                          <p className="text-[10px] text-slate-500 dark:text-slate-400">
                            Assigned room opens automatically in Live Availability.
                          </p>
                        </div>
                      </div>

                      <Link
                        to={user ? '/student-dashboard' : '/signup'}
                        className="group inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold transition-colors"
                      >
                        <span>{user ? 'Open Student Portal' : 'Join as Student'}</span>
                        <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-1" />
                      </Link>
                    </div>
                  </div>
                )}

                {/* TAB 3: FACULTY SCHEDULE */}
                {activeTab === 'faculty' && (
                  <div key="faculty" className="animate-tab-enter grid grid-cols-1 lg:grid-cols-3 gap-4">
                    <div className="lg:col-span-2 p-5 rounded-2xl bg-indigo-50/60 dark:bg-indigo-950/20 border border-indigo-200/80 dark:border-indigo-900/60 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-indigo-600 text-white text-[10px] font-black uppercase">
                            <Lock className="w-3 h-3" />
                            Password-Gated
                          </span>
                          <span className="text-xs font-black text-slate-900 dark:text-white">
                            Faculty Weekly Class Schedule
                          </span>
                        </div>
                        <span className="text-[11px] font-bold text-indigo-600 dark:text-indigo-300">
                          Synced by Faculty Email
                        </span>
                      </div>

                      <div className="space-y-2 text-[11px]">
                        <div className="grid grid-cols-3 gap-2 p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                          <span className="font-mono font-bold text-slate-500">09:40 – 10:30 AM</span>
                          <span className="font-extrabold text-indigo-700 dark:text-indigo-300">50m Lecture Session</span>
                          <span className="text-right font-bold text-slate-600 dark:text-slate-300">Batch Sync</span>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/60 text-amber-800 dark:text-amber-300 font-bold">
                          <span className="font-mono">01:00 – 01:50 PM</span>
                          <span>Free / Lunch Time (Excluded from Classes &amp; Labs)</span>
                        </div>

                        <div className="grid grid-cols-3 gap-2 p-2.5 rounded-xl bg-purple-50 dark:bg-purple-950/30 border border-purple-200 dark:border-purple-800/70">
                          <span className="font-mono font-bold text-purple-700 dark:text-purple-300">Manual Time</span>
                          <span className="font-extrabold text-purple-800 dark:text-purple-200 flex items-center gap-1">
                            <FlaskConical className="w-3.5 h-3.5 shrink-0" />
                            2-Slot Merged Lab Session
                          </span>
                          <span className="text-right font-bold text-purple-700 dark:text-purple-300">Custom Range</span>
                        </div>
                      </div>
                    </div>

                    <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 flex flex-col justify-between gap-3.5">
                      <div className="space-y-2">
                        <div className="flex items-center gap-2 text-xs font-black text-slate-900 dark:text-white">
                          <Ban className="w-4 h-4 text-rose-500" />
                          Cancel Week &amp; Instant Room Release
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                          Ping any student batch with room announcements or cancel a single week&apos;s lecture—immediately freeing the room inside the portal.
                        </p>
                      </div>

                      <Link
                        to={primaryPortalPath}
                        className="group inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold transition-colors"
                      >
                        <span>{user ? 'Open Faculty Desk' : 'Sign In as Faculty'}</span>
                        <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-1" />
                      </Link>
                    </div>
                  </div>
                )}

                {/* TAB 4: ADMIN OPS */}
                {activeTab === 'admin' && (
                  <div key="admin" className="animate-tab-enter grid grid-cols-1 lg:grid-cols-2 gap-4">
                    <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-black uppercase tracking-wider text-indigo-600 dark:text-indigo-400 flex items-center gap-1.5">
                          <CalendarCheck2 className="w-4 h-4" />
                          Booking Approval Queue
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 text-[10px] font-extrabold">
                          Admin Control
                        </span>
                      </div>

                      <div className="p-3.5 rounded-xl bg-white dark:bg-darkcard border border-slate-200 dark:border-slate-800 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-black text-slate-900 dark:text-white">
                            Guest Lecture Hall Reservation Request
                          </span>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                            PENDING
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500">
                          Review faculty &amp; organisation booking slots with one click
                        </p>
                        <div className="flex items-center gap-2 pt-0.5">
                          <span className="px-3 py-1 rounded-lg bg-emerald-600 text-white text-[10px] font-bold">
                            Approve Room
                          </span>
                          <span className="px-3 py-1 rounded-lg bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-[10px] font-bold">
                            Reject
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-black uppercase tracking-wider text-amber-600 dark:text-amber-400 flex items-center gap-1.5">
                          <Wrench className="w-4 h-4" />
                          Facility &amp; Hardware Desk
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 text-[10px] font-extrabold">
                          Live Tracking
                        </span>
                      </div>

                      <div className="space-y-2">
                        <div className="p-3 rounded-xl bg-white dark:bg-darkcard border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                              Podium Microphone &amp; Audio Faults
                            </p>
                            <p className="text-[10px] text-slate-500">Surfaced on internal room cards for Admins</p>
                          </div>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 shrink-0">
                            IN PROGRESS
                          </span>
                        </div>

                        <div className="p-3 rounded-xl bg-white dark:bg-darkcard border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                              Projector Display &amp; AC Repairs
                            </p>
                            <p className="text-[10px] text-slate-500">Cleared automatically once resolved</p>
                          </div>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 shrink-0">
                            RESOLVED
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================
          2. 6 ACADEMIC BLOCKS ARCHITECTURE SHOWCASE (NO LIVE COUNTS LEAKED)
         ========================================================= */}
      <section className="py-14 sm:py-16 bg-white dark:bg-darkcard border-t border-slate-200/80 dark:border-darkborder">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Reveal className="text-center max-w-2xl mx-auto mb-10 space-y-2">
            <span className="text-[10px] font-extrabold uppercase tracking-widest text-thapar-600 dark:text-thapar-400">
              Complete Campus Coverage
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
              Six Academic Blocks Organized in One Workspace
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              Smart block detection organizes every lecture hall, theatre, tutorial room, and seminar venue across TIET. Click any block to inspect its preview above.
            </p>
          </Reveal>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
            {BLOCK_METADATA.map((item, idx) => {
              const Icon = item.icon;
              return (
                <Reveal key={item.block} delay={idx * 55}>
                  <button
                    type="button"
                    onClick={() => scrollToPreview('availability', item.block)}
                    className="group w-full h-full text-left relative overflow-hidden p-5 sm:p-6 rounded-2xl bg-slate-50/90 dark:bg-slate-900/55 border border-slate-200/85 dark:border-slate-800 hover:border-thapar-400/70 hover:-translate-y-1 hover:shadow-lg transition-all duration-300 cursor-pointer flex flex-col justify-between gap-4"
                  >
                    <div className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${item.accent}`} />

                    <div className="space-y-3 pt-0.5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${item.iconBg}`}>
                            <Icon className="w-5 h-5" />
                          </div>
                          <div>
                            <h3 className="text-base font-black text-slate-900 dark:text-white leading-tight">
                              {item.block}
                            </h3>
                            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                              {item.tag}
                            </span>
                          </div>
                        </div>

                        <span className="px-2 py-0.5 rounded-lg text-[10px] font-mono font-bold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 shrink-0">
                          {item.prefix}
                        </span>
                      </div>

                      <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                        {item.desc}
                      </p>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-slate-200/60 dark:border-slate-800/80 text-[11px] font-extrabold text-thapar-600 dark:text-thapar-400">
                      <span>Preview in Tour</span>
                      <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-1" />
                    </div>
                  </button>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* =========================================================
          3. THREE ROLE-TAILORED PORTALS
         ========================================================= */}
      <section className="py-14 sm:py-16 bg-slate-50 dark:bg-darkbg border-t border-slate-200/80 dark:border-darkborder">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Reveal className="text-center max-w-2xl mx-auto mb-10 sm:mb-12">
            <span className="text-[10px] font-extrabold uppercase tracking-widest text-thapar-600 dark:text-thapar-400 bg-thapar-50 dark:bg-thapar-950/60 px-3 py-1 rounded-full border border-thapar-200 dark:border-thapar-800">
              Three Portals • One Platform
            </span>
            <h2 className="text-2xl sm:text-4xl font-black text-slate-900 dark:text-white tracking-tight mt-3">
              Tailored Workspaces for Every Role
            </h2>
            <p className="mt-2 text-xs sm:text-sm text-slate-600 dark:text-slate-400">
              Role-isolated views keep Student, Faculty &amp; Organisation, and Admin workflows clean and uncluttered.
            </p>
          </Reveal>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {/* Student Portal */}
            <Reveal delay={0}>
              <div className="group h-full relative overflow-hidden p-6 rounded-3xl bg-white dark:bg-darkcard border border-slate-200/90 dark:border-darkborder flex flex-col justify-between gap-5 hover:border-emerald-500/45 hover:-translate-y-1 hover:shadow-lg transition-all duration-300">
                <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-emerald-400 to-teal-500" />
                <div className="space-y-3.5">
                  <div className="flex items-center justify-between">
                    <div className="w-11 h-11 rounded-2xl bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                      <GraduationCap className="w-5 h-5" />
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-emerald-100/80 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300">
                      Student
                    </span>
                  </div>

                  <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
                    Batch Timetable &amp; Alerts
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    Synced with faculty schedules so students never miss room shifts, labs, or cancelled sessions.
                  </p>

                  <ul className="space-y-2 text-xs text-slate-700 dark:text-slate-300 pt-1">
                    <li className="flex items-start gap-2">
                      <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                      <span>Next-Class countdown &amp; 15-min auto popup</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                      <span>Interactive My Batch Weekly Workload chart</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                      <span>Teacher Broadcast &amp; Cancellation Inbox</span>
                    </li>
                  </ul>
                </div>

                <Link
                  to={user ? (user.role === 'STUDENT' ? '/student-dashboard' : '/dashboard') : '/signup'}
                  className="inline-flex items-center gap-1.5 text-xs font-extrabold text-emerald-600 dark:text-emerald-400 hover:underline"
                >
                  <span>{user ? 'Open Dashboard' : 'Register with Batch'}</span>
                  <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-1" />
                </Link>
              </div>
            </Reveal>

            {/* Faculty & Orgs */}
            <Reveal delay={90}>
              <div className="group h-full relative overflow-hidden p-6 rounded-3xl bg-white dark:bg-darkcard border border-slate-200/90 dark:border-darkborder flex flex-col justify-between gap-5 hover:border-thapar-500/45 hover:-translate-y-1 hover:shadow-lg transition-all duration-300">
                <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-thapar-500 to-indigo-500" />
                <div className="space-y-3.5">
                  <div className="flex items-center justify-between">
                    <div className="w-11 h-11 rounded-2xl bg-thapar-100 dark:bg-thapar-950 text-thapar-600 dark:text-thapar-400 flex items-center justify-center">
                      <BookOpen className="w-5 h-5" />
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-indigo-100/80 dark:bg-indigo-950/80 text-indigo-700 dark:text-indigo-300">
                      Faculty &amp; Orgs
                    </span>
                  </div>

                  <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
                    Room Lookup &amp; Weekly Grid
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    Check live room occupancy, reserve event halls, and manage password-protected batch schedules.
                  </p>

                  <ul className="space-y-2 text-xs text-slate-700 dark:text-slate-300 pt-1">
                    <li className="flex items-start gap-2">
                      <Check className="w-3.5 h-3.5 text-thapar-500 shrink-0 mt-0.5" />
                      <span>Password-gated 50m Classes &amp; manual Labs</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Check className="w-3.5 h-3.5 text-thapar-500 shrink-0 mt-0.5" />
                      <span>Event room reservations + My Bookings tracker</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Check className="w-3.5 h-3.5 text-thapar-500 shrink-0 mt-0.5" />
                      <span>Ping batches or cancel week to free classroom</span>
                    </li>
                  </ul>
                </div>

                <Link
                  to={primaryPortalPath}
                  className="inline-flex items-center gap-1.5 text-xs font-extrabold text-thapar-600 dark:text-thapar-400 hover:underline"
                >
                  <span>{user ? 'Open Availability Desk' : 'Sign In to Faculty Desk'}</span>
                  <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-1" />
                </Link>
              </div>
            </Reveal>

            {/* Admin Operations */}
            <Reveal delay={180}>
              <div className="group h-full relative overflow-hidden p-6 rounded-3xl bg-white dark:bg-darkcard border border-slate-200/90 dark:border-darkborder flex flex-col justify-between gap-5 hover:border-amber-500/45 hover:-translate-y-1 hover:shadow-lg transition-all duration-300">
                <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-amber-400 to-orange-500" />
                <div className="space-y-3.5">
                  <div className="flex items-center justify-between">
                    <div className="w-11 h-11 rounded-2xl bg-amber-100 dark:bg-amber-950 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                      <ShieldCheck className="w-5 h-5" />
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-amber-100/80 dark:bg-amber-950/80 text-amber-700 dark:text-amber-300">
                      Admin
                    </span>
                  </div>

                  <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
                    Approvals &amp; Maintenance
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    Monitor 5-way campus KPIs, approve room reservation requests, and resolve AV or AC hardware issues.
                  </p>

                  <ul className="space-y-2 text-xs text-slate-700 dark:text-slate-300 pt-1">
                    <li className="flex items-start gap-2">
                      <Check className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                      <span>5-KPI operational filters &amp; Block Chart view</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Check className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                      <span>One-click Approve / Reject booking queue</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Check className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                      <span>Projector, Mic &amp; AC ticket status tracking</span>
                    </li>
                  </ul>
                </div>

                <Link
                  to={primaryPortalPath}
                  className="inline-flex items-center gap-1.5 text-xs font-extrabold text-amber-600 dark:text-amber-400 hover:underline"
                >
                  <span>{user ? 'Open Operations View' : 'Admin Sign In'}</span>
                  <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-1" />
                </Link>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* =========================================================
          4. CORE CAPABILITIES GRID (ABOUT THIS WEBSITE)
         ========================================================= */}
      <section className="py-14 sm:py-16 bg-white dark:bg-darkcard border-t border-slate-200/80 dark:border-darkborder">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Reveal className="text-center max-w-2xl mx-auto mb-10">
            <span className="text-[10px] font-extrabold uppercase tracking-widest text-indigo-600 dark:text-indigo-400">
              Built for Thapar Institute
            </span>
            <h2 className="text-2xl sm:text-4xl font-black text-slate-900 dark:text-white tracking-tight mt-2">
              Everything Built Into CampusDesk
            </h2>
            <p className="mt-2 text-xs sm:text-sm text-slate-600 dark:text-slate-400">
              Six focused workflows engineered for daily teaching, student scheduling, and campus logistics.
            </p>
          </Reveal>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
            {CORE_CAPABILITIES.map((cap, idx) => {
              const Icon = cap.icon;
              return (
                <Reveal key={cap.title} delay={idx * 55}>
                  <div className="h-full p-5 sm:p-6 rounded-2xl bg-slate-50/90 dark:bg-slate-900/55 border border-slate-200/80 dark:border-slate-800 space-y-2.5 hover:border-indigo-400/50 hover:-translate-y-0.5 transition-all duration-300">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${cap.tint}`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
                      {cap.title}
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                      {cap.desc}
                    </p>
                  </div>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* =========================================================
          5. SYMMETRICAL TIET DAILY RHYTHM & OPERATIONS BENTO SPLIT
         ========================================================= */}
      <section className="py-14 sm:py-16 bg-slate-50 dark:bg-darkbg border-t border-slate-200/80 dark:border-darkborder">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Reveal className="text-center max-w-2xl mx-auto mb-10 space-y-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-100 dark:bg-indigo-950/80 text-indigo-700 dark:text-indigo-300 text-[10px] font-black uppercase tracking-widest border border-indigo-200 dark:border-indigo-800">
              <SlidersHorizontal className="w-3 h-3" />
              Precision Timing &amp; Facility Control
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
              Built Around TIET&apos;s Daily Rhythm &amp; Campus Ops
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
              Clean 50-minute slot scheduling and dedicated lunch breaks paired with unified venue bookings and repair tickets.
            </p>
          </Reveal>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
            {/* Left Equal-Height Panel: TIET Daily Rhythm */}
            <Reveal className="h-full">
              <div className="h-full relative overflow-hidden p-6 rounded-3xl bg-white dark:bg-darkcard border border-slate-200/90 dark:border-darkborder shadow-lg flex flex-col justify-between gap-5">
                <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-indigo-500 via-thapar-500 to-purple-500" />

                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-darkborder">
                    <div className="flex items-center gap-2">
                      <Clock className="w-4 h-4 text-indigo-500" />
                      <h3 className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider">
                        TIET Daily Slot Window Engine
                      </h3>
                    </div>
                    <span className="text-[10px] font-black px-2.5 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                      08:00 AM – 05:10 PM
                    </span>
                  </div>

                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                    Smart room detection automatically organizes campus halls across blocks, excludes the afternoon lunch window, and merges consecutive slots for custom-time practical labs.
                  </p>

                  <div className="space-y-2.5">
                    {TIET_TIME_ARCHITECTURE.map((row) => (
                      <div
                        key={row.slot}
                        className={`px-4 py-3 rounded-2xl border flex flex-wrap items-center justify-between gap-2 transition-all duration-200 hover:translate-x-1 ${
                          row.kind === 'free'
                            ? 'bg-amber-50/90 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800/70'
                            : row.kind === 'lab'
                            ? 'bg-purple-50/80 dark:bg-purple-950/30 border-purple-200 dark:border-purple-800/70'
                            : 'bg-slate-50/90 dark:bg-slate-900/60 border-slate-200/80 dark:border-slate-800'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="font-mono text-xs font-black text-slate-900 dark:text-white shrink-0">
                            {row.slot}
                          </span>
                          <span
                            className={`text-xs font-bold truncate ${
                              row.kind === 'free'
                                ? 'text-amber-700 dark:text-amber-300'
                                : row.kind === 'lab'
                                ? 'text-purple-700 dark:text-purple-300'
                                : 'text-slate-600 dark:text-slate-300'
                            }`}
                          >
                            {row.label}
                          </span>
                        </div>
                        <span
                          className={`text-[10px] font-extrabold px-2 py-0.5 rounded-lg shrink-0 ${
                            row.kind === 'free'
                              ? 'bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-200'
                              : row.kind === 'lab'
                              ? 'bg-purple-100 dark:bg-purple-950 text-purple-800 dark:text-purple-200'
                              : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700'
                          }`}
                        >
                          {row.badge}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </Reveal>

            {/* Right Equal-Height Panel: Bookings & Maintenance Ops */}
            <Reveal delay={100} className="h-full">
              <div className="h-full relative overflow-hidden p-6 rounded-3xl bg-white dark:bg-darkcard border border-slate-200/90 dark:border-darkborder shadow-lg flex flex-col justify-between gap-5">
                <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-emerald-500 via-teal-500 to-amber-500" />

                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-darkborder">
                    <div className="flex items-center gap-2">
                      <Wrench className="w-4 h-4 text-emerald-500" />
                      <h3 className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider">
                        Bookings &amp; Maintenance Workflow
                      </h3>
                    </div>
                    <span className="text-[10px] font-black px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                      ACTIVE IN APP
                    </span>
                  </div>

                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                    Approved faculty events and classroom maintenance statuses integrate directly into internal scheduling views so everyone stays aligned.
                  </p>

                  <div className="space-y-2.5 text-xs">
                    <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 space-y-1 hover:border-indigo-400/50 transition-colors">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-bold text-slate-900 dark:text-white">
                          Event &amp; Seminar Booking Requests
                        </span>
                        <span className="text-[10px] font-extrabold px-2 py-0.5 rounded bg-indigo-100 text-indigo-800 dark:bg-indigo-900/60 dark:text-indigo-300">
                          BOOKED
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        Approved faculty reservations overlay straight onto daily room schedules.
                      </p>
                    </div>

                    <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 space-y-1 hover:border-amber-400/50 transition-colors">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-bold text-slate-900 dark:text-white">
                          AV, Podium Mic &amp; Projector Tickets
                        </span>
                        <span className="text-[10px] font-extrabold px-2 py-0.5 rounded bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-300">
                          UNDER MAINTENANCE
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        Active issues display cleanly inside the Admin Console until dispatched.
                      </p>
                    </div>

                    <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 space-y-1 hover:border-emerald-400/50 transition-colors">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-bold text-slate-900 dark:text-white">
                          Automatic Ticket Clearance
                        </span>
                        <span className="text-[10px] font-extrabold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300">
                          RESOLVED
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        Room operational badges reset automatically as soon as Admin closes the ticket.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* =========================================================
          6. HOW IT WORKS + PLATFORM FAQ + CTA + FOOTER
         ========================================================= */}
      <section className="py-14 sm:py-16 bg-white dark:bg-darkcard border-t border-slate-200/80 dark:border-darkborder">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Reveal className="text-center max-w-2xl mx-auto mb-10">
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
              From Search to Class in 4 Steps
            </h2>
            <p className="mt-1.5 text-xs sm:text-sm text-slate-600 dark:text-slate-400">
              Clean workflow uniting students, faculty, and campus operations.
            </p>
          </Reveal>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
            {[
              {
                num: '01',
                title: 'Sign In By Role',
                desc: 'Choose Student (with Batch), Faculty / Org, or Admin to open your tailored CampusDesk portal.',
                icon: LayoutGrid
              },
              {
                num: '02',
                title: 'Filter Live Rooms',
                desc: 'Query by Day, 50m Slot, Search Term, or Academic Block across T, LT, F, E, L & LP rooms.',
                icon: Search
              },
              {
                num: '03',
                title: 'Book or Schedule',
                desc: 'Reserve event halls or manage weekly batch classes and custom-time labs behind the Faculty gate.',
                icon: CalendarDays
              },
              {
                num: '04',
                title: 'Broadcast & Maintain',
                desc: 'Ping batches, cancel a week to auto-free rooms, or raise AV and AC maintenance tickets.',
                icon: Wrench
              }
            ].map((step, idx) => {
              const Icon = step.icon;
              return (
                <Reveal key={step.num} delay={idx * 70}>
                  <div className="h-full p-5 rounded-2xl bg-slate-50/90 dark:bg-slate-900/55 border border-slate-200/80 dark:border-slate-800 relative space-y-3 hover:border-thapar-400/60 hover:-translate-y-0.5 transition-all duration-300">
                    <span className="text-3xl font-black text-thapar-500/15 dark:text-thapar-400/15 absolute top-4 right-4">
                      {step.num}
                    </span>
                    <div className="w-9 h-9 rounded-xl bg-thapar-100 dark:bg-thapar-950 text-thapar-600 dark:text-thapar-400 flex items-center justify-center">
                      <Icon className="w-4 h-4" />
                    </div>
                    <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                      {step.title}
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                      {step.desc}
                    </p>
                  </div>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* Platform FAQ Accordion */}
      <section className="py-14 sm:py-16 bg-slate-50 dark:bg-darkbg border-t border-slate-200/80 dark:border-darkborder">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <Reveal className="text-center mb-8 space-y-1.5">
            <span className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-widest text-thapar-600 dark:text-thapar-400">
              <HelpCircle className="w-3.5 h-3.5" />
              Platform FAQ
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
              How CampusDesk Rules Work
            </h2>
          </Reveal>

          <div className="space-y-3">
            {PLATFORM_FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <Reveal key={item.q} delay={idx * 50}>
                  <div className="rounded-2xl bg-white dark:bg-darkcard border border-slate-200/90 dark:border-darkborder overflow-hidden transition-colors">
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                      className="w-full px-5 py-4 flex items-center justify-between gap-3 text-left cursor-pointer hover:bg-slate-50/80 dark:hover:bg-slate-900/50 transition-colors"
                    >
                      <span className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white">
                        {item.q}
                      </span>
                      <ChevronDown
                        className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-300 ${
                          isOpen ? 'rotate-180 text-thapar-500' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div className="animate-in px-5 pb-4 pt-0.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed border-t border-slate-100 dark:border-slate-800/70">
                        <p className="pt-3">{item.a}</p>
                      </div>
                    )}
                  </div>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* Final Compact CTA Banner */}
      <section className="py-12 sm:py-16 bg-white dark:bg-darkcard border-t border-slate-200/80 dark:border-darkborder">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <Reveal>
            <div className="p-[1px] rounded-3xl bg-gradient-to-r from-thapar-500 via-indigo-500 to-cyan-500 shadow-xl shadow-indigo-500/15">
              <div className="rounded-[23px] bg-white dark:bg-darkcard px-6 py-7 sm:px-9 sm:py-9 flex flex-col md:flex-row md:items-center justify-between gap-5">
                <div className="space-y-1.5 max-w-xl">
                  <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                    Ready when your next class starts.
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
                    Sign in to access live room availability across 6 TIET blocks, automated student reminders, and faculty operations.
                  </p>
                </div>
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
                  <Link
                    to={primaryPortalPath}
                    className="group px-6 py-3 rounded-2xl bg-gradient-to-r from-thapar-600 to-indigo-600 hover:from-thapar-700 hover:to-indigo-700 text-white text-xs sm:text-sm font-extrabold text-center shadow-lg shadow-thapar-500/20 flex items-center justify-center gap-2 transition-all duration-200 hover:-translate-y-0.5"
                  >
                    <span>{user ? 'Go to Dashboard' : 'Sign In Now'}</span>
                    <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
                  </Link>
                  {!user && (
                    <Link
                      to="/signup"
                      className="px-6 py-3 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs sm:text-sm font-bold text-center transition-colors"
                    >
                      Create Account
                    </Link>
                  )}
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      <footer className="mt-auto py-8 bg-slate-100 dark:bg-darkbg border-t border-slate-200 dark:border-darkborder text-xs text-slate-500 dark:text-slate-400">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-left">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-thapar-600 to-indigo-600 text-white flex items-center justify-center">
                <School className="w-4 h-4" />
              </div>
              <span className="font-extrabold text-slate-900 dark:text-white">
                Thapar CampusDesk
              </span>
            </div>
            <p>© 2026 Thapar Institute of Engineering &amp; Technology — Software Engineering Project.</p>
          </div>
          <div className="pt-3.5 border-t border-slate-200/70 dark:border-slate-800 flex flex-wrap items-center justify-center sm:justify-between gap-3 text-[11px]">
            <div className="flex flex-wrap items-center justify-center gap-2 font-semibold text-slate-600 dark:text-slate-300">
              <span>React 18</span> • <span>Vite</span> • <span>Tailwind CSS</span> • <span>Node.js</span> • <span>Express</span> • <span>MongoDB</span>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-4">
              <Link to="/login" className="hover:text-thapar-600 dark:hover:text-thapar-400 font-semibold transition-colors">
                Sign In
              </Link>
              <Link to="/signup" className="hover:text-thapar-600 dark:hover:text-thapar-400 font-semibold transition-colors">
                Register Account
              </Link>
              <Link to={primaryPortalPath} className="hover:text-thapar-600 dark:hover:text-thapar-400 font-semibold transition-colors">
                Availability Portal
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
