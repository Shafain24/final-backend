import { body, param, query } from 'express-validator';

export const checkInValidation = [
  body('notes')
    .optional()
    .trim()
    .isLength({ max: 500 }).withMessage('Notes must not exceed 500 characters')
];

export const checkOutValidation = [
  body('notes')
    .optional()
    .trim()
    .isLength({ max: 500 }).withMessage('Notes must not exceed 500 characters')
];

export const attendanceQueryValidation = [
  query('month')
    .optional()
    .isInt({ min: 1, max: 12 }).withMessage('Month must be between 1 and 12'),
  
  query('year')
    .optional()
    .isInt({ min: 2020, max: 2100 }).withMessage('Year must be a valid year'),
  
  query('employeeId')
    .optional()
    .isInt().withMessage('Employee ID must be a number'),
  
  query('status')
    .optional()
    .isIn(['present', 'absent', 'late', 'half_day']).withMessage('Invalid status'),
  
  query('startDate')
    .optional()
    .isISO8601().withMessage('Start date must be a valid date'),
  
  query('endDate')
    .optional()
    .isISO8601().withMessage('End date must be a valid date')
];

export const updateAttendanceValidation = [
  param('id')
    .isInt().withMessage('Attendance ID must be a number'),
  
  body('checkIn')
    .optional()
    .matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/).withMessage('Check-in time must be in HH:mm format'),
  
  body('checkOut')
    .optional()
    .matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/).withMessage('Check-out time must be in HH:mm format'),
  
  body('status')
    .optional()
    .isIn(['present', 'absent', 'late', 'half_day']).withMessage('Invalid status'),
  
  body('notes')
    .optional()
    .trim()
    .isLength({ max: 500 }).withMessage('Notes must not exceed 500 characters')
];