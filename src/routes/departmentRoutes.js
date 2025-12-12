import express from 'express';
import {
  getDepartments,
  getDepartmentById,
  createDepartment,
  updateDepartment,
  deleteDepartment,
  getDepartmentEmployees
} from '../controllers/departmentController.js';
import {
  createDepartmentValidation,
  updateDepartmentValidation
} from '../validations/departmentValidation.js';
import { validate } from '../middleware/validation.js';
import { protect } from '../middleware/auth.js';
import { restrictTo } from '../middleware/role.js';

const router = express.Router();

// Apply authentication to all routes
router.use(protect);

// Get all departments
router.get('/', getDepartments);

// Get department employees
router.get('/:id/employees', getDepartmentEmployees);

// Get single department
router.get('/:id', getDepartmentById);

// Create department (Admin only)
router.post(
  '/',
  restrictTo('admin'),
  validate(createDepartmentValidation),
  createDepartment
);

// Update department (Admin only)
router.put(
  '/:id',
  restrictTo('admin'),
  validate(updateDepartmentValidation),
  updateDepartment
);

// Delete department (Admin only)
router.delete('/:id', restrictTo('admin'), deleteDepartment);

export default router;