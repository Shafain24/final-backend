import pool from '../config/database.js';

// ---------------------------------------------
// CREATE TABLE (same fields, same constraints)
// ---------------------------------------------
export const initLeaveBalanceTable = async () => {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS leave_balances (
      id SERIAL PRIMARY KEY,
      employee_id INTEGER NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
      year INTEGER NOT NULL DEFAULT EXTRACT(YEAR FROM CURRENT_DATE),
      sick_leave INTEGER DEFAULT 10 CHECK (sick_leave >= 0),
      vacation_leave INTEGER DEFAULT 20 CHECK (vacation_leave >= 0),
      personal_leave INTEGER DEFAULT 5 CHECK (personal_leave >= 0),
      emergency_leave INTEGER DEFAULT 3 CHECK (emergency_leave >= 0)
    );
  `);

  // Unique index for employee_id + year
  await pool.query(`
    CREATE UNIQUE INDEX IF NOT EXISTS leave_balances_employee_year_idx
    ON leave_balances(employee_id, year);
  `);
};

// ---------------------------------------------
// Model-style object (placeholder, no methods)
// ---------------------------------------------
const LeaveBalance = {};

export default LeaveBalance;
