import { body, query, validationResult } from 'express-validator';
import { sendResponse } from '../utils/helpers.js';

export const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const errorMessages = errors.array().map(err => err.msg);
    return sendResponse(res, 400, false, errorMessages[0] || 'Validation failed');
  }
  next();
};

export const registerValidation = [
  body('username')
    .trim()
    .isLength({ min: 3, max: 50 })
    .withMessage('Username must be between 3 and 50 characters')
    .matches(/^[a-zA-Z0-9_]+$/)
    .withMessage('Username can only contain letters, numbers, and underscores'),
  body('email')
    .trim()
    .isEmail()
    .withMessage('Please provide a valid email')
    .normalizeEmail(),
  body('password')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters long'),
  body('confirmPassword')
    .custom((value, { req }) => {
      if (value !== req.body.password) {
        throw new Error('Passwords do not match');
      }
      return true;
    })
];

export const loginValidation = [
  body('identifier')
    .trim()
    .notEmpty()
    .withMessage('Email or username is required'),
  body('password')
    .notEmpty()
    .withMessage('Password is required')
];

export const changePasswordValidation = [
  body('currentPassword')
    .notEmpty()
    .withMessage('Current password is required'),
  body('newPassword')
    .isLength({ min: 6 })
    .withMessage('New password must be at least 6 characters long')
];

export const updateProfileValidation = [
  body('username')
    .trim()
    .isLength({ min: 3, max: 50 })
    .withMessage('Username must be between 3 and 50 characters')
    .matches(/^[a-zA-Z0-9_]+$/)
    .withMessage('Username can only contain letters, numbers, and underscores')
];

// Game input validation - never trust values sent by the client
export const startGameValidation = [
  body('mode')
    .optional()
    .isIn(['timed'])
    .withMessage('Only timed mode is available')
];

export const answerValidation = [
  body('gameId')
    .isInt({ min: 1 })
    .withMessage('A valid game ID is required')
    .toInt(),
  body('puzzleSessionId')
    .isString()
    .trim()
    .isLength({ min: 1, max: 64 })
    .withMessage('A valid puzzle session ID is required'),
  body('answer')
    .isInt({ min: 0, max: 9 })
    .withMessage('Answer must be a single digit between 0 and 9')
    .toInt()
];

export const skipPuzzleValidation = [
  body('gameId')
    .isInt({ min: 1 })
    .withMessage('A valid game ID is required')
    .toInt(),
  body('puzzleSessionId')
    .isString()
    .trim()
    .isLength({ min: 1, max: 64 })
    .withMessage('A valid puzzle session ID is required')
];

export const completeGameValidation = [
  body('gameId')
    .isInt({ min: 1 })
    .withMessage('A valid game ID is required')
    .toInt(),
  // Accepted for API compatibility; the server recomputes the duration from started_at.
  body('duration_seconds')
    .optional()
    .isInt({ min: 0, max: 60 })
    .withMessage('Duration must be between 0 and 60 seconds')
    .toInt()
];

export const currentPuzzleValidation = [
  query('gameId')
    .isInt({ min: 1 })
    .withMessage('A valid game ID is required')
    .toInt()
];
