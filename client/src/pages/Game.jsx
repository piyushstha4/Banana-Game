import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { Play, SkipForward, RotateCcw, Send, Timer, Trophy, Target, BarChart3, Award, AlertTriangle, Clock } from 'lucide-react';
import toast from 'react-hot-toast';

// Answer debugging is opt-in and only available in development builds.
// Set VITE_SHOW_ANSWERS=true in client/.env to enable it locally.
const SHOW_ANSWER_DEBUG =
  import.meta.env.DEV && import.meta.env.VITE_SHOW_ANSWERS === 'true';

// Timed mode is the only game mode. Keep this in sync with the server limit.
const GAME_DURATION_SECONDS = 60;
const LOW_TIME_SECONDS = 10;

const EMPTY_STATS = {
  score: 0,
  correctAnswers: 0,
  incorrectAnswers: 0,
  totalAttempts: 0,
  accuracy: 0,
  bestStreak: 0
};

const formatTime = (seconds) => {
  const safeSeconds = Math.max(0, seconds);
  const minutes = Math.floor(safeSeconds / 60);
  const remainder = safeSeconds % 60;
  return `${minutes}:${String(remainder).padStart(2, '0')}`;
};

const Game = () => {
  const [gameId, setGameId] = useState(null);
  const [puzzle, setPuzzle] = useState(null);
  const [answer, setAnswer] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [gameStats, setGameStats] = useState({ ...EMPTY_STATS });
  const [gameStarted, setGameStarted] = useState(false);
  const [completedGame, setCompletedGame] = useState(null);
  const [puzzleError, setPuzzleError] = useState(null);
  const [timeLeft, setTimeLeft] = useState(GAME_DURATION_SECONDS);
  const [completing, setCompleting] = useState(false);
  const [completionError, setCompletionError] = useState(null);

  const startTimeRef = useRef(null);
  const endTimeRef = useRef(null);
  const nextPuzzleTimeoutRef = useRef(null);
  const completionLockRef = useRef(false);
  const finishGameRef = useRef(null);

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

  const isTimeUp = () => Boolean(endTimeRef.current && Date.now() >= endTimeRef.current);

  const finishGame = async (reason = 'manual') => {
    if (!gameId || completionLockRef.current) return;

    completionLockRef.current = true;
    setCompleting(true);
    setCompletionError(null);

    const elapsed = endTimeRef.current
      ? Math.min(GAME_DURATION_SECONDS, Math.max(0, Math.round((Date.now() - startTimeRef.current) / 1000)))
      : GAME_DURATION_SECONDS;

    try {
      const response = await api.post('/games/complete', {
        gameId,
        duration_seconds: elapsed
      });

      if (response.data.success) {
        if (nextPuzzleTimeoutRef.current) clearTimeout(nextPuzzleTimeoutRef.current);
        setCompletedGame(response.data.data.game);
        toast.success(reason === 'timeout' ? "Time's up — score saved!" : 'Game completed!');
      }
    } catch (error) {
      completionLockRef.current = false;
      const message = error.response?.data?.message || 'Failed to complete game';
      setCompletionError(message);
      toast.error(message);
    } finally {
      setCompleting(false);
    }
  };

  // Keep the latest finish handler available to the timer interval without restarting it.
  finishGameRef.current = finishGame;

  useEffect(() => {
    if (!gameStarted || completedGame) return undefined;

    const interval = setInterval(() => {
      const remaining = Math.max(0, Math.ceil((endTimeRef.current - Date.now()) / 1000));
      setTimeLeft(remaining);

      if (remaining === 0 && !completionLockRef.current) {
        clearInterval(interval);
        finishGameRef.current?.('timeout');
      }
    }, 500);

    return () => clearInterval(interval);
  }, [gameStarted, completedGame]);

  useEffect(() => () => {
    if (nextPuzzleTimeoutRef.current) clearTimeout(nextPuzzleTimeoutRef.current);
  }, []);

  const startGame = async () => {
    setLoading(true);
    setCompletionError(null);
    try {
      const response = await api.post('/games/start', { mode: 'timed' });
      if (response.data.success) {
        const now = Date.now();
        startTimeRef.current = now;
        endTimeRef.current = now + GAME_DURATION_SECONDS * 1000;
        completionLockRef.current = false;
        setTimeLeft(GAME_DURATION_SECONDS);
        setGameId(response.data.data.gameId);
        setPuzzle(response.data.data.puzzle);
        setCompletedGame(null);
        setGameStarted(true);
        setGameStats({ ...EMPTY_STATS });
        setAnswer('');
        toast.success('Timed game started — 60 seconds on the clock!');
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
    if (!gameId || completedGame || isTimeUp()) return;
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
      startGame();
    }
  };

  const submitAnswer = async (e) => {
    e.preventDefault();
    if (!answer || submitting || completionLockRef.current || isTimeUp()) return;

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

        // Load the next puzzle shortly after feedback, unless time has run out.
        nextPuzzleTimeoutRef.current = setTimeout(() => {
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
    if (!gameId || !puzzle || completionLockRef.current || isTimeUp()) return;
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

  const playAgain = () => {
    if (nextPuzzleTimeoutRef.current) clearTimeout(nextPuzzleTimeoutRef.current);
    completionLockRef.current = false;
    startTimeRef.current = null;
    endTimeRef.current = null;
    setCompletedGame(null);
    setGameStarted(false);
    setGameId(null);
    setPuzzle(null);
    setAnswer('');
    setSubmitting(false);
    setLoading(false);
    setPuzzleError(null);
    setCompletionError(null);
    setCompleting(false);
    setTimeLeft(GAME_DURATION_SECONDS);
    setGameStats({ ...EMPTY_STATS });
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
            <p className="text-gray-300">Great effort! Your score has been saved to the leaderboard.</p>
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

            <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-navy-dark bg-opacity-30 rounded-lg p-4 text-center border border-purple-bright border-opacity-20">
                <p className="text-gray-400 text-sm">Best Streak</p>
                <p className="text-2xl font-bold text-white">{bestStreak}</p>
              </div>
              <div className="bg-navy-dark bg-opacity-30 rounded-lg p-4 text-center border border-purple-bright border-opacity-20">
                <p className="text-gray-400 text-sm">Total Attempts</p>
                <p className="text-2xl font-bold text-white">{totalAttempts}</p>
              </div>
              <div className="bg-navy-dark bg-opacity-30 rounded-lg p-4 text-center border border-purple-bright border-opacity-20">
                <p className="text-gray-400 text-sm">Time Played</p>
                <p className="text-2xl font-bold text-white">{completedGame.duration_seconds ?? 0}s</p>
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
            <Timer className="h-16 w-16 text-banana-yellow mx-auto mb-4" />
            <h2 className="text-3xl font-bold gradient-text mb-2">Timed Challenge</h2>
            <p className="text-gray-300">
              You have {GAME_DURATION_SECONDS} seconds. Solve as many puzzles as you can —
              every correct answer is worth 10 points.
            </p>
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
              onClick={startGame}
              disabled={loading}
              className="w-full btn-primary flex items-center justify-center space-x-2 disabled:opacity-50"
            >
              <Timer className="h-5 w-5" />
              <span>{loading ? 'Starting...' : 'Start Timed Game'}</span>
            </button>
            <p className="text-gray-400 text-sm text-center">
              Your completed score is saved to the leaderboard.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const lowTime = timeLeft <= LOW_TIME_SECONDS;
  const inputDisabled = submitting || completing || timeLeft === 0;

  return (
    <div className="min-h-screen py-8 px-4">
      <div className="max-w-4xl mx-auto">
        {/* Countdown */}
        <div className="card p-4 mb-6">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center space-x-2">
              <Timer className={`h-6 w-6 ${lowTime ? 'text-red-400' : 'text-banana-yellow'}`} />
              <span className="text-gray-300 text-sm">Time remaining</span>
            </div>
            <span className={`text-2xl font-bold ${lowTime ? 'text-red-400' : 'text-white'}`}>
              {formatTime(timeLeft)}
            </span>
          </div>
          <div className="w-full bg-navy-dark rounded-full h-2 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${lowTime ? 'bg-red-400' : 'bg-banana-yellow'}`}
              style={{ width: `${(timeLeft / GAME_DURATION_SECONDS) * 100}%` }}
            />
          </div>
        </div>

        {timeLeft === 0 && !completedGame && (
          <div className="flex items-start space-x-3 bg-banana-yellow bg-opacity-10 border border-banana-yellow border-opacity-40 rounded-lg p-4 mb-6">
            <Clock className="h-5 w-5 text-banana-yellow flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="text-white text-sm font-semibold">Time&apos;s up!</p>
              <p className="text-gray-300 text-xs mt-1">
                {completing ? 'Saving your score...' : 'No more answers can be submitted.'}
              </p>
              {completionError && (
                <div className="mt-3">
                  <p className="text-red-400 text-xs mb-2">{completionError}</p>
                  <button
                    type="button"
                    onClick={() => finishGame('timeout')}
                    disabled={completing}
                    className="btn-secondary inline-flex items-center space-x-2 text-sm disabled:opacity-50"
                  >
                    <RotateCcw className="h-4 w-4" />
                    <span>Retry finishing game</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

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
                disabled={loading || inputDisabled}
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
                    disabled={inputDisabled}
                  />
                </div>

                <div className="flex flex-col sm:flex-row gap-3 justify-center">
                  <button
                    type="submit"
                    disabled={!answer || inputDisabled}
                    className="btn-primary flex items-center justify-center space-x-2 disabled:opacity-50"
                  >
                    <Send className="h-5 w-5" />
                    <span>{submitting ? 'Submitting...' : 'Submit Answer'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={skipPuzzle}
                    disabled={inputDisabled || loading}
                    className="btn-secondary flex items-center justify-center space-x-2 disabled:opacity-50"
                  >
                    <SkipForward className="h-5 w-5" />
                    <span>Skip Puzzle</span>
                  </button>
                  <button
                    type="button"
                    onClick={fetchNewPuzzle}
                    disabled={inputDisabled || loading}
                    className="btn-secondary flex items-center justify-center space-x-2 disabled:opacity-50"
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
            onClick={() => finishGame(timeLeft === 0 ? 'timeout' : 'manual')}
            disabled={completing}
            className="btn-secondary flex items-center justify-center space-x-2 disabled:opacity-50"
          >
            <Trophy className="h-5 w-5" />
            <span>{completing ? 'Saving Score...' : 'Finish Game Early'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default Game;
