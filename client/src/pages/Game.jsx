import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import { Play, SkipForward, RotateCcw, Lightbulb, Send, Timer, Trophy } from 'lucide-react';
import toast from 'react-hot-toast';
import LoadingSpinner from '../components/LoadingSpinner';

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

  const startGame = async (selectedMode = 'classic') => {
    setLoading(true);
    try {
      const response = await api.post('/games/start', { mode: selectedMode });
      if (response.data.success) {
        setGameId(response.data.data.gameId);
        setPuzzle(response.data.data.puzzle);
        setMode(response.data.data.mode);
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
      }
    } catch (error) {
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
      }
    } catch (error) {
      toast.error('Failed to fetch puzzle');
    } finally {
      setLoading(false);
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
        toast.success('Game completed!');
        navigate('/dashboard');
      }
    } catch (error) {
      toast.error('Failed to complete game');
    }
  };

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
