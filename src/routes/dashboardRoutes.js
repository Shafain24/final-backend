import express from 'express';
import {
  getDashboardStats,
  getAttendanceSummary,
  getDepartmentStats
} from '../controllers/dashboardController.js';
import { protect } from '../middleware/auth.js';
import { restrictTo } from '../middleware/role.js';

const router = express.Router();

// Apply authentication to all routes
router.use(protect);

// Dashboard routes (accessible to all authenticated users)
router.get('/stats', getDashboardStats);
router.get('/attendance-summary', restrictTo('admin', 'manager'), getAttendanceSummary);
router.get('/department-stats', restrictTo('admin', 'manager'), getDepartmentStats);

export default router;