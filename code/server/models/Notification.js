const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema(
  {
    recipientEmail: {
      type: String,
      trim: true,
      lowercase: true,
      default: ''
    },
    recipientRole: {
      type: String,
      enum: ['STUDENT', 'FACULTY_ORGANISATION', 'ADMIN'],
      required: true
    },
    targetBatch: {
      type: String,
      trim: true,
      uppercase: true,
      default: ''
    },
    type: {
      type: String,
      enum: [
        'CLASS_CANCELLED',
        'RESCHEDULED',
        'ANNOUNCEMENT',
        'URGENT',
        'BOOKING_APPROVED',
        'BOOKING_REJECTED'
      ],
      default: 'ANNOUNCEMENT'
    },
    title: {
      type: String,
      required: true,
      trim: true
    },
    message: {
      type: String,
      required: true,
      trim: true
    },
    meta: {
      classroom: { type: String, default: '' },
      block: { type: String, default: '' },
      day: { type: String, default: '' },
      startTime: { type: String, default: '' },
      endTime: { type: String, default: '' },
      slot: { type: String, default: '' },
      subject: { type: String, default: '' },
      bookingId: { type: String, default: '' },
      facultyName: { type: String, default: '' },
      adminRemarks: { type: String, default: '' }
    },
    readBy: {
      type: [String],
      default: []
    },
    dismissedBy: {
      type: [String],
      default: []
    },
    expiresAt: {
      type: Date,
      default: null
    }
  },
  { timestamps: true }
);

notificationSchema.index({ recipientEmail: 1, createdAt: -1 });
notificationSchema.index({ recipientRole: 1, targetBatch: 1, createdAt: -1 });

module.exports = mongoose.model('Notification', notificationSchema);
