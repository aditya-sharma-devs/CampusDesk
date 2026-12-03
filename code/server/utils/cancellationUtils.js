const { timeToMinutes } = require('./timeUtils');

/**
 * Single source of truth for matching an active weekly cancellation
 * against a timetable entry across availability, booking conflicts, and schedules.
 */
function doesCancellationMatchEntry(cancellation, entry, roomNumberOverride = '') {
  if (!cancellation || !entry || !cancellation.classroom) return false;

  const targetRoom = (roomNumberOverride || entry.classroom || '').toUpperCase();
  const sameRoom = cancellation.classroom.toUpperCase() === targetRoom;
  const sameDay =
    !cancellation.day ||
    cancellation.day.toLowerCase() === (entry.day || '').toLowerCase();

  if (!sameRoom || !sameDay) return false;

  // Enforce batch match when cancellation targets a specific batch and entry specifies one
  if (
    cancellation.targetBatch &&
    cancellation.targetBatch.toUpperCase() !== 'ALL' &&
    entry.batch &&
    entry.batch.toUpperCase() !== 'ALL'
  ) {
    if (cancellation.targetBatch.toUpperCase() !== entry.batch.toUpperCase()) {
      return false;
    }
  }

  // Exact or overlapping slot time match
  if (cancellation.startTime && cancellation.endTime) {
    const startMins = timeToMinutes(entry.startTime);
    const endMins = timeToMinutes(entry.endTime);
    const cStart = timeToMinutes(cancellation.startTime);
    const cEnd = timeToMinutes(cancellation.endTime);

    if (startMins >= 0 && endMins >= 0 && cStart >= 0 && cEnd >= 0) {
      return (
        (cStart <= startMins && cEnd >= endMins) ||
        (cancellation.startTime === entry.startTime && cancellation.endTime === entry.endTime) ||
        Math.abs(cStart - startMins) <= 15
      );
    }

    return (
      (cancellation.startTime === entry.startTime && cancellation.endTime === entry.endTime) ||
      cancellation.startTime === entry.startTime
    );
  }

  if (cancellation.slot) {
    const slotClean = cancellation.slot.replace(/\s+(AM|PM)/gi, '');
    if (slotClean.includes(entry.startTime)) return true;
  }

  return true;
}

module.exports = {
  doesCancellationMatchEntry
};
