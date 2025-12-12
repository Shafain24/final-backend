import express from 'express';
import {
  getLeaveRequests,
  getMyLeaveRequests,
  createLeaveRequest,
  updateLeaveStatus,
  cancelLeaveRequest,
  getMyLeaveBalance,
  getLeaveCalendar
} from '../controllers/leaveController.js';
import {
  createLeaveValidation,
  updateLeaveStatusValidation,
  leaveQueryValidation
} from '../validations/leaveValidation.js';
import { validate } from '../middleware/validation.js';
import { protect } from '../middleware/auth.js';
import { restrictTo } from '../middleware/role.js';

const router = express.Router();

// Apply authentication to all routes
router.use(protect);

// Employee routes
router.get('/my-requests', getMyLeaveRequests);
router.get('/my-balance', getMyLeaveBalance);
router.post('/', validate(createLeaveValidation), createLeaveRequest);
router.delete('/:id', cancelLeaveRequest);

// Manager/Admin routes
router.get('/', restrictTo('admin', 'manager'), validate(leaveQueryValidation), getLeaveRequests);
router.get('/calendar', restrictTo('admin', 'manager'), getLeaveCalendar);
router.patch('/:id/approve', restrictTo('admin', 'manager'), validate(updateLeaveStatusValidation), updateLeaveStatus);
router.patch('/:id/reject', restrictTo('admin', 'manager'), validate(updateLeaveStatusValidation), updateLeaveStatus);

export default router;