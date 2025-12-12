import express from 'express';
import {
  getEmployees,
  getEmployeeById,
  createEmployee,
  updateEmployee,
  deleteEmployee,
  exportEmployees
} from '../controllers/employeeController.js';
import {
  createEmployeeValidation,
  updateEmployeeValidation,
  employeeQueryValidation
} from '../validations/employeeValidation.js';
import { validate } from '../middleware/validation.js';
import { protect } from '../middleware/auth.js';
import { restrictTo } from '../middleware/role.js';
import { uploadEmployeePhoto } from '../middleware/upload.js';

const router = express.Router();

// Apply authentication to all routes
router.use(protect);

// Get all employees (with filters)
router.get('/', validate(employeeQueryValidation), getEmployees);

// Get single employee
router.get('/:id', getEmployeeById);

// Export employees to CSV
router.get('/export/csv', restrictTo('admin', 'manager'), exportEmployees);

// Create employee (Admin/Manager only)
router.post(
  '/',
  restrictTo('admin', 'manager'),
  uploadEmployeePhoto,
  validate(createEmployeeValidation),
  createEmployee
);

// Update employee (Admin/Manager only)
router.put(
  '/:id',
  restrictTo('admin', 'manager'),
  uploadEmployeePhoto,
  validate(updateEmployeeValidation),
  updateEmployee
);

// Delete employee (Admin only)
router.delete('/:id', restrictTo('admin'), deleteEmployee);

export default router;