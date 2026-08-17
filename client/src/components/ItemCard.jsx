import React from 'react';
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

  if (!item) return null;

  const descPreview =
    item.description && item.description.length > 100
      ? item.description.slice(0, 100) + '…'
      : item.description;

  return (
    <div className="item-card">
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
