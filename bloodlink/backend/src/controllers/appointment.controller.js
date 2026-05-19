const Appointment = require('../models/Appointment.model');
const User = require('../models/User.model');

// @desc   Schedule a new appointment
// @route  POST /api/appointments
exports.createAppointment = async (req, res, next) => {
  try {
    const { hospitalId, scheduledDate, timeslot, donationType, notes } = req.body;

    const appointment = await Appointment.create({
      donor: req.user._id,
      hospital: hospitalId,
      scheduledDate,
      timeslot,
      donationType,
      notes,
    });

    res.status(201).json({ success: true, data: appointment });
  } catch (err) {
    next(err);
  }
};

// @desc   Get appointments for current user (donor or hospital)
// @route  GET /api/appointments
exports.getMyAppointments = async (req, res, next) => {
  try {
    const filter = req.user.role === 'USER' 
      ? { donor: req.user._id } 
      : { hospital: req.user._id };

    const appointments = await Appointment.find(filter)
      .populate('donor', 'name email phone')
      .populate('hospital', 'name hospitalName address')
      .sort({ scheduledDate: 1 });

    res.json({ success: true, data: appointments });
  } catch (err) {
    next(err);
  }
};

// @desc   Update appointment status
// @route  PATCH /api/appointments/:id/status
exports.updateAppointmentStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    const appointment = await Appointment.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    );

    if (!appointment) {
      return res.status(404).json({ success: false, message: 'Appointment not found' });
    }

    res.json({ success: true, data: appointment });
  } catch (err) {
    next(err);
  }
};
