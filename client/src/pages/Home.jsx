import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Play, Brain, Trophy, Target, Zap, ArrowRight, Banana } from 'lucide-react';

const Home = () => {
  const { user } = useAuth();

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="relative py-20 px-4">
        <div className="max-w-6xl mx-auto text-center">
          <div className="flex justify-center mb-6">
            <Banana className="h-20 w-20 text-banana-yellow animate-bounce-slow" />
          </div>
          <h1 className="text-5xl md:text-7xl font-bold mb-6">
            <span className="gradient-text">Banana Brain Challenge</span>
          </h1>
          <p className="text-xl md:text-2xl text-gray-300 mb-8 max-w-3xl mx-auto">
            Train your brain, solve puzzles, and climb the leaderboard.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center mb-12">
            {user ? (
              <>
                <Link to="/game" className="btn-primary flex items-center justify-center space-x-2">
                  <Play className="h-5 w-5" />
                  <span>Play Now</span>
                </Link>
                <Link to="/dashboard" className="btn-secondary flex items-center justify-center space-x-2">
                  <span>Go to Dashboard</span>
                  <ArrowRight className="h-5 w-5" />
                </Link>
              </>
            ) : (
              <>
                <Link to="/register" className="btn-primary flex items-center justify-center space-x-2">
                  <Play className="h-5 w-5" />
                  <span>Start Playing</span>
                </Link>
                <Link to="/login" className="btn-secondary">Login</Link>
              </>
            )}
          </div>
        </div>
      </section>

      {/* How to Play */}
      <section className="py-16 px-4">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-4xl font-bold text-center mb-12 gradient-text">How to Play</h2>
          <div className="grid md:grid-cols-3 gap-8">
            <div className="card p-6 text-center">
              <div className="bg-banana-yellow bg-opacity-20 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                <Target className="h-8 w-8 text-banana-yellow" />
              </div>
              <h3 className="text-xl font-semibold text-white mb-2">Look at the Puzzle</h3>
              <p className="text-gray-300">Examine the banana-themed math puzzle image carefully.</p>
            </div>
            <div className="card p-6 text-center">
              <div className="bg-purple-bright bg-opacity-20 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                <Brain className="h-8 w-8 text-purple-bright" />
              </div>
              <h3 className="text-xl font-semibold text-white mb-2">Find the Answer</h3>
              <p className="text-gray-300">Determine the missing number in the mathematical puzzle.</p>
            </div>
            <div className="card p-6 text-center">
              <div className="bg-green-500 bg-opacity-20 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                <Zap className="h-8 w-8 text-green-400" />
              </div>
              <h3 className="text-xl font-semibold text-white mb-2">Score Points</h3>
              <p className="text-gray-300">Get points for correct answers and climb the leaderboard!</p>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-16 px-4 bg-navy-light bg-opacity-30">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-4xl font-bold text-center mb-12 gradient-text">Features</h2>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="card p-6">
              <Trophy className="h-10 w-10 text-banana-yellow mb-4" />
              <h3 className="text-lg font-semibold text-white mb-2">Leaderboards</h3>
              <p className="text-gray-300 text-sm">Compete with players worldwide and track your rank.</p>
            </div>
            <div className="card p-6">
              <Target className="h-10 w-10 text-purple-bright mb-4" />
              <h3 className="text-lg font-semibold text-white mb-2">Daily Challenges</h3>
              <p className="text-gray-300 text-sm">Fresh puzzles every day to keep your mind sharp.</p>
            </div>
            <div className="card p-6">
              <Zap className="h-10 w-10 text-green-400 mb-4" />
              <h3 className="text-lg font-semibold text-white mb-2">Timed Challenges</h3>
              <p className="text-gray-300 text-sm">Race the 60-second clock and score as many points as you can.</p>
            </div>
            <div className="card p-6">
              <Brain className="h-10 w-10 text-red-400 mb-4" />
              <h3 className="text-lg font-semibold text-white mb-2">Track Progress</h3>
              <p className="text-gray-300 text-sm">Detailed statistics and game history to monitor improvement.</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Home;
