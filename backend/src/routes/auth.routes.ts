import { Router } from 'express';
import * as authController from '../controllers/auth.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { authRateLimiter, sessionRateLimiter } from '../middleware/rateLimit.js';
import { validateBody } from '../middleware/validate.js';
import {
  changePasswordSchema,
  loginSchema,
  requestOtpSchema,
  resetPasswordSchema,
  signupSchema,
  updateLocaleSchema,
  updateProfileSchema,
  verifyLoginOtpSchema,
} from '../vals/auth.js';

const router = Router();

router.post('/signup', authRateLimiter, validateBody(signupSchema), authController.signup);
router.post('/login', authRateLimiter, validateBody(loginSchema), authController.login);
router.post('/refresh', sessionRateLimiter, authController.refresh);
router.post('/logout', sessionRateLimiter, authController.logout);

router.post('/otp/request', authRateLimiter, validateBody(requestOtpSchema), authController.requestLoginCode);
router.post('/otp/verify', authRateLimiter, validateBody(verifyLoginOtpSchema), authController.verifyLoginCode);
router.post('/forgot-password', authRateLimiter, validateBody(requestOtpSchema), authController.forgotPassword);
router.post('/reset-password', authRateLimiter, validateBody(resetPasswordSchema), authController.resetPassword);

router.get('/me', requireAuth, authController.getMe);
router.put('/me', requireAuth, validateBody(updateProfileSchema), authController.updateMe);
router.patch('/me/locale', requireAuth, validateBody(updateLocaleSchema), authController.updateLocale);
router.put('/me/password', requireAuth, authRateLimiter, validateBody(changePasswordSchema), authController.changePassword);

export default router;
