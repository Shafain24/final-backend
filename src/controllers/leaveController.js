import pool from '../config/database.js';
import moment from 'moment';
import { successResponse, errorResponse } from '../utils/responseHandler.js';
import { calculateLeaveDays, getLeaveBalance, checkLeaveOverlap } from '../services/leaveService.js';

// ------------------------------
// Get leave requests with filters
// ------------------------------
export const getLeaveRequests = async (req, res, next) => {
  try {
    const { status, leaveType, month, year, employeeId } = req.query;
    const values = [];
    let whereClause = 'WHERE 1=1';

    if (status) {
      values.push(status);
      whereClause += ` AND lr.status=$${values.length}`;
    }

    if (leaveType) {
      values.push(leaveType);
      whereClause += ` AND lr.leave_type=$${values.length}`;
    }

    if (employeeId) {
      values.push(employeeId);
      whereClause += ` AND lr.employee_id=$${values.length}`;
    }

    if (month && year) {
      const start = `${year}-${month.toString().padStart(2, '0')}-01`;
      const end = `${year}-${month.toString().padStart(2, '0')}-31`;
      values.push(start, end, start, end);
      whereClause += ` AND (
        (lr.start_date BETWEEN $${values.length - 3} AND $${values.length - 2}) OR
        (lr.end_date BETWEEN $${values.length - 1} AND $${values.length})
      )`;
    }

    const query = `
      SELECT lr.*, e.id AS employee_id, u.name AS employee_name, u.email AS employee_email,
             a.name AS approver_name, a.email AS approver_email
      FROM leave_requests lr
      JOIN employees e ON lr.employee_id = e.id
      JOIN users u ON e.user_id = u.id
      LEFT JOIN users a ON lr.approved_by = a.id
      ${whereClause}
      ORDER BY lr.created_at DESC
    `;

    const { rows: leaveRequests } = await pool.query(query, values);

    return successResponse(res, { leaveRequests }, 'Leave requests retrieved');
  } catch (error) {
    next(error);
  }
};

// ------------------------------
// Get my leave requests
// ------------------------------
export const getMyLeaveRequests = async (req, res, next) => {
  try {
    const { rows: empRows } = await pool.query(
      `SELECT id FROM employees WHERE user_id=$1`, [req.user.id]
    );
    if (!empRows.length) return errorResponse(res, 'Employee record not found', 404);
    const employeeId = empRows[0].id;

    const { rows: leaveRequests } = await pool.query(
      `SELECT * FROM leave_requests WHERE employee_id=$1 ORDER BY created_at DESC`, [employeeId]
    );

    return successResponse(res, { leaveRequests }, 'Your leave requests retrieved');
  } catch (error) {
    next(error);
  }
};

// ------------------------------
// Create leave request
// ------------------------------
export const createLeaveRequest = async (req, res, next) => {
  try {
    const { rows: empRows } = await pool.query(
      `SELECT id FROM employees WHERE user_id=$1`, [req.user.id]
    );
    if (!empRows.length) return errorResponse(res, 'Employee record not found', 404);
    const employeeId = empRows[0].id;

    const { leaveType, startDate, endDate, reason } = req.body;

    // Check overlapping leaves
    const hasOverlap = await checkLeaveOverlap(employeeId, startDate, endDate);
    if (hasOverlap) return errorResponse(res, 'You already have approved leave during this period', 400);

    const days = calculateLeaveDays(startDate, endDate);
    if (days <= 0) return errorResponse(res, 'Leave must include at least one working day', 400);

    const balance = await getLeaveBalance(employeeId);
    if (balance.available[leaveType] < days) {
      return errorResponse(res, `Insufficient ${leaveType} leave balance. Available: ${balance.available[leaveType]}, Requested: ${days}`, 400);
    }

    const { rows: lrRows } = await pool.query(
      `INSERT INTO leave_requests (employee_id, leave_type, start_date, end_date, days, reason, status)
       VALUES ($1,$2,$3,$4,$5,$6,'pending') RETURNING *`,
      [employeeId, leaveType, startDate, endDate, days, reason]
    );

    return successResponse(res, { leaveRequest: lrRows[0] }, 'Leave request submitted successfully', 201);
  } catch (error) {
    next(error);
  }
};

// ------------------------------
// Update leave status (approve/reject)
// ------------------------------
export const updateLeaveStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status, comments } = req.body;

    const { rows } = await pool.query(`SELECT * FROM leave_requests WHERE id=$1`, [id]);
    if (!rows.length) return errorResponse(res, 'Leave request not found', 404);
    const leaveRequest = rows[0];

    if (leaveRequest.status !== 'pending') return errorResponse(res, 'Leave request has already been processed', 400);

    const notes = comments ? `${leaveRequest.notes || ''}\n\nApprover comments: ${comments}` : leaveRequest.notes;

    const { rows: updatedRows } = await pool.query(
      `UPDATE leave_requests 
       SET status=$1, approved_by=$2, approved_at=NOW(), notes=$3 
       WHERE id=$4 RETURNING *`,
      [status, req.user.id, notes, id]
    );

    return successResponse(res, { leaveRequest: updatedRows[0] }, `Leave request ${status} successfully`);
  } catch (error) {
    next(error);
  }
};

// ------------------------------
// Cancel leave request
// ------------------------------
export const cancelLeaveRequest = async (req, res, next) => {
  try {
    const { id } = req.params;

    const { rows } = await pool.query(`SELECT * FROM leave_requests WHERE id=$1`, [id]);
    if (!rows.length) return errorResponse(res, 'Leave request not found', 404);
    const leaveRequest = rows[0];

    const { rows: empRows } = await pool.query(`SELECT id FROM employees WHERE user_id=$1`, [req.user.id]);
    if (!empRows.length || empRows[0].id !== leaveRequest.employee_id) {
      return errorResponse(res, 'You can only cancel your own leave requests', 403);
    }

    if (leaveRequest.status !== 'pending') return errorResponse(res, 'Cannot cancel a processed leave request', 400);
    if (moment().isSameOrAfter(moment(leaveRequest.start_date))) return errorResponse(res, 'Cannot cancel leave that has already started', 400);

    await pool.query(`DELETE FROM leave_requests WHERE id=$1`, [id]);

    return successResponse(res, null, 'Leave request cancelled successfully');
  } catch (error) {
    next(error);
  }
};

// ------------------------------
// Get my leave balance
// ------------------------------
export const getMyLeaveBalance = async (req, res, next) => {
  try {
    const { rows: empRows } = await pool.query(`SELECT id FROM employees WHERE user_id=$1`, [req.user.id]);
    if (!empRows.length) return errorResponse(res, 'Employee record not found', 404);
    const balance = await getLeaveBalance(empRows[0].id);

    return successResponse(res, { balance }, 'Leave balance retrieved');
  } catch (error) {
    next(error);
  }
};

// ------------------------------
// Leave calendar
// ------------------------------
export const getLeaveCalendar = async (req, res, next) => {
  try {
    const { month, year } = req.query;
    const currentMonth = month || moment().month() + 1;
    const currentYear = year || moment().year();
    const startDate = moment(`${currentYear}-${currentMonth}-01`).format('YYYY-MM-DD');
    const endDate = moment(startDate).endOf('month').format('YYYY-MM-DD');

    const { rows: leaveRequests } = await pool.query(`
      SELECT lr.*, e.id AS employee_id, u.name AS employee_name
      FROM leave_requests lr
      JOIN employees e ON lr.employee_id = e.id
      JOIN users u ON e.user_id = u.id
      WHERE (lr.start_date BETWEEN $1 AND $2)
         OR (lr.end_date BETWEEN $1 AND $2)
         OR (lr.start_date <= $1 AND lr.end_date >= $2)
      ORDER BY lr.start_date
    `, [startDate, endDate]);

    // Build calendar
    const calendar = {};
    const daysInMonth = moment(endDate).date();
    for (let day = 1; day <= daysInMonth; day++) {
      const dateStr = moment(`${currentYear}-${currentMonth}-${day.toString().padStart(2, '0')}`).format('YYYY-MM-DD');
      calendar[dateStr] = [];
    }

    leaveRequests.forEach(leave => {
      const start = moment(leave.start_date);
      const end = moment(leave.end_date);
      let current = moment(start);

      while (current.isSameOrBefore(end)) {
        const dateStr = current.format('YYYY-MM-DD');
        if (calendar[dateStr]) {
          calendar[dateStr].push({
            id: leave.id,
            employeeId: leave.employee_id,
            employeeName: leave.employee_name,
            leaveType: leave.leave_type,
            status: leave.status,
            days: leave.days
          });
        }
        current.add(1, 'day');
      }
    });

    return successResponse(res, {
      calendar,
      month: currentMonth,
      year: currentYear,
      totalLeaves: leaveRequests.length
    }, 'Leave calendar retrieved');
  } catch (error) {
    next(error);
  }
};
