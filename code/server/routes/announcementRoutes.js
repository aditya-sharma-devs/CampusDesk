const express = require('express');
const router = express.Router();
const { 
  createAnnouncement, 
  getAnnouncements, 
  clearAllAnnouncements,
  dismissAnnouncement,
  deleteAnnouncement 
} = require('../controllers/announcementController');
const { protect } = require('../middleware/authMiddleware');

router.post('/', protect, createAnnouncement);
router.get('/', protect, getAnnouncements);
router.put('/clear-all', protect, clearAllAnnouncements);
router.delete('/clear-all', protect, clearAllAnnouncements);
router.put('/:id/dismiss', protect, dismissAnnouncement);
router.delete('/:id', protect, deleteAnnouncement);

module.exports = router;
