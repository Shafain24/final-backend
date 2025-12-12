import { body, param, query } from 'express-validator';
import moment from 'moment';

export const createLeaveValidation = [
  body('leaveType')
    .notEmpty().withMessage('Leave type is required')
    .isIn(['sick', 'vacation', 'personal', 'emergency']).withMessage('Invalid leave type'),
  
  body('startDate')
    .notEmpty().withMessage('Start date is required')
    .isISO8601().withMessage('Start date must be a valid date')
    .custom((value) => {
      const startDate = moment(value);
      const today = moment().startOf('day');
      
      if (startDate.isBefore(today)) {
        throw new Error('Start date cannot be in the past');
      }
      return true;
    }),
  
  body('endDate')
    .notEmpty().withMessage('End date is required')
    .isISO8601().withMessage('End date must be a valid date')
    .custom((value, { req }) => {
      const startDate = moment(req.body.startDate);
      const endDate = moment(value);
      
      if (endDate.isBefore(startDate)) {
        throw new Error('End date must be after start date');
      }
      
      // Maximum 30 days leave at once
      const daysDiff = endDate.diff(startDate, 'days') + 1;
      if (daysDiff > 30) {
        throw new Error('Leave cannot exceed 30 days at once');
      }
      
      return true;
    }),
  
  body('reason')
    .optional()
    .trim()
    .isLength({ max: 1000 }).withMessage('Reason must not exceed 1000 characters')
];

export const updateLeaveStatusValidation = [
  param('id')
    .isInt().withMessage('Leave ID must be a number'),
  
  body('status')
    .notEmpty().withMessage('Status is required')
    .isIn(['approved', 'rejected']).withMessage('Status must be either approved or rejected'),
  
  body('comments')
    .optional()
    .trim()
    .isLength({ max: 500 }).withMessage('Comments must not exceed 500 characters')
];

export const leaveQueryValidation = [
  query('status')
    .optional()
    .isIn(['pending', 'approved', 'rejected']).withMessage('Invalid status'),
  
  query('leaveType')
    .optional()
    .isIn(['sick', 'vacation', 'personal', 'emergency']).withMessage('Invalid leave type'),
  
  query('month')
    .optional()
    .isInt({ min: 1, max: 12 }).withMessage('Month must be between 1 and 12'),
  
  query('year')
    .optional()
    .isInt({ min: 2020, max: 2100 }).withMessage('Year must be a valid year'),
  
  query('employeeId')
    .optional()
    .isInt().withMessage('Employee ID must be a number')
];