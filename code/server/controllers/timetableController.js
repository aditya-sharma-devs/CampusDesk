const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const TimetableEntry = require('../models/TimetableEntry');
const { sampleTimetableEntries } = require('../data/sampleTimetable');
const { getActiveCancellations } = require('./announcementController');
const { timeToMinutes } = require('../utils/timeUtils');
const { extractBlockFromRoom } = require('../utils/blockUtils');
const { doesCancellationMatchEntry } = require('../utils/cancellationUtils');

const VALID_DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const VALID_TYPES = ['LECTURE', 'LAB', 'TUTORIAL'];
const DAY_ORDER = {
  monday: 1,
  tuesday: 2,
  wednesday: 3,
  thursday: 4,
  friday: 5,
  saturday: 6,
  sunday: 7
};

// In-memory store used only if MongoDB is offline
let offlineCustomEntries = [];

exports.getOfflineCustomEntries = () => offlineCustomEntries;

const getJwtSecret = () =>
  process.env.JWT_SECRET || 'thapar_classroom_secret_jwt_key_2026_se_project';

const getFacultyPortalPassword = () =>
  process.env.FACULTY_PORTAL_PASSWORD || 'TIET@FACULTY2026';

const isDbConnected = () =>
  Boolean(mongoose.connection && mongoose.connection.readyState === 1);

const resolveFacultyIdentity = (user) => {
  const name = (user?.name || 'Faculty Member').trim();
  const email = (user?.email || '').trim().toLowerCase();
  const facultyId =
    (user?.facultyId || '').trim().toUpperCase() ||
    `FAC_${name.toUpperCase().replace(/[^A-Z0-9]/g, '_')}`;
  return { name, email, facultyId };
};

const isEntryOwnedByFaculty = (entry, identity) => {
  if (!entry || !identity) return false;
  const entryEmail = (entry.facultyEmail || '').trim().toLowerCase();
  const entryFacId = (entry.facultyId || '').trim().toUpperCase();

  if (entryEmail && identity.email) {
    return entryEmail === identity.email;
  }
  if (!entryEmail && entryFacId && identity.facultyId) {
    return entryFacId === identity.facultyId;
  }
  return false;
};

const minutesToHHMM = (mins) => {
  const h = String(Math.floor(mins / 60)).padStart(2, '0');
  const m = String(mins % 60).padStart(2, '0');
  return `${h}:${m}`;
};

const validateScheduleTimeRange = (startTime, endTime) => {
  const startMins = timeToMinutes(startTime);
  const endMins = timeToMinutes(endTime);
  if (startMins < 0 || endMins < 0 || startMins >= endMins) {
    return { error: 'Invalid time range. End time must be after start time.' };
  }
  // 1:00 PM - 1:50 PM (780 - 830 mins) is reserved as free/lunch time
  const lunchStart = 13 * 60;
  const lunchEnd = 13 * 60 + 50;
  if (startMins < lunchEnd && lunchStart < endMins) {
    return {
      error: '01:00 PM - 01:50 PM is reserved as Free / Lunch Time and cannot include any class or lab.'
    };
  }
  return { startMins, endMins };
};

const normalizeDayName = (rawDay) => {
  if (!rawDay || typeof rawDay !== 'string') return null;
  const match = VALID_DAYS.find((d) => d.toLowerCase() === rawDay.trim().toLowerCase());
  return match || null;
};

const enrichAndSortEntries = async (entries) => {
  const sorted = [...entries].sort((a, b) => {
    const orderA = DAY_ORDER[a.day?.toLowerCase()] || 8;
    const orderB = DAY_ORDER[b.day?.toLowerCase()] || 8;
    if (orderA !== orderB) return orderA - orderB;
    return (a.startTime || '').localeCompare(b.startTime || '');
  });

  const activeCancellations = await getActiveCancellations();

  return sorted.map((e) => {
    const cancelMatch = activeCancellations.find((c) =>
      doesCancellationMatchEntry(c, e)
    );

    return {
      ...e,
      isCancelled: !!cancelMatch,
      cancellationReason: cancelMatch ? cancelMatch.title || cancelMatch.message : null,
      block: e.block || extractBlockFromRoom(e.classroom)
    };
  });
};

const findScheduleConflict = async ({
  day,
  startMins,
  endMins,
  classroom,
  facultyEmail,
  excludeId
}) => {
  let dayEntries = [];
  if (isDbConnected()) {
    dayEntries = await TimetableEntry.find({
      day: { $regex: new RegExp(`^${day}$`, 'i') }
    }).lean();
  } else {
    dayEntries = [...sampleTimetableEntries, ...offlineCustomEntries].filter(
      (e) => (e.day || '').toLowerCase() === day.toLowerCase()
    );
  }

  for (const existing of dayEntries) {
    if (excludeId && String(existing._id) === String(excludeId)) continue;

    const exStart = timeToMinutes(existing.startTime);
    const exEnd = timeToMinutes(existing.endTime);
    if (exStart < 0 || exEnd < 0) continue;

    const overlaps = startMins < exEnd && exStart < endMins;
    if (!overlaps) continue;

    if ((existing.classroom || '').toUpperCase() === classroom) {
      return `Classroom ${classroom} already has ${existing.subject} (${existing.batch}) scheduled from ${existing.startTime} to ${existing.endTime} on ${day}.`;
    }

    if (
      facultyEmail &&
      (existing.facultyEmail || '').trim().toLowerCase() === facultyEmail
    ) {
      return `You already have ${existing.subject} (${existing.batch}) in ${existing.classroom} from ${existing.startTime} to ${existing.endTime} on ${day}.`;
    }
  }

  return null;
};

// @desc    Verify Faculty Portal Access Password and issue a scoped access token
// @route   POST /api/timetable/verify-access
// @access  Private (Faculty / Organisation / Admin)
exports.verifyFacultyAccess = async (req, res) => {
  try {
    const { password } = req.body || {};
    if (!password || typeof password !== 'string') {
      return res.status(400).json({
        success: false,
        message: 'Please enter the Faculty Access Password.'
      });
    }

    if (password.trim() !== getFacultyPortalPassword()) {
      return res.status(403).json({
        success: false,
        message:
          'Invalid Faculty Access Password. Only authorized teaching faculty can open and manage class schedules.'
      });
    }

    const identity = resolveFacultyIdentity(req.user);
    const facultyAccessToken = jwt.sign(
      {
        purpose: 'FACULTY_TIMETABLE_ACCESS',
        userId: String(req.user.id || req.user._id || ''),
        email: identity.email
      },
      getJwtSecret(),
      { expiresIn: '12h' }
    );

    return res.status(200).json({
      success: true,
      message: 'Faculty access verified.',
      facultyAccessToken
    });
  } catch (error) {
    console.error('Faculty access verification error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to verify faculty access.'
    });
  }
};

// Middleware: Verify scoped faculty access token issued after teacher password check
exports.requireFacultyAccess = (req, res, next) => {
  const token = req.headers['x-faculty-access-token'];
  if (!token) {
    return res.status(403).json({
      success: false,
      message: 'Faculty portal password verification is required.'
    });
  }

  try {
    const decoded = jwt.verify(token, getJwtSecret());
    const userEmail = (req.user?.email || '').trim().toLowerCase();
    if (
      decoded.purpose !== 'FACULTY_TIMETABLE_ACCESS' ||
      (userEmail && decoded.email !== userEmail)
    ) {
      return res.status(403).json({
        success: false,
        message: 'Faculty access token does not match the signed-in faculty account.'
      });
    }
    return next();
  } catch (err) {
    return res.status(403).json({
      success: false,
      message: 'Faculty portal session expired or invalid. Please re-enter the faculty password.'
    });
  }
};

// @desc    Get all timetable entries with advanced filtering
// @route   GET /api/timetable
// @access  Public / Protected
exports.getAllEntries = async (req, res) => {
  try {
    const { day, batch, type, classroom, subject, search, faculty } = req.query;
    const query = {};

    if (day) query.day = { $regex: new RegExp(`^${day.trim()}$`, 'i') };
    if (batch) query.batch = { $regex: new RegExp(batch.trim(), 'i') };
    if (type) query.type = { $regex: new RegExp(`^${type.trim()}$`, 'i') };
    if (classroom) query.classroom = { $regex: new RegExp(`^${classroom.trim()}$`, 'i') };
    if (faculty) query.faculty = { $regex: new RegExp(faculty.trim(), 'i') };
    if (subject) {
      const subRegex = new RegExp(subject.trim(), 'i');
      query.$or = [{ subject: subRegex }, { subjectCode: subRegex }];
    }
    if (search) {
      const sRegex = new RegExp(search.trim(), 'i');
      query.$or = [
        { classroom: sRegex },
        { subject: sRegex },
        { subjectCode: sRegex },
        { faculty: sRegex },
        { batch: sRegex }
      ];
    }

    let entries = [];
    let usedDatabase = false;

    if (isDbConnected()) {
      try {
        const totalInDb = await TimetableEntry.estimatedDocumentCount();
        if (totalInDb > 0) {
          entries = await TimetableEntry.find(query).lean();
          usedDatabase = true;
        }
      } catch (dbErr) {
        console.warn('⚠️ DB offline. Using sample dataset for timetable.');
      }
    }

    if (!usedDatabase) {
      entries = [...sampleTimetableEntries, ...offlineCustomEntries];
      if (day) entries = entries.filter((e) => e.day.toLowerCase() === day.trim().toLowerCase());
      if (batch) entries = entries.filter((e) => e.batch.toLowerCase().includes(batch.trim().toLowerCase()));
      if (type) entries = entries.filter((e) => e.type.toLowerCase() === type.trim().toLowerCase());
      if (classroom) entries = entries.filter((e) => e.classroom.toLowerCase() === classroom.trim().toLowerCase());
      if (faculty) {
        const f = faculty.trim().toLowerCase().replace(/^(dr\.|prof\.|er\.|mr\.|mrs\.|ms\.)\s*/i, '');
        entries = entries.filter((e) => {
          if (!e.faculty) return false;
          const ef = e.faculty.toLowerCase().replace(/^(dr\.|prof\.|er\.|mr\.|mrs\.|ms\.)\s*/i, '');
          return ef.includes(f) || f.includes(ef);
        });
      }
      if (subject) {
        const s = subject.trim().toLowerCase();
        entries = entries.filter(
          (e) =>
            e.subject.toLowerCase().includes(s) ||
            e.subjectCode.toLowerCase().includes(s)
        );
      }
      if (search) {
        const s = search.trim().toLowerCase();
        entries = entries.filter(
          (e) =>
            e.classroom.toLowerCase().includes(s) ||
            e.subject.toLowerCase().includes(s) ||
            e.subjectCode.toLowerCase().includes(s) ||
            (e.faculty && e.faculty.toLowerCase().includes(s)) ||
            e.batch.toLowerCase().includes(s)
        );
      }
    }

    const enriched = await enrichAndSortEntries(entries);

    return res.status(200).json({
      success: true,
      count: enriched.length,
      data: enriched
    });
  } catch (error) {
    console.error('Timetable fetch error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch timetable data.'
    });
  }
};

// @desc    Get weekly schedule entries belonging strictly to the signed-in faculty member
// @route   GET /api/timetable/my
// @access  Private (Faculty + Faculty Portal Password)
exports.getMyEntries = async (req, res) => {
  try {
    const identity = resolveFacultyIdentity(req.user);
    let myEntries = [];

    if (isDbConnected()) {
      const ownershipFilter = identity.email
        ? {
            $or: [
              { facultyEmail: identity.email },
              { facultyEmail: { $in: ['', null] }, facultyId: identity.facultyId }
            ]
          }
        : { facultyId: identity.facultyId };

      myEntries = await TimetableEntry.find(ownershipFilter).lean();
    } else {
      myEntries = [...sampleTimetableEntries, ...offlineCustomEntries].filter((e) =>
        isEntryOwnedByFaculty(e, identity)
      );
    }

    const enriched = await enrichAndSortEntries(myEntries);

    return res.status(200).json({
      success: true,
      count: enriched.length,
      faculty: identity,
      data: enriched
    });
  } catch (error) {
    console.error('Get faculty timetable error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to load your faculty schedule.'
    });
  }
};

// @desc    Create one or more batchwise weekly class entries for the signed-in faculty
// @route   POST /api/timetable
// @access  Private (Faculty + Faculty Portal Password)
exports.createEntry = async (req, res) => {
  try {
    const identity = resolveFacultyIdentity(req.user);
    const {
      batch,
      day,
      days,
      subject,
      subjectCode,
      startTime,
      endTime,
      classroom,
      type
    } = req.body || {};

    const rawDays = Array.isArray(days) && days.length > 0 ? days : day ? [day] : [];
    const normalizedDays = [...new Set(rawDays.map(normalizeDayName).filter(Boolean))];

    if (
      !batch ||
      !subject ||
      !subjectCode ||
      !startTime ||
      !endTime ||
      !classroom ||
      normalizedDays.length === 0
    ) {
      return res.status(400).json({
        success: false,
        message:
          'Please provide batch, at least one day, subject, subject code, start time, end time, and classroom.'
      });
    }

    const timeCheck = validateScheduleTimeRange(startTime, endTime);
    if (timeCheck.error) {
      return res.status(400).json({
        success: false,
        message: timeCheck.error
      });
    }
    const { startMins, endMins } = timeCheck;

    const normalizedStart = minutesToHHMM(startMins);
    const normalizedEnd = minutesToHHMM(endMins);
    const cleanBatch = String(batch).trim().toUpperCase();
    const cleanRoom = String(classroom).trim().toUpperCase();
    const cleanSubject = String(subject).trim();
    const cleanCode = String(subjectCode).trim().toUpperCase();
    const cleanType = VALID_TYPES.includes(String(type || '').toUpperCase())
      ? String(type).toUpperCase()
      : 'LECTURE';

    // Validate all requested days for conflicts before inserting any
    for (const targetDay of normalizedDays) {
      const conflictMsg = await findScheduleConflict({
        day: targetDay,
        startMins,
        endMins,
        classroom: cleanRoom,
        facultyEmail: identity.email
      });
      if (conflictMsg) {
        return res.status(409).json({
          success: false,
          message: conflictMsg
        });
      }
    }

    const payloads = normalizedDays.map((targetDay) => ({
      batch: cleanBatch,
      day: targetDay,
      subject: cleanSubject,
      subjectCode: cleanCode,
      startTime: normalizedStart,
      endTime: normalizedEnd,
      classroom: cleanRoom,
      type: cleanType,
      faculty: identity.name,
      facultyId: identity.facultyId,
      facultyEmail: identity.email
    }));

    let createdEntries = [];
    if (isDbConnected()) {
      const docs = await TimetableEntry.insertMany(payloads);
      createdEntries = docs.map((d) => d.toObject());
    } else {
      createdEntries = payloads.map((p, idx) => ({
        _id: `offline_tt_${Date.now()}_${idx}`,
        ...p,
        createdAt: new Date().toISOString()
      }));
      offlineCustomEntries.push(...createdEntries);
    }

    const enriched = await enrichAndSortEntries(createdEntries);

    return res.status(201).json({
      success: true,
      message:
        enriched.length === 1
          ? `Class scheduled for Batch ${cleanBatch} on ${normalizedDays[0]}.`
          : `${enriched.length} weekly classes scheduled for Batch ${cleanBatch}.`,
      data: enriched
    });
  } catch (error) {
    console.error('Create timetable entry error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to save class schedule.'
    });
  }
};

// @desc    Update a faculty's own timetable entry
// @route   PUT /api/timetable/:id
// @access  Private (Faculty + Faculty Portal Password)
exports.updateEntry = async (req, res) => {
  try {
    const { id } = req.params;
    const identity = resolveFacultyIdentity(req.user);

    let existing = null;
    if (isDbConnected()) {
      if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(404).json({ success: false, message: 'Timetable entry not found.' });
      }
      existing = await TimetableEntry.findById(id);
    } else {
      existing = offlineCustomEntries.find((e) => String(e._id) === String(id)) || null;
    }

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'Class schedule entry not found.'
      });
    }

    if (!isEntryOwnedByFaculty(existing, identity)) {
      return res.status(403).json({
        success: false,
        message: `Ownership Restriction: Only ${existing.faculty || 'the assigned faculty'} (${existing.facultyEmail || existing.facultyId}) can edit this class.`
      });
    }

    const { batch, day, subject, subjectCode, startTime, endTime, classroom, type } = req.body || {};
    const targetDay = day ? normalizeDayName(day) : existing.day;
    if (!targetDay) {
      return res.status(400).json({ success: false, message: 'Invalid day of week.' });
    }

    const nextStartStr = startTime || existing.startTime;
    const nextEndStr = endTime || existing.endTime;
    const timeCheck = validateScheduleTimeRange(nextStartStr, nextEndStr);
    if (timeCheck.error) {
      return res.status(400).json({
        success: false,
        message: timeCheck.error
      });
    }
    const { startMins, endMins } = timeCheck;

    const cleanBatch = batch ? String(batch).trim().toUpperCase() : existing.batch;
    const cleanRoom = classroom ? String(classroom).trim().toUpperCase() : existing.classroom;
    const cleanSubject = subject ? String(subject).trim() : existing.subject;
    const cleanCode = subjectCode ? String(subjectCode).trim().toUpperCase() : existing.subjectCode;
    const cleanType = type
      ? VALID_TYPES.includes(String(type).toUpperCase())
        ? String(type).toUpperCase()
        : existing.type
      : existing.type;

    const normalizedStart = minutesToHHMM(startMins);
    const normalizedEnd = minutesToHHMM(endMins);

    const conflictMsg = await findScheduleConflict({
      day: targetDay,
      startMins,
      endMins,
      classroom: cleanRoom,
      facultyEmail: identity.email,
      excludeId: id
    });

    if (conflictMsg) {
      return res.status(409).json({
        success: false,
        message: conflictMsg
      });
    }

    let updatedDoc = null;
    if (isDbConnected()) {
      existing.batch = cleanBatch;
      existing.day = targetDay;
      existing.subject = cleanSubject;
      existing.subjectCode = cleanCode;
      existing.startTime = normalizedStart;
      existing.endTime = normalizedEnd;
      existing.classroom = cleanRoom;
      existing.type = cleanType;
      existing.faculty = identity.name;
      existing.facultyEmail = identity.email;
      existing.facultyId = identity.facultyId;
      await existing.save();
      updatedDoc = existing.toObject();
    } else {
      Object.assign(existing, {
        batch: cleanBatch,
        day: targetDay,
        subject: cleanSubject,
        subjectCode: cleanCode,
        startTime: normalizedStart,
        endTime: normalizedEnd,
        classroom: cleanRoom,
        type: cleanType,
        faculty: identity.name,
        facultyEmail: identity.email,
        facultyId: identity.facultyId
      });
      updatedDoc = existing;
    }

    const [enriched] = await enrichAndSortEntries([updatedDoc]);

    return res.status(200).json({
      success: true,
      message: 'Class schedule updated successfully.',
      data: enriched
    });
  } catch (error) {
    console.error('Update timetable entry error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to update class schedule.'
    });
  }
};

// @desc    Delete a faculty's own timetable entry
// @route   DELETE /api/timetable/:id
// @access  Private (Faculty + Faculty Portal Password)
exports.deleteEntry = async (req, res) => {
  try {
    const { id } = req.params;
    const identity = resolveFacultyIdentity(req.user);

    if (isDbConnected()) {
      if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(404).json({ success: false, message: 'Timetable entry not found.' });
      }
      const existing = await TimetableEntry.findById(id);
      if (!existing) {
        return res.status(404).json({ success: false, message: 'Timetable entry not found.' });
      }
      if (!isEntryOwnedByFaculty(existing, identity)) {
        return res.status(403).json({
          success: false,
          message: `Ownership Restriction: Only ${existing.faculty || 'the assigned faculty'} (${existing.facultyEmail || existing.facultyId}) can delete this class.`
        });
      }
      await existing.deleteOne();
    } else {
      const idx = offlineCustomEntries.findIndex((e) => String(e._id) === String(id));
      if (idx === -1) {
        return res.status(404).json({ success: false, message: 'Timetable entry not found.' });
      }
      if (!isEntryOwnedByFaculty(offlineCustomEntries[idx], identity)) {
        return res.status(403).json({
          success: false,
          message: 'Ownership Restriction: You can only delete your own scheduled classes.'
        });
      }
      offlineCustomEntries.splice(idx, 1);
    }

    return res.status(200).json({
      success: true,
      message: 'Class removed from your weekly schedule.'
    });
  } catch (error) {
    console.error('Delete timetable entry error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to delete class schedule.'
    });
  }
};
