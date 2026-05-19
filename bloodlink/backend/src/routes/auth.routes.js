const router = require('express').Router();
const { register, login, refreshToken, logout, getMe, getDonorById } = require('../controllers/auth.controller');
const { authenticate, authorize } = require('../middleware/auth.middleware');
const { validate, registerSchema, loginSchema } = require('../validations/auth.validation');
const rateLimit = require('express-rate-limit');

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 min
  max: 10,
  message: { success: false, message: 'Too many auth attempts, please try again later' },
});

router.post('/register', authLimiter, validate(registerSchema), register);
router.post('/login', authLimiter, validate(loginSchema), login);
router.post('/refresh', refreshToken);
router.post('/logout', authenticate, logout);
router.get('/me', authenticate, getMe);
router.get('/donors/:id', authenticate, authorize('SUPER_ADMIN', 'HOSPITAL_ADMIN', 'MANAGER'), getDonorById);

module.exports = router;
