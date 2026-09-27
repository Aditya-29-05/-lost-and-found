import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  User as UserIcon,
  Mail,
  Phone,
  Calendar,
  Shield,
  KeyRound,
  Trash2,
  Save,
  CheckCircle,
  AlertCircle,
  Loader2,
  Package,
  FileCheck
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

const ProfilePage = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(false);
  const [profileData, setProfileData] = useState({
    name: '',
    email: '',
    phone: '',
    profileImage: '',
    role: 'USER',
    createdAt: ''
  });

  // Password change state
  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });

  const [profileSuccess, setProfileSuccess] = useState('');
  const [profileError, setProfileError] = useState('');
  const [passwordSuccess, setPasswordSuccess] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      setLoading(true);
      const res = await api.get('/auth/me');
      if (res.data?.success) {
        const u = res.data.data;
        setProfileData({
          name: u.name || '',
          email: u.email || '',
          phone: u.phone || '',
          profileImage: u.profileImage || '',
          role: u.role || 'USER',
          createdAt: u.createdAt || ''
        });
      }
    } catch (err) {
      console.error('Failed to fetch profile', err);
    } finally {
      setLoading(false);
    }
  };

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    setProfileSuccess('');
    setProfileError('');

    if (!profileData.name.trim()) {
      setProfileError('Name cannot be empty.');
      return;
    }

    try {
      setLoading(true);
      const res = await api.put('/auth/profile', {
        name: profileData.name.trim(),
        phone: profileData.phone.trim(),
        profileImage: profileData.profileImage.trim()
      });

      if (res.data?.success) {
        setProfileSuccess('Profile updated successfully!');
        // Update local user record
        const updated = res.data.data;
        localStorage.setItem('user', JSON.stringify(updated));
        setTimeout(() => setProfileSuccess(''), 4000);
      }
    } catch (err) {
      setProfileError(err.response?.data?.message || 'Failed to update profile.');
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setPasswordSuccess('');
    setPasswordError('');

    if (!passwordData.currentPassword || !passwordData.newPassword) {
      setPasswordError('Please provide both current and new password.');
      return;
    }

    if (passwordData.newPassword.length < 6) {
      setPasswordError('New password must be at least 6 characters long.');
      return;
    }

    if (passwordData.newPassword !== passwordData.confirmPassword) {
      setPasswordError('New passwords do not match.');
      return;
    }

    try {
      setLoading(true);
      const res = await api.put('/auth/change-password', {
        currentPassword: passwordData.currentPassword,
        newPassword: passwordData.newPassword
      });

      if (res.data?.success) {
        setPasswordSuccess('Password changed successfully.');
        setPasswordData({
          currentPassword: '',
          newPassword: '',
          confirmPassword: ''
        });
        setTimeout(() => setPasswordSuccess(''), 4000);
      }
    } catch (err) {
      setPasswordError(err.response?.data?.message || 'Failed to change password.');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteAccount = async () => {
    try {
      setDeleteLoading(true);
      await api.delete('/auth/account');
      logout();
      navigate('/');
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete account.');
      setDeleteLoading(false);
    }
  };

  const memberSinceFormatted = profileData.createdAt
    ? new Date(profileData.createdAt).toLocaleDateString('en-US', {
        month: 'long',
        year: 'numeric',
        day: 'numeric'
      })
    : 'Recently';

  return (
    <div className="profile-page-container">
      <div className="profile-page-header">
        <h1 className="profile-page-title">Account Profile</h1>
        <p className="profile-page-subtitle">Manage your personal details and account settings</p>
      </div>

      <div className="profile-layout-grid">
        {/* Left Column: User Summary Card */}
        <div className="profile-summary-card">
          <div className="profile-avatar-wrapper">
            {profileData.profileImage ? (
              <img
                src={profileData.profileImage}
                alt={profileData.name}
                className="profile-avatar-img"
              />
            ) : (
              <div className="profile-avatar-placeholder">
                <UserIcon size={44} />
              </div>
            )}
          </div>

          <h2 className="profile-user-name">{profileData.name || 'User'}</h2>
          <p className="profile-user-email">{profileData.email}</p>

          <div className="profile-meta-badges">
            <span className="profile-role-badge">
              <Shield size={13} />
              {profileData.role}
            </span>
            <span className="profile-joined-badge">
              <Calendar size={13} />
              Joined {memberSinceFormatted}
            </span>
          </div>

          <div className="profile-quick-links">
            <Link to="/dashboard" className="profile-quick-link-btn">
              <Package size={16} />
              <span>My Items & Claims</span>
            </Link>
          </div>
        </div>

        {/* Right Column: Forms & Settings */}
        <div className="profile-content-column">
          {/* Edit Profile Info Form */}
          <div className="profile-card">
            <h3 className="profile-section-title">Personal Information</h3>

            {profileSuccess && (
              <div className="profile-alert profile-alert-success">
                <CheckCircle size={16} />
                <span>{profileSuccess}</span>
              </div>
            )}

            {profileError && (
              <div className="profile-alert profile-alert-error">
                <AlertCircle size={16} />
                <span>{profileError}</span>
              </div>
            )}

            <form onSubmit={handleProfileSubmit} className="profile-form">
              <div className="profile-form-group">
                <label className="profile-label">Full Name</label>
                <div className="profile-input-wrapper">
                  <UserIcon size={16} className="profile-input-icon" />
                  <input
                    type="text"
                    className="profile-input"
                    value={profileData.name}
                    onChange={(e) => setProfileData({ ...profileData, name: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="profile-form-group">
                <label className="profile-label">Email Address</label>
                <div className="profile-input-wrapper">
                  <Mail size={16} className="profile-input-icon" />
                  <input
                    type="email"
                    className="profile-input"
                    value={profileData.email}
                    disabled
                    title="Email cannot be changed"
                  />
                </div>
                <span className="profile-helper-text">Email address is permanently linked to your account.</span>
              </div>

              <div className="profile-form-group">
                <label className="profile-label">Phone Number (Optional)</label>
                <div className="profile-input-wrapper">
                  <Phone size={16} className="profile-input-icon" />
                  <input
                    type="tel"
                    className="profile-input"
                    placeholder="+91 98765 43210"
                    value={profileData.phone}
                    onChange={(e) => setProfileData({ ...profileData, phone: e.target.value })}
                  />
                </div>
              </div>

              <div className="profile-form-group">
                <label className="profile-label">Avatar Image URL (Optional)</label>
                <input
                  type="url"
                  className="profile-input"
                  placeholder="https://example.com/avatar.jpg"
                  value={profileData.profileImage}
                  onChange={(e) => setProfileData({ ...profileData, profileImage: e.target.value })}
                />
              </div>

              <div className="profile-actions-bar">
                <button
                  type="submit"
                  disabled={loading}
                  className="profile-save-btn"
                >
                  {loading ? <Loader2 size={16} className="spin-animation" /> : <Save size={16} />}
                  <span>Save Profile</span>
                </button>
              </div>
            </form>
          </div>

          {/* Change Password Card */}
          <div className="profile-card">
            <h3 className="profile-section-title">Change Password</h3>

            {passwordSuccess && (
              <div className="profile-alert profile-alert-success">
                <CheckCircle size={16} />
                <span>{passwordSuccess}</span>
              </div>
            )}

            {passwordError && (
              <div className="profile-alert profile-alert-error">
                <AlertCircle size={16} />
                <span>{passwordError}</span>
              </div>
            )}

            <form onSubmit={handlePasswordSubmit} className="profile-form">
              <div className="profile-form-group">
                <label className="profile-label">Current Password</label>
                <div className="profile-input-wrapper">
                  <KeyRound size={16} className="profile-input-icon" />
                  <input
                    type="password"
                    className="profile-input"
                    placeholder="••••••••"
                    value={passwordData.currentPassword}
                    onChange={(e) => setPasswordData({ ...passwordData, currentPassword: e.target.value })}
                  />
                </div>
              </div>

              <div className="profile-form-row">
                <div className="profile-form-group">
                  <label className="profile-label">New Password</label>
                  <input
                    type="password"
                    className="profile-input"
                    placeholder="Min. 6 characters"
                    value={passwordData.newPassword}
                    onChange={(e) => setPasswordData({ ...passwordData, newPassword: e.target.value })}
                  />
                </div>

                <div className="profile-form-group">
                  <label className="profile-label">Confirm New Password</label>
                  <input
                    type="password"
                    className="profile-input"
                    placeholder="Re-enter new password"
                    value={passwordData.confirmPassword}
                    onChange={(e) => setPasswordData({ ...passwordData, confirmPassword: e.target.value })}
                  />
                </div>
              </div>

              <div className="profile-actions-bar">
                <button
                  type="submit"
                  disabled={loading || !passwordData.currentPassword || !passwordData.newPassword}
                  className="profile-save-btn secondary-btn"
                >
                  {loading ? <Loader2 size={16} className="spin-animation" /> : <KeyRound size={16} />}
                  <span>Update Password</span>
                </button>
              </div>
            </form>
          </div>

          {/* Danger Zone: Delete Account */}
          <div className="profile-card profile-danger-card">
            <h3 className="profile-section-title danger-text">Delete Account</h3>
            <p className="profile-danger-description">
              Permanently remove your account and all reported items, claims, and notifications. This action is irreversible.
            </p>

            {!deleteConfirmOpen ? (
              <button
                type="button"
                onClick={() => setDeleteConfirmOpen(true)}
                className="profile-delete-btn"
              >
                <Trash2 size={16} />
                <span>Delete Account</span>
              </button>
            ) : (
              <div className="profile-delete-confirm-box">
                <p className="profile-delete-confirm-text">
                  Are you absolutely sure you want to permanently delete your account?
                </p>
                <div className="profile-delete-confirm-actions">
                  <button
                    type="button"
                    disabled={deleteLoading}
                    onClick={handleDeleteAccount}
                    className="profile-confirm-delete-btn"
                  >
                    {deleteLoading ? <Loader2 size={16} className="spin-animation" /> : <Trash2 size={16} />}
                    <span>Yes, Permanently Delete</span>
                  </button>
                  <button
                    type="button"
                    disabled={deleteLoading}
                    onClick={() => setDeleteConfirmOpen(false)}
                    className="profile-cancel-btn"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProfilePage;
