import pool from '../config/database.js';

// ---------------------------------------------
// CREATE TABLE (same fields, same constraints)
// ---------------------------------------------
export const initAttendanceTable = async () => {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS attendance (
      id SERIAL PRIMARY KEY,
      employee_id INTEGER NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
      date DATE NOT NULL DEFAULT CURRENT_DATE,
      check_in TIME,
      check_out TIME,
      status VARCHAR(20) DEFAULT 'absent',
      notes TEXT,
      work_hours DECIMAL(4,2),
      late_minutes DECIMAL(6,2) DEFAULT 0,
      created_at TIMESTAMP DEFAULT NOW(),
      updated_at TIMESTAMP DEFAULT NOW(),
      UNIQUE(employee_id, date)
    );
  `);
};

// ---------------------------------------------
// Model-style object (placeholder, no methods)
// ---------------------------------------------
const Attendance = {};

export default Attendance;
