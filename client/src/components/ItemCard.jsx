import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

const STATUS_CLASSES = {
  ACTIVE: 'status-active',
  RESOLVED: 'status-resolved',
  CLAIMED: 'status-claimed'
};

const TYPE_CLASSES = {
  LOST: 'type-lost',
  FOUND: 'type-found'
};

const formatDate = (dateStr) => {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
};

const ItemCard = ({ item }) => {
  const navigate = useNavigate();
  const [imgError, setImgError] = useState(false);

  if (!item) return null;

  const descPreview =
    item.description && item.description.length > 90
      ? item.description.slice(0, 90) + '…'
      : item.description;

  const hasImage = item.images && item.images.length > 0 && !imgError;
  const firstImage = hasImage ? item.images[0] : null;

  return (
    <div className="item-card">
      {/* Thumbnail or placeholder */}
      <div className="item-card-media" onClick={() => navigate(`/items/${item._id}`)}>
        {firstImage ? (
          <img
            src={firstImage}
            alt={item.title}
            className="item-card-img"
            onError={() => setImgError(true)}
            loading="lazy"
          />
        ) : (
          <div className="item-card-img-placeholder">
            <span className="placeholder-icon">
              {item.type === 'LOST' ? '🔍' : '📦'}
            </span>
            <span className="placeholder-text">{item.category || 'No Image'}</span>
          </div>
        )}
      </div>

      <div className="item-card-header">
        <span className={`type-badge ${TYPE_CLASSES[item.type] || ''}`}>
          {item.type}
        </span>
        <span className={`status-badge ${STATUS_CLASSES[item.status] || ''}`}>
          {item.status}
        </span>
      </div>

      <h3 className="item-card-title">{item.title}</h3>

      <p className="item-card-desc">{descPreview}</p>

      <div className="item-card-meta">
        {item.category && (
          <span className="meta-item">
            <span className="meta-icon">🏷️</span> {item.category}
          </span>
        )}
        {item.location && (
          <span className="meta-item">
            <span className="meta-icon">📍</span> {item.location}
          </span>
        )}
        {item.date && (
          <span className="meta-item">
            <span className="meta-icon">📅</span> {formatDate(item.date)}
          </span>
        )}
        {item.user?.name && (
          <span className="meta-item">
            <span className="meta-icon">👤</span> {item.user.name}
          </span>
        )}
      </div>

      <button
        className="btn-outline"
        onClick={() => navigate(`/items/${item._id}`)}
        aria-label={`View details for ${item.title}`}
        id={`item-card-btn-${item._id}`}
      >
        View Details →
      </button>
    </div>
  );
};

export default ItemCard;
