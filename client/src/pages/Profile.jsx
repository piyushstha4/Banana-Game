import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { User, Mail, Calendar, Lock, Edit2, Save, X } from 'lucide-react';
import toast from 'react-hot-toast';
import LoadingSpinner from '../components/LoadingSpinner';

const Profile = () => {
  const { user, logout } = useAuth();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editingUsername, setEditingUsername] = useState(false);
  const [newUsername, setNewUsername] = useState('');
  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      const response = await api.get('/profile');
      if (response.data.success) {
        setProfile(response.data.data);
        setNewUsername(response.data.data.user.username);
      }
    } catch (error) {
      toast.error('Failed to fetch profile');
    } finally {
      setLoading(false);
    }
  };

  const updateUsername = async () => {
    if (!newUsername.trim()) {
      toast.error('Username cannot be empty');
      return;
    }
    try {
      const response = await api.patch('/profile', { username: newUsername });
      if (response.data.success) {
        toast.success('Username updated');
        setEditingUsername(false);
        fetchProfile();
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update username');
    }
  };

  const changePassword = async (e) => {
    e.preventDefault();
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }
    try {
      const response = await api.patch('/profile/password', {
        currentPassword: passwordData.currentPassword,
        newPassword: passwordData.newPassword
      });
      if (response.data.success) {
        toast.success('Password changed successfully');
        setShowPasswordForm(false);
        setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to change password');
    }
  };

  if (loading) {
    return <LoadingSpinner />;
  }

  return (
    <div className="min-h-screen py-8 px-4">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-8">
          <User className="h-16 w-16 text-banana-yellow mx-auto mb-4" />
          <h1 className="text-4xl font-bold gradient-text mb-2">My Profile</h1>
          <p className="text-gray-300">Manage your account settings</p>
        </div>

        <div className="grid md:grid-cols-2 gap-6 mb-6">
          {/* User Info */}
          <div className="card p-6">
            <h2 className="text-xl font-bold text-white mb-4">Account Information</h2>
            <div className="space-y-4">
              <div>
                <label className="text-gray-400 text-sm flex items-center space-x-2 mb-2">
                  <User className="h-4 w-4" />
                  <span>Username</span>
                </label>
                {editingUsername ? (
                  <div className="flex space-x-2">
                    <input
                      type="text"
                      value={newUsername}
                      onChange={(e) => setNewUsername(e.target.value)}
                      className="input-field flex-1"
                    />
                    <button onClick={updateUsername} className="btn-primary px-3">
                      <Save className="h-4 w-4" />
                    </button>
                    <button onClick={() => setEditingUsername(false)} className="btn-secondary px-3">
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center justify-between">
                    <p className="text-white">{profile?.user.username}</p>
                    <button onClick={() => setEditingUsername(true)} className="text-banana-yellow hover:text-yellow-400">
                      <Edit2 className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </div>

              <div>
                <label className="text-gray-400 text-sm flex items-center space-x-2 mb-2">
                  <Mail className="h-4 w-4" />
                  <span>Email</span>
                </label>
                <p className="text-white">{profile?.user.email}</p>
              </div>

              <div>
                <label className="text-gray-400 text-sm flex items-center space-x-2 mb-2">
                  <Calendar className="h-4 w-4" />
                  <span>Member Since</span>
                </label>
                <p className="text-white">
                  {profile?.user.created_at ? new Date(profile.user.created_at).toLocaleDateString() : 'N/A'}
                </p>
              </div>
            </div>
          </div>

          {/* Statistics */}
          <div className="card p-6">
            <h2 className="text-xl font-bold text-white mb-4">Statistics</h2>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-gray-400">Total Games</span>
                <span className="text-white font-semibold">{profile?.stats.totalGames || 0}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Total Correct</span>
                <span className="text-green-400 font-semibold">{profile?.stats.totalCorrect || 0}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Total Attempts</span>
                <span className="text-white font-semibold">{profile?.stats.totalAttempts || 0}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Best Score</span>
                <span className="text-banana-yellow font-semibold">{profile?.stats.bestScore || 0}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Total Score</span>
                <span className="text-white font-semibold">{profile?.stats.totalScore || 0}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Security */}
        <div className="card p-6 mb-6">
          <h2 className="text-xl font-bold text-white mb-4 flex items-center space-x-2">
            <Lock className="h-5 w-5" />
            <span>Security</span>
          </h2>
          {!showPasswordForm ? (
            <button onClick={() => setShowPasswordForm(true)} className="btn-secondary">
              Change Password
            </button>
          ) : (
            <form onSubmit={changePassword} className="space-y-4 max-w-md">
              <div>
                <label className="block text-white text-sm mb-2">Current Password</label>
                <input
                  type="password"
                  value={passwordData.currentPassword}
                  onChange={(e) => setPasswordData({...passwordData, currentPassword: e.target.value})}
                  className="input-field"
                  required
                />
              </div>
              <div>
                <label className="block text-white text-sm mb-2">New Password</label>
                <input
                  type="password"
                  value={passwordData.newPassword}
                  onChange={(e) => setPasswordData({...passwordData, newPassword: e.target.value})}
                  className="input-field"
                  required
                />
              </div>
              <div>
                <label className="block text-white text-sm mb-2">Confirm New Password</label>
                <input
                  type="password"
                  value={passwordData.confirmPassword}
                  onChange={(e) => setPasswordData({...passwordData, confirmPassword: e.target.value})}
                  className="input-field"
                  required
                />
              </div>
              <div className="flex space-x-2">
                <button type="submit" className="btn-primary">Update Password</button>
                <button type="button" onClick={() => setShowPasswordForm(false)} className="btn-secondary">Cancel</button>
              </div>
            </form>
          )}
        </div>

        <button onClick={logout} className="btn-secondary text-red-400 border-red-400 hover:bg-red-400 hover:bg-opacity-20">
          Logout
        </button>
      </div>
    </div>
  );
};

export default Profile;
