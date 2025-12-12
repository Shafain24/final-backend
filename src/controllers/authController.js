import pool from '../config/database.js';
import bcrypt from 'bcryptjs';
import { generateToken } from '../middleware/auth.js';
import { successResponse, errorResponse } from '../utils/responseHandler.js';

// ------------------------------
// Register
// ------------------------------
export const register = async (req, res, next) => {
  try {
    const { name, email, password, role } = req.body;

    // Check if user exists
    const { rows: existingUsers } = await pool.query(
      'SELECT * FROM users WHERE email=$1',
      [email]
    );

    if (existingUsers.length > 0) {
      return errorResponse(res, 'Email already registered', 400);
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Insert user
    const { rows } = await pool.query(
      `INSERT INTO users(name, email, password, role, is_active, created_at, updated_at)
       VALUES($1,$2,$3,$4, true, NOW(), NOW())
       RETURNING id, name, email, role, is_active`,
      [name, email, hashedPassword, role || 'employee']
    );

    const user = rows[0];

    // Generate token
    const token = generateToken(user.id);

    return successResponse(res, { user, token }, 'Registration successful', 201);

  } catch (error) {
    next(error);
  }
};

// ------------------------------
// Login
// ------------------------------
export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const { rows } = await pool.query(
      'SELECT * FROM users WHERE email=$1',
      [email]
    );

    const user = rows[0];

    if (!user) return errorResponse(res, 'Invalid credentials', 401);
    if (!user.is_active) return errorResponse(res, 'Account is deactivated', 401);

    // Compare password
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) return errorResponse(res, 'Invalid credentials', 401);

    const token = generateToken(user.id);

    // Remove password from response
    delete user.password;

    return successResponse(res, { user, token }, 'Login successful');

  } catch (error) {
    next(error);
  }
};

// ------------------------------
// Get current user (profile)
// ------------------------------
export const getMe = async (req, res, next) => {
  try {
    const userId = req.user.id;

    const { rows } = await pool.query(
      'SELECT id, name, email, role, is_active FROM users WHERE id=$1',
      [userId]
    );

    const user = rows[0];
    if (!user) return errorResponse(res, 'User not found', 404);

    return successResponse(res, { user }, 'Profile retrieved successfully');

  } catch (error) {
    next(error);
  }
};

// ------------------------------
// Change password
// ------------------------------
export const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const userId = req.user.id;

    const { rows } = await pool.query(
      'SELECT * FROM users WHERE id=$1',
      [userId]
    );

    const user = rows[0];
    if (!user) return errorResponse(res, 'User not found', 404);

    const isPasswordValid = await bcrypt.compare(currentPassword, user.password);
    if (!isPasswordValid) return errorResponse(res, 'Current password is incorrect', 400);

    const hashedPassword = await bcrypt.hash(newPassword, 10);

    await pool.query(
      'UPDATE users SET password=$1, updated_at=NOW() WHERE id=$2',
      [hashedPassword, userId]
    );

    return successResponse(res, null, 'Password changed successfully');

  } catch (error) {
    next(error);
  }
};

// ------------------------------
// Logout
// ------------------------------
export const logout = async (req, res, next) => {
  try {
    // JWT is stateless: client deletes token
    return successResponse(res, null, 'Logged out successfully');
  } catch (error) {
    next(error);
  }
};
