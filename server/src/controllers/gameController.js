import { query, getConnection } from '../config/db.js';
import { fetchBananaPuzzle } from '../services/bananaApi.js';
import { sendResponse, calculateAccuracy } from '../utils/helpers.js';

// In-memory store for current puzzles (session-based) - in production use Redis
const puzzleStore = new Map();

// Timed mode is the only supported mode. The server owns the countdown source of truth.
const GAME_MODE = 'timed';
const TIMED_GAME_SECONDS = 60;

// MySQL calculates elapsed time so the server does not depend on the Node process timezone.
const ELAPSED_SECONDS_SQL = 'TIMESTAMPDIFF(SECOND, started_at, NOW())';

const getElapsedSeconds = (game) => {
  const elapsed = Number(game?.elapsed_seconds);
  return Number.isFinite(elapsed) ? Math.max(0, elapsed) : 0;
};

const isTimeUp = (game) => game.mode === GAME_MODE && getElapsedSeconds(game) >= TIMED_GAME_SECONDS;

export const startGame = async (req, res, next) => {
  try {
    const userId = req.user.id;

    // The client never chooses the mode: timed is the only game we offer.
    const result = await query(
      `INSERT INTO games (user_id, mode, status, started_at) VALUES (?, ?, 'active', NOW())`,
      [userId, GAME_MODE]
    );
    
    const gameId = result.insertId;
    
    // Fetch first puzzle
    const puzzle = await fetchBananaPuzzle();
    const puzzleSessionId = puzzle.puzzleId;
    
    // Store puzzle solution server-side
    puzzleStore.set(`${userId}_${gameId}_${puzzleSessionId}`, {
      solution: puzzle.solution,
      gameId,
      userId
    });
    
    return sendResponse(res, 201, true, 'Game started', {
      gameId,
      mode: GAME_MODE,
      durationSeconds: TIMED_GAME_SECONDS,
      puzzle: {
        puzzleSessionId,
        imageUrl: puzzle.question
      }
    });
  } catch (error) {
    next(error);
  }
};

export const getCurrentPuzzle = async (req, res, next) => {
  try {
    const { gameId } = req.query;
    const userId = req.user.id;
    
    if (!gameId) {
      return sendResponse(res, 400, false, 'Game ID required');
    }
    
    // Verify game belongs to user
    const games = await query(
      `SELECT *, ${ELAPSED_SECONDS_SQL} AS elapsed_seconds
       FROM games WHERE id = ? AND user_id = ? AND status = "active"`,
      [gameId, userId]
    );
    
    if (games.length === 0) {
      return sendResponse(res, 404, false, 'Active game not found');
    }

    if (isTimeUp(games[0])) {
      return sendResponse(res, 400, false, 'Time is up for this game');
    }
    
    const puzzle = await fetchBananaPuzzle();
    const puzzleSessionId = puzzle.puzzleId;
    
    puzzleStore.set(`${userId}_${gameId}_${puzzleSessionId}`, {
      solution: puzzle.solution,
      gameId,
      userId
    });
    
    return sendResponse(res, 200, true, 'Puzzle fetched', {
      puzzleSessionId,
      imageUrl: puzzle.question
    });
  } catch (error) {
    next(error);
  }
};

export const submitAnswer = async (req, res, next) => {
  const connection = await getConnection();
  try {
    await connection.beginTransaction();
    
    const { gameId, puzzleSessionId, answer } = req.body;
    const userId = req.user.id;
    
    if (!gameId || !puzzleSessionId || answer === undefined) {
      await connection.rollback();
      return sendResponse(res, 400, false, 'Missing required fields');
    }
    
    // Verify game belongs to user
    const [games] = await connection.execute(
      `SELECT *, ${ELAPSED_SECONDS_SQL} AS elapsed_seconds
       FROM games WHERE id = ? AND user_id = ? AND status = "active"`,
      [gameId, userId]
    );
    
    if (games.length === 0) {
      await connection.rollback();
      return sendResponse(res, 404, false, 'Active game not found');
    }

    if (isTimeUp(games[0])) {
      await connection.rollback();
      return sendResponse(res, 400, false, 'Time is up for this game');
    }
    
    // Check if already answered this puzzle
    const [existingAttempts] = await connection.execute(
      'SELECT id FROM game_attempts WHERE game_id = ? AND puzzle_session_id = ?',
      [gameId, puzzleSessionId]
    );
    
    if (existingAttempts.length > 0) {
      await connection.rollback();
      return sendResponse(res, 400, false, 'Puzzle already attempted');
    }
    
    // Get solution from store
    const storeKey = `${userId}_${gameId}_${puzzleSessionId}`;
    const puzzleData = puzzleStore.get(storeKey);
    
    if (!puzzleData) {
      await connection.rollback();
      return sendResponse(res, 400, false, 'Invalid or expired puzzle session');
    }
    
    const userAnswer = parseInt(answer);
    const isCorrect = userAnswer === parseInt(puzzleData.solution);
    const pointsAwarded = isCorrect ? 10 : 0;
    
    // Record attempt
    await connection.execute(
      `INSERT INTO game_attempts (game_id, user_id, puzzle_session_id, is_correct, points_awarded, time_taken_seconds) 
       VALUES (?, ?, ?, ?, ?, 0)`,
      [gameId, userId, puzzleSessionId, isCorrect ? 1 : 0, pointsAwarded]
    );
    
    // Update game stats
    const game = games[0];
    const newCorrect = game.correct_answers + (isCorrect ? 1 : 0);
    const newIncorrect = game.incorrect_answers + (isCorrect ? 0 : 1);
    const newTotal = game.total_attempts + 1;
    const newScore = game.score + pointsAwarded;
    const newAccuracy = calculateAccuracy(newCorrect, newTotal);
    
    // Calculate streak
    const [recentAttempts] = await connection.execute(
      `SELECT is_correct FROM game_attempts WHERE game_id = ? ORDER BY created_at DESC LIMIT 10`,
      [gameId]
    );
    
    let bestStreak = game.best_streak;
    let currentStreak = 0;
    for (let i = 0; i < recentAttempts.length; i++) {
      if (recentAttempts[i].is_correct === 1) {
        currentStreak++;
      } else {
        break;
      }
    }
    if (currentStreak > bestStreak) {
      bestStreak = currentStreak;
    }
    
    await connection.execute(
      `UPDATE games SET correct_answers = ?, incorrect_answers = ?, total_attempts = ?, 
       score = ?, accuracy = ?, best_streak = ? WHERE id = ?`,
      [newCorrect, newIncorrect, newTotal, newScore, newAccuracy, bestStreak, gameId]
    );
    
    // Remove from store
    puzzleStore.delete(storeKey);
    
    await connection.commit();
    
    return sendResponse(res, 200, true, isCorrect ? 'Correct answer!' : 'Incorrect answer', {
      isCorrect,
      solution: puzzleData.solution,
      pointsAwarded,
      score: newScore,
      correctAnswers: newCorrect,
      incorrectAnswers: newIncorrect,
      totalAttempts: newTotal,
      accuracy: newAccuracy,
      bestStreak
    });
  } catch (error) {
    await connection.rollback();
    next(error);
  } finally {
    connection.release();
  }
};

export const skipPuzzle = async (req, res, next) => {
  try {
    const { gameId, puzzleSessionId } = req.body;
    const userId = req.user.id;
    
    const storeKey = `${userId}_${gameId}_${puzzleSessionId}`;
    puzzleStore.delete(storeKey);
    
    return sendResponse(res, 200, true, 'Puzzle skipped');
  } catch (error) {
    next(error);
  }
};

export const completeGame = async (req, res, next) => {
  try {
    const { gameId } = req.body;
    const userId = req.user.id;

    const activeGames = await query(
      `SELECT *, ${ELAPSED_SECONDS_SQL} AS elapsed_seconds
       FROM games WHERE id = ? AND user_id = ? AND status = 'active'`,
      [gameId, userId]
    );

    if (activeGames.length === 0) {
      return sendResponse(res, 404, false, 'Active game not found');
    }

    // Derive the duration from the server-side start time so the client cannot inflate it.
    const durationSeconds = Math.min(TIMED_GAME_SECONDS, getElapsedSeconds(activeGames[0]));

    await query(
      `UPDATE games
       SET status = 'completed', completed_at = NOW(), duration_seconds = ?
       WHERE id = ? AND user_id = ? AND status = 'active'`,
      [durationSeconds, gameId, userId]
    );

    // Drop any unused puzzle answers for this game.
    for (const key of puzzleStore.keys()) {
      if (key.startsWith(`${userId}_${gameId}_`)) {
        puzzleStore.delete(key);
      }
    }

    const games = await query('SELECT * FROM games WHERE id = ?', [gameId]);

    return sendResponse(res, 200, true, 'Game completed', { game: games[0] });
  } catch (error) {
    next(error);
  }
};

export const getGameHistory = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const limit = parseInt(req.query.limit) || 10;
    
    const history = await query(
      `SELECT * FROM games WHERE user_id = ? AND status = 'completed' 
       ORDER BY completed_at DESC LIMIT ?`,
      [userId, limit]
    );
    
    return sendResponse(res, 200, true, 'Game history retrieved', { history });
  } catch (error) {
    next(error);
  }
};

export const getGameStats = async (req, res, next) => {
  try {
    const userId = req.user.id;
    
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
    
    const totalAttempts = stats[0].totalAttempts || 0;
    const totalCorrect = stats[0].totalCorrect || 0;
    const accuracy = calculateAccuracy(totalCorrect, totalAttempts);
    
    return sendResponse(res, 200, true, 'Stats retrieved', {
      totalGames: stats[0].totalGames || 0,
      totalCorrect,
      totalIncorrect: stats[0].totalIncorrect || 0,
      totalAttempts,
      bestScore: stats[0].bestScore || 0,
      totalScore: stats[0].totalScore || 0,
      accuracy
    });
  } catch (error) {
    next(error);
  }
};

export const getPuzzleSolutionDebug = async (req, res, next) => {
  try {
    if (process.env.NODE_ENV === 'production') {
      return sendResponse(res, 403, false, 'Not available in production');
    }
    const { gameId, puzzleSessionId } = req.query;
    const userId = req.user.id;
    const storeKey = `${userId}_${gameId}_${puzzleSessionId}`;
    const puzzleData = puzzleStore.get(storeKey);
    if (!puzzleData) {
      return sendResponse(res, 404, false, 'Puzzle not found or expired');
    }
    return sendResponse(res, 200, true, 'Solution retrieved', { solution: puzzleData.solution });
  } catch (error) {
    next(error);
  }
};
