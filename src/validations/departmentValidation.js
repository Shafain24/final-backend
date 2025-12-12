import { body, param } from 'express-validator';
import User from '../models/User.js';
import Department from '../models/Department.js';

export const createDepartmentValidation = [
  body('name')
    .trim()
    .notEmpty().withMessage('Department name is required')
    .isLength({ min: 2, max: 100 }).withMessage('Department name must be between 2 and 100 characters'),

  body('description')
    .optional()
    .trim()
    .isLength({ max: 1000 }).withMessage('Description must not exceed 1000 characters'),

  body('parent_id')
    .optional()
    .isInt().withMessage('Parent ID must be a number')
    .custom(async (value) => {
      if (value) {
        const parent = await Department.findById(value);
        if (!parent) {
          throw new Error('Parent department not found');
        }
      }
      return true;
    }),

  body('manager_id')
    .optional()
    .isInt().withMessage('Manager ID must be a number')
    .custom(async (value) => {
      if (value) {
        const manager = await User.findById(value);
        if (!manager) {
          throw new Error('Manager not found');
        }
      }
      return true;
    })
];

export const updateDepartmentValidation = [
  param('id')
    .isInt().withMessage('Department ID must be a number'),

  body('name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 }).withMessage('Department name must be between 2 and 100 characters'),

  body('description')
    .optional()
    .trim()
    .isLength({ max: 1000 }).withMessage('Description must not exceed 1000 characters'),

  body('parent_id')
    .optional()
    .isInt().withMessage('Parent ID must be a number')
    .custom(async (value, { req }) => {
      if (value) {
        // Check if parent exists
        const parent = await Department.findById(value);
        if (!parent) {
          throw new Error('Parent department not found');
        }

        // Check for circular reference
        if (parseInt(value) === parseInt(req.params.id)) {
          throw new Error('Department cannot be its own parent');
        }

        // Check hierarchy depth (max 5 levels)
        let depth = 1;
        let currentParentId = value;
        while (currentParentId) {
          const currentDept = await Department.findById(currentParentId);
          if (!currentDept || !currentDept.parent_id) break;

          depth++;
          currentParentId = currentDept.parent_id;

          if (depth > 5) {
            throw new Error('Department hierarchy is too deep (max 5 levels)');
          }
        }
      }
      return true;
    }),

  body('manager_id')
    .optional()
    .isInt().withMessage('Manager ID must be a number')
    .custom(async (value) => {
      if (value) {
        const manager = await User.findById(value);
        if (!manager) {
          throw new Error('Manager not found');
        }
      }
      return true;
    })
];
