import express from 'express';
import { sendResponse } from '../utils/helpers.js';

const router = express.Router();

router.get('/', (req, res) => {
  return sendResponse(res, 200, true, 'Server is healthy', {
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

export default router;
