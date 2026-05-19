const router = require('express').Router();
const { authenticate, authorize } = require('../middleware/auth.middleware');
const appointment = require('../controllers/appointment.controller');

router.use(authenticate);

router.post('/', authorize('USER'), appointment.createAppointment);
router.get('/', appointment.getMyAppointments);
router.patch('/:id/status', authorize('HOSPITAL_ADMIN', 'MANAGER', 'SUPER_ADMIN'), appointment.updateAppointmentStatus);

module.exports = router;
