import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../services/api';
import { Play, SkipForward, RotateCcw, Lightbulb, Send, Timer, Trophy, Target, BarChart3, Award, AlertTriangle } from 'lucide-react';
import toast from 'react-hot-toast';
import LoadingSpinner from '../components/LoadingSpinner';

// Answer debugging is opt-in and only available in development builds.
// Set VITE_SHOW_ANSWERS=true in client/.env to enable it locally.
const SHOW_ANSWER_DEBUG =
  import.meta.env.DEV && import.meta.env.VITE_SHOW_ANSWERS === 'true';

const Game = () => {
  const navigate = useNavigate();
  const [gameId, setGameId] = useState(null);
  const [puzzle, setPuzzle] = useState(null);
  const [answer, setAnswer] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [gameStats, setGameStats] = useState({
    score: 0,
    correctAnswers: 0,
    incorrectAnswers: 0,
    totalAttempts: 0,
    accuracy: 0,
    bestStreak: 0
  });
  const [mode, setMode] = useState('classic');
  const [gameStarted, setGameStarted] = useState(false);
  const [completedGame, setCompletedGame] = useState(null);
  const [puzzleError, setPuzzleError] = useState(null);

  const logPuzzleAnswer = async (puzzleData) => {
    if (!SHOW_ANSWER_DEBUG) return;
    try {
      if (!gameId || !puzzleData?.puzzleSessionId) return;
      const res = await api.get(`/games/debug/solution?gameId=${gameId}&puzzleSessionId=${puzzleData.puzzleSessionId}`);
      if (res.data?.success) {
        console.log('%c[Banana Debug] Puzzle answer:', 'color: #FFD93D; font-weight: bold;', res.data.data.solution);
      }
    } catch (err) {
      // Silently ignore in case endpoint not available
    }
  };

  const startGame = async (selectedMode = 'classic') => {
    setLoading(true);
    try {
      const response = await api.post('/games/start', { mode: selectedMode });
      if (response.data.success) {
        setGameId(response.data.data.gameId);
        setPuzzle(response.data.data.puzzle);
        setMode(response.data.data.mode);
        setCompletedGame(null);
        setGameStarted(true);
        setGameStats({
          score: 0,
          correctAnswers: 0,
          incorrectAnswers: 0,
          totalAttempts: 0,
          accuracy: 0,
          bestStreak: 0
        });
        setAnswer('');
        toast.success('Game started!');
        setPuzzleError(null);
        logPuzzleAnswer(response.data.data.puzzle);
      }
    } catch (error) {
      const message = error.response?.data?.message
        || 'The puzzle service could not be reached. Please check your connection and try again.';
      setPuzzleError(message);
      toast.error('Failed to start game');
    } finally {
      setLoading(false);
    }
  };

  const fetchNewPuzzle = async () => {
    if (!gameId) return;
    setLoading(true);
    try {
      const response = await api.get(`/games/current?gameId=${gameId}`);
      if (response.data.success) {
        setPuzzle(response.data.data);
        setAnswer('');
        setPuzzleError(null);
        logPuzzleAnswer(response.data.data);
      }
    } catch (error) {
      const message = error.response?.data?.message
        || 'The puzzle service could not be reached. Please check your connection and try again.';
      setPuzzleError(message);
      toast.error('Failed to fetch puzzle');
    } finally {
      setLoading(false);
    }
  };

  const retryPuzzle = () => {
    setPuzzleError(null);
    if (gameId) {
      fetchNewPuzzle();
    } else {
      startGame(mode);
    }
  };

  const submitAnswer = async (e) => {
    e.preventDefault();
    if (!answer || submitting) return;
    
    setSubmitting(true);
    try {
      const response = await api.post('/games/answer', {
        gameId,
        puzzleSessionId: puzzle.puzzleSessionId,
        answer: parseInt(answer)
      });
      
      if (response.data.success) {
        const data = response.data.data;
        setGameStats({
          score: data.score,
          correctAnswers: data.correctAnswers,
          incorrectAnswers: data.incorrectAnswers,
          totalAttempts: data.totalAttempts,
          accuracy: data.accuracy,
          bestStreak: data.bestStreak
        });
        
        if (data.isCorrect) {
          toast.success(`Correct! +${data.pointsAwarded} points`);
        } else {
          toast.error(`Incorrect! Answer was ${data.solution}`);
        }
        
        // Fetch next puzzle
        setTimeout(() => {
          fetchNewPuzzle();
        }, 1500);
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to submit answer');
    } finally {
      setSubmitting(false);
    }
  };

  const skipPuzzle = async () => {
    if (!gameId || !puzzle) return;
    try {
      await api.post('/games/skip', {
        gameId,
        puzzleSessionId: puzzle.puzzleSessionId
      });
      toast('Puzzle skipped');
      fetchNewPuzzle();
    } catch (error) {
      toast.error('Failed to skip puzzle');
    }
  };

  const completeGame = async () => {
    if (!gameId) return;
    try {
      const response = await api.post('/games/complete', { gameId });
      if (response.data.success) {
        setCompletedGame(response.data.data.game);
        toast.success('Game completed!');
      }
    } catch (error) {
      toast.error('Failed to complete game');
    }
  };

  const playAgain = () => {
    setCompletedGame(null);
    setGameStarted(false);
    setGameId(null);
    setPuzzle(null);
    setAnswer('');
    setSubmitting(false);
    setLoading(false);
    setPuzzleError(null);
    setGameStats({
      score: 0,
      correctAnswers: 0,
      incorrectAnswers: 0,
      totalAttempts: 0,
      accuracy: 0,
      bestStreak: 0
    });
  };

  if (completedGame) {
    const totalAttempts = completedGame.total_attempts ?? gameStats.totalAttempts;
    const correctAnswers = completedGame.correct_answers ?? gameStats.correctAnswers;
    const incorrectAnswers = completedGame.incorrect_answers ?? gameStats.incorrectAnswers;
    const accuracy = completedGame.accuracy ?? gameStats.accuracy;
    const finalScore = completedGame.score ?? gameStats.score;
    const bestStreak = completedGame.best_streak ?? gameStats.bestStreak;

    return (
      <div className="min-h-screen py-8 px-4">
        <div className="max-w-3xl mx-auto">
          <div className="text-center mb-8">
            <Trophy className="h-16 w-16 text-banana-yellow mx-auto mb-4" />
            <h2 className="text-4xl font-bold gradient-text mb-2">Game Summary</h2>
            <p className="text-gray-300">Great effort! Here’s how you did.</p>
          </div>

          <div className="card p-6 mb-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="bg-navy-dark bg-opacity-40 rounded-lg p-4 border border-purple-bright border-opacity-20">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-400 text-sm">Final Score</p>
                    <p className="text-3xl font-bold text-banana-yellow">{finalScore}</p>
                  </div>
                  <Award className="h-10 w-10 text-banana-yellow" />
                </div>
              </div>

              <div className="bg-navy-dark bg-opacity-40 rounded-lg p-4 border border-purple-bright border-opacity-20">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-400 text-sm">Accuracy</p>
                    <p className="text-3xl font-bold text-green-400">{accuracy}%</p>
                  </div>
                  <BarChart3 className="h-10 w-10 text-green-400" />
                </div>
              </div>

              <div className="bg-navy-dark bg-opacity-40 rounded-lg p-4 border border-purple-bright border-opacity-20">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-400 text-sm">Correct Answers</p>
                    <p className="text-3xl font-bold text-white">{correctAnswers}</p>
                  </div>
                  <Target className="h-10 w-10 text-purple-bright" />
                </div>
              </div>

              <div className="bg-navy-dark bg-opacity-40 rounded-lg p-4 border border-purple-bright border-opacity-20">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-400 text-sm">Incorrect Answers</p>
                    <p className="text-3xl font-bold text-red-400">{incorrectAnswers}</p>
                  </div>
                  <Target className="h-10 w-10 text-red-400" />
                </div>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="bg-navy-dark bg-opacity-30 rounded-lg p-4 text-center border border-purple-bright border-opacity-20">
                <p className="text-gray-400 text-sm">Best Streak</p>
                <p className="text-2xl font-bold text-white">{bestStreak}</p>
              </div>
              <div className="bg-navy-dark bg-opacity-30 rounded-lg p-4 text-center border border-purple-bright border-opacity-20">
                <p className="text-gray-400 text-sm">Total Attempts</p>
                <p className="text-2xl font-bold text-white">{totalAttempts}</p>
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <button onClick={playAgain} className="btn-primary flex items-center justify-center space-x-2">
              <Play className="h-5 w-5" />
              <span>Play Again</span>
            </button>
            <Link to="/leaderboard" className="btn-secondary flex items-center justify-center space-x-2">
              <Trophy className="h-5 w-5" />
              <span>Leaderboard</span>
            </Link>
            <Link to="/dashboard" className="btn-secondary flex items-center justify-center space-x-2">
              <BarChart3 className="h-5 w-5" />
              <span>Dashboard</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!gameStarted) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <div className="max-w-md w-full">
          <div className="text-center mb-8">
            <Play className="h-16 w-16 text-banana-yellow mx-auto mb-4" />
            <h2 className="text-3xl font-bold gradient-text mb-2">Start Your Game</h2>
            <p className="text-gray-300">Choose your game mode</p>
          </div>

          <div className="card p-6 space-y-4">
            {puzzleError && (
              <div className="flex items-start space-x-3 bg-red-500 bg-opacity-10 border border-red-400 border-opacity-40 rounded-lg p-3">
                <AlertTriangle className="h-5 w-5 text-red-400 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-white text-sm font-semibold">Could not start a game</p>
                  <p className="text-gray-300 text-xs mt-1">{puzzleError}</p>
                </div>
              </div>
            )}
            <button
              onClick={() => startGame('classic')}
              disabled={loading}
              className="w-full btn-primary flex items-center justify-center space-x-2"
            >
              <Play className="h-5 w-5" />
              <span>Classic Mode</span>
            </button>
            <p className="text-gray-400 text-sm text-center">Solve puzzles at your own pace</p>

            <button
              onClick={() => startGame('timed')}
              disabled={loading}
              className="w-full btn-secondary flex items-center justify-center space-x-2"
            >
              <Timer className="h-5 w-5" />
              <span>Timed Mode (Coming Soon)</span>
            </button>
            <p className="text-gray-400 text-sm text-center">Race against time</p>

            <button
              onClick={() => startGame('practice')}
              disabled={loading}
              className="w-full btn-secondary flex items-center justify-center space-x-2"
            >
              <RotateCcw className="h-5 w-5" />
              <span>Practice Mode</span>
            </button>
            <p className="text-gray-400 text-sm text-center">No impact on leaderboard</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen py-8 px-4">
      <div className="max-w-4xl mx-auto">
        {/* Game Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <div className="card p-4 text-center">
            <p className="text-gray-400 text-xs">Score</p>
            <p className="text-2xl font-bold text-banana-yellow">{gameStats.score}</p>
          </div>
          <div className="card p-4 text-center">
            <p className="text-gray-400 text-xs">Correct</p>
            <p className="text-2xl font-bold text-green-400">{gameStats.correctAnswers}</p>
          </div>
          <div className="card p-4 text-center">
            <p className="text-gray-400 text-xs">Incorrect</p>
            <p className="text-2xl font-bold text-red-400">{gameStats.incorrectAnswers}</p>
          </div>
          <div className="card p-4 text-center">
            <p className="text-gray-400 text-xs">Accuracy</p>
            <p className="text-2xl font-bold text-white">{gameStats.accuracy}%</p>
          </div>
        </div>

        {/* Puzzle Card */}
        <div className="card p-6 mb-6">
          <h2 className="text-2xl font-bold text-white mb-4 text-center">
            Find the Missing Number
          </h2>
          
          {loading && !puzzle ? (
            <div className="text-center py-12">
              <div className="animate-spin rounded-full h-12 w-12 border-b-4 border-banana-yellow mx-auto mb-4"></div>
              <p className="text-white">Loading puzzle...</p>
            </div>
          ) : puzzleError ? (
            <div className="text-center py-10">
              <AlertTriangle className="h-12 w-12 text-red-400 mx-auto mb-4" />
              <p className="text-white font-semibold mb-2">Puzzle service unavailable</p>
              <p className="text-gray-400 text-sm mb-5 max-w-md mx-auto">{puzzleError}</p>
              <button
                type="button"
                onClick={retryPuzzle}
                disabled={loading}
                className="btn-primary inline-flex items-center justify-center space-x-2 disabled:opacity-50"
              >
                <RotateCcw className="h-5 w-5" />
                <span>Try Again</span>
              </button>
            </div>
          ) : puzzle ? (
            <div className="space-y-6">
              <div className="bg-white rounded-lg p-4 flex justify-center">
                <img 
                  src={puzzle.imageUrl} 
                  alt="Puzzle" 
                  className="max-w-full h-auto max-h-96"
                  onError={(e) => {
                    e.target.src = 'https://via.placeholder.com/400x300/FFD93D/000000?text=Puzzle+Loading+Error';
                  }}
                />
              </div>

              <form onSubmit={submitAnswer} className="space-y-4">
                <div>
                  <label className="block text-white text-center mb-2">
                    Enter the missing digit:
                  </label>
                  <input
                    type="number"
                    value={answer}
                    onChange={(e) => setAnswer(e.target.value)}
                    className="input-field max-w-xs mx-auto text-center text-2xl"
                    min="0"
                    max="9"
                    placeholder="?"
                    disabled={submitting}
                  />
                </div>

                <div className="flex flex-col sm:flex-row gap-3 justify-center">
                  <button
                    type="submit"
                    disabled={!answer || submitting}
                    className="btn-primary flex items-center justify-center space-x-2 disabled:opacity-50"
                  >
                    <Send className="h-5 w-5" />
                    <span>{submitting ? 'Submitting...' : 'Submit Answer'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={skipPuzzle}
                    disabled={loading}
                    className="btn-secondary flex items-center justify-center space-x-2"
                  >
                    <SkipForward className="h-5 w-5" />
                    <span>Skip Puzzle</span>
                  </button>
                  <button
                    type="button"
                    onClick={fetchNewPuzzle}
                    disabled={loading}
                    className="btn-secondary flex items-center justify-center space-x-2"
                  >
                    <RotateCcw className="h-5 w-5" />
                    <span>New Puzzle</span>
                  </button>
                </div>
              </form>
            </div>
          ) : null}
        </div>

        {/* Game Actions */}
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <button
            onClick={completeGame}
            className="btn-secondary flex items-center justify-center space-x-2"
          >
            <Trophy className="h-5 w-5" />
            <span>Complete Game</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default Game;
