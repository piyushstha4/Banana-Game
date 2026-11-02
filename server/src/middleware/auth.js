import { verifyToken, COOKIE_NAME } from '../utils/jwt.js';
import { sendResponse } from '../utils/helpers.js';

export const authenticate = (req, res, next) => {
  try {
    const token = req.cookies[COOKIE_NAME] || req.headers.authorization?.split(' ')[1];
    
    if (!token) {
      return sendResponse(res, 401, false, 'Authentication required');
    }

    const decoded = verifyToken(token);
    if (!decoded) {
      return sendResponse(res, 401, false, 'Invalid or expired token');
    }

    req.user = decoded;
    next();
  } catch (error) {
    return sendResponse(res, 401, false, 'Authentication required');
  }
};

export const optionalAuth = (req, res, next) => {
  try {
    const token = req.cookies[COOKIE_NAME] || req.headers.authorization?.split(' ')[1];
    if (token) {
      const decoded = verifyToken(token);
      if (decoded) {
        req.user = decoded;
      }
    }
    next();
  } catch (error) {
    next();
  }
};
