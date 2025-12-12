import express from 'express';
import {
  register,
  login,
  getMe,
  changePassword,
  logout
} from '../controllers/authController.js';
import {
  registerValidation,
  loginValidation,
  changePasswordValidation
} from '../validations/authValidation.js';
import { validate } from '../middleware/validation.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

// Public routes
router.post('/register', validate(registerValidation), register);
router.post('/login', validate(loginValidation), login);

// Protected routes
router.get('/me', protect, getMe);
router.put('/change-password', protect, validate(changePasswordValidation), changePassword);
router.post('/logout', protect, logout);

export default router;