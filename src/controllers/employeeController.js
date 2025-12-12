import pool from '../config/database.js';
import path from 'path';
import fs from 'fs';
import { successResponse, errorResponse } from '../utils/responseHandler.js';
import { exportEmployeesToCSV } from '../services/csvService.js';

// ------------------------------
// Get all employees with pagination, search, filters
// ------------------------------
export const getEmployees = async (req, res, next) => {
  try {
    const {
      page = 1,
      limit = 20,
      search,
      department,
      status,
      sortBy = 'created_at',
      sortOrder = 'desc'
    } = req.query;

    const offset = (page - 1) * limit;
    const values = [];
    let whereClause = 'WHERE 1=1';

    if (status) {
      values.push(status);
      whereClause += ` AND e.status=$${values.length}`;
    }

    if (department) {
      values.push(department);
      whereClause += ` AND e.department_id=$${values.length}`;
    }

    if (search) {
      values.push(`%${search}%`, `%${search}%`);
      whereClause += ` AND (u.name ILIKE $${values.length - 1} OR u.email ILIKE $${values.length})`;
    }

    const totalQuery = `
      SELECT COUNT(*) FROM employees e
      JOIN users u ON e.user_id = u.id
      ${whereClause}
    `;
    const { rows: totalRows } = await pool.query(totalQuery, values);
    const total = parseInt(totalRows[0].count);
    const totalPages = Math.ceil(total / limit);

    const query = `
      SELECT e.*, u.name AS user_name, u.email AS user_email, u.role AS user_role, u.avatar AS user_avatar, u.is_active AS user_is_active,
             d.id AS department_id, d.name AS department_name
      FROM employees e
      JOIN users u ON e.user_id = u.id
      LEFT JOIN departments d ON e.department_id = d.id
      ${whereClause}
      ORDER BY ${sortBy} ${sortOrder.toUpperCase()}
      LIMIT $${values.length + 1} OFFSET $${values.length + 2}
    `;
    values.push(limit, offset);
    const { rows } = await pool.query(query, values);

    return successResponse(res, {
      employees: rows,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages,
        hasNext: page < totalPages,
        hasPrevious: page > 1
      }
    }, 'Employees retrieved successfully');
  } catch (error) {
    next(error);
  }
};

// ------------------------------
// Get employee by ID
// ------------------------------
export const getEmployeeById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const { rows } = await pool.query(`
      SELECT e.*, u.name AS user_name, u.email AS user_email, u.role AS user_role, u.avatar AS user_avatar, u.is_active AS user_is_active,
             d.id AS department_id, d.name AS department_name,
             m.id AS manager_id, m.name AS manager_name, m.email AS manager_email
      FROM employees e
      JOIN users u ON e.user_id = u.id
      LEFT JOIN departments d ON e.department_id = d.id
      LEFT JOIN users m ON d.manager_id = m.id
      WHERE e.id=$1
    `, [id]);

    if (!rows.length) return errorResponse(res, 'Employee not found', 404);

    return successResponse(res, { employee: rows[0] }, 'Employee retrieved successfully');
  } catch (error) {
    next(error);
  }
};

// ------------------------------
// Create a new employee
// ------------------------------
export const createEmployee = async (req, res, next) => {
  const client = await pool.connect();
  try {
    const {
      name, email, password, employeeCode,
      departmentId, position, salary, joinDate, phone, address
    } = req.body;

    await client.query('BEGIN');

    // Check if employee code exists
    const { rows: codeRows } = await client.query(
      `SELECT id FROM employees WHERE employee_code=$1`, [employeeCode]
    );
    if (codeRows.length) {
      await client.query('ROLLBACK');
      return errorResponse(res, 'Employee code already exists', 400);
    }

    // Check if email exists
    const { rows: emailRows } = await client.query(
      `SELECT id FROM users WHERE email=$1`, [email]
    );
    if (emailRows.length) {
      await client.query('ROLLBACK');
      return errorResponse(res, 'Email already registered', 400);
    }

    const now = new Date();

    // Insert user with created_at and updated_at
    const { rows: userRows } = await client.query(
      `INSERT INTO users (name, email, password, role, created_at, updated_at)
       VALUES ($1, $2, $3, 'employee', $4, $5) RETURNING id`,
      [name, email, password, now, now]
    );
    const userId = userRows[0].id;

    // Handle photo upload
    let photoPath = null;
    if (req.file) {
      photoPath = `/uploads/employee-photos/${req.file.filename}`;
    }

    // Insert employee with created_at and updated_at
    const { rows: empRows } = await client.query(
      `INSERT INTO employees 
       (user_id, employee_code, department_id, position, salary, join_date, phone, address, photo, status, created_at, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,'active', NOW(), NOW()) RETURNING *`,
      [userId, employeeCode, departmentId || null, position, salary || null, joinDate, phone, address, photoPath]
    );

    await client.query('COMMIT');

    return successResponse(res, { employee: empRows[0] }, 'Employee created successfully', 201);
  } catch (error) {
    await client.query('ROLLBACK');
    next(error);
  } finally {
    client.release();
  }
};

// ------------------------------
// Update employee
// ------------------------------
export const updateEmployee = async (req, res, next) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    const { rows } = await pool.query(
      `SELECT * FROM employees e JOIN users u ON e.user_id = u.id WHERE e.id=$1`, [id]
    );
    if (!rows.length) return errorResponse(res, 'Employee not found', 404);

    const employee = rows[0];

    // Update user info
    if (updateData.name || updateData.email) {
      const userUpdateFields = [];
      const userValues = [];
      let idx = 1;
      if (updateData.name) { userUpdateFields.push(`name=$${idx++}`); userValues.push(updateData.name); }
      if (updateData.email) { userUpdateFields.push(`email=$${idx++}`); userValues.push(updateData.email); }
      userValues.push(employee.user_id);
      await pool.query(`UPDATE users SET ${userUpdateFields.join(', ')} WHERE id=$${idx}`, userValues);
    }

    // Handle photo upload
    if (req.file) {
      if (employee.photo) {
        const oldPhotoPath = path.join('.', employee.photo);
        if (fs.existsSync(oldPhotoPath)) fs.unlinkSync(oldPhotoPath);
      }
      updateData.photo = `/uploads/employee-photos/${req.file.filename}`;
    }

    // Remove user fields
    const { name, email, ...empUpdateData } = updateData;
    const empFields = [];
    const empValues = [];
    let idx = 1;
    for (const key in empUpdateData) {
      empFields.push(`${key}=$${idx++}`);
      empValues.push(empUpdateData[key]);
    }
    empValues.push(id);
    if (empFields.length) {
      await pool.query(`UPDATE employees SET ${empFields.join(', ')} WHERE id=$${idx}`, empValues);
    }

    return successResponse(res, { message: 'Employee updated successfully' });
  } catch (error) {
    next(error);
  }
};

// ------------------------------
// Delete employee (soft delete)
// ------------------------------
export const deleteEmployee = async (req, res, next) => {
  try {
    const { id } = req.params;

    const { rows } = await pool.query(
      `SELECT * FROM employees e JOIN users u ON e.user_id = u.id WHERE e.id=$1`, [id]
    );
    if (!rows.length) return errorResponse(res, 'Employee not found', 404);

    const employee = rows[0];

    // Soft delete
    await pool.query(`UPDATE employees SET status='terminated' WHERE id=$1`, [id]);
    await pool.query(`UPDATE users SET is_active=false WHERE id=$1`, [employee.user_id]);

    return successResponse(res, null, 'Employee deleted successfully');
  } catch (error) {
    next(error);
  }
};

// ------------------------------
// Export employees to CSV
// ------------------------------
export const exportEmployees = async (req, res, next) => {
  try {
    const { format = 'csv' } = req.query;
    if (format !== 'csv') return errorResponse(res, 'Only CSV export is supported', 400);

    const { rows: employees } = await pool.query(`
      SELECT e.*, u.name AS user_name, u.email AS user_email,
             d.name AS department_name
      FROM employees e
      JOIN users u ON e.user_id = u.id
      LEFT JOIN departments d ON e.department_id = d.id
    `);

    const exportResult = await exportEmployeesToCSV(employees, req.query);

    return successResponse(res, exportResult, 'Export generated successfully');
  } catch (error) {
    next(error);
  }
};
