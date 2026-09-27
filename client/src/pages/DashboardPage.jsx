import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  PlusCircle,
  CheckCircle,
  Package,
  Tag,
  MapPin,
  Calendar,
  User,
  Edit3,
  Trash2,
  ClipboardList,
  Clock,
  CheckCircle2,
  XCircle,
  AlertCircle,
  ArrowRight,
  SearchX
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

const STATUS_CLASSES = {
  ACTIVE: 'status-active',
  RESOLVED: 'status-resolved',
  CLAIMED: 'status-claimed'
};

const TYPE_CLASSES = {
  LOST: 'type-lost',
  FOUND: 'type-found'
};

const CLAIM_STATUS_CLASSES = {
  PENDING: 'claim-status-pending',
  APPROVED: 'claim-status-approved',
  REJECTED: 'claim-status-rejected'
};

const formatDate = (dateStr) => {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
};

const DashboardPage = () => {
  const { user, isAuthenticated, loading: authLoading, getCurrentUser } = useAuth();
  const navigate = useNavigate();

  // Dashboard Data States
  const [itemsLoading, setItemsLoading] = useState(true);
  const [claimsLoading, setClaimsLoading] = useState(true);
  const [error, setError] = useState('');
  const [claimsError, setClaimsError] = useState('');
  
  const [myItems, setMyItems] = useState([]);
  const [stats, setStats] = useState({
    totalItems: 0,
    totalLost: 0,
    totalFound: 0,
    totalActive: 0,
    totalResolvedOrClaimed: 0
  });

  const [pagination, setPagination] = useState({
    page: 1,
    limit: 6,
    totalItems: 0,
    totalPages: 1
  });

  // My Claims States
  const [myClaims, setMyClaims] = useState([]);
  const [claimsPagination, setClaimsPagination] = useState({
    page: 1,
    limit: 5,
    totalItems: 0,
    totalPages: 1
  });

  // Delete modal state
  const [itemToDelete, setItemToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  // Protect route
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      navigate('/login', { replace: true });
    }
  }, [authLoading, isAuthenticated, navigate]);

  // Fetch my items & stats
  const fetchMyItems = useCallback(async (page = 1) => {
    setItemsLoading(true);
    setError('');
    try {
      const response = await api.get('/items/my-items', {
        params: { page, limit: 6 }
      });
      const { data, stats: apiStats, pagination: pg } = response.data;
      
      setMyItems(data || []);
      if (apiStats) setStats(apiStats);
      if (pg) {
        setPagination({
          page: pg.page,
          limit: pg.limit,
          totalItems: pg.totalItems,
          totalPages: pg.totalPages
        });
      }
    } catch (err) {
      setError(
        err.response?.data?.message || 'Failed to load your items. Please try again.'
      );
      setMyItems([]);
    } finally {
      setItemsLoading(false);
    }
  }, []);

  // Fetch my claims
  const fetchMyClaims = useCallback(async (page = 1) => {
    setClaimsLoading(true);
    setClaimsError('');
    try {
      const response = await api.get('/claims/my-claims', {
        params: { page, limit: 5 }
      });
      const { data, pagination: pg } = response.data;
      setMyClaims(data || []);
      if (pg) {
        setClaimsPagination({
          page: pg.page,
          limit: pg.limit,
          totalItems: pg.totalItems,
          totalPages: pg.totalPages
        });
      }
    } catch (err) {
      setClaimsError(
        err.response?.data?.message || 'Failed to load your claims.'
      );
      setMyClaims([]);
    } finally {
      setClaimsLoading(false);
    }
  }, []);

  // Initial load
  useEffect(() => {
    if (isAuthenticated) {
      getCurrentUser().catch(() => {});
      fetchMyItems(pagination.page);
      fetchMyClaims(claimsPagination.page);
    }
  }, [isAuthenticated, fetchMyItems, fetchMyClaims, pagination.page, claimsPagination.page, getCurrentUser]);

  // Handle Delete
  const confirmDelete = async () => {
    if (!itemToDelete) return;
    setDeleting(true);
    setDeleteError('');
    try {
      await api.delete(`/items/${itemToDelete._id}`);
      setItemToDelete(null);
      // Refresh items & stats
      fetchMyItems(pagination.page);
    } catch (err) {
      setDeleteError(
        err.response?.data?.message || 'Failed to delete item. Please try again.'
      );
    } finally {
      setDeleting(false);
    }
  };

  const handlePrevPage = () => {
    if (pagination.page > 1) {
      setPagination((prev) => ({ ...prev, page: prev.page - 1 }));
    }
  };

  const handleNextPage = () => {
    if (pagination.page < pagination.totalPages) {
      setPagination((prev) => ({ ...prev, page: prev.page + 1 }));
    }
  };

  const handlePrevClaimsPage = () => {
    if (claimsPagination.page > 1) {
      setClaimsPagination((prev) => ({ ...prev, page: prev.page - 1 }));
    }
  };

  const handleNextClaimsPage = () => {
    if (claimsPagination.page < claimsPagination.totalPages) {
      setClaimsPagination((prev) => ({ ...prev, page: prev.page + 1 }));
    }
  };

  if (authLoading || (itemsLoading && myItems.length === 0 && !error && myClaims.length === 0)) {
    return (
      <div className="page-container">
        <div className="card loading-card">
          <div className="loading-spinner" aria-label="Loading" />
          <p className="loading-text">Loading dashboard…</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated || !user) return null;

  return (
    <div className="page-container">
      {/* ── Top Welcome & Action Bar ─────────────────────────────────────────── */}
      <div className="dashboard-top-bar card">
        <div className="dashboard-user-info">
          <div className="dashboard-avatar">
            {user.name ? user.name.charAt(0).toUpperCase() : '?'}
          </div>
          <div>
            <h1>{user.name}</h1>
            <div className="dashboard-meta-badges">
              <span className={`role-badge role-${user.role?.toLowerCase()}`}>
                {user.role}
              </span>
              <span className="user-email-text">{user.email}</span>
            </div>
          </div>
        </div>

        <div className="dashboard-action-btns">
          <button
            id="dash-report-lost-btn"
            className="btn-report btn-report-lost"
            onClick={() => navigate('/items/create', { state: { type: 'LOST' } })}
            aria-label="Report a lost item"
          >
            <PlusCircle size={16} />
            <span>Report Lost Item</span>
          </button>
          <button
            id="dash-report-found-btn"
            className="btn-report btn-report-found"
            onClick={() => navigate('/items/create', { state: { type: 'FOUND' } })}
            aria-label="Report a found item"
          >
            <CheckCircle size={16} />
            <span>Report Found Item</span>
          </button>
        </div>
      </div>

      {/* ── Statistics Row ─────────────────────────────────────────────────── */}
      <div className="stats-grid">
        <div className="stat-card card">
          <div className="stat-icon stat-icon-lost"><AlertCircle size={20} /></div>
          <div className="stat-info">
            <span className="stat-label">Total Lost Items</span>
            <span className="stat-value">{stats.totalLost}</span>
          </div>
        </div>

        <div className="stat-card card">
          <div className="stat-icon stat-icon-found"><CheckCircle size={20} /></div>
          <div className="stat-info">
            <span className="stat-label">Total Found Items</span>
            <span className="stat-value">{stats.totalFound}</span>
          </div>
        </div>

        <div className="stat-card card">
          <div className="stat-icon stat-icon-active"><Package size={20} /></div>
          <div className="stat-info">
            <span className="stat-label">Active Items</span>
            <span className="stat-value">{stats.totalActive}</span>
          </div>
        </div>

        <div className="stat-card card">
          <div className="stat-icon stat-icon-resolved"><CheckCircle2 size={20} /></div>
          <div className="stat-info">
            <span className="stat-label">Resolved / Claimed</span>
            <span className="stat-value">{stats.totalResolvedOrClaimed}</span>
          </div>
        </div>
      </div>

      {/* ── Profile Information Card ────────────────────────────────────────── */}
      <div className="card profile-card">
        <h2>Profile Details</h2>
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
            <span className="field-label">Account Role</span>
            <span className="field-value">{user.role || '—'}</span>
          </div>
          <div className="profile-field">
            <span className="field-label">Member Since</span>
            <span className="field-value">
              {user.createdAt ? formatDate(user.createdAt) : '—'}
            </span>
          </div>
        </div>
      </div>

      {/* ── My Reported Items Section ───────────────────────────────────────── */}
      <div className="dashboard-items-section">
        <div className="dashboard-items-header">
          <h2>My Reported Items ({stats.totalItems})</h2>
          <p className="items-subtitle">
            Manage your posted lost and found listings.
          </p>
        </div>

        {error && (
          <div className="error-card card" style={{ marginTop: '1rem' }}>
            <AlertCircle size={24} className="text-danger" />
            <p>{error}</p>
            <button
              className="btn-outline"
              onClick={() => fetchMyItems(pagination.page)}
            >
              Retry
            </button>
          </div>
        )}

        {!error && myItems.length === 0 && !itemsLoading && (
          <div className="empty-state card" style={{ marginTop: '1rem' }}>
            <Package size={36} className="empty-icon text-muted" />
            <h2>No items reported yet</h2>
            <p>You haven&apos;t reported any lost or found items yet.</p>
            <div className="report-btns" style={{ marginTop: '0.75rem', justifyContent: 'center' }}>
              <button
                className="btn-report btn-report-lost"
                onClick={() => navigate('/items/create', { state: { type: 'LOST' } })}
              >
                <PlusCircle size={16} />
                <span>Report Lost Item</span>
              </button>
              <button
                className="btn-report btn-report-found"
                onClick={() => navigate('/items/create', { state: { type: 'FOUND' } })}
              >
                <CheckCircle size={16} />
                <span>Report Found Item</span>
              </button>
            </div>
          </div>
        )}

        {!error && myItems.length > 0 && (
          <>
            <div className="dashboard-items-grid">
              {myItems.map((item) => (
                <div key={item._id} className="dash-item-card card">
                  {/* Thumbnail */}
                  <div
                    className="dash-item-media"
                    onClick={() => navigate(`/items/${item._id}`)}
                  >
                    {item.images && item.images.length > 0 ? (
                      <img
                        src={item.images[0]}
                        alt={item.title}
                        className="dash-item-img"
                        loading="lazy"
                        onError={(e) => {
                          e.target.style.display = 'none';
                        }}
                      />
                    ) : (
                      <div className="dash-item-img-placeholder">
                        <Package size={28} className="placeholder-icon" />
                        <span className="placeholder-text">{item.category}</span>
                      </div>
                    )}
                  </div>

                  {/* Body */}
                  <div className="dash-item-body">
                    <div className="dash-item-badges">
                      <span className={`type-badge ${TYPE_CLASSES[item.type] || ''}`}>
                        {item.type}
                      </span>
                      <span className={`status-badge ${STATUS_CLASSES[item.status] || ''}`}>
                        {item.status}
                      </span>
                    </div>

                    <h3 className="dash-item-title">{item.title}</h3>

                    <div className="dash-item-meta">
                      <span className="meta-item">
                        <Tag size={13} className="meta-icon" /> {item.category}
                      </span>
                      <span className="meta-item">
                        <MapPin size={13} className="meta-icon" /> {item.location}
                      </span>
                      <span className="meta-item">
                        <Calendar size={13} className="meta-icon" /> {formatDate(item.date)}
                      </span>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="dash-item-actions">
                    {/* View Claims button for FOUND items */}
                    {item.type === 'FOUND' && (
                      <button
                        id={`view-claims-btn-${item._id}`}
                        className="btn-outline btn-sm"
                        onClick={() => navigate(`/items/${item._id}/claims`)}
                        title="View and manage claims for this found item"
                      >
                        <ClipboardList size={14} />
                        <span>Claims</span>
                      </button>
                    )}
                    <button
                      className="btn-outline btn-sm"
                      onClick={() => navigate(`/items/${item._id}`)}
                      aria-label={`View details of ${item.title}`}
                    >
                      View
                    </button>
                    <button
                      className="btn-outline btn-sm"
                      onClick={() => navigate(`/items/${item._id}/edit`)}
                      aria-label={`Edit ${item.title}`}
                    >
                      <Edit3 size={14} />
                      <span>Edit</span>
                    </button>
                    <button
                      className="btn-danger btn-sm"
                      onClick={() => {
                        setDeleteError('');
                        setItemToDelete(item);
                      }}
                      aria-label={`Delete ${item.title}`}
                    >
                      <Trash2 size={14} />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Pagination */}
            {pagination.totalPages > 1 && (
              <div className="pagination" style={{ marginTop: '1.5rem' }}>
                <button
                  id="dash-pagination-prev"
                  className="btn-outline"
                  onClick={handlePrevPage}
                  disabled={pagination.page <= 1}
                  aria-label="Previous page"
                >
                  ← Previous
                </button>
                <span className="pagination-info">
                  Page {pagination.page} of {pagination.totalPages}
                </span>
                <button
                  id="dash-pagination-next"
                  className="btn-outline"
                  onClick={handleNextPage}
                  disabled={pagination.page >= pagination.totalPages}
                  aria-label="Next page"
                >
                  Next →
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {/* ── My Submitted Claims Section ─────────────────────────────────────── */}
      <div className="dashboard-items-section" style={{ marginTop: '2rem' }}>
        <div className="dashboard-items-header">
          <h2>My Submitted Claims ({claimsPagination.totalItems})</h2>
          <p className="items-subtitle">
            Track claims you filed on items found by other users.
          </p>
        </div>

        {claimsError && (
          <div className="error-card card" style={{ marginTop: '1rem' }}>
            <AlertCircle size={24} className="text-danger" />
            <p>{claimsError}</p>
            <button className="btn-outline" onClick={() => fetchMyClaims(claimsPagination.page)}>Retry</button>
          </div>
        )}

        {!claimsError && myClaims.length === 0 && !claimsLoading && (
          <div className="empty-state card" style={{ marginTop: '1rem' }}>
            <SearchX size={36} className="empty-icon text-muted" />
            <h2>No claims submitted</h2>
            <p>You haven&apos;t filed an ownership claim for any found items yet.</p>
            <button
              className="btn-outline"
              style={{ marginTop: '0.75rem' }}
              onClick={() => navigate('/items')}
            >
              <span>Browse Found Items</span>
              <ArrowRight size={13} />
            </button>
          </div>
        )}

        {!claimsError && myClaims.length > 0 && (
          <>
            <div className="my-claims-grid">
              {myClaims.map((claim) => (
                <div key={claim._id} className="my-claim-card card">
                  <div className="my-claim-card-top">
                    {/* Item Thumbnail */}
                    <div
                      className="my-claim-item-media"
                      onClick={() => navigate(`/items/${claim.item?._id}`)}
                    >
                      {claim.item?.images && claim.item.images.length > 0 ? (
                        <img
                          src={claim.item.images[0]}
                          alt={claim.item.title}
                          className="my-claim-item-img"
                          onError={(e) => { e.target.style.display = 'none'; }}
                        />
                      ) : (
                        <div className="my-claim-placeholder">
                          <Package size={20} />
                        </div>
                      )}
                    </div>

                    <div className="my-claim-item-info">
                      <div className="my-claim-header-row">
                        <span className={`claim-status-badge ${CLAIM_STATUS_CLASSES[claim.status] || ''}`}>
                          {claim.status}
                        </span>
                        <span className="my-claim-date">{formatDate(claim.createdAt)}</span>
                      </div>

                      <h3
                        className="my-claim-title"
                        onClick={() => navigate(`/items/${claim.item?._id}`)}
                      >
                        {claim.item?.title || 'Claimed Item'}
                      </h3>

                      <div className="my-claim-meta">
                        {claim.item?.category && (
                          <span className="meta-item">
                            <Tag size={12} className="meta-icon" /> {claim.item.category}
                          </span>
                        )}
                        {claim.item?.location && (
                          <span className="meta-item">
                            <MapPin size={12} className="meta-icon" /> {claim.item.location}
                          </span>
                        )}
                        {claim.owner?.name && (
                          <span className="meta-item">
                            <User size={12} className="meta-icon" /> Found by {claim.owner.name}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Claim Message Preview */}
                  <div className="my-claim-message-preview">
                    <span className="my-claim-msg-label">Your message / proof:</span>
                    <p className="my-claim-msg-text">{claim.message}</p>
                  </div>

                  {/* Status Indicator Bar */}
                  <div className="my-claim-status-bar">
                    {claim.status === 'PENDING' && (
                      <span className="claim-status-note status-note-pending">
                        <Clock size={14} /> Pending Owner Review
                      </span>
                    )}
                    {claim.status === 'APPROVED' && (
                      <span className="claim-status-note status-note-approved">
                        <CheckCircle2 size={14} /> Claim Approved! Contact finder: {claim.owner?.email || ''}
                      </span>
                    )}
                    {claim.status === 'REJECTED' && (
                      <span className="claim-status-note status-note-rejected">
                        <XCircle size={14} /> Claim Rejected by finder
                      </span>
                    )}

                    <button
                      className="btn-outline btn-sm"
                      onClick={() => navigate(`/items/${claim.item?._id}`)}
                    >
                      <span>View Item</span>
                      <ArrowRight size={13} />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Claims Pagination */}
            {claimsPagination.totalPages > 1 && (
              <div className="pagination" style={{ marginTop: '1.5rem' }}>
                <button
                  id="claims-pagination-prev"
                  className="btn-outline"
                  onClick={handlePrevClaimsPage}
                  disabled={claimsPagination.page <= 1}
                  aria-label="Previous claims page"
                >
                  ← Previous
                </button>
                <span className="pagination-info">
                  Page {claimsPagination.page} of {claimsPagination.totalPages}
                </span>
                <button
                  id="claims-pagination-next"
                  className="btn-outline"
                  onClick={handleNextClaimsPage}
                  disabled={claimsPagination.page >= claimsPagination.totalPages}
                  aria-label="Next claims page"
                >
                  Next →
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {/* ── Delete Confirmation Dialog ──────────────────────────────────────── */}
      {itemToDelete && (
        <div className="delete-confirm-overlay">
          <div className="delete-confirm-box">
            <h3>Delete item: &quot;{itemToDelete.title}&quot;?</h3>
            <p>
              This will permanently delete this listing and its images from Cloudinary.
              This action cannot be undone.
            </p>
            {deleteError && <div className="form-error-banner">{deleteError}</div>}
            <div className="delete-confirm-actions">
              <button
                id="dash-confirm-delete-btn"
                className="btn-danger"
                onClick={confirmDelete}
                disabled={deleting}
              >
                {deleting ? 'Deleting…' : 'Yes, Delete Item'}
              </button>
              <button
                id="dash-cancel-delete-btn"
                className="btn-ghost"
                onClick={() => setItemToDelete(null)}
                disabled={deleting}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DashboardPage;
