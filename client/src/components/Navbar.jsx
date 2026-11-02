import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Menu, X, Banana, LogOut, User, Trophy, Gamepad2 } from 'lucide-react';
import { useState } from 'react';

const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <nav className="bg-navy-light bg-opacity-80 backdrop-blur-md border-b border-purple-bright border-opacity-30 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex items-center">
            <Link to="/" className="flex items-center space-x-2">
              <Banana className="h-8 w-8 text-banana-yellow" />
              <span className="text-xl font-bold gradient-text">Banana Brain Challenge</span>
            </Link>
          </div>

          {/* Desktop Menu */}
          <div className="hidden md:flex items-center space-x-4">
            <Link to="/" className="text-white hover:text-banana-yellow transition-colors">Home</Link>
            <Link to="/leaderboard" className="text-white hover:text-banana-yellow transition-colors flex items-center space-x-1">
              <Trophy className="h-4 w-4" />
              <span>Leaderboard</span>
            </Link>
            {user ? (
              <>
                <Link to="/dashboard" className="text-white hover:text-banana-yellow transition-colors flex items-center space-x-1">
                  <Gamepad2 className="h-4 w-4" />
                  <span>Dashboard</span>
                </Link>
                <Link to="/profile" className="text-white hover:text-banana-yellow transition-colors flex items-center space-x-1">
                  <User className="h-4 w-4" />
                  <span>Profile</span>
                </Link>
                <button onClick={handleLogout} className="text-white hover:text-red-400 transition-colors flex items-center space-x-1">
                  <LogOut className="h-4 w-4" />
                  <span>Logout</span>
                </button>
                <span className="text-banana-yellow font-semibold">Hi, {user.username}!</span>
              </>
            ) : (
              <>
                <Link to="/login" className="btn-secondary">Login</Link>
                <Link to="/register" className="btn-primary">Register</Link>
              </>
            )}
          </div>

          {/* Mobile menu button */}
          <div className="md:hidden flex items-center">
            <button onClick={() => setIsMenuOpen(!isMenuOpen)} className="text-white">
              {isMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      {isMenuOpen && (
        <div className="md:hidden bg-navy-light border-t border-purple-bright border-opacity-30">
          <div className="px-2 pt-2 pb-3 space-y-1">
            <Link to="/" className="block px-3 py-2 text-white hover:text-banana-yellow">Home</Link>
            <Link to="/leaderboard" className="block px-3 py-2 text-white hover:text-banana-yellow">Leaderboard</Link>
            {user ? (
              <>
                <Link to="/dashboard" className="block px-3 py-2 text-white hover:text-banana-yellow">Dashboard</Link>
                <Link to="/profile" className="block px-3 py-2 text-white hover:text-banana-yellow">Profile</Link>
                <button onClick={handleLogout} className="block w-full text-left px-3 py-2 text-white hover:text-red-400">Logout</button>
              </>
            ) : (
              <>
                <Link to="/login" className="block px-3 py-2 text-white hover:text-banana-yellow">Login</Link>
                <Link to="/register" className="block px-3 py-2 text-white hover:text-banana-yellow">Register</Link>
              </>
            )}
          </div>
        </div>
      )}
    </nav>
  );
};

export default Navbar;
