import express from 'express';
import {
  checkIn,
  checkOut,
  getMyAttendance,
  getAllAttendance,
  updateAttendance,
  getAttendanceReport
} from '../controllers/attendanceController.js';
import {
  checkInValidation,
  checkOutValidation,
  attendanceQueryValidation,
  updateAttendanceValidation
} from '../validations/attendanceValidation.js';
import { validate } from '../middleware/validation.js';
import { protect } from '../middleware/auth.js';
import { restrictTo } from '../middleware/role.js';

const router = express.Router();

// Apply authentication to all routes
router.use(protect);

// Employee routes
router.post('/check-in', validate(checkInValidation), checkIn);
router.post('/check-out', validate(checkOutValidation), checkOut);
router.get('/my-records', getMyAttendance);

// Manager/Admin routes
router.get('/', restrictTo('admin', 'manager'), validate(attendanceQueryValidation), getAllAttendance);
router.get('/reports', restrictTo('admin', 'manager'), getAttendanceReport);
router.put('/:id', restrictTo('admin', 'manager'), validate(updateAttendanceValidation), updateAttendance);

export default router;