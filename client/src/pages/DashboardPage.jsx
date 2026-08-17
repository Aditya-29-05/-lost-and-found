import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const DashboardPage = () => {
  const { user, isAuthenticated, loading, getCurrentUser } = useAuth();
  const navigate = useNavigate();
  const [fetchError, setFetchError] = useState('');
  const [profileLoading, setProfileLoading] = useState(false);

  useEffect(() => {
    if (!loading && !isAuthenticated) {
      navigate('/login', { replace: true });
    }
  }, [loading, isAuthenticated, navigate]);

  useEffect(() => {
    if (isAuthenticated) {
      const refreshProfile = async () => {
        setProfileLoading(true);
        try {
          await getCurrentUser();
        } catch {
          setFetchError('Could not load profile. Please refresh.');
        } finally {
          setProfileLoading(false);
        }
      };
      refreshProfile();
    }
  }, [isAuthenticated]);

  if (loading || profileLoading) {
    return (
      <div className="page-container">
        <div className="card">
          <p className="loading-text">Loading dashboard…</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated || !user) return null;

  return (
    <div className="page-container">
      <div className="dashboard-header card">
        <div className="dashboard-avatar">
          {user.name ? user.name.charAt(0).toUpperCase() : '?'}
        </div>
        <div>
          <h1>Welcome, {user.name}</h1>
          <span className={`role-badge role-${user.role?.toLowerCase()}`}>{user.role}</span>
        </div>
      </div>

      <div className="card">
        <h2>Profile Information</h2>
        <div className="profile-grid">
          <div className="profile-field">
            <span className="field-label">Full Name</span>
            <span className="field-value">{user.name || '—'}</span>
          </div>
          <div className="profile-field">
            <span className="field-label">Email Address</span>
            <span className="field-value">{user.email || '—'}</span>
          </div>
          <div className="profile-field">
            <span className="field-label">Phone</span>
            <span className="field-value">{user.phone || '—'}</span>
          </div>
          <div className="profile-field">
            <span className="field-label">Role</span>
            <span className="field-value">{user.role || '—'}</span>
          </div>
          <div className="profile-field">
            <span className="field-label">Member Since</span>
            <span className="field-value">
              {user.createdAt ? new Date(user.createdAt).toLocaleDateString() : '—'}
            </span>
          </div>
        </div>
        {fetchError && <p className="field-error" style={{ marginTop: '1rem' }}>{fetchError}</p>}
      </div>
    </div>
  );
};

export default DashboardPage;
