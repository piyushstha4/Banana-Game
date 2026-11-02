import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { Play, Trophy, Target, Zap, Award, Clock, BarChart3 } from 'lucide-react';
import LoadingSpinner from '../components/LoadingSpinner';

const Dashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [recentGames, setRecentGames] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const [statsRes, profileRes] = await Promise.all([
        api.get('/games/stats'),
        api.get('/profile')
      ]);
      
      if (statsRes.data.success) {
        setStats(statsRes.data.data);
      }
      if (profileRes.data.success) {
        setRecentGames(profileRes.data.data.recentGames || []);
      }
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <LoadingSpinner />;
  }

  const accuracy = stats?.accuracy || 0;

  return (
    <div className="min-h-screen py-8 px-4">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-4xl font-bold gradient-text mb-2">
            Welcome back, {user?.username}! 👋
          </h1>
          <p className="text-gray-300">Here's your brain training progress</p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="card p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-400 text-sm">Total Solved</p>
                <p className="text-3xl font-bold text-white">{stats?.totalCorrect || 0}</p>
              </div>
              <Target className="h-12 w-12 text-banana-yellow" />
            </div>
          </div>

          <div className="card p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-400 text-sm">Total Attempts</p>
                <p className="text-3xl font-bold text-white">{stats?.totalAttempts || 0}</p>
              </div>
              <Zap className="h-12 w-12 text-purple-bright" />
            </div>
          </div>

          <div className="card p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-400 text-sm">Accuracy</p>
                <p className="text-3xl font-bold text-white">{accuracy}%</p>
              </div>
              <BarChart3 className="h-12 w-12 text-green-400" />
            </div>
          </div>

          <div className="card p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-400 text-sm">Best Score</p>
                <p className="text-3xl font-bold text-white">{stats?.bestScore || 0}</p>
              </div>
              <Award className="h-12 w-12 text-red-400" />
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-4 mb-8">
          <Link to="/game" className="btn-primary flex items-center justify-center space-x-2 flex-1 sm:flex-none">
            <Play className="h-5 w-5" />
            <span>Play Game</span>
          </Link>
          <Link to="/leaderboard" className="btn-secondary flex items-center justify-center space-x-2 flex-1 sm:flex-none">
            <Trophy className="h-5 w-5" />
            <span>View Leaderboard</span>
          </Link>
        </div>

        {/* Recent Games */}
        <div className="card p-6">
          <h2 className="text-2xl font-bold text-white mb-4 flex items-center space-x-2">
            <Clock className="h-6 w-6 text-banana-yellow" />
            <span>Recent Games</span>
          </h2>
          {recentGames.length === 0 ? (
            <p className="text-gray-400 text-center py-8">No games played yet. Start your first game!</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-purple-bright border-opacity-30">
                    <th className="text-left text-gray-400 pb-3">Mode</th>
                    <th className="text-left text-gray-400 pb-3">Score</th>
                    <th className="text-left text-gray-400 pb-3">Correct/Total</th>
                    <th className="text-left text-gray-400 pb-3">Accuracy</th>
                    <th className="text-left text-gray-400 pb-3">Date</th>
                  </tr>
                </thead>
                <tbody>
                  {recentGames.map((game) => (
                    <tr key={game.id} className="border-b border-purple-bright border-opacity-20">
                      <td className="py-3 text-white capitalize">{game.mode}</td>
                      <td className="py-3 text-banana-yellow font-semibold">{game.score}</td>
                      <td className="py-3 text-white">{game.correct_answers}/{game.total_attempts}</td>
                      <td className="py-3 text-green-400">{game.accuracy}%</td>
                      <td className="py-3 text-gray-400">
                        {new Date(game.completed_at).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
