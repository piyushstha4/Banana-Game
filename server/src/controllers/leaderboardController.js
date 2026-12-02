import { query } from '../config/db.js';
import { sendResponse } from '../utils/helpers.js';

// Practice games are not competitive, so they must never affect rankings.
const COMPETITIVE_GAMES_JOIN =
  "g.status = 'completed' AND g.mode <> 'practice'";

const LEADERBOARD_SELECT = `
  SELECT
    u.id,
    u.username,
    COALESCE(SUM(g.score), 0) AS totalPoints,
    COALESCE(SUM(g.correct_answers), 0) AS puzzlesSolved,
    COALESCE(SUM(g.total_attempts), 0) AS totalAttempts,
    CASE
      WHEN COALESCE(SUM(g.total_attempts), 0) = 0 THEN 0
      ELSE ROUND((COALESCE(SUM(g.correct_answers), 0) * 100.0) / SUM(g.total_attempts), 2)
    END AS accuracy
  FROM users u
  LEFT JOIN games g ON u.id = g.user_id AND ${COMPETITIVE_GAMES_JOIN}
  GROUP BY u.id, u.username
  HAVING totalAttempts > 0
  ORDER BY totalPoints DESC, accuracy DESC, u.username ASC
`;

export const getLeaderboard = async (req, res, next) => {
  try {
    // Coerce to integers so the values are safe to inline in the LIMIT clause
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 50, 1), 100);
    const offset = Math.max(parseInt(req.query.offset, 10) || 0, 0);

    const rows = await query(`${LEADERBOARD_SELECT} LIMIT ${limit} OFFSET ${offset}`);

    const leaderboard = rows.map((entry, index) => ({
      rank: offset + index + 1,
      ...entry
    }));

    return sendResponse(res, 200, true, 'Leaderboard retrieved', { leaderboard });
  } catch (error) {
    next(error);
  }
};

export const getMyRank = async (req, res, next) => {
  try {
    const userId = req.user.id;

    // Reuse the exact leaderboard ordering so the displayed rank always matches the table
    const rows = await query(LEADERBOARD_SELECT);
    const index = rows.findIndex((entry) => Number(entry.id) === Number(userId));

    if (index === -1) {
      return sendResponse(res, 200, true, 'Rank retrieved', {
        rank: { rank: null, totalPoints: 0, puzzlesSolved: 0 }
      });
    }

    const entry = rows[index];
    return sendResponse(res, 200, true, 'Rank retrieved', {
      rank: {
        rank: index + 1,
        totalPoints: entry.totalPoints,
        puzzlesSolved: entry.puzzlesSolved,
        accuracy: entry.accuracy
      }
    });
  } catch (error) {
    next(error);
  }
};
