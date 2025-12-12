import pool from '../config/database.js';

// ---------------------------------------------
// CREATE TABLE (same fields, same FKs)
// ---------------------------------------------
export const initDepartmentTable = async () => {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS departments (
      id SERIAL PRIMARY KEY,
      name VARCHAR(100) NOT NULL,
      description TEXT,
      parent_id INTEGER REFERENCES departments(id) ON DELETE SET NULL,
      manager_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      created_at TIMESTAMP DEFAULT NOW(),
      updated_at TIMESTAMP DEFAULT NOW()
    );
  `);
};

// ---------------------------------------------
// Model-style object
// ---------------------------------------------
const Department = {};

// ----------------------------
// CREATE
// ----------------------------
Department.create = async (data) => {
  const result = await pool.query(
    `INSERT INTO departments (name, description, parent_id, manager_id)
     VALUES ($1, $2, $3, $4)
     RETURNING *`,
    [
      data.name,
      data.description || null,
      data.parentId || null,
      data.managerId || null
    ]
  );
  return result.rows[0];
};

// ----------------------------
// FIND BY ID
// ----------------------------
Department.findById = async (id) => {
  const result = await pool.query(
    `SELECT * FROM departments WHERE id = $1`,
    [id]
  );
  return result.rows[0] || null;
};

// ----------------------------
// FIND ALL
// ----------------------------
Department.findAll = async () => {
  const result = await pool.query(`SELECT * FROM departments`);
  return result.rows;
};

// ----------------------------
// UPDATE
// ----------------------------
Department.update = async (id, data) => {
  const result = await pool.query(
    `UPDATE departments
     SET name = COALESCE($1, name),
         description = COALESCE($2, description),
         parent_id = COALESCE($3, parent_id),
         manager_id = COALESCE($4, manager_id),
         updated_at = NOW()
     WHERE id = $5
     RETURNING *`,
    [
      data.name,
      data.description,
      data.parentId,
      data.managerId,
      id
    ]
  );
  return result.rows[0];
};

// ----------------------------
// DELETE
// ----------------------------
Department.delete = async (id) => {
  await pool.query(`DELETE FROM departments WHERE id = $1`, [id]);
};

// Keep self-referential comments as stubs
Department.associate = (models) => {
  // placeholder for hierarchy relationships
  // actual SQL JOINs will be written when needed
};

export default Department;
