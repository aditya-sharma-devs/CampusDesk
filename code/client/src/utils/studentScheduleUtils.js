const DAY_NAMES = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday'
];

/**
 * Parses an "HH:mm" 24-hour time string into { hours, minutes } or null if invalid.
 */
export function parseTimeParts(timeStr) {
  if (!timeStr || typeof timeStr !== 'string') return null;
  const parts = timeStr.trim().split(':');
  if (parts.length !== 2) return null;
  const hours = parseInt(parts[0], 10);
  const minutes = parseInt(parts[1], 10);
  if (Number.isNaN(hours) || Number.isNaN(minutes)) return null;
  return { hours, minutes };
}

/**
 * Builds a Date object for a given base date + dayOffset at the given "HH:mm" time.
 */
function buildOccurrenceDate(baseDate, dayOffset, timeStr) {
  const parsed = parseTimeParts(timeStr);
  if (!parsed) return null;
  const d = new Date(baseDate);
  d.setDate(d.getDate() + dayOffset);
  d.setHours(parsed.hours, parsed.minutes, 0, 0);
  return d;
}

/**
 * Finds the student's current ongoing class (if any) and the earliest upcoming
 * non-cancelled class for their batch over the next 7 days.
 */
export function getStudentClassStatus(entries, batch, now = new Date()) {
  if (!Array.isArray(entries) || entries.length === 0) {
    return {
      nextClass: null,
      nextClassStart: null,
      diffSeconds: 0,
      dayOffset: 0,
      ongoingClass: null,
      ongoingEndsInSeconds: 0,
      hasBatchClasses: false
    };
  }

  const normalizedBatch = (batch || '3P14').trim().toUpperCase();
  const batchEntries = entries.filter(
    (e) => (e.batch || '').trim().toUpperCase() === normalizedBatch && !e.isCancelled
  );

  if (batchEntries.length === 0) {
    return {
      nextClass: null,
      nextClassStart: null,
      diffSeconds: 0,
      dayOffset: 0,
      ongoingClass: null,
      ongoingEndsInSeconds: 0,
      hasBatchClasses: false
    };
  }

  let ongoingClass = null;
  let ongoingEndsInSeconds = 0;
  let earliestCandidate = null;

  for (let offset = 0; offset <= 7; offset++) {
    const targetDayIdx = (now.getDay() + offset) % 7;
    const targetDayName = DAY_NAMES[targetDayIdx].toLowerCase();

    const dayClasses = batchEntries.filter(
      (e) => (e.day || '').trim().toLowerCase() === targetDayName
    );

    for (const entry of dayClasses) {
      const startDt = buildOccurrenceDate(now, offset, entry.startTime);
      const endDt = buildOccurrenceDate(now, offset, entry.endTime);
      if (!startDt || !endDt) continue;

      if (offset === 0 && now >= startDt && now < endDt && !ongoingClass) {
        ongoingClass = entry;
        ongoingEndsInSeconds = Math.max(0, Math.floor((endDt.getTime() - now.getTime()) / 1000));
      }

      if (startDt > now) {
        if (!earliestCandidate || startDt < earliestCandidate.startDt) {
          earliestCandidate = { entry, startDt, dayOffset: offset };
        }
      }
    }

    // Once we find the earliest upcoming class on the nearest day, no need to check later days
    if (earliestCandidate) break;
  }

  if (!earliestCandidate) {
    return {
      nextClass: null,
      nextClassStart: null,
      diffSeconds: 0,
      dayOffset: 0,
      ongoingClass,
      ongoingEndsInSeconds,
      hasBatchClasses: true
    };
  }

  const diffSeconds = Math.max(
    0,
    Math.floor((earliestCandidate.startDt.getTime() - now.getTime()) / 1000)
  );

  return {
    nextClass: earliestCandidate.entry,
    nextClassStart: earliestCandidate.startDt,
    diffSeconds,
    dayOffset: earliestCandidate.dayOffset,
    ongoingClass,
    ongoingEndsInSeconds,
    hasBatchClasses: true
  };
}

/**
 * Formats a countdown duration in seconds into a clear human-readable string.
 */
export function formatCountdown(diffSeconds) {
  if (diffSeconds <= 0) return 'now';
  if (diffSeconds < 60) return `${diffSeconds} sec${diffSeconds === 1 ? '' : 's'}`;

  const totalMinutes = Math.floor(diffSeconds / 60);
  const seconds = diffSeconds % 60;

  if (totalMinutes < 60) {
    return `${totalMinutes} min${totalMinutes === 1 ? '' : 's'} ${String(seconds).padStart(2, '0')}s`;
  }

  const totalHours = Math.floor(totalMinutes / 60);
  const remMinutes = totalMinutes % 60;

  if (totalHours < 24) {
    return remMinutes > 0
      ? `${totalHours} hr${totalHours === 1 ? '' : 's'} ${remMinutes} min${remMinutes === 1 ? '' : 's'}`
      : `${totalHours} hr${totalHours === 1 ? '' : 's'}`;
  }

  const days = Math.floor(totalHours / 24);
  const remHours = totalHours % 24;
  return remHours > 0
    ? `${days} day${days === 1 ? '' : 's'} ${remHours} hr${remHours === 1 ? '' : 's'}`
    : `${days} day${days === 1 ? '' : 's'}`;
}
