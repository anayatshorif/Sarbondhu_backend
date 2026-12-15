import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import * as authController from '../controllers/auth.controller.js';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { registerFarmerRules, registerDealerRules, loginRules } from '../validators/auth.validator.js';

const router = Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many authentication attempts, please try again later',
    errors: []
  }
});

router.post('/register', authLimiter, registerFarmerRules, validate, authController.registerFarmer);
router.post('/dealer/register', authLimiter, registerDealerRules, validate, authController.registerDealer);
router.post('/login', authLimiter, loginRules, validate, authController.login);
router.get('/me', authenticate, authController.me);

export default router;
