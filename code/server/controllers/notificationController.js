const mongoose = require('mongoose');
const Notification = require('../models/Notification');

// In-memory store when MongoDB is unavailable or empty
let memoryNotifications = [];

const isDbConnected = () =>
  Boolean(mongoose.connection && mongoose.connection.readyState === 1);

/**
 * Shared helper to create and persist a targeted notification.
 */
async function createNotification(payload) {
  const docData = {
    recipientEmail: (payload.recipientEmail || '').trim().toLowerCase(),
    recipientRole: payload.recipientRole,
    targetBatch: (payload.targetBatch || '').trim().toUpperCase(),
    type: payload.type || 'ANNOUNCEMENT',
    title: String(payload.title || '').trim(),
    message: String(payload.message || '').trim(),
    meta: payload.meta || {},
    readBy: [],
    expiresAt: payload.expiresAt || null
  };

  let created = null;
  if (isDbConnected()) {
    try {
      const doc = await Notification.create(docData);
      created = doc.toObject ? doc.toObject() : doc;
    } catch (err) {
      console.warn('⚠️ Failed to store notification in MongoDB, using memory fallback:', err.message);
    }
  }

  if (!created) {
    created = {
      _id: `notif_${Date.now()}_${Math.floor(Math.random() * 10000)}`,
      ...docData,
      createdAt: new Date().toISOString()
    };
    memoryNotifications.unshift(created);
  } else if (!memoryNotifications.some((n) => String(n._id) === String(created._id))) {
    memoryNotifications.unshift(created);
  }

  return created;
}

const buildRoleScopedQuery = (user) => {
  const email = (user.email || '').trim().toLowerCase();
  const role = user.role;

  // Strictly deliver class cancellation & batch notifications to STUDENTS ONLY
  if (role === 'STUDENT') {
    const batch = (user.batch || '3P14').trim().toUpperCase();
    return {
      recipientRole: 'STUDENT',
      dismissedBy: { $ne: email },
      $or: [
        { recipientEmail: email },
        { targetBatch: batch },
        { targetBatch: 'ALL' }
      ]
    };
  }

  // Faculty / Org / Admin strictly receive only notifications explicitly addressed to their email
  return {
    recipientEmail: email,
    dismissedBy: { $ne: email }
  };
};

const matchesUserScope = (item, user) => {
  const now = new Date();
  if (item.expiresAt && new Date(item.expiresAt) < now) return false;

  const email = (user.email || '').trim().toLowerCase();
  if (email && Array.isArray(item.dismissedBy) && item.dismissedBy.includes(email)) {
    return false;
  }

  if (user.role === 'STUDENT') {
    if (item.recipientRole !== 'STUDENT') return false;
    const batch = (user.batch || '3P14').trim().toUpperCase();
    return (
      (item.recipientEmail && item.recipientEmail.toLowerCase() === email) ||
      item.targetBatch === batch ||
      item.targetBatch === 'ALL'
    );
  }

  return Boolean(item.recipientEmail && item.recipientEmail.toLowerCase() === email);
};

// @desc    Get notifications scoped strictly to current user's role/batch/email
// @route   GET /api/notifications
// @access  Private
exports.getMyNotifications = async (req, res) => {
  try {
    const userEmail = (req.user.email || '').trim().toLowerCase();
    let items = [];

    if (isDbConnected()) {
      try {
        items = await Notification.find(buildRoleScopedQuery(req.user))
          .sort({ createdAt: -1 })
          .limit(50)
          .lean();
      } catch (err) {
        console.warn('⚠️ Notification DB fetch failed, using memory fallback:', err.message);
      }
    }

    // Merge memory notifications that may not exist in DB
    const seenIds = new Set(items.map((i) => String(i._id)));
    memoryNotifications.forEach((m) => {
      if (!seenIds.has(String(m._id)) && matchesUserScope(m, req.user)) {
        items.push(m);
      }
    });

    const filtered = items
      .filter((item) => matchesUserScope(item, req.user))
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, 40)
      .map((item) => {
        const readBy = Array.isArray(item.readBy) ? item.readBy : [];
        return {
          ...item,
          isRead: readBy.includes(userEmail)
        };
      });

    const unreadCount = filtered.filter((n) => !n.isRead).length;

    return res.status(200).json({
      success: true,
      unreadCount,
      data: filtered
    });
  } catch (error) {
    console.error('Get notifications error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve notifications.'
    });
  }
};

// @desc    Mark a single notification as read for current user
// @route   PUT /api/notifications/:id/read
// @access  Private
exports.markNotificationRead = async (req, res) => {
  try {
    const { id } = req.params;
    const userEmail = (req.user.email || '').trim().toLowerCase();

    if (isDbConnected() && mongoose.Types.ObjectId.isValid(id)) {
      await Notification.findByIdAndUpdate(id, {
        $addToSet: { readBy: userEmail }
      });
    }

    const memItem = memoryNotifications.find((n) => String(n._id) === String(id));
    if (memItem) {
      if (!Array.isArray(memItem.readBy)) memItem.readBy = [];
      if (!memItem.readBy.includes(userEmail)) memItem.readBy.push(userEmail);
    }

    return res.status(200).json({
      success: true,
      message: 'Notification marked as read.'
    });
  } catch (error) {
    console.error('Mark notification read error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to update notification.'
    });
  }
};

// @desc    Mark all notifications for the current user as read
// @route   PUT /api/notifications/read-all
// @access  Private
exports.markAllNotificationsRead = async (req, res) => {
  try {
    const userEmail = (req.user.email || '').trim().toLowerCase();

    if (isDbConnected()) {
      await Notification.updateMany(buildRoleScopedQuery(req.user), {
        $addToSet: { readBy: userEmail }
      });
    }

    memoryNotifications.forEach((item) => {
      if (matchesUserScope(item, req.user)) {
        if (!Array.isArray(item.readBy)) item.readBy = [];
        if (!item.readBy.includes(userEmail)) item.readBy.push(userEmail);
      }
    });

    return res.status(200).json({
      success: true,
      message: 'All notifications marked as read.'
    });
  } catch (error) {
    console.error('Mark all notifications read error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to mark notifications as read.'
    });
  }
};

// @desc    Clear (dismiss) all notifications for the current user only
// @route   PUT /api/notifications/clear-all  (also DELETE /api/notifications/clear-all)
// @access  Private
exports.clearAllNotifications = async (req, res) => {
  try {
    const userEmail = (req.user.email || '').trim().toLowerCase();

    if (isDbConnected()) {
      await Notification.updateMany(buildRoleScopedQuery(req.user), {
        $addToSet: { dismissedBy: userEmail, readBy: userEmail }
      });
    }

    memoryNotifications.forEach((item) => {
      if (matchesUserScope(item, req.user)) {
        if (!Array.isArray(item.dismissedBy)) item.dismissedBy = [];
        if (!Array.isArray(item.readBy)) item.readBy = [];
        if (!item.dismissedBy.includes(userEmail)) item.dismissedBy.push(userEmail);
        if (!item.readBy.includes(userEmail)) item.readBy.push(userEmail);
      }
    });

    return res.status(200).json({
      success: true,
      message: 'All notifications cleared.'
    });
  } catch (error) {
    console.error('Clear all notifications error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to clear notifications.'
    });
  }
};

// @desc    Dismiss a single notification for the current user only
// @route   DELETE /api/notifications/:id
// @access  Private
exports.dismissNotification = async (req, res) => {
  try {
    const { id } = req.params;
    const userEmail = (req.user.email || '').trim().toLowerCase();

    if (isDbConnected() && mongoose.Types.ObjectId.isValid(id)) {
      await Notification.findByIdAndUpdate(id, {
        $addToSet: { dismissedBy: userEmail, readBy: userEmail }
      });
    }

    const memItem = memoryNotifications.find((n) => String(n._id) === String(id));
    if (memItem) {
      if (!Array.isArray(memItem.dismissedBy)) memItem.dismissedBy = [];
      if (!Array.isArray(memItem.readBy)) memItem.readBy = [];
      if (!memItem.dismissedBy.includes(userEmail)) memItem.dismissedBy.push(userEmail);
      if (!memItem.readBy.includes(userEmail)) memItem.readBy.push(userEmail);
    }

    return res.status(200).json({
      success: true,
      message: 'Notification dismissed.'
    });
  } catch (error) {
    console.error('Dismiss notification error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to dismiss notification.'
    });
  }
};

exports.createNotification = createNotification;
