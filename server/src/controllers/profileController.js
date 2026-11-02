import bcrypt from 'bcryptjs';
import { query } from '../config/db.js';
import { sendResponse } from '../utils/helpers.js';

export const getProfile = async (req, res, next) => {
  try {
    const userId = req.user.id;
    
    const users = await query(
      'SELECT id, username, email, created_at FROM users WHERE id = ?',
      [userId]
    );
    
    if (users.length === 0) {
      return sendResponse(res, 404, false, 'User not found');
    }
    
    // Get stats
    const stats = await query(
      `SELECT 
         COUNT(*) as totalGames,
         COALESCE(SUM(correct_answers), 0) as totalCorrect,
         COALESCE(SUM(incorrect_answers), 0) as totalIncorrect,
         COALESCE(SUM(total_attempts), 0) as totalAttempts,
         COALESCE(MAX(score), 0) as bestScore,
         COALESCE(SUM(score), 0) as totalScore
       FROM games WHERE user_id = ? AND status = 'completed'`,
      [userId]
    );
    
    const history = await query(
      `SELECT id, mode, score, correct_answers, incorrect_answers, total_attempts, accuracy, best_streak, completed_at
       FROM games WHERE user_id = ? AND status = 'completed' 
       ORDER BY completed_at DESC LIMIT 5`,
      [userId]
    );
    
    return sendResponse(res, 200, true, 'Profile retrieved', {
      user: users[0],
      stats: stats[0],
      recentGames: history
    });
  } catch (error) {
    next(error);
  }
};

export const updateProfile = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { username } = req.body;
    
    if (!username) {
      return sendResponse(res, 400, false, 'Username is required');
    }
    
    // Check if username taken
    const existing = await query(
      'SELECT id FROM users WHERE username = ? AND id != ?',
      [username, userId]
    );
    
    if (existing.length > 0) {
      return sendResponse(res, 400, false, 'Username already taken');
    }
    
    await query('UPDATE users SET username = ? WHERE id = ?', [username, userId]);
    
    return sendResponse(res, 200, true, 'Profile updated', { username });
  } catch (error) {
    next(error);
  }
};

export const changePassword = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { currentPassword, newPassword } = req.body;
    
    const users = await query('SELECT password_hash FROM users WHERE id = ?', [userId]);
    if (users.length === 0) {
      return sendResponse(res, 404, false, 'User not found');
    }
    
    const isValid = await bcrypt.compare(currentPassword, users[0].password_hash);
    if (!isValid) {
      return sendResponse(res, 400, false, 'Current password is incorrect');
    }
    
    const salt = await bcrypt.genSalt(10);
    const password_hash = await bcrypt.hash(newPassword, salt);
    
    await query('UPDATE users SET password_hash = ? WHERE id = ?', [password_hash, userId]);
    
    return sendResponse(res, 200, true, 'Password changed successfully');
  } catch (error) {
    next(error);
  }
};
