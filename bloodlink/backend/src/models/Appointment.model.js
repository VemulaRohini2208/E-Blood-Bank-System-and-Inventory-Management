const mongoose = require('mongoose');

const appointmentSchema = new mongoose.Schema(
  {
    donor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    hospital: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    scheduledDate: {
      type: Date,
      required: true,
    },
    timeslot: {
      type: String, // e.g. "10:00 AM - 11:00 AM"
      required: true,
    },
    status: {
      type: String,
      enum: ['PENDING', 'SCHEDULED', 'COMPLETED', 'CANCELLED', 'NO_SHOW'],
      default: 'PENDING',
    },
    donationType: {
      type: String,
      enum: ['Whole Blood', 'Plasma', 'Platelets', 'RBC'],
      default: 'Whole Blood',
    },
    notes: {
      type: String,
      trim: true,
    },
  },
  { timestamps: true }
);

// Index for fast lookup
appointmentSchema.index({ hospital: 1, scheduledDate: 1 });
appointmentSchema.index({ donor: 1, scheduledDate: 1 });

module.exports = mongoose.model('Appointment', appointmentSchema);
