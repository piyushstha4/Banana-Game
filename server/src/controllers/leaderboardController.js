import { query } from '../config/db.js';
import { sendResponse } from '../utils/helpers.js';

export const getLeaderboard = async (req, res, next) => {
  try {
    const limit = parseInt(req.query.limit) || 50;
    const offset = parseInt(req.query.offset) || 0;
    
    const leaderboard = await query(
      `SELECT 
         u.id,
         u.username,
         COALESCE(SUM(g.score), 0) as totalPoints,
         COALESCE(SUM(g.correct_answers), 0) as puzzlesSolved,
         COALESCE(SUM(g.total_attempts), 0) as totalAttempts,
         CASE 
           WHEN COALESCE(SUM(g.total_attempts), 0) = 0 THEN 0
           ELSE ROUND((COALESCE(SUM(g.correct_answers), 0) * 100.0 / SUM(g.total_attempts)), 2)
         END as accuracy
       FROM users u
       LEFT JOIN games g ON u.id = g.user_id AND g.status = 'completed'
       GROUP BY u.id, u.username
       HAVING totalAttempts > 0
       ORDER BY totalPoints DESC, accuracy DESC
       LIMIT ? OFFSET ?`,
      [limit, offset]
    );
    
    // Add ranks
    const rankedLeaderboard = leaderboard.map((entry, index) => ({
      rank: offset + index + 1,
      ...entry
    }));
    
    return sendResponse(res, 200, true, 'Leaderboard retrieved', { leaderboard: rankedLeaderboard });
  } catch (error) {
    next(error);
  }
};

export const getMyRank = async (req, res, next) => {
  try {
    const userId = req.user.id;
    
    const result = await query(
      `SELECT 
         (SELECT COUNT(DISTINCT u2.id) + 1
          FROM users u2
          LEFT JOIN games g2 ON u2.id = g2.user_id AND g2.status = 'completed'
          GROUP BY u2.id
          HAVING COALESCE(SUM(g2.score), 0) > COALESCE(SUM(g.score), 0)
             OR (COALESCE(SUM(g2.score), 0) = COALESCE(SUM(g.score), 0) 
                 AND COALESCE(SUM(g2.correct_answers)*100.0/SUM(g2.total_attempts), 0) > 
                     COALESCE(SUM(g.correct_answers)*100.0/SUM(g.total_attempts), 0))
         ) as rank,
         COALESCE(SUM(g.score), 0) as totalPoints,
         COALESCE(SUM(g.correct_answers), 0) as puzzlesSolved
       FROM users u
       LEFT JOIN games g ON u.id = g.user_id AND g.status = 'completed'
       WHERE u.id = ?`,
      [userId]
    );
    
    return sendResponse(res, 200, true, 'Rank retrieved', { rank: result[0] });
  } catch (error) {
    next(error);
  }
};
