import express from 'express';
import { 
  startGame, 
  getCurrentPuzzle, 
  submitAnswer, 
  skipPuzzle, 
  completeGame, 
  getGameHistory, 
  getGameStats,
  getPuzzleSolutionDebug
} from '../controllers/gameController.js';
import { authenticate } from '../middleware/auth.js';
import {
  startGameValidation,
  answerValidation,
  skipPuzzleValidation,
  completeGameValidation,
  currentPuzzleValidation,
  validate
} from '../middleware/validation.js';

const router = express.Router();

router.post('/start', authenticate, startGameValidation, validate, startGame);
router.get('/current', authenticate, currentPuzzleValidation, validate, getCurrentPuzzle);
router.post('/answer', authenticate, answerValidation, validate, submitAnswer);
router.post('/skip', authenticate, skipPuzzleValidation, validate, skipPuzzle);
router.post('/complete', authenticate, completeGameValidation, validate, completeGame);
router.get('/history', authenticate, getGameHistory);
router.get('/stats', authenticate, getGameStats);
router.get('/debug/solution', authenticate, getPuzzleSolutionDebug);

export default router;
