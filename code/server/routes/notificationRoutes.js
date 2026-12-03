const express = require('express');
const router = express.Router();
const {
  getMyNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  clearAllNotifications,
  dismissNotification
} = require('../controllers/notificationController');
const { protect } = require('../middleware/authMiddleware');

router.use(protect);

router.get('/', getMyNotifications);
router.put('/read-all', markAllNotificationsRead);
router.put('/clear-all', clearAllNotifications);
router.delete('/clear-all', clearAllNotifications);
router.put('/:id/read', markNotificationRead);
router.delete('/:id', dismissNotification);

module.exports = router;
