const mongoose = require('mongoose');
const { getClassroomAvailability } = require('../services/availabilityService');
const TimetableEntry = require('../models/TimetableEntry');
const Classroom = require('../models/Classroom');
const { sampleClassrooms, sampleTimetableEntries } = require('../data/sampleTimetable');
const { getOfflineCustomEntries } = require('./timetableController');
const { extractBlockFromRoom } = require('../utils/blockUtils');
const { getActiveCancellations } = require('./announcementController');
const { doesCancellationMatchEntry } = require('../utils/cancellationUtils');

// @desc    Get real-time or future classroom availability
// @route   GET /api/classrooms/availability
// @access  Public / Protected
exports.getAvailability = async (req, res) => {
  try {
    const { day, time, block, search } = req.query;

    const report = await getClassroomAvailability({
      day,
      time,
      block,
      search
    });

    return res.status(200).json({
      success: true,
      data: report
    });
  } catch (error) {
    console.error('Availability fetch error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to calculate classroom availability.'
    });
  }
};

// @desc    Get single classroom details and full weekly schedule
// @route   GET /api/classrooms/:roomNumber
// @access  Public / Protected
exports.getClassroomDetails = async (req, res) => {
  try {
    const roomNumber = req.params.roomNumber.toUpperCase();
    const computedBlock = extractBlockFromRoom(roomNumber);

    let schedule = [];
    let roomDoc = null;
    let usedDatabase = false;

    if (mongoose.connection && mongoose.connection.readyState === 1) {
      try {
        const totalInDb = await TimetableEntry.estimatedDocumentCount();
        if (totalInDb > 0) {
          schedule = await TimetableEntry.find({ classroom: roomNumber }).lean();
          usedDatabase = true;
        }
        roomDoc = await Classroom.findOne({ roomNumber }).lean();
      } catch (dbErr) {
        console.warn('⚠️ DB offline. Using sample dataset for room details.');
      }
    }

    if (!usedDatabase) {
      schedule = [...sampleTimetableEntries, ...getOfflineCustomEntries()].filter(
        e => (e.classroom || '').toUpperCase() === roomNumber
      );
    }
    if (!roomDoc) {
      roomDoc = sampleClassrooms.find(r => r.roomNumber.toUpperCase() === roomNumber) || null;
    }

    // Check active cancellations for this classroom
    const activeCancellations = await getActiveCancellations();
    const taggedSchedule = schedule.map(entry => {
      const isCancelled = activeCancellations.some(c =>
        doesCancellationMatchEntry(c, entry, roomNumber)
      );

      return {
        ...entry,
        isCancelled,
        status: isCancelled ? 'CANCELLED' : 'SCHEDULED'
      };
    });

    // Organize weekly schedule by day, sorted by startTime
    const daysOrder = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const scheduleByDay = {};

    daysOrder.forEach(d => {
      scheduleByDay[d] = taggedSchedule
        .filter(e => e.day.toLowerCase() === d.toLowerCase())
        .sort((a, b) => (a.startTime || '').localeCompare(b.startTime || ''));
    });

    return res.status(200).json({
      success: true,
      data: {
        roomNumber,
        block: computedBlock,
        roomType: roomDoc?.roomType || 'LECTURE',
        capacity: roomDoc?.capacity || 60,
        totalWeeklyClasses: taggedSchedule.length,
        scheduleByDay,
        rawSchedule: taggedSchedule
      }
    });
  } catch (error) {
    console.error('Classroom details error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch classroom schedule details.'
    });
  }
};
