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

const router = express.Router();

router.post('/start', authenticate, startGame);
router.get('/current', authenticate, getCurrentPuzzle);
router.post('/answer', authenticate, submitAnswer);
router.post('/skip', authenticate, skipPuzzle);
router.post('/complete', authenticate, completeGame);
router.get('/history', authenticate, getGameHistory);
router.get('/stats', authenticate, getGameStats);
router.get('/debug/solution', authenticate, getPuzzleSolutionDebug);

export default router;
