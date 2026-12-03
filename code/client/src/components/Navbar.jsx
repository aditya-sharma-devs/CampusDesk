import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  School, 
  LogOut, 
  User, 
  ChevronDown, 
  ShieldCheck, 
  Wrench, 
  CalendarPlus, 
  CalendarCheck2,
  GraduationCap,
  LayoutGrid,
  KeyRound,
  Calendar,
  CalendarDays,
  Lock,
  X,
  Megaphone,
  Bell,
  CheckCheck,
  CheckCircle2,
  XCircle,
  Trash2
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import ThemeToggle from './ThemeToggle';
import RaiseTicketModal from './RaiseTicketModal';
import AdminTicketPanelModal from './AdminTicketPanelModal';
import BookClassroomModal from './BookClassroomModal';
import MyBookingsModal from './MyBookingsModal';
import AdminBookingPanelModal from './AdminBookingPanelModal';
import ChangePasswordModal from './ChangePasswordModal';
import TeacherBroadcastModal from './TeacherBroadcastModal';
import StudentBroadcastModal from './StudentBroadcastModal';
import FacultyScheduleModal from './FacultyScheduleModal';

export default function Navbar({ onRefreshData, bookModalInitialRoom, onClearBookInitialRoom }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [servicesMenuOpen, setServicesMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [ticketModalOpen, setTicketModalOpen] = useState(false);
  const [adminPanelOpen, setAdminPanelOpen] = useState(false);
  const [bookModalOpen, setBookModalOpen] = useState(false);
  const [myBookingsOpen, setMyBookingsOpen] = useState(false);
  const [adminBookingsOpen, setAdminBookingsOpen] = useState(false);
  const [changePasswordOpen, setChangePasswordOpen] = useState(false);
  const [teacherBroadcastOpen, setTeacherBroadcastOpen] = useState(false);
  const [studentBroadcastOpen, setStudentBroadcastOpen] = useState(false);
  const [facultyScheduleOpen, setFacultyScheduleOpen] = useState(false);

  const isStudent = user?.role === 'STUDENT';
  const isAdmin = user?.role === 'ADMIN';
  const isFacultyOrOrg = !isStudent && !isAdmin;

  const fetchNotifications = useCallback(async () => {
    if (!user) return;
    try {
      const res = await api.get('/notifications');
      if (res.data?.success) {
        setNotifications(res.data.data || []);
        setUnreadCount(res.data.unreadCount || 0);
      }
    } catch {
      // Fail silently if offline
    }
  }, [user]);

  useEffect(() => {
    if (!user) return undefined;
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 8000);
    const onFocus = () => {
      if (document.visibilityState === 'visible') fetchNotifications();
    };
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onFocus);
    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onFocus);
    };
  }, [user, fetchNotifications]);

  const handleMarkNotificationRead = async (notif) => {
    try {
      if (!notif.isRead) {
        await api.put(`/notifications/${notif._id}/read`);
        setNotifications((prev) =>
          prev.map((n) => (n._id === notif._id ? { ...n, isRead: true } : n))
        );
        setUnreadCount((c) => Math.max(0, c - 1));
      }
    } catch {
      // ignore error
    }

    setNotifOpen(false);
    if (isStudent) {
      setStudentBroadcastOpen(true);
    } else if (notif.type === 'BOOKING_APPROVED' || notif.type === 'BOOKING_REJECTED') {
      setMyBookingsOpen(true);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await api.put('/notifications/read-all');
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch {
      // ignore
    }
  };

  const handleClearAllNotifications = async () => {
    try {
      await api.put('/notifications/clear-all');
      setNotifications([]);
      setUnreadCount(0);
    } catch {
      // ignore
    }
  };

  const formatNotifTime = (iso) => {
    if (!iso) return 'Just now';
    const diffMins = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    const diffHrs = Math.floor(diffMins / 60);
    if (diffHrs < 24) return `${diffHrs}h ago`;
    return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  };

  const getRoleInfo = () => {
    if (isStudent) {
      return {
        label: user?.batch ? `Student (${user.batch})` : 'Student',
        Icon: GraduationCap,
        pillClass: 'bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
      };
    }
    if (isAdmin) {
      return {
        label: 'Admin',
        Icon: ShieldCheck,
        pillClass: 'bg-rose-100 dark:bg-rose-950/80 text-rose-800 dark:text-rose-300 border-rose-200 dark:border-rose-800'
      };
    }
    return {
      label: 'Faculty / Organisation',
      Icon: User,
      pillClass: 'bg-indigo-100 dark:bg-indigo-950/80 text-indigo-800 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800'
    };
  };

  const roleInfo = getRoleInfo();

  // If a room was selected from a card to book
  const activeBookModalOpen = bookModalOpen || Boolean(bookModalInitialRoom);

  const handleCloseBookModal = () => {
    setBookModalOpen(false);
    if (onClearBookInitialRoom) onClearBookInitialRoom();
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <>
      <header className="sticky top-0 z-40 backdrop-blur-md bg-white/80 dark:bg-darkbg/80 border-b border-slate-200/80 dark:border-darkborder transition-colors">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-2">
          
          {/* Brand Logo */}
          <Link to={user ? '/dashboard' : '/'} className="flex items-center gap-2 sm:gap-3 group min-w-0">
            <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-tr from-thapar-600 to-thapar-500 text-white flex items-center justify-center shadow-md shadow-thapar-500/20 group-hover:scale-105 transition-transform duration-200 shrink-0">
              <School className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1 sm:gap-2 min-w-0">
                <span className="font-bold text-sm sm:text-lg text-slate-900 dark:text-white tracking-tight truncate">Thapar</span>
                <span className="hidden min-[355px]:inline-block text-[9px] sm:text-xs font-semibold px-1.5 sm:px-2 py-0.5 rounded-md bg-thapar-100 text-thapar-700 dark:bg-thapar-900/60 dark:text-thapar-300 border border-thapar-200 dark:border-thapar-700/50 shrink-0">
                  CampusDesk
                </span>
              </div>
              <p className="hidden sm:block text-[10px] text-slate-500 dark:text-slate-400 font-medium tracking-wide">Availability & Scheduling</p>
            </div>
          </Link>

          {/* Navigation Actions */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            <ThemeToggle />

            {user ? (
              <>
                {/* Notification Bell (Role-Scoped: Students see Class Cancellations/Notices; Faculty see Booking Approvals) */}
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => {
                      setNotifOpen(!notifOpen);
                      setServicesMenuOpen(false);
                      setDropdownOpen(false);
                    }}
                    className={`relative p-2 sm:p-2.5 rounded-xl sm:rounded-2xl border transition-all duration-200 flex items-center justify-center ${
                      notifOpen
                        ? 'bg-indigo-50 border-indigo-300 text-indigo-700 dark:bg-indigo-950/80 dark:border-indigo-700 dark:text-indigo-300 shadow-md ring-2 ring-indigo-500/20'
                        : 'border-slate-200/90 dark:border-darkborder bg-white dark:bg-darkcard text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 shadow-sm'
                    }`}
                    title={isStudent ? 'Class Cancellations & Batch Notices' : 'Notifications'}
                  >
                    <Bell className="w-4 h-4 sm:w-5 sm:h-5" />
                    {unreadCount > 0 && (
                      <span className="absolute -top-1 -right-1 min-w-[16px] sm:min-w-[18px] h-4 sm:h-[18px] px-1 rounded-full bg-rose-600 text-white text-[9px] sm:text-[10px] font-black flex items-center justify-center shadow-sm">
                        {unreadCount > 9 ? '9+' : unreadCount}
                      </span>
                    )}
                  </button>

                  {notifOpen && (
                    <div className="fixed inset-x-4 top-[3.75rem] sm:absolute sm:inset-x-auto sm:right-0 sm:top-auto sm:mt-2.5 sm:w-96 max-h-[calc(100vh-5.5rem)] flex flex-col rounded-3xl bg-white dark:bg-darkcard border border-slate-200/90 dark:border-darkborder shadow-2xl z-50 animate-in overflow-hidden">
                      <div className="px-4 py-3.5 border-b border-slate-100 dark:border-darkborder flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <h4 className="text-xs font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                            <Bell className="w-3.5 h-3.5 text-indigo-500" />
                            {isStudent ? 'Student Notifications' : 'Account Notifications'}
                          </h4>
                          <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                            {isStudent
                              ? `Batch ${user?.batch || '3P14'} class cancellations & teacher notices`
                              : 'Updates on your classroom booking approvals'}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {unreadCount > 0 && (
                            <button
                              type="button"
                              onClick={handleMarkAllRead}
                              className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
                            >
                              <CheckCheck className="w-3 h-3" />
                              Mark read
                            </button>
                          )}
                          {notifications.length > 0 && (
                            <button
                              type="button"
                              onClick={handleClearAllNotifications}
                              className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-1 rounded-lg bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-300 border border-rose-200/80 dark:border-rose-800/70 hover:bg-rose-100 dark:hover:bg-rose-900/70 cursor-pointer"
                              title="Clear all notifications"
                            >
                              <Trash2 className="w-3 h-3" />
                              Clear all
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setNotifOpen(false)}
                            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 max-h-80">
                        {notifications.length === 0 ? (
                          <div className="py-10 px-4 text-center space-y-1.5">
                            <Bell className="w-7 h-7 text-slate-300 dark:text-slate-600 mx-auto" />
                            <p className="text-xs font-bold text-slate-700 dark:text-slate-300">
                              No notifications yet
                            </p>
                            <p className="text-[11px] text-slate-400">
                              {isStudent
                                ? 'Cancelled classes and teacher broadcasts for your batch will appear here.'
                                : 'Admin approval updates for your room booking requests will appear here.'}
                            </p>
                          </div>
                        ) : (
                          notifications.map((n) => {
                            const isCancelled = n.type === 'CLASS_CANCELLED' || n.type === 'RESCHEDULED';
                            const isApproved = n.type === 'BOOKING_APPROVED';
                            return (
                              <button
                                key={n._id}
                                type="button"
                                onClick={() => handleMarkNotificationRead(n)}
                                className={`w-full text-left px-4 py-3 flex items-start gap-3 transition-colors hover:bg-slate-50 dark:hover:bg-slate-900/60 ${
                                  !n.isRead ? 'bg-indigo-50/40 dark:bg-indigo-950/20' : ''
                                }`}
                              >
                                <div
                                  className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                                    isApproved
                                      ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400'
                                      : isCancelled || n.type === 'BOOKING_REJECTED'
                                      ? 'bg-rose-100 dark:bg-rose-950 text-rose-600 dark:text-rose-400'
                                      : 'bg-indigo-100 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400'
                                  }`}
                                >
                                  {isApproved ? (
                                    <CheckCircle2 className="w-4 h-4" />
                                  ) : n.type === 'BOOKING_REJECTED' ? (
                                    <XCircle className="w-4 h-4" />
                                  ) : (
                                    <Megaphone className="w-4 h-4" />
                                  )}
                                </div>
                                <div className="min-w-0 flex-1 space-y-1">
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                                      {n.title}
                                    </span>
                                    <span className="text-[10px] font-semibold text-slate-400 shrink-0">
                                      {formatNotifTime(n.createdAt)}
                                    </span>
                                  </div>
                                  <p className="text-[11px] text-slate-600 dark:text-slate-300 line-clamp-2 leading-snug">
                                    {n.message}
                                  </p>
                                </div>
                                {!n.isRead && (
                                  <span className="w-2 h-2 rounded-full bg-indigo-500 shrink-0 mt-2" />
                                )}
                              </button>
                            );
                          })
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Services Launcher Button (3x3 Grid) */}
                <div className="relative">
                  <button
                    onClick={() => {
                      setServicesMenuOpen(!servicesMenuOpen);
                      setDropdownOpen(false);
                      setNotifOpen(false);
                    }}
                    className={`p-2 sm:p-2.5 rounded-xl sm:rounded-2xl border transition-all duration-200 flex items-center justify-center ${
                      servicesMenuOpen
                        ? 'bg-thapar-50 border-thapar-300 text-thapar-700 dark:bg-thapar-950/80 dark:border-thapar-700 dark:text-thapar-300 shadow-md ring-2 ring-thapar-500/20'
                        : 'border-slate-200/90 dark:border-darkborder bg-white dark:bg-darkcard text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 shadow-sm'
                    }`}
                    title="CampusDesk Services"
                  >
                    <LayoutGrid className="w-4 h-4 sm:w-5 sm:h-5" />
                  </button>

                  {/* Services Popover Window (Centered full-width on mobile, right-anchored on >= sm) */}
                  {servicesMenuOpen && (
                    <div
                      className="fixed inset-x-4 top-[3.75rem] sm:absolute sm:inset-x-auto sm:right-0 sm:top-auto sm:mt-2.5 sm:w-[460px] max-h-[calc(100vh-5.25rem)] overflow-y-auto rounded-3xl bg-white dark:bg-darkcard border border-slate-200/90 dark:border-darkborder shadow-2xl p-4 sm:p-5 z-50 animate-in"
                      onMouseLeave={() => setServicesMenuOpen(false)}
                    >
                      {/* Header of Services Window */}
                      <div className="flex items-center justify-between gap-2 pb-3 mb-3.5 border-b border-slate-100 dark:border-darkborder">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-8 h-8 rounded-xl bg-thapar-600 text-white flex items-center justify-center shadow-sm shrink-0">
                            <LayoutGrid className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <h4 className="text-xs font-bold text-slate-900 dark:text-white leading-none">
                              CampusDesk Services
                            </h4>
                            <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-1 truncate">Campus Tools &amp; Utilities</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                          <span className={`text-[10px] font-bold px-2 sm:px-2.5 py-0.5 rounded-full border truncate max-w-[120px] sm:max-w-none ${roleInfo.pillClass}`}>
                            {roleInfo.label}
                          </span>
                          <button
                            onClick={() => setServicesMenuOpen(false)}
                            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                            title="Close services menu"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Grid of Service Tiles */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        
                        {/* FACULTY / ORGANISATION TILES */}
                        {isFacultyOrOrg && (
                          <>
                            <button
                              onClick={() => {
                                setServicesMenuOpen(false);
                                setBookModalOpen(true);
                              }}
                              className="flex items-center gap-3 p-3 rounded-2xl bg-slate-50/80 dark:bg-slate-900/60 hover:bg-indigo-50/80 dark:hover:bg-indigo-950/40 border border-slate-200/80 dark:border-slate-800 hover:border-indigo-200 dark:hover:border-indigo-800 transition-all text-left group shadow-xs"
                            >
                              <div className="w-9 h-9 rounded-xl bg-indigo-100 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                                <CalendarPlus className="w-4 h-4" />
                              </div>
                              <div className="min-w-0 flex-1">
                                <span className="text-xs font-bold text-slate-900 dark:text-white block leading-tight">Book Room</span>
                                <span className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 block truncate">Request empty hall</span>
                              </div>
                            </button>

                            <button
                              onClick={() => {
                                setServicesMenuOpen(false);
                                setMyBookingsOpen(true);
                              }}
                              className="flex items-center gap-3 p-3 rounded-2xl bg-slate-50/80 dark:bg-slate-900/60 hover:bg-emerald-50/80 dark:hover:bg-emerald-950/40 border border-slate-200/80 dark:border-slate-800 hover:border-emerald-200 dark:hover:border-emerald-800 transition-all text-left group shadow-xs"
                            >
                              <div className="w-9 h-9 rounded-xl bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                                <CalendarCheck2 className="w-4 h-4" />
                              </div>
                              <div className="min-w-0 flex-1">
                                <span className="text-xs font-bold text-slate-900 dark:text-white block leading-tight">My Bookings</span>
                                <span className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 block truncate">Track status &amp; history</span>
                              </div>
                            </button>

                            <button
                              onClick={() => {
                                setServicesMenuOpen(false);
                                setTicketModalOpen(true);
                              }}
                              className="flex items-center gap-3 p-3 rounded-2xl bg-slate-50/80 dark:bg-slate-900/60 hover:bg-amber-50/80 dark:hover:bg-amber-950/40 border border-slate-200/80 dark:border-slate-800 hover:border-amber-200 dark:hover:border-amber-800 transition-all text-left group shadow-xs"
                            >
                              <div className="w-9 h-9 rounded-xl bg-amber-100 dark:bg-amber-950 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                                <Wrench className="w-4 h-4" />
                              </div>
                              <div className="min-w-0 flex-1">
                                <span className="text-xs font-bold text-slate-900 dark:text-white block leading-tight">Report Issue</span>
                                <span className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 block truncate">Facility maintenance</span>
                              </div>
                            </button>

                            <button
                              onClick={() => {
                                setServicesMenuOpen(false);
                                setChangePasswordOpen(true);
                              }}
                              className="flex items-center gap-3 p-3 rounded-2xl bg-slate-50/80 dark:bg-slate-900/60 hover:bg-sky-50/80 dark:hover:bg-sky-950/40 border border-slate-200/80 dark:border-slate-800 hover:border-sky-200 dark:hover:border-sky-800 transition-all text-left group shadow-xs"
                            >
                              <div className="w-9 h-9 rounded-xl bg-sky-100 dark:bg-sky-950 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                                <KeyRound className="w-4 h-4" />
                              </div>
                              <div className="min-w-0 flex-1">
                                <span className="text-xs font-bold text-slate-900 dark:text-white block leading-tight">Change Password</span>
                                <span className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 block truncate">Account credentials</span>
                              </div>
                            </button>

                            <button
                              onClick={() => {
                                setServicesMenuOpen(false);
                                setTeacherBroadcastOpen(true);
                              }}
                              className="flex items-center gap-3 p-3 rounded-2xl bg-slate-50/80 dark:bg-slate-900/60 hover:bg-emerald-50/80 dark:hover:bg-emerald-950/40 border border-slate-200/80 dark:border-slate-800 hover:border-emerald-200 dark:hover:border-emerald-800 transition-all text-left group shadow-xs"
                            >
                              <div className="w-9 h-9 rounded-xl bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                                <Megaphone className="w-4 h-4" />
                              </div>
                              <div className="min-w-0 flex-1">
                                <span className="text-xs font-bold text-slate-900 dark:text-white block leading-tight">Ping Batch</span>
                                <span className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 block truncate">Notice or cancel class</span>
                              </div>
                            </button>

                            <button
                              onClick={() => {
                                setServicesMenuOpen(false);
                                setFacultyScheduleOpen(true);
                              }}
                              className="flex items-center gap-3 p-3 rounded-2xl bg-slate-50/80 dark:bg-slate-900/60 hover:bg-purple-50/80 dark:hover:bg-purple-950/40 border border-slate-200/80 dark:border-slate-800 hover:border-purple-200 dark:hover:border-purple-800 transition-all text-left group shadow-xs"
                            >
                              <div className="w-9 h-9 rounded-xl bg-purple-100 dark:bg-purple-950 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                                <CalendarDays className="w-4 h-4" />
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-1.5">
                                  <span className="text-xs font-bold text-slate-900 dark:text-white leading-tight truncate">Class Schedule</span>
                                  <Lock className="w-3 h-3 text-purple-500 shrink-0" />
                                </div>
                                <span className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 block truncate">Faculty-only timetable</span>
                              </div>
                            </button>
                          </>
                        )}

                        {/* ADMIN TILES */}
                        {isAdmin && (
                          <>
                            <button
                              onClick={() => {
                                setServicesMenuOpen(false);
                                setAdminBookingsOpen(true);
                              }}
                              className="flex flex-col items-start p-3.5 rounded-2xl bg-slate-50/80 dark:bg-slate-900/60 hover:bg-indigo-50/80 dark:hover:bg-indigo-950/40 border border-slate-200/80 dark:border-slate-800 hover:border-indigo-200 dark:hover:border-indigo-800 transition-all text-left group shadow-xs hover:shadow-sm"
                            >
                              <div className="w-10 h-10 rounded-xl bg-indigo-100 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mb-2.5 group-hover:scale-105 transition-transform shadow-xs">
                                <CalendarCheck2 className="w-5 h-5" />
                              </div>
                              <span className="text-xs font-bold text-slate-900 dark:text-white leading-tight">Approvals</span>
                              <span className="text-[10px] text-slate-500 dark:text-slate-400 mt-1 leading-snug">Review room bookings</span>
                            </button>

                            <button
                              onClick={() => {
                                setServicesMenuOpen(false);
                                setAdminPanelOpen(true);
                              }}
                              className="flex flex-col items-start p-3.5 rounded-2xl bg-slate-50/80 dark:bg-slate-900/60 hover:bg-amber-50/80 dark:hover:bg-amber-950/40 border border-slate-200/80 dark:border-slate-800 hover:border-amber-200 dark:hover:border-amber-800 transition-all text-left group shadow-xs hover:shadow-sm"
                            >
                              <div className="w-10 h-10 rounded-xl bg-amber-100 dark:bg-amber-950 text-amber-600 dark:text-amber-400 flex items-center justify-center mb-2.5 group-hover:scale-105 transition-transform shadow-xs">
                                <ShieldCheck className="w-5 h-5" />
                              </div>
                              <span className="text-xs font-bold text-slate-900 dark:text-white leading-tight">Maintenance</span>
                              <span className="text-[10px] text-slate-500 dark:text-slate-400 mt-1 leading-snug">Resolve ticket issues</span>
                            </button>

                            <button
                              onClick={() => {
                                setServicesMenuOpen(false);
                                setBookModalOpen(true);
                              }}
                              className="flex flex-col items-start p-3.5 rounded-2xl bg-slate-50/80 dark:bg-slate-900/60 hover:bg-blue-50/80 dark:hover:bg-blue-950/40 border border-slate-200/80 dark:border-slate-800 hover:border-blue-200 dark:hover:border-blue-800 transition-all text-left group shadow-xs hover:shadow-sm"
                            >
                              <div className="w-10 h-10 rounded-xl bg-blue-100 dark:bg-blue-950 text-blue-600 dark:text-blue-400 flex items-center justify-center mb-2.5 group-hover:scale-105 transition-transform shadow-xs">
                                <CalendarPlus className="w-5 h-5" />
                              </div>
                              <span className="text-xs font-bold text-slate-900 dark:text-white leading-tight">Book Room</span>
                              <span className="text-[10px] text-slate-500 dark:text-slate-400 mt-1 leading-snug">Direct admin booking</span>
                            </button>

                            <button
                              onClick={() => {
                                setServicesMenuOpen(false);
                                setMyBookingsOpen(true);
                              }}
                              className="flex flex-col items-start p-3.5 rounded-2xl bg-slate-50/80 dark:bg-slate-900/60 hover:bg-emerald-50/80 dark:hover:bg-emerald-950/40 border border-slate-200/80 dark:border-slate-800 hover:border-emerald-200 dark:hover:border-emerald-800 transition-all text-left group shadow-xs hover:shadow-sm"
                            >
                              <div className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mb-2.5 group-hover:scale-105 transition-transform shadow-xs">
                                <Calendar className="w-5 h-5" />
                              </div>
                              <span className="text-xs font-bold text-slate-900 dark:text-white leading-tight">All Bookings</span>
                              <span className="text-[10px] text-slate-500 dark:text-slate-400 mt-1 leading-snug">Campus master log</span>
                            </button>

                            <button
                              onClick={() => {
                                setServicesMenuOpen(false);
                                setChangePasswordOpen(true);
                              }}
                              className="sm:col-span-2 flex items-center gap-3.5 p-3.5 rounded-2xl bg-slate-50/80 dark:bg-slate-900/60 hover:bg-sky-50/80 dark:hover:bg-sky-950/40 border border-slate-200/80 dark:border-slate-800 hover:border-sky-200 dark:hover:border-sky-800 transition-all text-left group shadow-xs hover:shadow-sm"
                            >
                              <div className="w-10 h-10 rounded-xl bg-sky-100 dark:bg-sky-950 text-sky-600 dark:text-sky-400 flex items-center justify-center group-hover:scale-105 transition-transform shadow-xs flex-shrink-0">
                                <KeyRound className="w-5 h-5" />
                              </div>
                              <div className="min-w-0 flex-1">
                                <span className="text-xs font-bold text-slate-900 dark:text-white block leading-tight">Security & Credentials</span>
                                <span className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 block leading-snug truncate">Change admin password</span>
                              </div>
                            </button>
                          </>
                        )}

                        {/* STUDENT TILES */}
                        {isStudent && (
                          <>
                            <button
                              onClick={() => {
                                setServicesMenuOpen(false);
                                setStudentBroadcastOpen(true);
                              }}
                              className="sm:col-span-2 flex items-center gap-3.5 p-3.5 rounded-2xl bg-slate-50/80 dark:bg-slate-900/60 hover:bg-emerald-50/80 dark:hover:bg-emerald-950/40 border border-slate-200/80 dark:border-slate-800 hover:border-emerald-200 dark:hover:border-emerald-800 transition-all text-left group shadow-xs hover:shadow-sm"
                            >
                              <div className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 flex items-center justify-center group-hover:scale-105 transition-transform shadow-xs flex-shrink-0">
                                <Megaphone className="w-5 h-5" />
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-1.5">
                                  <span className="text-xs font-bold text-slate-900 dark:text-white leading-tight">Teacher's Messages</span>
                                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                                </div>
                                <span className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 block leading-snug truncate">
                                  Batch broadcasts & class cancellations
                                </span>
                              </div>
                            </button>

                            <button
                              onClick={() => {
                                setServicesMenuOpen(false);
                                setChangePasswordOpen(true);
                              }}
                              className="sm:col-span-2 flex items-center gap-3.5 p-3.5 rounded-2xl bg-slate-50/80 dark:bg-slate-900/60 hover:bg-sky-50/80 dark:hover:bg-sky-950/40 border border-slate-200/80 dark:border-slate-800 hover:border-sky-200 dark:hover:border-sky-800 transition-all text-left group shadow-xs hover:shadow-sm"
                            >
                              <div className="w-10 h-10 rounded-xl bg-sky-100 dark:bg-sky-950 text-sky-600 dark:text-sky-400 flex items-center justify-center group-hover:scale-105 transition-transform shadow-xs flex-shrink-0">
                                <KeyRound className="w-5 h-5" />
                              </div>
                              <div className="min-w-0 flex-1">
                                <span className="text-xs font-bold text-slate-900 dark:text-white block leading-tight">Change Password</span>
                                <span className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 block leading-snug truncate">Account security settings</span>
                              </div>
                            </button>
                          </>
                        )}

                      </div>
                    </div>
                  )}
                </div>

                {/* Profile Dropdown */}
                <div className="relative">
                  <button
                    onClick={() => {
                      setDropdownOpen(!dropdownOpen);
                      setServicesMenuOpen(false);
                      setNotifOpen(false);
                    }}
                    className="flex items-center gap-1.5 sm:gap-2 p-1 sm:px-2.5 sm:py-1.5 rounded-xl border border-slate-200 dark:border-darkborder hover:bg-slate-100 dark:hover:bg-darkcard transition-colors focus:outline-none"
                    title={user.name || 'Account menu'}
                  >
                    <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-slate-100 dark:bg-slate-800 text-thapar-600 dark:text-thapar-400 flex items-center justify-center font-bold text-xs sm:text-sm shrink-0">
                      {user.name ? user.name.charAt(0).toUpperCase() : 'U'}
                    </div>
                    <div className="text-left hidden sm:block">
                      <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 leading-none">{user.name}</p>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400 capitalize mt-0.5">{roleInfo.label}</p>
                    </div>
                    <ChevronDown className="hidden sm:block w-4 h-4 text-slate-400" />
                  </button>

                  {dropdownOpen && (
                    <div 
                      className="fixed inset-x-4 top-[3.75rem] sm:absolute sm:inset-x-auto sm:right-0 sm:top-auto sm:mt-2 sm:w-60 rounded-2xl bg-white dark:bg-darkcard border border-slate-200 dark:border-darkborder shadow-xl py-2 z-50 animate-in"
                      onMouseLeave={() => setDropdownOpen(false)}
                    >
                      <div className="px-4 py-2.5 border-b border-slate-100 dark:border-darkborder">
                        <p className="text-xs font-bold text-slate-900 dark:text-white truncate">{user.name}</p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{user.email}</p>
                        <span className={`mt-1.5 inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${roleInfo.pillClass}`}>
                          <roleInfo.Icon className="w-3 h-3" />
                          {roleInfo.label}
                        </span>
                      </div>

                      {/* Change Password in Dropdown */}
                      <button
                        onClick={() => {
                          setDropdownOpen(false);
                          setChangePasswordOpen(true);
                        }}
                        className="w-full flex items-center gap-2.5 px-4 py-2 text-xs text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors text-left"
                      >
                        <KeyRound className="w-4 h-4 text-sky-500" />
                        Change Password
                      </button>

                      <div className="my-1 border-t border-slate-100 dark:border-darkborder" />

                      <button
                        onClick={handleLogout}
                        className="w-full flex items-center gap-2.5 px-4 py-2 text-xs text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors text-left"
                      >
                        <LogOut className="w-4 h-4" />
                        Logout
                      </button>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                <Link
                  to="/login"
                  className="px-2.5 sm:px-4 py-1.5 sm:py-2 rounded-xl text-[11px] sm:text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-darkcard transition-colors whitespace-nowrap"
                >
                  Sign In
                </Link>
                <Link
                  to="/signup"
                  className="px-2.5 sm:px-4 py-1.5 sm:py-2 rounded-xl text-[11px] sm:text-xs font-semibold text-white bg-thapar-600 hover:bg-thapar-700 shadow-md shadow-thapar-500/20 transition-all hover:scale-[1.02] active:scale-[0.98] whitespace-nowrap"
                >
                  Get Started
                </Link>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Book Classroom Modal */}
      {activeBookModalOpen && (
        <BookClassroomModal
          initialRoomNumber={bookModalInitialRoom || ''}
          onClose={handleCloseBookModal}
          onBookingCreated={() => {
            if (onRefreshData) onRefreshData();
          }}
          onOpenMyBookings={() => {
            handleCloseBookModal();
            setMyBookingsOpen(true);
          }}
        />
      )}

      {/* My Bookings Modal */}
      {myBookingsOpen && (
        <MyBookingsModal
          onClose={() => setMyBookingsOpen(false)}
          onBookingsChanged={() => {
            if (onRefreshData) onRefreshData();
          }}
        />
      )}

      {/* Admin Booking Approvals Panel */}
      {adminBookingsOpen && (
        <AdminBookingPanelModal
          onClose={() => setAdminBookingsOpen(false)}
          onBookingUpdated={() => {
            fetchNotifications();
            if (onRefreshData) onRefreshData();
          }}
        />
      )}

      {/* Raise Ticket Modal */}
      {ticketModalOpen && (
        <RaiseTicketModal
          onClose={() => setTicketModalOpen(false)}
          onSuccess={() => {
            if (onRefreshData) onRefreshData();
          }}
        />
      )}

      {/* Admin Maintenance Panel Modal */}
      {adminPanelOpen && (
        <AdminTicketPanelModal
          onClose={() => setAdminPanelOpen(false)}
          onTicketUpdated={() => {
            if (onRefreshData) onRefreshData();
          }}
        />
      )}

      {/* Change Password Modal */}
      {changePasswordOpen && (
        <ChangePasswordModal
          onClose={() => setChangePasswordOpen(false)}
        />
      )}

      {/* Teacher Broadcast / Ping Batch Modal */}
      {teacherBroadcastOpen && (
        <TeacherBroadcastModal
          onClose={() => setTeacherBroadcastOpen(false)}
          onBroadcastSent={() => {
            fetchNotifications();
            if (onRefreshData) onRefreshData();
          }}
        />
      )}

      {/* Student Broadcast / Teacher Messages Modal */}
      {studentBroadcastOpen && (
        <StudentBroadcastModal
          onClose={() => setStudentBroadcastOpen(false)}
          onClearedNotifications={fetchNotifications}
        />
      )}

      {/* Faculty Weekly Schedule Manager Modal */}
      {facultyScheduleOpen && (
        <FacultyScheduleModal
          onClose={() => setFacultyScheduleOpen(false)}
          onScheduleUpdated={() => {
            fetchNotifications();
            if (onRefreshData) onRefreshData();
          }}
        />
      )}
    </>
  );
}
