import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  MessageSquare,
  ClipboardList,
  Edit3,
  Trash2,
  ShieldCheck,
  CheckCircle2,
  AlertOctagon,
  AlertTriangle,
  SearchX,
  ImageOff,
  Image as ImageIcon,
  ArrowLeft,
  ArrowRight
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

const formatDate = (dateStr) => {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleDateString(undefined, {
    year: 'numeric', month: 'long', day: 'numeric'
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
  const { user, isAuthenticated } = useAuth();

  const [item, setItem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notFound, setNotFound] = useState(false);
  const [invalidId, setInvalidId] = useState(false);

  // Gallery active index
  const [activeImgIndex, setActiveImgIndex] = useState(0);
  const [brokenImages, setBrokenImages] = useState({});

  // Delete state
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  // Chat initiation state
  const [startingChat, setStartingChat] = useState(false);
  const [chatError, setChatError] = useState('');

  const handleStartChat = async () => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: `/items/${id}` } });
      return;
    }
    setStartingChat(true);
    setChatError('');
    try {
      const res = await api.post('/chat/conversations', { itemId: id });
      navigate(`/messages/${res.data.data._id}`);
    } catch (err) {
      setChatError(
        err.response?.data?.message || 'Failed to start chat. Please try again.'
      );
      setStartingChat(false);
    }
  };

  useEffect(() => {
    setItem(null);
    setError('');
    setNotFound(false);
    setInvalidId(false);
    setShowDeleteConfirm(false);
    setDeleteError('');
    setActiveImgIndex(0);
    setBrokenImages({});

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
        if (err.response?.status === 404) setNotFound(true);
        else if (err.response?.status === 400) setInvalidId(true);
        else setError(err.response?.data?.message || 'Failed to load item details. Please try again.');
      } finally {
        setLoading(false);
      }
    };

    fetchItem();
  }, [id]);

  // Ownership flags
  const isOwner = isAuthenticated && item && (
    user?._id === (item.user?._id || item.user)
  );
  const isAdmin = user?.role === 'ADMIN';
  const canManage = isOwner || isAdmin;

  const handleDelete = async () => {
    setDeleting(true);
    setDeleteError('');
    try {
      await api.delete(`/items/${id}`);
      navigate('/items');
    } catch (err) {
      setDeleteError(
        err.response?.status === 403
          ? 'You are not authorized to delete this item.'
          : err.response?.data?.message || 'Failed to delete item. Please try again.'
      );
      setDeleting(false);
      setShowDeleteConfirm(false);
    }
  };

  const handleImageError = (index) => {
    setBrokenImages((prev) => ({ ...prev, [index]: true }));
  };

  // ── Loading / error states ──────────────────────────────────────────────────
  if (loading) return (
    <div className="page-container">
      <div className="card loading-card">
        <div className="loading-spinner" aria-label="Loading" />
        <p className="loading-text">Loading item details…</p>
      </div>
    </div>
  );

  if (invalidId) return (
    <div className="page-container">
      <div className="error-card card">
        <AlertOctagon size={28} className="text-danger" />
        <h2>Invalid Item ID</h2>
        <p>The item ID in the URL is not valid.</p>
        <button className="btn-outline" onClick={() => navigate('/items')}>
          <ArrowLeft size={14} />
          <span>Back to Items</span>
        </button>
      </div>
    </div>
  );

  if (notFound) return (
    <div className="page-container">
      <div className="error-card card">
        <SearchX size={28} className="text-muted" />
        <h2>Item Not Found</h2>
        <p>This item may have been removed or does not exist.</p>
        <button className="btn-outline" onClick={() => navigate('/items')}>
          <ArrowLeft size={14} />
          <span>Back to Items</span>
        </button>
      </div>
    </div>
  );

  if (error) return (
    <div className="page-container">
      <div className="error-card card">
        <AlertTriangle size={28} className="text-danger" />
        <h2>Something went wrong</h2>
        <p>{error}</p>
        <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
          <button className="btn-outline" onClick={() => window.location.reload()}>Retry</button>
          <button className="btn-ghost" onClick={() => navigate('/items')}>
            <ArrowLeft size={14} />
            <span>Back to Items</span>
          </button>
        </div>
      </div>
    </div>
  );

  if (!item) return null;

  return (
    <div className="page-container">
      <Link to="/items" className="back-link">
        <ArrowLeft size={14} />
        <span>Back to Items</span>
      </Link>

      <div className="item-detail-card card">
        {/* Header with badges + title + action buttons */}
        <div className="item-detail-header">
          <div className="item-detail-top-row">
            <div className="item-detail-badges">
              <span className={`type-badge ${TYPE_CLASSES[item.type] || ''}`}>{item.type}</span>
              <span className={`status-badge ${STATUS_CLASSES[item.status] || ''}`}>{item.status}</span>
            </div>

            {/* Top Action Buttons */}
            <div className="item-manage-btns">
              {!isOwner && (
                <button
                  id="message-poster-btn"
                  className="btn-primary btn-sm"
                  onClick={handleStartChat}
                  disabled={startingChat}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
                >
                  <MessageSquare size={14} />
                  <span>{startingChat ? 'Starting Chat…' : `Message ${item.type === 'FOUND' ? 'Finder' : 'Owner'}`}</span>
                </button>
              )}

              {/* Owner / Admin Management Buttons */}
              {canManage && (
                <>
                  {item.type === 'FOUND' && (
                    <button
                      id="view-claims-btn"
                      className="btn-outline btn-sm"
                      onClick={() => navigate(`/items/${id}/claims`)}
                      aria-label="Manage claims for this item"
                    >
                      <ClipboardList size={14} />
                      <span>{item.status === 'CLAIMED' ? 'View Claims History' : 'Manage Claims'}</span>
                    </button>
                  )}
                  <button
                    id="edit-item-btn"
                    className="btn-outline btn-sm"
                    onClick={() => navigate(`/items/${id}/edit`)}
                    aria-label="Edit this item"
                  >
                    <Edit3 size={14} />
                    <span>Edit</span>
                  </button>
                  <button
                    id="delete-item-btn"
                    className="btn-danger btn-sm"
                    onClick={() => setShowDeleteConfirm(true)}
                    aria-label="Delete this item"
                    disabled={deleting}
                  >
                    <Trash2 size={14} />
                    <span>Delete</span>
                  </button>
                </>
              )}
            </div>
          </div>

          {chatError && <div className="form-error-banner" style={{ margin: '0.75rem 0' }}>{chatError}</div>}

          <h1 className="item-detail-title">{item.title}</h1>
        </div>

        {/* Claim Call-to-Action Section for FOUND Items */}
        {item.type === 'FOUND' && (
          <div className="claim-cta-banner">
            {item.status === 'ACTIVE' && (
              <>
                {!isAuthenticated ? (
                  <div className="claim-cta-content">
                    <div>
                      <h3>Is this your lost item?</h3>
                      <p>Sign in to submit an ownership claim and verify with the finder.</p>
                    </div>
                    <button
                      id="login-to-claim-btn"
                      className="btn-primary"
                      onClick={() => navigate('/login', { state: { from: `/items/${id}/claim` } })}
                    >
                      Login to Claim →
                    </button>
                  </div>
                ) : !isOwner ? (
                  <div className="claim-cta-content">
                    <div>
                      <h3>Is this your lost item?</h3>
                      <p>Submit a claim with proof of ownership to contact the finder.</p>
                    </div>
                    <button
                      id="claim-this-item-btn"
                      className="btn-primary btn-claim"
                      onClick={() => navigate(`/items/${id}/claim`)}
                    >
                      <ShieldCheck size={16} />
                      <span>Claim This Item</span>
                    </button>
                  </div>
                ) : (
                  <div className="claim-cta-content">
                    <div>
                      <h3>You reported finding this item</h3>
                      <p>Review incoming ownership claims and approve the rightful owner.</p>
                    </div>
                    <button
                      id="owner-manage-claims-btn"
                      className="btn-outline"
                      onClick={() => navigate(`/items/${id}/claims`)}
                    >
                      <ClipboardList size={15} />
                      <span>Manage Claims</span>
                      <ArrowRight size={14} />
                    </button>
                  </div>
                )}
              </>
            )}

            {item.status === 'CLAIMED' && (
              <div className="item-claimed-banner">
                <CheckCircle2 size={24} className="claimed-icon text-success" />
                <div>
                  <h3>Item Claimed &amp; Resolved</h3>
                  <p>This item has been successfully returned to its verified owner. New claims are closed.</p>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Delete error banner */}
        {deleteError && (
          <div className="form-error-banner">{deleteError}</div>
        )}

        {/* Delete confirmation modal */}
        {showDeleteConfirm && (
          <div className="delete-confirm-overlay">
            <div className="delete-confirm-box">
              <h3>Delete this item?</h3>
              <p>This action cannot be undone. The item and its uploaded images will be permanently removed.</p>
              <div className="delete-confirm-actions">
                <button
                  id="confirm-delete-btn"
                  className="btn-danger"
                  onClick={handleDelete}
                  disabled={deleting}
                >
                  {deleting ? (
                    <span style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                      <span style={{ width: '14px', height: '14px', border: '2px solid rgba(255,255,255,0.4)', borderTopColor: '#fff', borderRadius: '50%', animation: 'spin 0.8s linear infinite', display: 'inline-block' }} />
                      Deleting…
                    </span>
                  ) : 'Yes, Delete'}
                </button>
                <button
                  id="cancel-delete-btn"
                  className="btn-ghost"
                  onClick={() => setShowDeleteConfirm(false)}
                  disabled={deleting}
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ── Image Gallery ──────────────────────────────────────────────────── */}
        <div className="detail-gallery-container">
          {item.images && item.images.length > 0 ? (
            <div className="detail-gallery">
              {/* Main Featured Image */}
              <div className="gallery-main-view">
                {!brokenImages[activeImgIndex] ? (
                  <img
                    src={item.images[activeImgIndex]}
                    alt={`${item.title} view ${activeImgIndex + 1}`}
                    className="gallery-main-img"
                    onError={() => handleImageError(activeImgIndex)}
                  />
                ) : (
                  <div className="gallery-broken-placeholder">
                    <ImageOff size={16} />
                    <span>Image unavailable</span>
                  </div>
                )}
              </div>

              {/* Thumbnails Row */}
              {item.images.length > 1 && (
                <div className="gallery-thumbnails">
                  {item.images.map((imgUrl, idx) => (
                    <button
                      key={idx}
                      type="button"
                      className={`gallery-thumb-btn ${activeImgIndex === idx ? 'active' : ''}`}
                      onClick={() => setActiveImgIndex(idx)}
                      aria-label={`View image ${idx + 1}`}
                    >
                      <img
                        src={imgUrl}
                        alt={`Thumb ${idx + 1}`}
                        className="gallery-thumb-img"
                        onError={() => handleImageError(idx)}
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="detail-no-images">
              <ImageIcon size={32} className="no-img-icon text-muted" />
              <p>No images uploaded for this item</p>
            </div>
          )}
        </div>

        {/* Description */}
        <div className="detail-section">
          <h2>Description</h2>
          <p className="item-detail-desc">{item.description}</p>
        </div>

        {/* Meta Grid */}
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
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.75rem' }}>
              <h2 style={{ margin: 0 }}>Reported By</h2>
              {!isOwner && (
                <button
                  className="btn-primary btn-sm"
                  onClick={handleStartChat}
                  disabled={startingChat}
                >
                  <MessageSquare size={14} />
                  <span>{startingChat ? 'Starting Chat…' : 'Send Direct Message'}</span>
                </button>
              )}
            </div>
            <div className="detail-grid">
              <div className="detail-field">
                <span className="field-label">Name</span>
                <span className="field-value">{item.user.name || '—'}</span>
              </div>
              <div className="detail-field">
                <span className="field-label">Email</span>
                <span className="field-value">
                  {item.user.email ? (
                    <a href={`mailto:${item.user.email}`} className="auth-link">{item.user.email}</a>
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
