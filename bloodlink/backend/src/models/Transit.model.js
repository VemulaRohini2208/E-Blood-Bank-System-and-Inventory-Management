const mongoose = require('mongoose');

const transitSchema = new mongoose.Schema(
  {
    boxId: {
      type: String,
      required: true,
      unique: true,
    },
    donation: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'BloodDonation',
    },
    bloodGroup: String,
    units: Number,
    fromAddress: String,
    toAddress: String,
    fromPerson: String,
    toPerson: String,
    request: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'BloodRequest',
    },
    from: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point',
      },
      coordinates: [Number], // [lng, lat]
    },
    to: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point',
      },
      coordinates: [Number], // [lng, lat]
    },
    currentLocation: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point',
      },
      coordinates: [Number], // [lng, lat]
    },
    temperature: {
      type: Number,
      default: 4.0, // Celsius
    },
    humidity: {
      type: Number,
      default: 45, // Percentage
    },
    status: {
      type: String,
      enum: ['SHIPPED', 'IN_TRANSIT', 'DELIVERED', 'DELAYED', 'CRITICAL_TEMP'],
      default: 'SHIPPED',
    },
    review: {
      rating: { type: Number, min: 1, max: 5 },
      comment: { type: String },
      submittedAt: { type: Date }
    },
    history: [
      {
        location: {
          type: {
            type: String,
            enum: ['Point'],
            default: 'Point',
          },
          coordinates: [Number],
        },
        temperature: Number,
        timestamp: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

transitSchema.index({ currentLocation: '2dsphere' });

module.exports = mongoose.model('Transit', transitSchema);
