import React, { useState, useMemo, useEffect } from 'react';
import {
  X,
  Lock,
  Unlock,
  CalendarDays,
  TableProperties,
  Plus,
  Pencil,
  Trash2,
  Ban,
  Clock,
  Users,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  GraduationCap,
  FlaskConical,
  Coffee
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { formatTo12Hour } from '../utils/timeFormat';
import CustomSelect from './CustomSelect';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const PRESET_BATCHES = ['3P14', '3CO1', '3CO2', '3CO3', '3CO4', '3CO5', '3CO6', '3ENC1'];

// Standard 50-minute class slots (01:00 PM - 01:50 PM is free/lunch time and excluded)
const STANDARD_CLASS_SLOTS = [
  { label: '08:00 AM - 08:50 AM', start: '08:00', end: '08:50' },
  { label: '08:50 AM - 09:40 AM', start: '08:50', end: '09:40' },
  { label: '09:40 AM - 10:30 AM', start: '09:40', end: '10:30' },
  { label: '10:30 AM - 11:20 AM', start: '10:30', end: '11:20' },
  { label: '11:20 AM - 12:10 PM', start: '11:20', end: '12:10' },
  { label: '12:10 PM - 01:00 PM', start: '12:10', end: '13:00' },
  { label: '01:50 PM - 02:40 PM', start: '13:50', end: '14:40' },
  { label: '02:40 PM - 03:30 PM', start: '14:40', end: '15:30' },
  { label: '03:30 PM - 04:20 PM', start: '15:30', end: '16:20' },
  { label: '04:20 PM - 05:10 PM', start: '16:20', end: '17:10' }
];

// Standard 100-minute (1 hr 40 min) lab slots (never crossing 01:00 PM - 01:50 PM free time)
const STANDARD_LAB_SLOTS = [
  { label: '08:00 AM - 09:40 AM', start: '08:00', end: '09:40' },
  { label: '08:50 AM - 10:30 AM', start: '08:50', end: '10:30' },
  { label: '09:40 AM - 11:20 AM', start: '09:40', end: '11:20' },
  { label: '10:30 AM - 12:10 PM', start: '10:30', end: '12:10' },
  { label: '11:20 AM - 01:00 PM', start: '11:20', end: '13:00' },
  { label: '01:50 PM - 03:30 PM', start: '13:50', end: '15:30' },
  { label: '02:40 PM - 04:20 PM', start: '14:40', end: '16:20' },
  { label: '03:30 PM - 05:10 PM', start: '15:30', end: '17:10' }
];

function timeStrToMins(hhmm) {
  if (!hhmm || typeof hhmm !== 'string') return -1;
  const [h, m] = hhmm.split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return -1;
  return h * 60 + m;
}

function addMinutesToTimeStr(hhmm, deltaMins) {
  const mins = timeStrToMins(hhmm);
  if (mins < 0) return hhmm;
  const total = Math.min(23 * 60 + 59, mins + deltaMins);
  const h = String(Math.floor(total / 60)).padStart(2, '0');
  const m = String(total % 60).padStart(2, '0');
  return `${h}:${m}`;
}

const INITIAL_FORM = {
  batch: '3P14',
  customBatch: '',
  days: ['Monday'],
  startTime: '09:40',
  endTime: '10:30',
  classroom: 'T106',
  subject: '',
  subjectCode: '',
  type: 'LECTURE'
};

export default function FacultyScheduleModal({ onClose, onScheduleUpdated }) {
  const { user } = useAuth();

  // Keep access token strictly in memory so every time the modal opens, password is required
  const [accessToken, setAccessToken] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [verifying, setVerifying] = useState(false);

  const [activeView, setActiveView] = useState('grid'); // 'grid' | 'list' | 'form'
  const [myClasses, setMyClasses] = useState([]);
  const [campusClasses, setCampusClasses] = useState([]);
  const [loadingClasses, setLoadingClasses] = useState(false);
  const [loadingCampusSlots, setLoadingCampusSlots] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);

  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Merge campus-wide entries & teacher's own classes for accurate daywise conflict detection
  const combinedTimetableEntries = useMemo(() => {
    const byId = new Map();
    [...campusClasses, ...myClasses].forEach((entry) => {
      if (!entry) return;
      const key = entry._id
        ? String(entry._id)
        : `${entry.day}_${entry.classroom}_${entry.startTime}_${entry.endTime}`;
      byId.set(key, entry);
    });
    return Array.from(byId.values());
  }, [campusClasses, myClasses]);

  const campusRoomOptions = useMemo(() => {
    const set = new Set(['T106', 'T107', 'LT301', 'LT302', 'LT303', 'F201', 'LP108', 'LP109']);
    combinedTimetableEntries.forEach((e) => {
      if (e.classroom) set.add(String(e.classroom).trim().toUpperCase());
    });
    return Array.from(set).sort();
  }, [combinedTimetableEntries]);

  // Helper: check if [startStr, endStr) conflicts with the selected classroom OR teacher's own schedule on a given day
  const findSlotConflictForDay = (dayName, startStr, endStr) => {
    const sStart = timeStrToMins(startStr);
    const sEnd = timeStrToMins(endStr);
    if (sStart < 0 || sEnd <= sStart) return null;

    const targetRoom = (form.classroom || '').trim().toUpperCase();
    const userEmail = (user?.email || '').trim().toLowerCase();
    const myIds = new Set(myClasses.map((m) => String(m._id)));

    return (
      combinedTimetableEntries.find((entry) => {
        if (editingId && String(entry._id) === String(editingId)) return false;
        if ((entry.day || '').toLowerCase() !== dayName.toLowerCase()) return false;

        const eStart = timeStrToMins(entry.startTime);
        const eEnd = timeStrToMins(entry.endTime);
        if (eStart < 0 || eEnd < 0) return false;
        if (!(sStart < eEnd && eStart < sEnd)) return false;

        const sameRoom = targetRoom && (entry.classroom || '').trim().toUpperCase() === targetRoom;
        const sameTeacher =
          myIds.has(String(entry._id)) ||
          (userEmail && (entry.facultyEmail || '').trim().toLowerCase() === userEmail);

        return sameRoom || sameTeacher;
      }) || null
    );
  };

  const baseSlotTemplates = form.type === 'LAB' ? STANDARD_LAB_SLOTS : STANDARD_CLASS_SLOTS;

  // Open slot counts per day for quick daywise visibility
  const openSlotCountByDay = useMemo(() => {
    const counts = {};
    DAYS.forEach((dayName) => {
      counts[dayName] = baseSlotTemplates.filter(
        (slot) => !findSlotConflictForDay(dayName, slot.start, slot.end)
      ).length;
    });
    return counts;
  }, [baseSlotTemplates, combinedTimetableEntries, form.classroom, editingId, user?.email, myClasses]);

  // Only show slots that are empty / conflict-free across ALL selected days
  const availableFormSlots = useMemo(() => {
    const selectedDays = form.days && form.days.length > 0 ? form.days : ['Monday'];
    return baseSlotTemplates.filter((slot) =>
      selectedDays.every((dayName) => !findSlotConflictForDay(dayName, slot.start, slot.end))
    );
  }, [baseSlotTemplates, form.days, combinedTimetableEntries, form.classroom, editingId, user?.email, myClasses]);

  // Detect if current start/end time in the form conflicts with an occupied slot on any selected day
  const currentTimeConflict = useMemo(() => {
    if (activeView !== 'form') return null;
    const selectedDays = form.days && form.days.length > 0 ? form.days : ['Monday'];
    for (const dayName of selectedDays) {
      const hit = findSlotConflictForDay(dayName, form.startTime, form.endTime);
      if (hit) {
        return { day: dayName, entry: hit };
      }
    }
    return null;
  }, [activeView, form.days, form.startTime, form.endTime, form.classroom, combinedTimetableEntries, editingId, user?.email, myClasses]);

  // Keep selected slot automatically aligned to an open slot when switching day, room, or type
  useEffect(() => {
    if (activeView !== 'form' || availableFormSlots.length === 0) return;
    const currentlyMatchesOpenPreset = availableFormSlots.some(
      (s) => s.start === form.startTime && s.end === form.endTime
    );
    if (!currentlyMatchesOpenPreset && currentTimeConflict) {
      setForm((prev) => ({
        ...prev,
        startTime: availableFormSlots[0].start,
        endTime: availableFormSlots[0].end
      }));
    }
  }, [activeView, availableFormSlots, currentTimeConflict, form.startTime, form.endTime]);

  const authHeaders = (tokenOverride) => ({
    'x-faculty-access-token': tokenOverride || accessToken
  });

  const resetAuthGate = (msg = '') => {
    setAccessToken('');
    setMyClasses([]);
    setPasswordInput('');
    setErrorMsg(msg);
    setSuccessMsg('');
  };

  const fetchCampusClasses = async () => {
    setLoadingCampusSlots(true);
    try {
      const res = await api.get('/timetable');
      if (res.data?.success) {
        setCampusClasses(res.data.data || []);
      }
    } catch {
      // Fallback safely if endpoint fails; myClasses conflicts still apply
    } finally {
      setLoadingCampusSlots(false);
    }
  };

  const fetchMyClasses = async (tokenOverride) => {
    const token = tokenOverride || accessToken;
    if (!token) return;
    setLoadingClasses(true);
    setErrorMsg('');
    try {
      const [myRes] = await Promise.all([
        api.get('/timetable/my', {
          headers: authHeaders(token)
        }),
        fetchCampusClasses()
      ]);
      if (myRes.data.success) {
        setMyClasses(myRes.data.data || []);
      }
    } catch (err) {
      if (err.response?.status === 403) {
        resetAuthGate(err.response?.data?.message || 'Faculty portal session expired. Please unlock again.');
      } else {
        setErrorMsg(err.response?.data?.message || 'Failed to load your weekly schedule.');
      }
    } finally {
      setLoadingClasses(false);
    }
  };

  const handleVerifyPassword = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    if (!passwordInput.trim()) {
      setErrorMsg('Please enter the Faculty Access Password.');
      return;
    }

    setVerifying(true);
    try {
      const res = await api.post('/timetable/verify-access', {
        password: passwordInput
      });
      if (res.data.success && res.data.facultyAccessToken) {
        const token = res.data.facultyAccessToken;
        setAccessToken(token);
        setPasswordInput('');
        await fetchMyClasses(token);
      }
    } catch (err) {
      setErrorMsg(
        err.response?.data?.message || 'Invalid Faculty Access Password. Access denied.'
      );
    } finally {
      setVerifying(false);
    }
  };

  const handleTypeChange = (nextType) => {
    setForm((prev) => {
      const currentDuration = timeStrToMins(prev.endTime) - timeStrToMins(prev.startTime);
      let nextEnd = prev.endTime;

      if (nextType === 'LAB' && currentDuration !== 100) {
        nextEnd = addMinutesToTimeStr(prev.startTime, 100);
      } else if (nextType !== 'LAB' && currentDuration === 100) {
        nextEnd = addMinutesToTimeStr(prev.startTime, 50);
      }

      return { ...prev, type: nextType, endTime: nextEnd };
    });
  };

  const toggleDayInForm = (dayName) => {
    if (editingId) {
      setForm((prev) => ({ ...prev, days: [dayName] }));
      return;
    }
    setForm((prev) => {
      const exists = prev.days.includes(dayName);
      if (exists && prev.days.length === 1) return prev;
      return {
        ...prev,
        days: exists ? prev.days.filter((d) => d !== dayName) : [...prev.days, dayName]
      };
    });
  };

  const startNewClass = (
    prefillDay = 'Monday',
    prefillStart = '09:40',
    prefillEnd = '10:30',
    prefillType = 'LECTURE'
  ) => {
    setEditingId(null);
    setErrorMsg('');
    setSuccessMsg('');
    setForm({
      ...INITIAL_FORM,
      days: [prefillDay],
      startTime: prefillStart,
      endTime: prefillType === 'LAB' ? addMinutesToTimeStr(prefillStart, 100) : prefillEnd,
      type: prefillType
    });
    setActiveView('form');
  };

  const startEditClass = (entry) => {
    const isPresetBatch = PRESET_BATCHES.includes((entry.batch || '').toUpperCase());
    setEditingId(entry._id);
    setErrorMsg('');
    setSuccessMsg('');
    setForm({
      batch: isPresetBatch ? entry.batch.toUpperCase() : 'OTHER',
      customBatch: isPresetBatch ? '' : entry.batch || '',
      days: [entry.day || 'Monday'],
      startTime: entry.startTime || '09:40',
      endTime: entry.endTime || '10:30',
      classroom: entry.classroom || '',
      subject: entry.subject || '',
      subjectCode: entry.subjectCode || '',
      type: entry.type || 'LECTURE'
    });
    setActiveView('form');
  };

  const handleSaveClass = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    const effectiveBatch =
      form.batch === 'OTHER' ? form.customBatch.trim().toUpperCase() : form.batch;

    if (!effectiveBatch) {
      setErrorMsg('Please specify a batch name (e.g., 3P14, 3CO1).');
      return;
    }
    if (!form.subject.trim() || !form.subjectCode.trim() || !form.classroom.trim()) {
      setErrorMsg('Please fill in Subject Name, Subject Code, and Classroom.');
      return;
    }

    const startMins = timeStrToMins(form.startTime);
    const endMins = timeStrToMins(form.endTime);
    if (startMins < 0 || endMins < 0 || startMins >= endMins) {
      setErrorMsg('End time must be after start time.');
      return;
    }

    // Disallow scheduling inside the 1:00 PM - 1:50 PM free/lunch break
    const lunchStart = 13 * 60;
    const lunchEnd = 13 * 60 + 50;
    if (startMins < lunchEnd && lunchStart < endMins) {
      setErrorMsg('1:00 PM - 1:50 PM is reserved as Free / Lunch Time and cannot include classes or labs.');
      return;
    }

    if (currentTimeConflict) {
      const { day: conflictDay, entry: hit } = currentTimeConflict;
      setErrorMsg(
        `Time Slot Conflict on ${conflictDay}: ${hit.classroom} already has ${hit.subject} (${hit.batch}) from ${formatTo12Hour(hit.startTime)} to ${formatTo12Hour(hit.endTime)}. Please pick an available slot.`
      );
      return;
    }

    setSubmitting(true);
    try {
      if (editingId) {
        const res = await api.put(
          `/timetable/${editingId}`,
          {
            batch: effectiveBatch,
            day: form.days[0],
            startTime: form.startTime,
            endTime: form.endTime,
            classroom: form.classroom.trim().toUpperCase(),
            subject: form.subject.trim(),
            subjectCode: form.subjectCode.trim().toUpperCase(),
            type: form.type
          },
          { headers: authHeaders() }
        );
        if (res.data.success) {
          setSuccessMsg(res.data.message || 'Class updated successfully.');
          setEditingId(null);
          await fetchMyClasses();
          if (onScheduleUpdated) onScheduleUpdated();
          setActiveView('grid');
        }
      } else {
        const res = await api.post(
          '/timetable',
          {
            batch: effectiveBatch,
            days: form.days,
            startTime: form.startTime,
            endTime: form.endTime,
            classroom: form.classroom.trim().toUpperCase(),
            subject: form.subject.trim(),
            subjectCode: form.subjectCode.trim().toUpperCase(),
            type: form.type
          },
          { headers: authHeaders() }
        );
        if (res.data.success) {
          setSuccessMsg(res.data.message || 'Class added to your weekly schedule.');
          setForm({ ...INITIAL_FORM });
          await fetchMyClasses();
          if (onScheduleUpdated) onScheduleUpdated();
          setActiveView('grid');
        }
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to save class schedule.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteClass = async (entry) => {
    if (!entry?._id) return;
    setErrorMsg('');
    setSuccessMsg('');
    try {
      const res = await api.delete(`/timetable/${entry._id}`, {
        headers: authHeaders()
      });
      if (res.data.success) {
        setSuccessMsg(`Deleted ${entry.subject} (${entry.batch}) on ${entry.day}.`);
        await fetchMyClasses();
        if (onScheduleUpdated) onScheduleUpdated();
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to delete class.');
    }
  };

  const handleCancelThisWeek = async (entry) => {
    setErrorMsg('');
    setSuccessMsg('');
    try {
      const res = await api.post('/announcements', {
        targetBatch: entry.batch,
        title: `${entry.subject} Cancelled`,
        message: `The ${entry.subject} (${entry.subjectCode}) class for Batch ${entry.batch} in ${entry.classroom} (${formatTo12Hour(entry.startTime)} - ${formatTo12Hour(entry.endTime)}) on ${entry.day} is cancelled for this week.`,
        tag: 'CLASS_CANCELLED',
        classroom: entry.classroom,
        day: entry.day,
        startTime: entry.startTime,
        endTime: entry.endTime,
        slot: `${formatTo12Hour(entry.startTime)} - ${formatTo12Hour(entry.endTime)}`,
        subject: entry.subject,
        subjectCode: entry.subjectCode
      });
      if (res.data.success) {
        setSuccessMsg(
          `Cancelled ${entry.subject} (${entry.batch}) for this week. Students notified & room ${entry.classroom} freed.`
        );
        await fetchMyClasses();
        if (onScheduleUpdated) onScheduleUpdated();
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to cancel class for this week.');
    }
  };

  // Build base 50-min grid rows (1:00 PM - 1:50 PM rendered as a free-time divider row)
  const gridTimeRows = useMemo(() => {
    const map = new Map();
    STANDARD_CLASS_SLOTS.forEach((s) => {
      map.set(`${s.start}-${s.end}`, { startTime: s.start, endTime: s.end, isBreak: false });
    });

    // Insert non-bookable Lunch / Free Time break row between 12:10-13:00 and 13:50-14:40
    map.set('13:00-13:50', { startTime: '13:00', endTime: '13:50', isBreak: true });

    // Only add extra row if an entry starts at a custom time not covered by standard rows
    myClasses.forEach((c) => {
      if (!c.startTime || !c.endTime) return;
      const matchesStandardStart = STANDARD_CLASS_SLOTS.some((s) => s.start === c.startTime);
      if (!matchesStandardStart) {
        map.set(`${c.startTime}-${c.endTime}`, {
          startTime: c.startTime,
          endTime: c.endTime,
          isBreak: false
        });
      }
    });

    return Array.from(map.values()).sort((a, b) =>
      a.startTime.localeCompare(b.startTime)
    );
  }, [myClasses]);

  // Precompute cell merges (rowSpan=2 for 1hr 40min labs spanning 2 consecutive 50-min rows)
  const cellPlan = useMemo(() => {
    const plan = gridTimeRows.map(() => {
      const rowObj = {};
      DAYS.forEach((d) => {
        rowObj[d] = { skip: false, entries: [], rowSpan: 1 };
      });
      return rowObj;
    });

    DAYS.forEach((day) => {
      const dayClasses = myClasses
        .filter((c) => (c.day || '').toLowerCase() === day.toLowerCase())
        .sort((a, b) => (a.startTime || '').localeCompare(b.startTime || ''));

      dayClasses.forEach((entry) => {
        const entryStart = timeStrToMins(entry.startTime);
        const entryEnd = timeStrToMins(entry.endTime);

        let startRowIdx = gridTimeRows.findIndex(
          (r) => !r.isBreak && r.startTime === entry.startTime
        );
        if (startRowIdx === -1) {
          startRowIdx = gridTimeRows.findIndex((r) => {
            if (r.isBreak) return false;
            const rs = timeStrToMins(r.startTime);
            const re = timeStrToMins(r.endTime);
            return entryStart >= rs && entryStart < re;
          });
        }
        if (startRowIdx === -1) return;

        // Calculate consecutive non-break rows spanned (e.g., 100-min Lab = 2 rows)
        let spanCount = 1;
        for (let idx = startRowIdx + 1; idx < gridTimeRows.length; idx++) {
          if (gridTimeRows[idx].isBreak) break;
          const rStart = timeStrToMins(gridTimeRows[idx].startTime);
          const rEnd = timeStrToMins(gridTimeRows[idx].endTime);
          if (entryEnd > rStart + 5 && entryEnd >= rEnd) {
            spanCount += 1;
          } else {
            break;
          }
        }

        let canMerge = spanCount > 1;
        if (canMerge) {
          for (let k = 1; k < spanCount; k++) {
            const targetCell = plan[startRowIdx + k]?.[day];
            if (!targetCell || targetCell.entries.length > 0 || targetCell.skip) {
              canMerge = false;
              break;
            }
          }
        }

        const effectiveSpan = canMerge ? spanCount : 1;
        const anchorCell = plan[startRowIdx][day];
        if (!anchorCell.skip) {
          anchorCell.entries.push(entry);
          anchorCell.rowSpan = Math.max(anchorCell.rowSpan, effectiveSpan);
          for (let k = 1; k < effectiveSpan; k++) {
            if (plan[startRowIdx + k]?.[day]) {
              plan[startRowIdx + k][day].skip = true;
            }
          }
        }
      });
    });

    return plan;
  }, [gridTimeRows, myClasses]);

  const getTypeBadge = (type) => {
    const t = (type || 'LECTURE').toUpperCase();
    if (t === 'LAB') {
      return (
        <span className="px-2 py-0.5 rounded-full text-[9px] font-black bg-purple-100 text-purple-700 dark:bg-purple-950/80 dark:text-purple-300 border border-purple-200 dark:border-purple-800">
          LAB
        </span>
      );
    }
    if (t === 'TUTORIAL') {
      return (
        <span className="px-2 py-0.5 rounded-full text-[9px] font-black bg-amber-100 text-amber-700 dark:bg-amber-950/80 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
          TUT
        </span>
      );
    }
    return (
      <span className="px-2 py-0.5 rounded-full text-[9px] font-black bg-blue-100 text-blue-700 dark:bg-blue-950/80 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
        LEC
      </span>
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-slate-900/65 backdrop-blur-sm">
      <div
        className={`relative w-full ${
          accessToken ? 'max-w-6xl' : 'max-w-md'
        } rounded-2xl sm:rounded-3xl bg-white dark:bg-darkcard border border-slate-200 dark:border-darkborder shadow-2xl flex flex-col max-h-[94vh] sm:max-h-[92vh] overflow-hidden transition-all`}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-2 px-4 sm:px-6 py-3.5 sm:py-4 border-b border-slate-100 dark:border-darkborder shrink-0">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl bg-indigo-100 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
              {accessToken ? <CalendarDays className="w-4 h-4 sm:w-5 sm:h-5" /> : <Lock className="w-4 h-4 sm:w-5 sm:h-5" />}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-sm sm:text-lg font-black text-slate-900 dark:text-white tracking-tight truncate">
                  Faculty Weekly Class Schedule
                </h3>
                <span className="px-2 py-0.5 rounded-full text-[9px] sm:text-[10px] font-black uppercase bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 shrink-0">
                  Faculty Only
                </span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {user?.name} ({user?.email})
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            {accessToken && (
              <button
                onClick={() => fetchMyClasses()}
                className="p-2 rounded-xl text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                title="Refresh My Schedule"
              >
                <RefreshCw className={`w-4 h-4 ${loadingClasses ? 'animate-spin text-indigo-500' : ''}`} />
              </button>
            )}
            <button
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        {!accessToken ? (
          /* PASSWORD GATE VIEW (Required every time the modal is opened) */
          <form onSubmit={handleVerifyPassword} className="p-6 space-y-5">
            <div className="p-4 rounded-2xl bg-indigo-50/80 dark:bg-indigo-950/30 border border-indigo-200/80 dark:border-indigo-800/70 space-y-1.5">
              <p className="text-xs font-extrabold text-indigo-900 dark:text-indigo-200 flex items-center gap-1.5">
                <GraduationCap className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                Teacher-Only Schedule Access
              </p>
              <p className="text-[11px] text-indigo-700/90 dark:text-indigo-300/90 leading-relaxed">
                Since Faculty and Organisations share CampusDesk accounts, enter the Faculty Access Password each time you open this portal to add, edit, or manage your batchwise weekly class timetable.
              </p>
            </div>

            {errorMsg && (
              <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <div>
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                Faculty Access Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  placeholder="Enter teacher portal password..."
                  autoFocus
                  className="w-full pl-10 pr-10 py-3 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={verifying}
              className="w-full py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-xs font-extrabold shadow-lg shadow-indigo-500/20 flex items-center justify-center gap-2 transition-all"
            >
              <Unlock className="w-4 h-4" />
              {verifying ? 'Verifying...' : 'Unlock Faculty Schedule'}
            </button>
          </form>
        ) : (
          /* UNLOCKED FACULTY SCHEDULE PORTAL */
          <div className="flex flex-col flex-1 min-h-0">
            {/* Sub-header Toolbar */}
            <div className="px-4 sm:px-6 py-3 bg-slate-50/80 dark:bg-slate-900/40 border-b border-slate-100 dark:border-darkborder flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3 shrink-0">
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  onClick={() => setActiveView('grid')}
                  className={`inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-2 rounded-xl text-[11px] sm:text-xs font-bold transition-all ${
                    activeView === 'grid'
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'bg-white dark:bg-darkcard text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <TableProperties className="w-3.5 h-3.5" />
                  Weekly Timetable Grid
                </button>

                <button
                  onClick={() => setActiveView('list')}
                  className={`inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-2 rounded-xl text-[11px] sm:text-xs font-bold transition-all ${
                    activeView === 'list'
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'bg-white dark:bg-darkcard text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <CalendarDays className="w-3.5 h-3.5" />
                  All Classes ({myClasses.length})
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => startNewClass('Monday', '09:40', '10:30', 'LECTURE')}
                  className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3 sm:px-3.5 py-2 rounded-xl text-[11px] sm:text-xs font-extrabold bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm transition-all"
                >
                  <Plus className="w-4 h-4 shrink-0" />
                  Add Class (50m)
                </button>
                <button
                  onClick={() => startNewClass('Monday', '14:40', '16:20', 'LAB')}
                  className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3 sm:px-3.5 py-2 rounded-xl text-[11px] sm:text-xs font-extrabold bg-purple-600 hover:bg-purple-700 text-white shadow-sm transition-all"
                >
                  <FlaskConical className="w-3.5 h-3.5 shrink-0" />
                  Add Lab (1h 40m)
                </button>
              </div>
            </div>

            {/* Alerts */}
            {(errorMsg || successMsg) && (
              <div className="px-4 sm:px-6 pt-3.5 sm:pt-4 shrink-0">
                {errorMsg && (
                  <div className="p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{errorMsg}</span>
                    </div>
                    <button onClick={() => setErrorMsg('')} className="p-1">
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
                {successMsg && (
                  <div className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-xs flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>{successMsg}</span>
                    </div>
                    <button onClick={() => setSuccessMsg('')} className="p-1">
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Main Scrollable Content */}
            <div className="p-4 sm:p-6 overflow-y-auto flex-1 min-h-0">
              {activeView === 'form' ? (
                /* ADD / EDIT FORM */
                <form onSubmit={handleSaveClass} className="max-w-3xl mx-auto space-y-5">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                    <div>
                      <h4 className="text-base font-black text-slate-900 dark:text-white">
                        {editingId
                          ? 'Edit Scheduled Session'
                          : form.type === 'LAB'
                          ? 'Add Batchwise Lab Session (1 hr 40 min)'
                          : 'Add Batchwise Weekly Class'}
                      </h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        Associated exclusively with <strong>{user?.name}</strong> ({user?.email}). You can edit or delete any class whenever unlocked.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(null);
                        setActiveView('grid');
                      }}
                      className="text-xs font-bold text-slate-500 hover:text-slate-700 dark:hover:text-slate-200 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800"
                    >
                      Back to Schedule
                    </button>
                  </div>

                  {/* Batch & Type */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <CustomSelect
                        label="Target Batch"
                        options={[
                          ...PRESET_BATCHES.map((b) => ({ label: `Batch ${b}`, value: b })),
                          { label: 'Other Custom Batch...', value: 'OTHER' }
                        ]}
                        value={form.batch}
                        onChange={(val) => setForm({ ...form, batch: val })}
                        icon={Users}
                        accent="indigo"
                        size="sm"
                      />
                      {form.batch === 'OTHER' && (
                        <input
                          type="text"
                          value={form.customBatch}
                          onChange={(e) => setForm({ ...form, customBatch: e.target.value })}
                          placeholder="Enter batch code e.g. 3CO12"
                          className="mt-2 w-full px-3.5 py-2.5 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                      )}
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">
                        Session Type
                      </label>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        {[
                          { label: 'LECTURE (50m)', value: 'LECTURE', activeClass: 'bg-indigo-600 border-indigo-600' },
                          { label: 'LAB (1h 40m)', value: 'LAB', activeClass: 'bg-purple-600 border-purple-600' },
                          { label: 'TUTORIAL (50m)', value: 'TUTORIAL', activeClass: 'bg-amber-600 border-amber-600' }
                        ].map((t) => (
                          <button
                            key={t.value}
                            type="button"
                            onClick={() => handleTypeChange(t.value)}
                            className={`py-2.5 px-2 rounded-2xl text-[11px] font-extrabold border transition-all ${
                              form.type === t.value
                                ? `${t.activeClass} text-white shadow-xs`
                                : 'bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800'
                            }`}
                          >
                            {t.label}
                          </button>
                        ))}
                      </div>
                      {form.type === 'LAB' && (
                        <p className="text-[11px] text-purple-600 dark:text-purple-400 font-semibold mt-1.5">
                          Pick an available 1 hr 40 min lab slot below or customize Start &amp; End Time. Labs merge 2 cells in the weekly grid.
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Subject & Code & Classroom */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">
                        Subject Code
                      </label>
                      <input
                        type="text"
                        required
                        value={form.subjectCode}
                        onChange={(e) => setForm({ ...form, subjectCode: e.target.value })}
                        placeholder={form.type === 'LAB' ? 'e.g. SE-LAB' : 'e.g. SE, CAO, DBMS'}
                        className="w-full px-3.5 py-2.5 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 uppercase"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">
                        Subject Name
                      </label>
                      <input
                        type="text"
                        required
                        value={form.subject}
                        onChange={(e) => setForm({ ...form, subject: e.target.value })}
                        placeholder={form.type === 'LAB' ? 'e.g. Software Engineering Lab' : 'e.g. Software Engineering'}
                        className="w-full px-3.5 py-2.5 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">
                        {form.type === 'LAB' ? 'Lab / Classroom' : 'Classroom'}
                      </label>
                      <input
                        type="text"
                        required
                        list="faculty-campus-rooms"
                        value={form.classroom}
                        onChange={(e) => setForm({ ...form, classroom: e.target.value })}
                        placeholder={form.type === 'LAB' ? 'e.g. LP109, LP108' : 'e.g. T106, LT303'}
                        className="w-full px-3.5 py-2.5 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 uppercase"
                      />
                      <datalist id="faculty-campus-rooms">
                        {campusRoomOptions.map((roomCode) => (
                          <option key={roomCode} value={roomCode} />
                        ))}
                      </datalist>
                    </div>
                  </div>

                  {/* Days Selector */}
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1.5 flex-wrap">
                      <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                        {editingId ? 'Day of Week' : 'Days of Week (Select one or multiple)'}
                      </label>
                      <span className="text-[10px] font-semibold text-slate-400">
                        {(form.classroom || '').trim()
                          ? `Open ${form.type === 'LAB' ? 'lab' : 'class'} slots shown per day for ${form.classroom.trim().toUpperCase()}`
                          : 'Enter classroom to see room-free counts'}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {DAYS.map((d) => {
                        const active = form.days.includes(d);
                        const dayOpenCount = openSlotCountByDay[d] ?? 0;
                        return (
                          <button
                            key={d}
                            type="button"
                            onClick={() => toggleDayInForm(d)}
                            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                              active
                                ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                                : 'bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800'
                            }`}
                          >
                            <span>{d}</span>
                            <span
                              className={`px-1.5 py-0.5 rounded-md text-[10px] font-black ${
                                active
                                  ? 'bg-white/20 text-white'
                                  : dayOpenCount > 0
                                  ? 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300'
                                  : 'bg-rose-100 dark:bg-rose-950/70 text-rose-600 dark:text-rose-300'
                              }`}
                            >
                              {loadingCampusSlots ? '...' : `${dayOpenCount}`}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Timing: Only available slots shown daywise for selected days + classroom */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                        {form.type === 'LAB'
                          ? 'Available Lab Timing Slots (1h 40m — 1:00 PM to 1:50 PM Excluded)'
                          : 'Available Class Timing Slots (50m — 1:00 PM to 1:50 PM Excluded)'}
                      </label>
                      <span
                        className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${
                          availableFormSlots.length > 0
                            ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                            : 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800'
                        }`}
                      >
                        {loadingCampusSlots
                          ? 'Checking availability...'
                          : `${availableFormSlots.length} open on ${form.days.map((d) => d.slice(0, 3)).join(', ')}`}
                      </span>
                    </div>

                    {availableFormSlots.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        {availableFormSlots.map((slot) => {
                          const isSelected =
                            form.startTime === slot.start && form.endTime === slot.end;
                          return (
                            <button
                              key={slot.label}
                              type="button"
                              onClick={() =>
                                setForm({ ...form, startTime: slot.start, endTime: slot.end })
                              }
                              className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition-all cursor-pointer ${
                                isSelected
                                  ? form.type === 'LAB'
                                    ? 'bg-purple-600 text-white border-purple-600 shadow-xs'
                                    : 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                                  : 'bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800'
                              }`}
                            >
                              {slot.label}
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="p-3 rounded-2xl bg-amber-50 dark:bg-amber-950/35 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-200 text-xs flex items-center gap-2">
                        <AlertCircle className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400" />
                        <span>
                          No standard empty {form.type === 'LAB' ? '1h 40m lab' : '50m class'} slots are free in{' '}
                          <strong>{form.classroom.trim().toUpperCase() || 'this room'}</strong> across{' '}
                          <strong>{form.days.join(', ')}</strong>. Select a different day or classroom, or check custom hours below.
                        </span>
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
                          Start Time
                        </label>
                        <input
                          type="time"
                          required
                          value={form.startTime}
                          onChange={(e) => setForm({ ...form, startTime: e.target.value })}
                          className="w-full px-3.5 py-2.5 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
                          End Time
                        </label>
                        <input
                          type="time"
                          required
                          value={form.endTime}
                          onChange={(e) => setForm({ ...form, endTime: e.target.value })}
                          className="w-full px-3.5 py-2.5 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                      </div>
                    </div>

                    {currentTimeConflict && (
                      <div className="p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/35 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
                        <AlertCircle className="w-4 h-4 shrink-0" />
                        <span>
                          <strong>Conflict on {currentTimeConflict.day}:</strong>{' '}
                          {currentTimeConflict.entry.classroom} already has {currentTimeConflict.entry.subject} ({currentTimeConflict.entry.batch}) from{' '}
                          {formatTo12Hour(currentTimeConflict.entry.startTime)} to {formatTo12Hour(currentTimeConflict.entry.endTime)}.
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="pt-2 flex items-center justify-end gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(null);
                        setActiveView('grid');
                      }}
                      className="px-4 py-2.5 rounded-2xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={submitting || Boolean(currentTimeConflict)}
                      className={`px-6 py-2.5 rounded-2xl text-xs font-extrabold disabled:opacity-60 disabled:cursor-not-allowed text-white shadow-md ${
                        form.type === 'LAB'
                          ? 'bg-purple-600 hover:bg-purple-700 shadow-purple-500/20'
                          : 'bg-indigo-600 hover:bg-indigo-700 shadow-indigo-500/20'
                      }`}
                    >
                      {submitting
                        ? 'Saving...'
                        : editingId
                        ? 'Save Schedule Changes'
                        : form.type === 'LAB'
                        ? 'Save Lab to Weekly Schedule'
                        : 'Save to Weekly Schedule'}
                    </button>
                  </div>
                </form>
              ) : activeView === 'grid' ? (
                /* WEEKLY TIMETABLE GRID TABLE (WITH 1:00-1:50 FREE BREAK & MERGED 2-CELL LAB BLOCKS) */
                <div className="space-y-4">
                  {myClasses.length === 0 && !loadingClasses && (
                    <div className="p-4 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200/80 dark:border-indigo-800/70 flex flex-wrap items-center justify-between gap-3">
                      <p className="text-xs text-indigo-800 dark:text-indigo-200 font-semibold">
                        You have no classes saved under <strong>{user?.email}</strong> yet. Click any slot&apos;s <strong>+</strong> button or &quot;Add Class / Add Lab&quot; above to build your weekly timetable.
                      </p>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => startNewClass('Monday', '09:40', '10:30', 'LECTURE')}
                          className="px-3 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-bold"
                        >
                          + Add Class
                        </button>
                        <button
                          onClick={() => startNewClass('Monday', '14:40', '16:20', 'LAB')}
                          className="px-3 py-1.5 rounded-xl bg-purple-600 text-white text-xs font-bold"
                        >
                          + Add Lab
                        </button>
                      </div>
                    </div>
                  )}

                  <p className="md:hidden text-[11px] font-semibold text-slate-400 dark:text-slate-500 text-center pb-1">
                    ← Swipe horizontally to view all weekdays →
                  </p>

                  <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800">
                    <table className="w-full border-collapse text-left min-w-[840px]">
                      <thead>
                        <tr className="bg-slate-50 dark:bg-slate-900/70 border-b border-slate-200 dark:border-slate-800 text-[11px] font-extrabold text-slate-600 dark:text-slate-300 uppercase tracking-wider">
                          <th className="py-3 px-4 w-36 border-r border-slate-200 dark:border-slate-800">
                            Time Slot
                          </th>
                          {DAYS.map((d) => (
                            <th
                              key={d}
                              className="py-3 px-3 text-center border-r last:border-r-0 border-slate-200 dark:border-slate-800"
                            >
                              {d}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
                        {gridTimeRows.map((slot, rowIndex) => {
                          if (slot.isBreak) {
                            return (
                              <tr
                                key="lunch-free-break"
                                className="bg-amber-50/50 dark:bg-amber-950/15"
                              >
                                <td className="py-2 px-3 font-mono text-[11px] font-bold text-amber-700 dark:text-amber-300 border-r border-slate-200 dark:border-slate-800 whitespace-nowrap">
                                  <div>{formatTo12Hour(slot.startTime)}</div>
                                  <div className="text-[10px] opacity-80">
                                    to {formatTo12Hour(slot.endTime)}
                                  </div>
                                </td>
                                <td
                                  colSpan={DAYS.length}
                                  className="py-2 px-4 text-center text-[11px] font-bold text-amber-700 dark:text-amber-300 tracking-wide"
                                >
                                  <span className="inline-flex items-center gap-1.5">
                                    <Coffee className="w-3.5 h-3.5" />
                                    Free Time / Lunch Break (01:00 PM – 01:50 PM) — No Classes or Labs
                                  </span>
                                </td>
                              </tr>
                            );
                          }

                          return (
                            <tr
                              key={`${slot.startTime}-${slot.endTime}`}
                              className="hover:bg-slate-50/40 dark:hover:bg-slate-900/20"
                            >
                              <td className="py-2.5 px-3 font-mono text-[11px] font-bold text-slate-600 dark:text-slate-300 border-r border-slate-200 dark:border-slate-800 whitespace-nowrap bg-slate-50/50 dark:bg-slate-900/30">
                                <div>{formatTo12Hour(slot.startTime)}</div>
                                <div className="text-[10px] text-slate-400">
                                  to {formatTo12Hour(slot.endTime)}
                                </div>
                              </td>
                              {DAYS.map((d) => {
                                const cell = cellPlan[rowIndex]?.[d];
                                if (!cell || cell.skip) {
                                  return null;
                                }

                                const isMerged = cell.rowSpan > 1;

                                return (
                                  <td
                                    key={d}
                                    rowSpan={cell.rowSpan}
                                    className={`p-2 border-r last:border-r-0 border-slate-200 dark:border-slate-800 min-w-[132px] ${
                                      isMerged ? 'align-middle bg-purple-50/30 dark:bg-purple-950/10' : 'align-top'
                                    }`}
                                  >
                                    {cell.entries.length > 0 ? (
                                      <div className="space-y-1.5 h-full">
                                        {cell.entries.map((entry) => {
                                          const isLabEntry = entry.type === 'LAB' || isMerged;
                                          return (
                                            <div
                                              key={entry._id}
                                              className={`p-2.5 rounded-xl border text-[11px] space-y-1.5 ${
                                                entry.isCancelled
                                                  ? 'bg-rose-50/80 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800'
                                                  : isLabEntry
                                                  ? 'bg-purple-50/85 dark:bg-purple-950/45 border-purple-200 dark:border-purple-800 shadow-xs'
                                                  : 'bg-indigo-50/70 dark:bg-indigo-950/40 border-indigo-200/80 dark:border-indigo-800/80'
                                              } ${isMerged ? 'min-h-[112px] flex flex-col justify-between' : ''}`}
                                            >
                                              <div className="space-y-1">
                                                <div className="flex items-center justify-between gap-1">
                                                  <span className="font-black text-slate-900 dark:text-white truncate">
                                                    {entry.subjectCode}
                                                  </span>
                                                  {getTypeBadge(entry.type)}
                                                </div>
                                                <div className="text-[10px] font-semibold text-slate-600 dark:text-slate-300 truncate">
                                                  {entry.subject}
                                                </div>
                                                {isMerged && (
                                                  <div className="inline-flex items-center gap-1 text-[9px] font-bold text-purple-700 dark:text-purple-300 bg-purple-100/80 dark:bg-purple-900/50 px-1.5 py-0.5 rounded">
                                                    <Clock className="w-2.5 h-2.5" />
                                                    {formatTo12Hour(entry.startTime)} - {formatTo12Hour(entry.endTime)} ({cell.rowSpan} slots)
                                                  </div>
                                                )}
                                                <div className="flex items-center justify-between gap-1 text-[10px] font-bold pt-0.5">
                                                  <span className="px-1.5 py-0.5 rounded bg-white dark:bg-darkcard text-indigo-700 dark:text-indigo-300 border border-indigo-200/70 dark:border-indigo-800">
                                                    {entry.classroom}
                                                  </span>
                                                  <span className="px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300">
                                                    {entry.batch}
                                                  </span>
                                                </div>
                                                {entry.isCancelled && (
                                                  <div className="text-[9px] font-black text-rose-600 dark:text-rose-400 uppercase">
                                                    Cancelled (This Week)
                                                  </div>
                                                )}
                                              </div>

                                              <div className="flex items-center justify-end gap-1 pt-1 border-t border-slate-200/60 dark:border-slate-700/50">
                                                <button
                                                  type="button"
                                                  onClick={() => startEditClass(entry)}
                                                  className="p-1 rounded-lg hover:bg-white dark:hover:bg-slate-800 text-indigo-600 dark:text-indigo-300"
                                                  title="Edit session"
                                                >
                                                  <Pencil className="w-3 h-3" />
                                                </button>
                                                {!entry.isCancelled && (
                                                  <button
                                                    type="button"
                                                    onClick={() => handleCancelThisWeek(entry)}
                                                    className="p-1 rounded-lg hover:bg-white dark:hover:bg-slate-800 text-amber-600 dark:text-amber-400"
                                                    title="Cancel this week only"
                                                  >
                                                    <Ban className="w-3 h-3" />
                                                  </button>
                                                )}
                                                <button
                                                  type="button"
                                                  onClick={() => handleDeleteClass(entry)}
                                                  className="p-1 rounded-lg hover:bg-white dark:hover:bg-slate-800 text-rose-600 dark:text-rose-400"
                                                  title="Delete permanently"
                                                >
                                                  <Trash2 className="w-3 h-3" />
                                                </button>
                                              </div>
                                            </div>
                                          );
                                        })}
                                      </div>
                                    ) : (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          startNewClass(d, slot.startTime, slot.endTime, 'LECTURE')
                                        }
                                        className="w-full h-12 rounded-xl border border-dashed border-transparent hover:border-indigo-300 dark:hover:border-indigo-700 hover:bg-indigo-50/40 dark:hover:bg-indigo-950/20 text-slate-300 hover:text-indigo-500 flex items-center justify-center transition-all"
                                        title={`Add class or lab starting ${formatTo12Hour(slot.startTime)} on ${d}`}
                                      >
                                        <Plus className="w-4 h-4" />
                                      </button>
                                    )}
                                  </td>
                                );
                              })}
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : (
                /* ALL CLASSES STRUCTURED TABLE */
                <div className="space-y-4">
                  {myClasses.length === 0 ? (
                    <div className="py-16 text-center space-y-3">
                      <CalendarDays className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto" />
                      <h4 className="text-sm font-black text-slate-800 dark:text-slate-200">
                        No Classes Scheduled Yet
                      </h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                        Add your batchwise weekly lectures, 1hr 40min labs, or tutorials here. They stay saved under your name and email and power student batch schedules.
                      </p>
                      <button
                        onClick={() => startNewClass()}
                        className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold"
                      >
                        + Add Weekly Class
                      </button>
                    </div>
                  ) : (
                    <>
                      {/* Mobile Stacked Cards */}
                      <div className="md:hidden space-y-3">
                        {myClasses.map((entry) => (
                          <div
                            key={entry._id}
                            className={`p-4 rounded-2xl border space-y-3 ${
                              entry.isCancelled
                                ? 'bg-rose-50/50 dark:bg-rose-950/20 border-rose-200 dark:border-rose-900/60'
                                : 'bg-white dark:bg-slate-900/50 border-slate-200 dark:border-slate-800'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="text-xs font-extrabold text-slate-900 dark:text-white">
                                    {entry.day}
                                  </span>
                                  <span
                                    className={`text-[11px] font-mono font-semibold text-slate-600 dark:text-slate-300 ${
                                      entry.isCancelled ? 'line-through text-slate-400' : ''
                                    }`}
                                  >
                                    {formatTo12Hour(entry.startTime)} - {formatTo12Hour(entry.endTime)}
                                  </span>
                                </div>
                                <p className="font-bold text-sm text-slate-900 dark:text-white mt-1 truncate">
                                  {entry.subject}
                                </p>
                              </div>
                              <div className="shrink-0">{getTypeBadge(entry.type)}</div>
                            </div>

                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 font-bold text-[11px]">
                                <Users className="w-3 h-3" />
                                {entry.batch}
                              </span>
                              <span className="px-2.5 py-0.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 font-extrabold text-[11px]">
                                {entry.classroom} • {entry.block}
                              </span>
                              <span className="text-[10px] font-mono font-extrabold px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                                {entry.subjectCode}
                              </span>
                              {entry.isCancelled && (
                                <span className="text-[10px] font-bold text-rose-600 dark:text-rose-400">
                                  Cancelled This Week
                                </span>
                              )}
                            </div>

                            <div className="flex items-center gap-2 flex-wrap pt-2 border-t border-slate-100 dark:border-slate-800">
                              <button
                                type="button"
                                onClick={() => startEditClass(entry)}
                                className="flex-1 py-2 px-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 text-[11px] font-bold inline-flex items-center justify-center gap-1"
                              >
                                <Pencil className="w-3 h-3" />
                                Edit
                              </button>
                              {!entry.isCancelled && (
                                <button
                                  type="button"
                                  onClick={() => handleCancelThisWeek(entry)}
                                  className="flex-1 py-2 px-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 hover:bg-amber-100 text-[11px] font-bold inline-flex items-center justify-center gap-1"
                                >
                                  <Ban className="w-3 h-3" />
                                  Cancel Week
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => handleDeleteClass(entry)}
                                className="flex-1 py-2 px-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 hover:bg-rose-100 text-[11px] font-bold inline-flex items-center justify-center gap-1"
                              >
                                <Trash2 className="w-3 h-3" />
                                Delete
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* Desktop Structured Table */}
                      <div className="hidden md:block overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800">
                        <table className="w-full text-left border-collapse">
                          <thead>
                            <tr className="bg-slate-50 dark:bg-slate-900/70 border-b border-slate-200 dark:border-slate-800 text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                              <th className="py-3 px-4">Day</th>
                              <th className="py-3 px-4">Time Slot</th>
                              <th className="py-3 px-4">Batch</th>
                              <th className="py-3 px-4">Classroom</th>
                              <th className="py-3 px-4">Subject &amp; Code</th>
                              <th className="py-3 px-4">Type</th>
                              <th className="py-3 px-4 text-right">Actions</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                            {myClasses.map((entry) => (
                              <tr
                                key={entry._id}
                                className={
                                  entry.isCancelled
                                    ? 'bg-rose-50/50 dark:bg-rose-950/20'
                                    : 'hover:bg-slate-50/80 dark:hover:bg-slate-800/30'
                                }
                              >
                                <td className="py-3 px-4 font-bold text-slate-800 dark:text-slate-200 whitespace-nowrap">
                                  {entry.day}
                                </td>
                                <td className="py-3 px-4 font-mono text-slate-600 dark:text-slate-300 whitespace-nowrap">
                                  <span className={entry.isCancelled ? 'line-through text-slate-400' : ''}>
                                    {formatTo12Hour(entry.startTime)} - {formatTo12Hour(entry.endTime)}
                                  </span>
                                </td>
                                <td className="py-3 px-4 whitespace-nowrap">
                                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 font-bold text-[11px]">
                                    <Users className="w-3 h-3" />
                                    {entry.batch}
                                  </span>
                                </td>
                                <td className="py-3 px-4 whitespace-nowrap">
                                  <span className="px-2.5 py-1 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 font-extrabold">
                                    {entry.classroom}
                                  </span>
                                  <span className="ml-1.5 text-[10px] text-slate-400 font-semibold">
                                    {entry.block}
                                  </span>
                                </td>
                                <td className="py-3 px-4">
                                  <div className="font-bold text-slate-900 dark:text-white">
                                    {entry.subject}
                                  </div>
                                  <div className="flex items-center gap-1.5 mt-0.5">
                                    <span className="text-[10px] font-mono font-extrabold px-1.5 py-0.2 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                                      {entry.subjectCode}
                                    </span>
                                    {entry.isCancelled && (
                                      <span className="text-[10px] font-bold text-rose-600 dark:text-rose-400">
                                        Cancelled This Week
                                      </span>
                                    )}
                                  </div>
                                </td>
                                <td className="py-3 px-4 whitespace-nowrap">
                                  {getTypeBadge(entry.type)}
                                </td>
                                <td className="py-3 px-4 text-right whitespace-nowrap">
                                  <div className="inline-flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => startEditClass(entry)}
                                      className="px-2.5 py-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 text-[11px] font-bold inline-flex items-center gap-1"
                                    >
                                      <Pencil className="w-3 h-3" />
                                      Edit
                                    </button>
                                    {!entry.isCancelled && (
                                      <button
                                        type="button"
                                        onClick={() => handleCancelThisWeek(entry)}
                                        className="px-2.5 py-1.5 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 hover:bg-amber-100 text-[11px] font-bold inline-flex items-center gap-1"
                                      >
                                        <Ban className="w-3 h-3" />
                                        Cancel Week
                                      </button>
                                    )}
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteClass(entry)}
                                      className="px-2.5 py-1.5 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 hover:bg-rose-100 text-[11px] font-bold inline-flex items-center gap-1"
                                    >
                                      <Trash2 className="w-3 h-3" />
                                      Delete
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
