import pool from '../config/database.js';
import moment from 'moment';

// Count weekdays only
export const calculateLeaveDays = (startDate, endDate) => {
  const start = moment(startDate);
  const end = moment(endDate);
  
  let days = 0;
  let current = moment(start);
  
  while (current.isSameOrBefore(end)) {
    const weekday = current.day();
    if (weekday !== 0 && weekday !== 6) days++;
    current.add(1, 'day');
  }
  
  return days;
};

// Get leave balance
export const getLeaveBalance = async (employeeId, year = new Date().getFullYear()) => {
  const balanceResult = await pool.query(
    `SELECT * FROM leave_balances WHERE employee_id = $1 AND year = $2`,
    [employeeId, year]
  );
  
  let balance = balanceResult.rows[0];

  if (!balance) {
    const insertResult = await pool.query(
      `INSERT INTO leave_balances (employee_id, year, sick_leave, vacation_leave, personal_leave, emergency_leave)
       VALUES ($1,$2,10,20,5,3) RETURNING *`,
      [employeeId, year]
    );
    balance = insertResult.rows[0];
  }

  const usedResult = await pool.query(
    `SELECT * FROM leave_requests
     WHERE employee_id = $1 AND status = 'approved'
       AND (
         (start_date BETWEEN $2 AND $3)
         OR (end_date BETWEEN $2 AND $3)
       )`,
    [employeeId, `${year}-01-01`, `${year}-12-31`]
  );

  const usedLeaves = usedResult.rows;

  const usedCount = { sick: 0, vacation: 0, personal: 0, emergency: 0 };
  usedLeaves.forEach(leave => {
    usedCount[leave.leave_type] += leave.days;
  });

  const available = {
    sick: Math.max(0, balance.sick_leave - usedCount.sick),
    vacation: Math.max(0, balance.vacation_leave - usedCount.vacation),
    personal: Math.max(0, balance.personal - usedCount.personal),
    emergency: Math.max(0, balance.emergency_leave - usedCount.emergency)
  };

  return { available, used: usedCount, total: balance };
};

// Check leave overlap
export const checkLeaveOverlap = async (employeeId, startDate, endDate, excludeId = null) => {
  let query = `
    SELECT * FROM leave_requests
    WHERE employee_id = $1
      AND status = 'approved'
      AND NOT (end_date < $2 OR start_date > $3)
  `;
  const params = [employeeId, startDate, endDate];

  if (excludeId) {
    query += ' AND id != $4';
    params.push(excludeId);
  }

  const result = await pool.query(query, params);
  return result.rows.length > 0;
};
