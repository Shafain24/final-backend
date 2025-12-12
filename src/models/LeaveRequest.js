import pool from '../config/database.js';

export const initLeaveRequestTable = async () => {
  // Create table if it doesn't exist
  await pool.query(`
    CREATE TABLE IF NOT EXISTS leave_requests (
      id SERIAL PRIMARY KEY,
      employee_id INTEGER NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
      leave_type VARCHAR(20) NOT NULL,
      start_date DATE NOT NULL,
      end_date DATE NOT NULL,
      days INTEGER NOT NULL CHECK (days >= 1),
      reason TEXT,
      status VARCHAR(20) DEFAULT 'pending',
      approved_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
      approved_at TIMESTAMP,
      created_at TIMESTAMP DEFAULT NOW(),
      updated_at TIMESTAMP DEFAULT NOW()
    );
  `);

  // Conditionally add leave_type_enum constraint
  await pool.query(`
    DO $$
    BEGIN
      IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.table_constraints 
        WHERE constraint_name = 'leave_type_enum' 
          AND table_name = 'leave_requests'
      ) THEN
        ALTER TABLE leave_requests
        ADD CONSTRAINT leave_type_enum 
        CHECK (leave_type IN ('sick','vacation','personal','emergency'));
      END IF;
    END$$;
  `);

  // Conditionally add status_enum constraint
  await pool.query(`
    DO $$
    BEGIN
      IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.table_constraints 
        WHERE constraint_name = 'status_enum' 
          AND table_name = 'leave_requests'
      ) THEN
        ALTER TABLE leave_requests
        ADD CONSTRAINT status_enum 
        CHECK (status IN ('pending','approved','rejected'));
      END IF;
    END$$;
  `);
};

const LeaveRequest = {};
export default LeaveRequest;
