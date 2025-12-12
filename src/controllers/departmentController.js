import pool from '../config/database.js';
import { successResponse, errorResponse } from '../utils/responseHandler.js';

// ------------------------------
// Get all departments
// ------------------------------
export const getDepartments = async (req, res, next) => {
  try {
    const { rows: departments } = await pool.query(`
      SELECT d.id, d.name, d.description, d.parent_id, d.manager_id,
             p.name AS parent_name,
             u.name AS manager_name, u.email AS manager_email
      FROM departments d
      LEFT JOIN departments p ON d.parent_id = p.id
      LEFT JOIN users u ON d.manager_id = u.id
      ORDER BY d.name ASC
    `);

    // Count employees per department
    for (const dept of departments) {
      const { rows: empCountRows } = await pool.query(
        `SELECT COUNT(*) FROM employees WHERE department_id=$1`,
        [dept.id]
      );
      dept.employeeCount = parseInt(empCountRows[0].count);
    }

    return successResponse(res, { departments }, 'Departments retrieved successfully');
  } catch (error) {
    next(error);
  }
};

// ------------------------------
// Get single department by ID
// ------------------------------
export const getDepartmentById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const { rows } = await pool.query(`
      SELECT d.id, d.name, d.description, d.parent_id, d.manager_id,
             p.name AS parent_name,
             u.name AS manager_name, u.email AS manager_email
      FROM departments d
      LEFT JOIN departments p ON d.parent_id = p.id
      LEFT JOIN users u ON d.manager_id = u.id
      WHERE d.id=$1
    `, [id]);

    if (!rows.length) return errorResponse(res, 'Department not found', 404);

    const department = rows[0];

    // Get child departments
    const { rows: childrenRows } = await pool.query(`
      SELECT id, name, description FROM departments WHERE parent_id=$1
    `, [id]);

    // Get employees in this department
    const { rows: employeesRows } = await pool.query(`
      SELECT e.id, e.employee_code, u.name, u.email, u.avatar
      FROM employees e
      JOIN users u ON e.user_id = u.id
      WHERE e.department_id=$1
      ORDER BY e.created_at DESC
    `, [id]);

    department.children = childrenRows;
    department.employees = employeesRows;

    return successResponse(res, { department }, 'Department retrieved successfully');
  } catch (error) {
    next(error);
  }
};

// ------------------------------
// Create a new department
// ------------------------------
export const createDepartment = async (req, res, next) => {
  try {
    const { name, description, parentId, managerId } = req.body;

    // Check if name exists
    const { rows: existing } = await pool.query(
      `SELECT id FROM departments WHERE name=$1`, [name]
    );
    if (existing.length) return errorResponse(res, 'Department name already exists', 400);

    const { rows } = await pool.query(
      `INSERT INTO departments (name, description, parent_id, manager_id)
       VALUES ($1,$2,$3,$4) RETURNING id`,
      [name, description || null, parentId || null, managerId || null]
    );

    const newDeptId = rows[0].id;

    const { rows: newDeptRows } = await pool.query(`
      SELECT d.id, d.name, d.description, d.parent_id, d.manager_id,
             p.name AS parent_name,
             u.name AS manager_name, u.email AS manager_email
      FROM departments d
      LEFT JOIN departments p ON d.parent_id = p.id
      LEFT JOIN users u ON d.manager_id = u.id
      WHERE d.id=$1
    `, [newDeptId]);

    return successResponse(res, { department: newDeptRows[0] }, 'Department created successfully', 201);
  } catch (error) {
    next(error);
  }
};

// ------------------------------
// Update department
// ------------------------------
export const updateDepartment = async (req, res, next) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    const { rows: deptRows } = await pool.query(
      `SELECT * FROM departments WHERE id=$1`, [id]
    );
    if (!deptRows.length) return errorResponse(res, 'Department not found', 404);

    if (updateData.name && updateData.name !== deptRows[0].name) {
      const { rows: existing } = await pool.query(
        `SELECT id FROM departments WHERE name=$1`, [updateData.name]
      );
      if (existing.length) return errorResponse(res, 'Department name already exists', 400);
    }

    const fields = [];
    const values = [];
    let idx = 1;
    for (const key in updateData) {
      fields.push(`${key}=$${idx}`);
      values.push(updateData[key]);
      idx++;
    }
    values.push(id);

    await pool.query(
      `UPDATE departments SET ${fields.join(', ')} WHERE id=$${idx}`,
      values
    );

    const { rows: updatedRows } = await pool.query(
      `SELECT d.id, d.name, d.description, d.parent_id, d.manager_id,
              p.name AS parent_name,
              u.name AS manager_name, u.email AS manager_email
       FROM departments d
       LEFT JOIN departments p ON d.parent_id = p.id
       LEFT JOIN users u ON d.manager_id = u.id
       WHERE d.id=$1`, [id]
    );

    return successResponse(res, { department: updatedRows[0] }, 'Department updated successfully');
  } catch (error) {
    next(error);
  }
};

// ------------------------------
// Delete department
// ------------------------------
export const deleteDepartment = async (req, res, next) => {
  try {
    const { id } = req.params;

    // Check for employees
    const { rows: empRows } = await pool.query(
      `SELECT id FROM employees WHERE department_id=$1`, [id]
    );
    if (empRows.length) return errorResponse(res, 'Cannot delete department with assigned employees', 400);

    // Check for child departments
    const { rows: childRows } = await pool.query(
      `SELECT id FROM departments WHERE parent_id=$1`, [id]
    );
    if (childRows.length) return errorResponse(res, 'Cannot delete department with sub-departments', 400);

    await pool.query(`DELETE FROM departments WHERE id=$1`, [id]);

    return successResponse(res, null, 'Department deleted successfully');
  } catch (error) {
    next(error);
  }
};

// ------------------------------
// Get employees in a department
// ------------------------------
export const getDepartmentEmployees = async (req, res, next) => {
  try {
    const { id } = req.params;

    const { rows: deptRows } = await pool.query(
      `SELECT id FROM departments WHERE id=$1`, [id]
    );
    if (!deptRows.length) return errorResponse(res, 'Department not found', 404);

    const { rows: employees } = await pool.query(`
      SELECT e.id, e.employee_code, u.name, u.email, u.avatar
      FROM employees e
      JOIN users u ON e.user_id = u.id
      WHERE e.department_id=$1
      ORDER BY e.created_at DESC
    `, [id]);

    return successResponse(res, { employees }, 'Department employees retrieved successfully');
  } catch (error) {
    next(error);
  }
};
