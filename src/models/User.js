import pool from '../config/database.js';
import bcrypt from 'bcryptjs';

// ------------------------------
// CREATE TABLE
// ------------------------------
export const initUserTable = async () => {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      name VARCHAR(100) NOT NULL,
      email VARCHAR(255) UNIQUE NOT NULL,
      password VARCHAR(255) NOT NULL,
      role VARCHAR(20) DEFAULT 'employee',
      avatar VARCHAR(255),
      is_active BOOLEAN DEFAULT TRUE,
      reset_password_token VARCHAR(255),
      reset_password_expire TIMESTAMP,
      created_at TIMESTAMP DEFAULT NOW(),
      updated_at TIMESTAMP DEFAULT NOW()
    );
  `);
};

// ------------------------------
// User model object
// ------------------------------
const User = {};

// Create a user (with password hashing)
User.create = async (data) => {
  const hashedPassword = await bcrypt.hash(data.password, 10);
  const result = await pool.query(
    `
      INSERT INTO users 
      (name, email, password, role, avatar, is_active, reset_password_token, reset_password_expire, created_at, updated_at)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,NOW(),NOW())
      RETURNING *;
    `,
    [
      data.name,
      data.email,
      hashedPassword,
      data.role || 'employee',
      data.avatar || null,
      data.isActive ?? true,
      data.resetPasswordToken || null,
      data.resetPasswordExpire || null
    ]
  );
  return result.rows[0];
};

User.findByEmail = async (email) => {
  const result = await pool.query(`SELECT * FROM users WHERE email=$1`, [email]);
  return result.rows[0] || null;
};

User.findById = async (id) => {
  const result = await pool.query(`SELECT * FROM users WHERE id=$1`, [id]);
  return result.rows[0] || null;
};

User.update = async (id, data) => {
  let { name, email, role, avatar, isActive, resetPasswordToken, resetPasswordExpire } = data;
  let password = data.password;
  if (password) password = await bcrypt.hash(password, 10);

  const result = await pool.query(
    `
      UPDATE users
      SET
        name = COALESCE($1,name),
        email = COALESCE($2,email),
        password = COALESCE($3,password),
        role = COALESCE($4,role),
        avatar = COALESCE($5,avatar),
        is_active = COALESCE($6,is_active),
        reset_password_token = COALESCE($7,reset_password_token),
        reset_password_expire = COALESCE($8,reset_password_expire),
        updated_at = NOW()
      WHERE id=$9
      RETURNING *;
    `,
    [name,email,password,role,avatar,isActive,resetPasswordToken,resetPasswordExpire,id]
  );
  return result.rows[0];
};

User.checkPassword = async (enteredPassword, storedPassword) => {
  return await bcrypt.compare(enteredPassword, storedPassword);
};

User.getPublicProfile = (data) => {
  const values = { ...data };
  delete values.password;
  delete values.reset_password_token;
  delete values.reset_password_expire;
  return values;
};

User.associate = (models) => {
  // empty stub
};

export default User;
