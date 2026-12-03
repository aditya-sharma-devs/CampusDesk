const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/authMiddleware');
const {
  getAllEntries,
  verifyFacultyAccess,
  requireFacultyAccess,
  getMyEntries,
  createEntry,
  updateEntry,
  deleteEntry
} = require('../controllers/timetableController');

router.get('/', getAllEntries);

router.post(
  '/verify-access',
  protect,
  authorize('FACULTY_ORGANISATION', 'TEACHER', 'ADMIN'),
  verifyFacultyAccess
);

router.get(
  '/my',
  protect,
  authorize('FACULTY_ORGANISATION', 'TEACHER', 'ADMIN'),
  requireFacultyAccess,
  getMyEntries
);

router.post(
  '/',
  protect,
  authorize('FACULTY_ORGANISATION', 'TEACHER', 'ADMIN'),
  requireFacultyAccess,
  createEntry
);

router.put(
  '/:id',
  protect,
  authorize('FACULTY_ORGANISATION', 'TEACHER', 'ADMIN'),
  requireFacultyAccess,
  updateEntry
);

router.delete(
  '/:id',
  protect,
  authorize('FACULTY_ORGANISATION', 'TEACHER', 'ADMIN'),
  requireFacultyAccess,
  deleteEntry
);

module.exports = router;
