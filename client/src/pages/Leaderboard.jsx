import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { Trophy, Medal, Award, Crown } from 'lucide-react';
import LoadingSpinner from '../components/LoadingSpinner';

const Leaderboard = () => {
  const { user } = useAuth();
  const [leaderboard, setLeaderboard] = useState([]);
  const [myRank, setMyRank] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchLeaderboard();
  }, []);

  const fetchLeaderboard = async () => {
    try {
      const [leaderboardRes, rankRes] = await Promise.all([
        api.get('/leaderboard?limit=50'),
        user ? api.get('/leaderboard/me') : Promise.resolve({ data: { success: false } })
      ]);
      
      if (leaderboardRes.data.success) {
        setLeaderboard(leaderboardRes.data.data.leaderboard);
      }
      if (rankRes.data.success) {
        setMyRank(rankRes.data.data.rank);
      }
    } catch (error) {
      console.error('Error fetching leaderboard:', error);
    } finally {
      setLoading(false);
    }
  };

  const getRankIcon = (rank) => {
    if (rank === 1) return <Crown className="h-6 w-6 text-yellow-400" />;
    if (rank === 2) return <Medal className="h-6 w-6 text-gray-400" />;
    if (rank === 3) return <Medal className="h-6 w-6 text-orange-400" />;
    return <span className="text-white font-bold">#{rank}</span>;
  };

  if (loading) {
    return <LoadingSpinner />;
  }

  return (
    <div className="min-h-screen py-8 px-4">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-8">
          <Trophy className="h-16 w-16 text-banana-yellow mx-auto mb-4" />
          <h1 className="text-4xl font-bold gradient-text mb-2">Leaderboard</h1>
          <p className="text-gray-300">Top banana brain challengers</p>
        </div>

        {user && myRank && (
          <div className="card p-4 mb-6 bg-purple-bright bg-opacity-20 border-purple-bright">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <Award className="h-8 w-8 text-banana-yellow" />
                <div>
                  <p className="text-white font-semibold">Your Rank</p>
                  <p className="text-gray-300 text-sm">{user.username}</p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-2xl font-bold text-banana-yellow">#{myRank.rank || 'N/A'}</p>
                <p className="text-gray-300 text-sm">{myRank.totalPoints || 0} points</p>
              </div>
            </div>
          </div>
        )}

        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-navy-light">
                <tr>
                  <th className="text-left text-gray-400 p-4">Rank</th>
                  <th className="text-left text-gray-400 p-4">Player</th>
                  <th className="text-left text-gray-400 p-4">Total Points</th>
                  <th className="text-left text-gray-400 p-4">Puzzles Solved</th>
                  <th className="text-left text-gray-400 p-4">Accuracy</th>
                </tr>
              </thead>
              <tbody>
                {leaderboard.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="text-center text-gray-400 py-8">
                      No players yet. Be the first to play!
                    </td>
                  </tr>
                ) : (
                  leaderboard.map((player) => (
                    <tr 
                      key={player.id} 
                      className={`border-t border-purple-bright border-opacity-20 hover:bg-purple-bright hover:bg-opacity-10 transition-colors ${
                        user && player.id === user.id ? 'bg-purple-bright bg-opacity-20' : ''
                      }`}
                    >
                      <td className="p-4">
                        <div className="flex items-center justify-center w-8">
                          {getRankIcon(player.rank)}
                        </div>
                      </td>
                      <td className="p-4">
                        <span className={`font-semibold ${user && player.id === user.id ? 'text-banana-yellow' : 'text-white'}`}>
                          {player.username}
                          {user && player.id === user.id && ' (You)'}
                        </span>
                      </td>
                      <td className="p-4 text-banana-yellow font-bold">{player.totalPoints}</td>
                      <td className="p-4 text-white">{player.puzzlesSolved}</td>
                      <td className="p-4 text-green-400">{player.accuracy}%</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Leaderboard;
