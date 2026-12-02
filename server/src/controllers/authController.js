import bcrypt from 'bcryptjs';
import { query } from '../config/db.js';
import { generateToken, getCookieOptions, COOKIE_NAME } from '../utils/jwt.js';
import { sendResponse } from '../utils/helpers.js';

export const register = async (req, res, next) => {
  try {
    const { username, email, password } = req.body;
    
    // Check for existing user
    const existingUsers = await query(
      'SELECT id FROM users WHERE username = ? OR email = ?',
      [username, email]
    );
    
    if (existingUsers.length > 0) {
      return sendResponse(res, 400, false, 'Username or email already exists');
    }
    
    // Hash password
    const salt = await bcrypt.genSalt(10);
    const password_hash = await bcrypt.hash(password, salt);
    
    // Create user
    const result = await query(
      'INSERT INTO users (username, email, password_hash) VALUES (?, ?, ?)',
      [username, email, password_hash]
    );
    
    const userId = result.insertId;
    
    // Generate token and set cookie
    const token = generateToken({ id: userId, username, email });
    res.cookie(COOKIE_NAME, token, getCookieOptions());
    
    // Set session
    if (req.session) {
      req.session.userId = userId;
      req.session.username = username;
    }
    
    return sendResponse(res, 201, true, 'Registration successful', {
      user: { id: userId, username, email }
    });
  } catch (error) {
    next(error);
  }
};

export const login = async (req, res, next) => {
  try {
    const { identifier, password } = req.body;
    
    // Find user by email or username
    const users = await query(
      'SELECT id, username, email, password_hash FROM users WHERE email = ? OR username = ?',
      [identifier, identifier]
    );
    
    if (users.length === 0) {
      return sendResponse(res, 401, false, 'Invalid credentials');
    }
    
    const user = users[0];
    
    // Verify password
    const isValidPassword = await bcrypt.compare(password, user.password_hash);
    if (!isValidPassword) {
      return sendResponse(res, 401, false, 'Invalid credentials');
    }
    
    // Generate token and set cookie
    const token = generateToken({ id: user.id, username: user.username, email: user.email });
    res.cookie(COOKIE_NAME, token, getCookieOptions());
    
    // Set session
    if (req.session) {
      req.session.userId = user.id;
      req.session.username = user.username;
      req.session.email = user.email;
    }
    
    return sendResponse(res, 200, true, 'Login successful', {
      user: { id: user.id, username: user.username, email: user.email }
    });
  } catch (error) {
    next(error);
  }
};

export const logout = async (req, res) => {
  res.clearCookie(COOKIE_NAME, { path: '/' });
  if (req.session) {
    req.session.destroy((err) => {
      if (err) {
        console.error('Session destroy error:', err);
      }
    });
  }
  res.clearCookie(process.env.SESSION_NAME || 'banana_session', { path: '/' });
  return sendResponse(res, 200, true, 'Logout successful');
};

export const me = async (req, res, next) => {
  try {
    const users = await query(
      'SELECT id, username, email, created_at FROM users WHERE id = ?',
      [req.user.id]
    );
    
    if (users.length === 0) {
      return sendResponse(res, 404, false, 'User not found');
    }
    
    return sendResponse(res, 200, true, 'User retrieved', { user: users[0] });
  } catch (error) {
    next(error);
  }
};
