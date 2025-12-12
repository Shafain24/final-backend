import pool from '../config/database.js';
import moment from 'moment';
import { successResponse, errorResponse } from '../utils/responseHandler.js';

// ------------------------------
// Helper: get employee by user ID
// ------------------------------
const getEmployeeByUserId = async (userId) => {
  const { rows } = await pool.query(
    `SELECT e.*, u.name, u.email
     FROM employees e
     JOIN users u ON u.id = e.user_id
     WHERE e.user_id = $1`,
    [userId]
  );
  return rows[0] || null;
};

// ------------------------------
// Check-in
// ------------------------------
export const checkIn = async (req, res, next) => {
  try {
    const employee = await getEmployeeByUserId(req.user.id);

    if (!employee) return errorResponse(res, 'Employee record not found', 404);

    const today = moment().format('YYYY-MM-DD');

    // Check if attendance exists today
    const { rows: existingRows } = await pool.query(
      `SELECT * FROM attendance WHERE employee_id=$1 AND date=$2`,
      [employee.id, today]
    );

    const existingAttendance = existingRows[0];

    if (existingAttendance && existingAttendance.check_in)
      return errorResponse(res, 'Already checked in today', 400);

    const checkInTime = moment().format('HH:mm:ss');
    const checkInMoment = moment(checkInTime, 'HH:mm:ss');
    const lateThreshold = moment('09:30:00', 'HH:mm:ss');

    let status = 'present';
    let lateMinutes = 0;
    if (checkInMoment.isAfter(lateThreshold)) {
      status = 'late';
      lateMinutes = parseFloat(checkInMoment.diff(lateThreshold, 'minutes', true).toFixed(2));
    }

    let attendance;

    if (existingAttendance) {
      const { notes: oldNotes } = existingAttendance;
      const { rows } = await pool.query(
        `UPDATE attendance
         SET check_in=$1, status=$2, late_minutes=$3, notes=$4, updated_at=NOW()
         WHERE id=$5
         RETURNING *`,
        [checkInTime, status, lateMinutes, req.body.notes || oldNotes, existingAttendance.id]
      );
      attendance = rows[0];
    } else {
      const { rows } = await pool.query(
        `INSERT INTO attendance(employee_id, date, check_in, status, late_minutes, notes, created_at, updated_at)
         VALUES($1,$2,$3,$4,$5,$6,NOW(),NOW())
         RETURNING *`,
        [employee.id, today, checkInTime, status, lateMinutes, req.body.notes || null]
      );
      attendance = rows[0];
    }

    return successResponse(res, {
      attendance,
      message: `Checked in at ${checkInTime}${status === 'late' ? ` (${lateMinutes} minutes late)` : ''}`
    }, 'Check-in successful');

  } catch (error) {
    console.error('Check-in error:', error);
    next(error);
  }
};

// ------------------------------
// Check-out
// ------------------------------
export const checkOut = async (req, res, next) => {
  try {
    const employee = await getEmployeeByUserId(req.user.id);
    if (!employee) return errorResponse(res, 'Employee record not found', 404);

    const today = moment().format('YYYY-MM-DD');

    const { rows } = await pool.query(
      `SELECT * FROM attendance WHERE employee_id=$1 AND date=$2`,
      [employee.id, today]
    );

    const attendance = rows[0];
    if (!attendance || !attendance.check_in) return errorResponse(res, 'Please check in first', 400);
    if (attendance.check_out) return errorResponse(res, 'Already checked out today', 400);

    const checkOutTime = moment().format('HH:mm:ss');
    const checkInMoment = moment(attendance.check_in, 'HH:mm:ss');
    const checkOutMoment = moment(checkOutTime, 'HH:mm:ss');

    let workHours = 0;
    if (checkOutMoment.isAfter(checkInMoment)) {
      workHours = parseFloat(checkOutMoment.diff(checkInMoment, 'hours', true).toFixed(2));
    }

    let status = attendance.status;
    if (workHours < 4 && status !== 'late') status = 'half_day';

    const { rows: updatedRows } = await pool.query(
      `UPDATE attendance
       SET check_out=$1, work_hours=$2, status=$3, notes=$4, updated_at=NOW()
       WHERE id=$5
       RETURNING *`,
      [checkOutTime, workHours, status, req.body.notes || attendance.notes, attendance.id]
    );

    return successResponse(res, {
      attendance: updatedRows[0],
      message: `Checked out at ${checkOutTime}. Work hours: ${workHours}`
    }, 'Check-out successful');

  } catch (error) {
    console.error('Check-out error:', error);
    next(error);
  }
};

// ------------------------------
// Get my attendance
// ------------------------------
export const getMyAttendance = async (req, res, next) => {
  try {
    const employee = await getEmployeeByUserId(req.user.id);
    if (!employee) return errorResponse(res, 'Employee record not found', 404);

    const { month, year, startDate, endDate } = req.query;

    let dateCondition = '';
    const params = [employee.id];

    if (startDate && endDate) {
      params.push(startDate, endDate);
      dateCondition = `AND date BETWEEN $2 AND $3`;
    } else if (month && year) {
      const start = moment(`${year}-${month}-01`).format('YYYY-MM-DD');
      const end = moment(start).endOf('month').format('YYYY-MM-DD');
      params.push(start, end);
      dateCondition = `AND date BETWEEN $2 AND $3`;
    } else {
      const today = moment();
      const start = today.startOf('month').format('YYYY-MM-DD');
      const end = today.endOf('month').format('YYYY-MM-DD');
      params.push(start, end);
      dateCondition = `AND date BETWEEN $2 AND $3`;
    }

    const { rows: attendance } = await pool.query(
      `SELECT * FROM attendance WHERE employee_id=$1 ${dateCondition} ORDER BY date DESC`,
      params
    );

    const summary = {
      present: attendance.filter(a => a.status === 'present').length,
      absent: attendance.filter(a => a.status === 'absent').length,
      late: attendance.filter(a => a.status === 'late').length,
      halfDay: attendance.filter(a => a.status === 'half_day').length,
      totalWorkHours: attendance.reduce((sum, a) => sum + (parseFloat(a.work_hours) || 0), 0)
    };

    return successResponse(res, {
      attendance,
      summary,
      employee: {
        id: employee.id,
        employeeCode: employee.employee_code,
        name: employee.name
      }
    }, 'Attendance records retrieved');

  } catch (error) {
    console.error('Get attendance error:', error);
    next(error);
  }
};

// ------------------------------
// Placeholder functions for admin
// ------------------------------
export const getAllAttendance = async (req, res, next) => {
  try {
    return successResponse(res, { message: 'Get all attendance - to be implemented' });
  } catch (error) {
    next(error);
  }
};

export const updateAttendance = async (req, res, next) => {
  try {
    return successResponse(res, { message: 'Update attendance - to be implemented' });
  } catch (error) {
    next(error);
  }
};

export const getAttendanceReport = async (req, res, next) => {
  try {
    return successResponse(res, { message: 'Attendance report - to be implemented' });
  } catch (error) {
    next(error);
  }
};
