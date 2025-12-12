import { body, param, query } from 'express-validator';
import Department from '../models/Department.js';

export const createEmployeeValidation = [
  body('name')
    .trim()
    .notEmpty().withMessage('Name is required')
    .isLength({ min: 2, max: 100 }).withMessage('Name must be between 2 and 100 characters'),

  body('email')
    .trim()
    .notEmpty().withMessage('Email is required')
    .isEmail().withMessage('Please enter a valid email'),

  body('password')
    .notEmpty().withMessage('Password is required')
    .isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),

  body('employeeCode')
    .trim()
    .notEmpty().withMessage('Employee code is required')
    .isLength({ min: 3, max: 50 }).withMessage('Employee code must be between 3 and 50 characters'),

  body('departmentId')
    .optional()
    .isInt().withMessage('Department ID must be a number')
    .custom(async (value) => {
      if (value) {
        const department = await Department.findById(value); // ✅ use findById
        if (!department) {
          throw new Error('Department not found');
        }
      }
      return true;
    }),

  body('position')
    .optional()
    .trim()
    .isLength({ max: 100 }).withMessage('Position must not exceed 100 characters'),

  body('salary')
    .optional()
    .isFloat({ min: 0 }).withMessage('Salary must be a positive number'),

  body('joinDate')
    .notEmpty().withMessage('Join date is required')
    .isISO8601().withMessage('Join date must be a valid date'),

  body('phone')
    .optional()
    .trim()
    .matches(/^[\+]?[0-9\s\-\(\)]{10,20}$/).withMessage('Please enter a valid phone number'),

  body('address')
    .optional()
    .trim()
    .isLength({ max: 500 }).withMessage('Address must not exceed 500 characters')
];

export const updateEmployeeValidation = [
  param('id')
    .isInt().withMessage('Employee ID must be a number'),

  body('name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 }).withMessage('Name must be between 2 and 100 characters'),

  body('departmentId')
    .optional()
    .isInt().withMessage('Department ID must be a number')
    .custom(async (value) => {
      if (value) {
        const department = await Department.findById(value); // ✅ use findById
        if (!department) {
          throw new Error('Department not found');
        }
      }
      return true;
    }),

  body('position')
    .optional()
    .trim()
    .isLength({ max: 100 }).withMessage('Position must not exceed 100 characters'),

  body('salary')
    .optional()
    .isFloat({ min: 0 }).withMessage('Salary must be a positive number'),

  body('status')
    .optional()
    .isIn(['active', 'on_leave', 'terminated']).withMessage('Invalid status'),

  body('phone')
    .optional()
    .trim()
    .matches(/^[\+]?[0-9\s\-\(\)]{10,20}$/).withMessage('Please enter a valid phone number'),

  body('address')
    .optional()
    .trim()
    .isLength({ max: 500 }).withMessage('Address must not exceed 500 characters')
];

export const employeeQueryValidation = [
  query('page')
    .optional()
    .isInt({ min: 1 }).withMessage('Page must be a positive integer'),

  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),

  query('search')
    .optional()
    .trim()
    .isLength({ max: 100 }).withMessage('Search query is too long'),

  query('department')
    .optional()
    .isInt().withMessage('Department must be a number'),

  query('status')
    .optional()
    .isIn(['active', 'on_leave', 'terminated']).withMessage('Invalid status'),

  query('sortBy')
    .optional()
    .isIn(['name', 'joinDate', 'salary', 'created_at']).withMessage('Invalid sort field'),

  query('sortOrder')
    .optional()
    .isIn(['asc', 'desc']).withMessage('Sort order must be asc or desc')
];
