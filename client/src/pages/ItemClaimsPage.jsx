import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  AlertOctagon,
  SearchX,
  Lock,
  AlertTriangle,
  ClipboardList,
  CheckCircle2,
  XCircle,
  Mail,
  Phone,
  ArrowLeft,
  ArrowRight
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

const STATUS_CLASSES = {
  PENDING: 'claim-status-pending',
  APPROVED: 'claim-status-approved',
  REJECTED: 'claim-status-rejected'
};

const formatDate = (dateStr) => {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};

const isValidObjectId = (id) => /^[a-f\d]{24}$/i.test(id);

const ItemClaimsPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated, loading: authLoading } = useAuth();

  const [item, setItem] = useState(null);
  const [claims, setClaims] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [unauthorized, setUnauthorized] = useState(false);
  const [notFound, setNotFound] = useState(false);
  const [invalidId, setInvalidId] = useState(false);

  // Action dialog state: { type: 'APPROVE' | 'REJECT', claim: object }
  const [confirmAction, setConfirmAction] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [actionError, setActionError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  // Auth guard
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      navigate('/login', { replace: true, state: { from: `/items/${id}/claims` } });
    }
  }, [authLoading, isAuthenticated, navigate, id]);

  const fetchClaims = useCallback(async () => {
    setLoading(true);
    setError('');
    setUnauthorized(false);
    setNotFound(false);
    setInvalidId(false);

    if (!isValidObjectId(id)) {
      setInvalidId(true);
      setLoading(false);
      return;
    }

    try {
      const response = await api.get(`/claims/item/${id}`);
      setItem(response.data.item);
      setClaims(response.data.data || []);
    } catch (err) {
      if (err.response?.status === 403) {
        setUnauthorized(true);
      } else if (err.response?.status === 404) {
        setNotFound(true);
      } else if (err.response?.status === 400) {
        setInvalidId(true);
      } else {
        setError(err.response?.data?.message || 'Failed to load claims for this item.');
      }
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    if (isAuthenticated) {
      fetchClaims();
    }
  }, [isAuthenticated, fetchClaims]);

  const handleAction = async () => {
    if (!confirmAction) return;

    setActionLoading(true);
    setActionError('');
    setSuccessMessage('');

    const { type, claim } = confirmAction;
    const endpoint = `/claims/${claim._id}/${type.toLowerCase()}`;

    try {
      await api.put(endpoint);
      setSuccessMessage(
        type === 'APPROVE'
          ? `Claim from ${claim.claimant?.name || 'claimant'} has been approved! The item is now marked as CLAIMED.`
          : `Claim from ${claim.claimant?.name || 'claimant'} has been rejected.`
      );
      setConfirmAction(null);
      // Refresh claims list & item status
      fetchClaims();
    } catch (err) {
      setActionError(
        err.response?.data?.message || `Failed to ${type.toLowerCase()} claim.`
      );
    } finally {
      setActionLoading(false);
    }
  };

  if (authLoading || loading) {
    return (
      <div className="page-container">
        <div className="card loading-card">
          <div className="loading-spinner" aria-label="Loading" />
          <p className="loading-text">Loading claims…</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) return null;

  if (invalidId) {
    return (
      <div className="page-container">
        <div className="error-card card">
          <AlertOctagon size={28} className="text-danger" />
          <h2>Invalid Item ID</h2>
          <p>The specified item ID format is invalid.</p>
          <button className="btn-outline" onClick={() => navigate('/dashboard')}>
            <ArrowLeft size={14} />
            <span>Back to Dashboard</span>
          </button>
        </div>
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="page-container">
        <div className="error-card card">
          <SearchX size={28} className="text-muted" />
          <h2>Item Not Found</h2>
          <p>This item does not exist or has been deleted.</p>
          <button className="btn-outline" onClick={() => navigate('/dashboard')}>
            <ArrowLeft size={14} />
            <span>Back to Dashboard</span>
          </button>
        </div>
      </div>
    );
  }

  if (unauthorized) {
    return (
      <div className="page-container">
        <div className="error-card card">
          <Lock size={28} className="text-danger" />
          <h2>Access Restricted</h2>
          <p>Only the item owner or an administrator can view claims for this item.</p>
          <button className="btn-outline" onClick={() => navigate(`/items/${id}`)}>
            <ArrowLeft size={14} />
            <span>View Item Details</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="page-container">
      <Link to={`/items/${id}`} className="back-link">
        <ArrowLeft size={14} />
        <span>Back to Item</span>
      </Link>

      {/* Page Header */}
      <div className="item-claims-header card">
        <div className="item-claims-header-info">
          <h1>Claims for: {item?.title}</h1>
          <div className="item-claims-meta-tags">
            <span className="type-badge type-found">FOUND</span>
            <span className={`status-badge status-${item?.status?.toLowerCase()}`}>
              {item?.status}
            </span>
            <span className="items-subtitle">
              {claims.length} claim{claims.length !== 1 ? 's' : ''} submitted
            </span>
          </div>
        </div>
        <button
          className="btn-outline btn-sm"
          onClick={() => navigate(`/items/${id}`)}
        >
          <span>View Item Listing</span>
          <ArrowRight size={13} />
        </button>
      </div>

      {successMessage && (
        <div className="form-success-banner">{successMessage}</div>
      )}

      {error && (
        <div className="error-card card">
          <AlertTriangle size={24} className="text-danger" />
          <p>{error}</p>
          <button className="btn-outline" onClick={fetchClaims}>Retry</button>
        </div>
      )}

      {/* Empty Claims State */}
      {!error && claims.length === 0 && (
        <div className="empty-state card">
          <ClipboardList size={36} className="empty-icon text-muted" />
          <h2>No Claims Submitted Yet</h2>
          <p>
            No users have filed a claim for this found item yet. When someone submits a claim,
            their proof message and contact information will appear here for your review.
          </p>
          <button className="btn-outline" onClick={() => navigate(`/items/${id}`)}>
            <ArrowLeft size={14} />
            <span>Back to Item</span>
          </button>
        </div>
      )}

      {/* Claims List */}
      {!error && claims.length > 0 && (
        <div className="claims-list">
          {claims.map((claim) => (
            <div key={claim._id} className="claim-card card">
              {/* Claim Card Top */}
              <div className="claim-card-top">
                <div className="claimant-profile">
                  <div className="claimant-avatar">
                    {claim.claimant?.name ? claim.claimant.name.charAt(0).toUpperCase() : '?'}
                  </div>
                  <div>
                    <h3 className="claimant-name">{claim.claimant?.name || 'Unknown Claimant'}</h3>
                    <div className="claimant-contact">
                      {claim.claimant?.email && (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                          <Mail size={12} /> {claim.claimant.email}
                        </span>
                      )}
                      {claim.claimant?.phone && (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                          <Phone size={12} /> {claim.claimant.phone}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="claim-card-badge-col">
                  <span className={`claim-status-badge ${STATUS_CLASSES[claim.status] || ''}`}>
                    {claim.status}
                  </span>
                  <span className="claim-date-text">{formatDate(claim.createdAt)}</span>
                </div>
              </div>

              {/* Claim Message / Proof */}
              <div className="claim-message-box">
                <span className="claim-message-label">Claimant&apos;s Proof / Message:</span>
                <p className="claim-message-text">{claim.message}</p>
              </div>

              {/* Actions for PENDING claim */}
              {claim.status === 'PENDING' && item?.status === 'ACTIVE' && (
                <div className="claim-action-row">
                  <button
                    id={`approve-claim-btn-${claim._id}`}
                    className="btn-primary btn-sm btn-approve"
                    onClick={() => {
                      setActionError('');
                      setConfirmAction({ type: 'APPROVE', claim });
                    }}
                  >
                    <CheckCircle2 size={14} />
                    <span>Approve Claim</span>
                  </button>
                  <button
                    id={`reject-claim-btn-${claim._id}`}
                    className="btn-danger btn-sm"
                    onClick={() => {
                      setActionError('');
                      setConfirmAction({ type: 'REJECT', claim });
                    }}
                  >
                    <XCircle size={14} />
                    <span>Reject Claim</span>
                  </button>
                </div>
              )}

              {claim.status === 'APPROVED' && (
                <div className="claim-resolution-notice claim-resolution-approved">
                  <CheckCircle2 size={16} />
                  <span>You approved this claim. The item has been marked as CLAIMED.</span>
                </div>
              )}

              {claim.status === 'REJECTED' && (
                <div className="claim-resolution-notice claim-resolution-rejected">
                  <XCircle size={16} />
                  <span>This claim was rejected.</span>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Confirmation Modal */}
      {confirmAction && (
        <div className="delete-confirm-overlay">
          <div className="delete-confirm-box">
            <h3>
              {confirmAction.type === 'APPROVE'
                ? 'Approve this claim?'
                : 'Reject this claim?'}
            </h3>
            <p>
              {confirmAction.type === 'APPROVE'
                ? `Approving this claim from ${confirmAction.claim.claimant?.name || 'the claimant'} will mark this item as CLAIMED and automatically reject all other pending claims.`
                : `Are you sure you want to reject the claim from ${confirmAction.claim.claimant?.name || 'the claimant'}? The item will remain ACTIVE.`}
            </p>
            {actionError && <div className="form-error-banner">{actionError}</div>}
            <div className="delete-confirm-actions">
              <button
                id="confirm-claim-action-btn"
                className={confirmAction.type === 'APPROVE' ? 'btn-primary' : 'btn-danger'}
                onClick={handleAction}
                disabled={actionLoading}
              >
                {actionLoading
                  ? 'Processing…'
                  : confirmAction.type === 'APPROVE'
                  ? 'Yes, Approve Claim'
                  : 'Yes, Reject Claim'}
              </button>
              <button
                className="btn-ghost"
                onClick={() => setConfirmAction(null)}
                disabled={actionLoading}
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

export default ItemClaimsPage;
