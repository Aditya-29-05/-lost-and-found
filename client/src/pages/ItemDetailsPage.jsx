import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import api from '../services/api';

const formatDate = (dateStr) => {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
};

const isValidObjectId = (id) => /^[a-f\d]{24}$/i.test(id);

const STATUS_CLASSES = {
  ACTIVE: 'status-active',
  RESOLVED: 'status-resolved',
  CLAIMED: 'status-claimed'
};

const TYPE_CLASSES = {
  LOST: 'type-lost',
  FOUND: 'type-found'
};

const ItemDetailsPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [item, setItem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notFound, setNotFound] = useState(false);
  const [invalidId, setInvalidId] = useState(false);

  useEffect(() => {
    // Reset state on id change
    setItem(null);
    setError('');
    setNotFound(false);
    setInvalidId(false);

    if (!isValidObjectId(id)) {
      setInvalidId(true);
      setLoading(false);
      return;
    }

    const fetchItem = async () => {
      setLoading(true);
      try {
        const response = await api.get(`/items/${id}`);
        setItem(response.data.data);
      } catch (err) {
        if (err.response?.status === 404) {
          setNotFound(true);
        } else if (err.response?.status === 400) {
          setInvalidId(true);
        } else {
          setError(
            err.response?.data?.message ||
              'Failed to load item details. Please try again.'
          );
        }
      } finally {
        setLoading(false);
      }
    };

    fetchItem();
  }, [id]);

  if (loading) {
    return (
      <div className="page-container">
        <div className="card loading-card">
          <div className="loading-spinner" aria-label="Loading" />
          <p className="loading-text">Loading item details…</p>
        </div>
      </div>
    );
  }

  if (invalidId) {
    return (
      <div className="page-container">
        <div className="error-card card">
          <span className="error-icon">❌</span>
          <h2>Invalid Item ID</h2>
          <p>The item ID in the URL is not valid.</p>
          <button className="btn-outline" onClick={() => navigate('/items')}>
            ← Back to Items
          </button>
        </div>
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="page-container">
        <div className="error-card card">
          <span className="error-icon">🔍</span>
          <h2>Item Not Found</h2>
          <p>This item may have been removed or does not exist.</p>
          <button className="btn-outline" onClick={() => navigate('/items')}>
            ← Back to Items
          </button>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="page-container">
        <div className="error-card card">
          <span className="error-icon">⚠️</span>
          <h2>Something went wrong</h2>
          <p>{error}</p>
          <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
            <button className="btn-outline" onClick={() => window.location.reload()}>
              Retry
            </button>
            <button className="btn-ghost" onClick={() => navigate('/items')}>
              ← Back to Items
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!item) return null;

  return (
    <div className="page-container">
      <Link to="/items" className="back-link">← Back to Items</Link>

      <div className="item-detail-card card">
        <div className="item-detail-header">
          <div className="item-detail-badges">
            <span className={`type-badge ${TYPE_CLASSES[item.type] || ''}`}>
              {item.type}
            </span>
            <span className={`status-badge ${STATUS_CLASSES[item.status] || ''}`}>
              {item.status}
            </span>
          </div>
          <h1 className="item-detail-title">{item.title}</h1>
        </div>

        {/* Images */}
        {item.images && item.images.length > 0 && (
          <div className="item-images">
            {item.images.map((src, idx) => (
              <img
                key={idx}
                src={src}
                alt={`${item.title} image ${idx + 1}`}
                className="item-image"
                onError={(e) => { e.target.style.display = 'none'; }}
              />
            ))}
          </div>
        )}

        {/* Description */}
        <div className="detail-section">
          <h2>Description</h2>
          <p className="item-detail-desc">{item.description}</p>
        </div>

        {/* Item Meta Grid */}
        <div className="detail-grid">
          <div className="detail-field">
            <span className="field-label">Category</span>
            <span className="field-value">{item.category || '—'}</span>
          </div>
          <div className="detail-field">
            <span className="field-label">Location</span>
            <span className="field-value">{item.location || '—'}</span>
          </div>
          <div className="detail-field">
            <span className="field-label">Date</span>
            <span className="field-value">{formatDate(item.date)}</span>
          </div>
          <div className="detail-field">
            <span className="field-label">Posted On</span>
            <span className="field-value">{formatDate(item.createdAt)}</span>
          </div>
        </div>

        {/* Owner / Contact Info */}
        {item.user && (
          <div className="detail-section">
            <h2>Reported By</h2>
            <div className="detail-grid">
              <div className="detail-field">
                <span className="field-label">Name</span>
                <span className="field-value">{item.user.name || '—'}</span>
              </div>
              <div className="detail-field">
                <span className="field-label">Email</span>
                <span className="field-value">
                  {item.user.email ? (
                    <a href={`mailto:${item.user.email}`} className="auth-link">
                      {item.user.email}
                    </a>
                  ) : '—'}
                </span>
              </div>
              {item.user.phone && (
                <div className="detail-field">
                  <span className="field-label">Phone</span>
                  <span className="field-value">{item.user.phone}</span>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ItemDetailsPage;
