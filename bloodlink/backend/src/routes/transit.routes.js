const express = require('express');
const router = express.Router();
const transitController = require('../controllers/transit.controller');
const { authenticate, authorize } = require('../middleware/auth.middleware');

router.use(authenticate);

router.get('/', transitController.getAllTransits);
router.get('/:id', transitController.getTransitById);

// Only admins and hospitals can create/update transit info
router.post('/', authorize('SUPER_ADMIN', 'HOSPITAL_ADMIN'), transitController.createTransit);
router.post('/update', authorize('SUPER_ADMIN', 'HOSPITAL_ADMIN'), transitController.updateLocation);
router.patch('/:id/status', authorize('SUPER_ADMIN', 'HOSPITAL_ADMIN'), transitController.updateTransitStatus);
router.post('/:id/review', transitController.submitReview);

module.exports = router;
