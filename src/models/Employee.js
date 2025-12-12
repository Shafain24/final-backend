import pool from '../config/database.js';

// ---------------------------------------------
// CREATE TABLE (same fields, same names, same FKs)
// ---------------------------------------------
export const initEmployeeTable = async () => {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS employees (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      employee_code VARCHAR(50) UNIQUE NOT NULL,
      department_id INTEGER REFERENCES departments(id) ON DELETE SET NULL,
      position VARCHAR(100),
      salary DECIMAL(10,2) CHECK (salary >= 0),
      join_date DATE NOT NULL,
      status VARCHAR(20) DEFAULT 'active',
      phone VARCHAR(20),
      address TEXT,
      photo VARCHAR(255),
      created_at TIMESTAMP DEFAULT NOW(),
      updated_at TIMESTAMP DEFAULT NOW()
    );
  `);
};

// ---------------------------------------------
// Create the SAME model-style object
// ---------------------------------------------
const Employee = {};

// ---------------------------------------------
// CREATE
// ---------------------------------------------
Employee.create = async (data) => {
  const result = await pool.query(
    `
      INSERT INTO employees
      (user_id, employee_code, department_id, position, salary, join_date, status, phone, address, photo)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
      RETURNING *;
    `,
    [
      data.userId,
      data.employeeCode,
      data.departmentId || null,
      data.position || null,
      data.salary || null,
      data.joinDate,
      data.status || 'active',
      data.phone || null,
      data.address || null,
      data.photo || null
    ]
  );

  return result.rows[0];
};

// ---------------------------------------------
// FIND BY ID
// ---------------------------------------------
Employee.findById = async (id) => {
  const result = await pool.query(
    `SELECT * FROM employees WHERE id = $1`,
    [id]
  );
  return result.rows[0] || null;
};

// ---------------------------------------------
// FIND ALL FOR A USER
// ---------------------------------------------
Employee.findByUserId = async (userId) => {
  const result = await pool.query(
    `SELECT * FROM employees WHERE user_id = $1`,
    [userId]
  );
  return result.rows;
};

// ---------------------------------------------
// UPDATE
// ---------------------------------------------
Employee.update = async (id, data) => {
  const result = await pool.query(
    `
      UPDATE employees
      SET
        user_id = COALESCE($1, user_id),
        employee_code = COALESCE($2, employee_code),
        department_id = COALESCE($3, department_id),
        position = COALESCE($4, position),
        salary = COALESCE($5, salary),
        join_date = COALESCE($6, join_date),
        status = COALESCE($7, status),
        phone = COALESCE($8, phone),
        address = COALESCE($9, address),
        photo = COALESCE($10, photo),
        updated_at = NOW()
      WHERE id = $11
      RETURNING *;
    `,
    [
      data.userId,
      data.employeeCode,
      data.departmentId,
      data.position,
      data.salary,
      data.joinDate,
      data.status,
      data.phone,
      data.address,
      data.photo,
      id
    ]
  );

  return result.rows[0];
};

// ---------------------------------------------
// DELETE
// ---------------------------------------------
Employee.delete = async (id) => {
  await pool.query(`DELETE FROM employees WHERE id = $1`, [id]);
};

export default Employee;
