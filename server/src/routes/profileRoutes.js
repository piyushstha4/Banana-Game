import express from 'express';
import { getProfile, updateProfile, changePassword } from '../controllers/profileController.js';
import { authenticate } from '../middleware/auth.js';
import {
  changePasswordValidation,
  updateProfileValidation,
  validate
} from '../middleware/validation.js';

const router = express.Router();

router.get('/', authenticate, getProfile);
router.patch('/', authenticate, updateProfileValidation, validate, updateProfile);
router.patch('/password', authenticate, changePasswordValidation, validate, changePassword);

export default router;
