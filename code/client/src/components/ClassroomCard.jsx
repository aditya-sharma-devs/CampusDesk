import React, { useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  Clock,
  BookOpen,
  User,
  Users,
  Calendar,
  ArrowRight,
  Wrench,
  AlertTriangle,
  CalendarCheck2,
  CalendarPlus,
  ChevronDown
} from 'lucide-react';
import { formatTo12Hour } from '../utils/timeFormat';
import { useAuth } from '../context/AuthContext';

export default function ClassroomCard({ classroom, onViewSchedule, onViewTicket, onBookRoom, animationDelay = 0 }) {
  const { user } = useAuth();
  const [expandedToday, setExpandedToday] = useState(false);
  const isStudent = user?.role === 'STUDENT';
  const isAvailable = classroom.status === 'AVAILABLE';
  const isBooked = classroom.status === 'BOOKED';
  const occ = classroom.currentOccupancy;
  const booking = classroom.currentBooking;
  const ticket = classroom.activeTicket;

  const hasActiveIssue =
    ticket && (ticket.status === 'UNDER_MAINTENANCE' || ticket.status === 'PENDING');

  const todaySchedule = Array.isArray(classroom.todaySchedule) ? classroom.todaySchedule : [];
  const activeTodaySessions = todaySchedule.filter((e) => !e.isCancelled);
  const previewSessions = expandedToday ? activeTodaySessions : activeTodaySessions.slice(0, 2);
  const remainingCount = Math.max(0, activeTodaySessions.length - 2);

  const topBarGradient =
    ticket && ticket.status === 'UNDER_MAINTENANCE'
      ? 'from-amber-500 to-orange-400'
      : ticket && ticket.status === 'PENDING'
      ? 'from-yellow-500 to-amber-400'
      : isBooked
      ? 'from-indigo-500 to-blue-500'
      : isAvailable
      ? 'from-emerald-500 to-teal-400'
      : 'from-rose-500 to-pink-500';

  const cardBorderClass =
    ticket && ticket.status === 'UNDER_MAINTENANCE'
      ? 'border-amber-300/90 dark:border-amber-800/80 hover:border-amber-500'
      : ticket && ticket.status === 'PENDING'
      ? 'border-yellow-300/90 dark:border-yellow-800/80 hover:border-yellow-500'
      : isBooked
      ? 'border-indigo-200 dark:border-indigo-900 hover:border-indigo-500'
      : isAvailable
      ? 'border-slate-200/90 dark:border-darkborder hover:border-emerald-500/50 dark:hover:border-emerald-500/40'
      : 'border-rose-200/80 dark:border-rose-900/50 hover:border-rose-500/50';

  return (
    <div
      style={animationDelay ? { animationDelay: `${animationDelay}ms` } : undefined}
      className={`animate-in group relative overflow-hidden rounded-3xl bg-white dark:bg-darkcard border flex flex-col justify-between transition-all duration-300 shadow-sm hover:shadow-xl hover:-translate-y-1 ${cardBorderClass}`}
    >
      {/* Top Status Hairline */}
      <div className={`h-1 w-full bg-gradient-to-r ${topBarGradient}`} />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-16 -right-16 w-36 h-36 rounded-full bg-gradient-to-br from-thapar-500/10 to-cyan-500/10 blur-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-500"
      />

      <div className="p-5 flex-1 flex flex-col gap-3.5">
        {/* Top Header Row */}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-xl font-black text-slate-900 dark:text-white tracking-tight">
                {classroom.roomNumber}
              </h3>
              <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700">
                {classroom.block}
              </span>
            </div>
            <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400 mt-1">
              <span className="capitalize">{(classroom.roomType || 'LECTURE').toLowerCase()} Hall</span>
              <span>•</span>
              <span>Cap: {classroom.capacity || 60}</span>
              {!hasActiveIssue && (
                <>
                  <span>•</span>
                  <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-semibold">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                    Operational
                  </span>
                </>
              )}
            </div>
          </div>

          {/* Occupancy Status Badge */}
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-extrabold tracking-wide uppercase shadow-2xs shrink-0 ${
              isAvailable
                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/70'
                : isBooked
                ? 'bg-indigo-50 text-indigo-700 border border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800/70'
                : 'bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800/70'
            }`}
          >
            {isAvailable ? (
              <>
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                Available
              </>
            ) : isBooked ? (
              <>
                <CalendarCheck2 className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                Booked
              </>
            ) : (
              <>
                <XCircle className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
                Occupied
              </>
            )}
          </span>
        </div>

        {/* Active Maintenance / Issue Alert (Shown only when an issue exists) */}
        {hasActiveIssue && (
          <button
            onClick={() => onViewTicket && onViewTicket(ticket)}
            className={`w-full flex items-center justify-between px-3 py-2 rounded-2xl border text-xs font-bold transition-all text-left cursor-pointer ${
              ticket.status === 'UNDER_MAINTENANCE'
                ? 'bg-amber-50 text-amber-900 border-amber-300 hover:bg-amber-100 dark:bg-amber-950/60 dark:text-amber-200 dark:border-amber-800'
                : 'bg-yellow-50 text-yellow-900 border-yellow-300 hover:bg-yellow-100 dark:bg-yellow-950/60 dark:text-yellow-200 dark:border-yellow-800'
            }`}
          >
            <div className="flex items-center gap-2 truncate">
              {ticket.status === 'UNDER_MAINTENANCE' ? (
                <Wrench className="w-3.5 h-3.5 text-amber-600 shrink-0" />
              ) : (
                <AlertTriangle className="w-3.5 h-3.5 text-yellow-600 shrink-0" />
              )}
              <span className="truncate text-[11px]">
                {ticket.status === 'UNDER_MAINTENANCE' ? 'UNDER MAINTENANCE' : 'ISSUE REPORTED'} ({ticket.category})
              </span>
            </div>
            <span className="text-[10px] underline font-extrabold shrink-0 ml-2">View →</span>
          </button>
        )}

        {/* Schedule & Occupancy Body */}
        <div className="flex-1 flex flex-col justify-between">
          {isAvailable ? (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="inline-flex items-center gap-2 text-emerald-600 dark:text-emerald-400 font-bold text-xs">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  <span>{isStudent ? 'Vacant Study Space' : 'Free during this slot'}</span>
                </div>
                <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500">
                  {activeTodaySessions.length}{' '}
                  {activeTodaySessions.length === 1 ? 'class' : 'classes'} today
                </span>
              </div>

              {classroom.cancelledNotice && (
                <div className="px-3 py-2 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 text-[11px] font-bold text-rose-700 dark:text-rose-300 flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-rose-500 shrink-0" />
                  <span className="truncate">
                    Cancelled: {classroom.cancelledNotice.subject} ({formatTo12Hour(classroom.cancelledNotice.startTime)})
                  </span>
                </div>
              )}

              {/* Today's Class Schedule Preview */}
              <div className="p-3 rounded-2xl bg-slate-50/90 dark:bg-slate-900/60 border border-slate-200/70 dark:border-slate-800/80 space-y-1.5">
                {previewSessions.length > 0 ? (
                  <>
                    {previewSessions.map((session, i) => (
                      <div
                        key={session._id || i}
                        className="flex items-center justify-between gap-2 text-[11px]"
                      >
                        <div className="flex items-center gap-1.5 min-w-0">
                          <BookOpen className="w-3 h-3 text-indigo-500 shrink-0" />
                          <span className="font-bold text-slate-800 dark:text-slate-200 truncate">
                            {session.subjectCode || session.subject}
                          </span>
                          {session.batch && (
                            <span className="px-1.5 py-0.2 rounded bg-slate-200/80 dark:bg-slate-800 text-[10px] font-bold text-slate-600 dark:text-slate-300 shrink-0">
                              {session.batch}
                            </span>
                          )}
                        </div>
                        <span className="font-mono text-[10px] font-semibold text-slate-500 dark:text-slate-400 shrink-0">
                          {formatTo12Hour(session.startTime)}
                        </span>
                      </div>
                    ))}
                    {remainingCount > 0 && (
                      <button
                        type="button"
                        onClick={() => setExpandedToday((prev) => !prev)}
                        className="w-full flex items-center justify-between text-[10px] font-extrabold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 pt-1 cursor-pointer transition-colors"
                      >
                        <span>
                          {expandedToday
                            ? 'Show fewer sessions'
                            : `+${remainingCount} more scheduled ${
                                remainingCount === 1 ? 'session' : 'sessions'
                              } today`}
                        </span>
                        <ChevronDown
                          className={`w-3.5 h-3.5 transition-transform duration-200 ${
                            expandedToday ? 'rotate-180' : ''
                          }`}
                        />
                      </button>
                    )}
                  </>
                ) : (
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Open all day • No classes scheduled for this day.
                  </p>
                )}
              </div>
            </div>
          ) : isBooked && booking ? (
            <div className="p-3.5 rounded-2xl bg-indigo-50/60 dark:bg-indigo-950/25 border border-indigo-200/70 dark:border-indigo-900/50 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <CalendarCheck2 className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                  <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                    {booking.description}
                  </span>
                </div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 shrink-0">
                  {booking.category}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 sm:gap-2 text-[11px] text-slate-600 dark:text-slate-400">
                <div className="flex items-center gap-1.5 min-w-0">
                  <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span className="truncate">{booking.requestedBy?.name}</span>
                </div>
                <div className="flex items-center gap-1.5 sm:justify-end">
                  <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span className="font-mono text-[10px] font-semibold">
                    {formatTo12Hour(booking.startTime)} - {formatTo12Hour(booking.endTime)}
                  </span>
                </div>
              </div>
            </div>
          ) : occ ? (
            <div className="p-3.5 rounded-2xl bg-rose-50/60 dark:bg-rose-950/25 border border-rose-200/70 dark:border-rose-900/50 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <BookOpen className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
                  <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                    {occ.subject}
                  </span>
                </div>
                {occ.subjectCode && (
                  <span className="text-[10px] font-mono font-extrabold px-1.5 py-0.5 rounded bg-white dark:bg-darkcard text-slate-700 dark:text-slate-300 border border-rose-200/60 dark:border-rose-900/60 shrink-0">
                    {occ.subjectCode}
                  </span>
                )}
              </div>

              <div className="flex items-center justify-between gap-2 text-[11px] text-slate-600 dark:text-slate-400">
                <span className="inline-flex items-center gap-1">
                  <Users className="w-3.5 h-3.5 text-slate-400" />
                  Batch: <strong className="text-slate-800 dark:text-slate-200">{occ.batch}</strong>
                </span>
                <span className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold">
                  <Clock className="w-3.5 h-3.5 text-slate-400" />
                  {formatTo12Hour(occ.startTime)} - {formatTo12Hour(occ.endTime)}
                </span>
              </div>

              {occ.faculty && (
                <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 pt-0.5">
                  <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span className="truncate">{occ.faculty}</span>
                </div>
              )}
            </div>
          ) : (
            <p className="text-xs text-slate-400 italic">No detailed occupancy metadata.</p>
          )}
        </div>
      </div>

      {/* Unified Side-by-Side Footer Actions */}
      <div className="px-5 pb-4 pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center gap-2">
        {isAvailable && !isStudent && onBookRoom && (
          <button
            type="button"
            onClick={() => onBookRoom(classroom)}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-thapar-600 hover:bg-thapar-700 text-white text-xs font-extrabold shadow-sm transition-all shrink-0"
          >
            <CalendarPlus className="w-3.5 h-3.5" />
            <span>Book</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => onViewSchedule(classroom)}
          className="flex-1 flex items-center justify-between px-3.5 py-2 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800/90 hover:bg-thapar-50 dark:hover:bg-thapar-950/40 hover:text-thapar-700 dark:hover:text-thapar-300 transition-colors"
        >
          <span className="flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5" />
            Full Timetable Schedule
          </span>
          <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
        </button>
      </div>
    </div>
  );
}
