// models/index.js
import User from './User.js';
import Employee from './Employee.js';
import Department from './Department.js';
import Attendance from './Attendance.js';
import LeaveRequest from './LeaveRequest.js';
import LeaveBalance from './LeaveBalance.js';

// Pool-based tables do not have Sequelize associations
// All relationships are handled via foreign keys in PostgreSQL
// Any JOIN queries should be written manually in services/controllers

export { User, Employee, Department, Attendance, LeaveRequest, LeaveBalance };
