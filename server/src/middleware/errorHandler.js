import { sendResponse } from '../utils/helpers.js';

export const errorHandler = (err, req, res, next) => {
  console.error('Error:', err.message);
  
  // Don't expose sensitive errors in production
  const message = process.env.NODE_ENV === 'production' 
    ? 'Internal server error' 
    : err.message;
  
  return sendResponse(res, err.statusCode || 500, false, message);
};

export const notFound = (req, res) => {
  return sendResponse(res, 404, false, 'Route not found');
};
