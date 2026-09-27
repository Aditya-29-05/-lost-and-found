import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  AlertOctagon,
  SearchX,
  AlertTriangle,
  Info,
  Lock,
  CheckCircle2,
  Package,
  Tag,
  MapPin,
  Calendar,
  ArrowLeft
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

const formatDate = (dateStr) => {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
};

const isValidObjectId = (id) => /^[a-f\d]{24}$/i.test(id);

const CreateClaimPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated, loading: authLoading } = useAuth();

  const [item, setItem] = useState(null);
  const [fetchLoading, setFetchLoading] = useState(true);
  const [fetchError, setFetchError] = useState('');
  const [notFound, setNotFound] = useState(false);
  const [invalidId, setInvalidId] = useState(false);

  const [message, setMessage] = useState('');
  const [fieldError, setFieldError] = useState('');
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);

  // Auth guard
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      navigate('/login', { replace: true, state: { from: `/items/${id}/claim` } });
    }
  }, [authLoading, isAuthenticated, navigate, id]);

  // Fetch target item
  useEffect(() => {
    if (authLoading || !isAuthenticated) return;

    setFetchError('');
    setNotFound(false);
    setInvalidId(false);

    if (!isValidObjectId(id)) {
      setInvalidId(true);
      setFetchLoading(false);
      return;
    }

    const fetchItem = async () => {
      setFetchLoading(true);
      try {
        const response = await api.get(`/items/${id}`);
        const fetchedItem = response.data.data;
        setItem(fetchedItem);
      } catch (err) {
        if (err.response?.status === 404) setNotFound(true);
        else if (err.response?.status === 400) setInvalidId(true);
        else setFetchError(err.response?.data?.message || 'Failed to load item.');
      } finally {
        setFetchLoading(false);
      }
    };

    fetchItem();
  }, [id, authLoading, isAuthenticated]);

  const handleMessageChange = (e) => {
    setMessage(e.target.value);
    if (fieldError) setFieldError('');
    if (serverError) setServerError('');
  };

  const validate = () => {
    const trimmed = message.trim();
    if (!trimmed) return 'Please provide a message explaining why this item belongs to you.';
    if (trimmed.length < 10) return 'Claim message must be at least 10 characters long.';
    if (trimmed.length > 500) return 'Claim message cannot exceed 500 characters.';
    return '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;

    setServerError('');
    setFieldError('');

    const errorMsg = validate();
    if (errorMsg) {
      setFieldError(errorMsg);
      return;
    }

    setSubmitting(true);
    try {
      await api.post('/claims', {
        itemId: id,
        message: message.trim()
      });

      setSuccess(true);
      setTimeout(() => {
        navigate(`/items/${id}`);
      }, 1500);
    } catch (err) {
      setServerError(
        err.response?.data?.message || 'Failed to submit claim. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (authLoading || fetchLoading) {
    return (
      <div className="page-container">
        <div className="card loading-card">
          <div className="loading-spinner" aria-label="Loading" />
          <p className="loading-text">Loading item information…</p>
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
          <p>The item ID specified is invalid.</p>
          <button className="btn-outline" onClick={() => navigate('/items')}>
            <ArrowLeft size={14} />
            <span>Back to Items</span>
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
          <p>This item does not exist or was removed.</p>
          <button className="btn-outline" onClick={() => navigate('/items')}>
            <ArrowLeft size={14} />
            <span>Back to Items</span>
          </button>
        </div>
      </div>
    );
  }

  if (fetchError) {
    return (
      <div className="page-container">
        <div className="error-card card">
          <AlertTriangle size={28} className="text-danger" />
          <h2>Failed to load item</h2>
          <p>{fetchError}</p>
          <button className="btn-outline" onClick={() => window.location.reload()}>Retry</button>
        </div>
      </div>
    );
  }

  if (!item) return null;

  // Check if item is claimable
  const isOwner = user?._id === (item.user?._id || item.user);
  const isFound = item.type === 'FOUND';
  const isActive = item.status === 'ACTIVE';

  if (!isFound) {
    return (
      <div className="page-container">
        <div className="error-card card">
          <Info size={28} className="text-primary" />
          <h2>Cannot Claim Lost Item</h2>
          <p>Claims can only be filed for items reported as <strong>FOUND</strong>.</p>
          <button className="btn-outline" onClick={() => navigate(`/items/${id}`)}>
            <ArrowLeft size={14} />
            <span>Back to Item</span>
          </button>
        </div>
      </div>
    );
  }

  if (!isActive) {
    return (
      <div className="page-container">
        <div className="error-card card">
          <Lock size={28} className="text-danger" />
          <h2>Item No Longer Available</h2>
          <p>This item has already been marked as <strong>{item.status}</strong> and cannot receive new claims.</p>
          <button className="btn-outline" onClick={() => navigate(`/items/${id}`)}>
            <ArrowLeft size={14} />
            <span>Back to Item</span>
          </button>
        </div>
      </div>
    );
  }

  if (isOwner) {
    return (
      <div className="page-container">
        <div className="error-card card">
          <AlertTriangle size={28} className="text-danger" />
          <h2>You Own This Item</h2>
          <p>You cannot submit a claim on an item that you reported.</p>
          <button className="btn-outline" onClick={() => navigate(`/items/${id}`)}>
            <ArrowLeft size={14} />
            <span>Back to Item</span>
          </button>
        </div>
      </div>
    );
  }

  if (success) {
    return (
      <div className="page-container">
        <div className="create-success-card card">
          <CheckCircle2 size={40} className="success-icon text-success" />
          <h2>Claim Submitted Successfully!</h2>
          <p>The item finder will review your claim and message. Redirecting to item page…</p>
          <div className="loading-spinner" style={{ marginTop: '0.75rem' }} />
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

      <div className="create-item-card card">
        <div className="create-item-header">
          <h1>Submit Ownership Claim</h1>
          <p className="items-subtitle">
            Provide details proving this found item belongs to you.
          </p>
        </div>

        {/* Item Summary Banner */}
        <div className="claim-item-summary card">
          {item.images && item.images.length > 0 ? (
            <img
              src={item.images[0]}
              alt={item.title}
              className="claim-summary-img"
              onError={(e) => { e.target.style.display = 'none'; }}
            />
          ) : (
            <div className="claim-summary-img-placeholder">
              <Package size={28} className="text-muted" />
            </div>
          )}
          <div className="claim-summary-info">
            <h3>{item.title}</h3>
            <div className="claim-summary-meta">
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                <Tag size={12} /> {item.category}
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                <MapPin size={12} /> {item.location}
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                <Calendar size={12} /> Found on {formatDate(item.date)}
              </span>
            </div>
            {item.description && (
              <p className="claim-summary-desc">{item.description}</p>
            )}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="create-item-form" style={{ marginTop: '1.5rem' }} noValidate>
          {serverError && (
            <div className="form-error-banner">{serverError}</div>
          )}

          <div className="form-group">
            <label htmlFor="claim-message">
              Proof / Description of Ownership <span className="required-star">*</span>
            </label>
            <textarea
              id="claim-message"
              name="message"
              value={message}
              onChange={handleMessageChange}
              placeholder="Describe distinguishing marks, serial numbers, wallpapers, passwords, contents, or where/when you lost it…"
              className={`create-textarea${fieldError ? ' input-error' : ''}`}
              disabled={submitting}
              rows={5}
              maxLength={500}
            />
            <div className="textarea-footer">
              {fieldError ? (
                <span className="field-error">{fieldError}</span>
              ) : (
                <span className="upload-subtext">Min 10 characters, max 500 characters</span>
              )}
              <span className="char-count">{message.length} / 500</span>
            </div>
          </div>

          <div className="create-item-actions">
            <button
              type="submit"
              id="submit-claim-btn"
              className="btn-primary create-submit-btn"
              disabled={submitting}
            >
              {submitting ? (
                <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', justifyContent: 'center' }}>
                  <span style={{ width: '16px', height: '16px', border: '2px solid rgba(255,255,255,0.4)', borderTopColor: '#fff', borderRadius: '50%', animation: 'spin 0.8s linear infinite', display: 'inline-block' }} />
                  Submitting Claim…
                </span>
              ) : 'Submit Claim'}
            </button>
            <Link
              to={`/items/${id}`}
              className="btn-ghost"
              style={{ textAlign: 'center', textDecoration: 'none', padding: '0.65rem 1.25rem' }}
            >
              Cancel
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateClaimPage;
