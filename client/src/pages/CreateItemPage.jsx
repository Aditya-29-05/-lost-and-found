import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

const CATEGORIES = [
  'Electronics',
  'Clothing',
  'Accessories',
  'Documents',
  'Bags',
  'Keys',
  'Jewellery',
  'Books',
  'Sports',
  'Other'
];

const today = () => new Date().toISOString().split('T')[0];

const CreateItemPage = () => {
  const { isAuthenticated, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  // Support preselected type via navigation state: navigate('/items/create', { state: { type: 'LOST' } })
  const preselectedType = location.state?.type || '';

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    type: preselectedType,
    category: '',
    location: '',
    date: today()
  });

  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);

  // Auth guard — redirect if not authenticated once auth resolves
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      navigate('/login', { replace: true, state: { from: '/items/create' } });
    }
  }, [authLoading, isAuthenticated, navigate]);

  if (authLoading) {
    return (
      <div className="page-container">
        <div className="card loading-card">
          <div className="loading-spinner" />
          <p className="loading-text">Checking authentication…</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) return null;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: '' }));
    }
    setServerError('');
  };

  const validate = () => {
    const errors = {};
    if (!formData.title.trim()) errors.title = 'Title is required';
    else if (formData.title.trim().length < 3) errors.title = 'Title must be at least 3 characters';

    if (!formData.description.trim()) errors.description = 'Description is required';
    else if (formData.description.trim().length < 5) errors.description = 'Description must be at least 5 characters';

    if (!formData.type) errors.type = 'Please select LOST or FOUND';

    if (!formData.category.trim()) errors.category = 'Category is required';

    if (!formData.location.trim()) errors.location = 'Location is required';

    if (!formData.date) errors.date = 'Date is required';

    return errors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    setFieldErrors({});

    const errors = validate();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setSubmitting(true);
    try {
      // Never send user/owner — backend derives it from the JWT
      const payload = {
        title: formData.title.trim(),
        description: formData.description.trim(),
        type: formData.type,
        category: formData.category,
        location: formData.location.trim(),
        date: formData.date
      };

      const response = await api.post('/items', payload);
      const createdItem = response.data.data;

      setSuccess(true);

      // Navigate to the newly created item's detail page after a short delay
      setTimeout(() => {
        navigate(`/items/${createdItem._id}`);
      }, 1200);
    } catch (err) {
      const message =
        err.response?.data?.message || 'Failed to create item. Please try again.';
      setServerError(message);
    } finally {
      setSubmitting(false);
    }
  };

  if (success) {
    return (
      <div className="page-container">
        <div className="create-success-card card">
          <span className="success-icon">✅</span>
          <h2>Item Reported Successfully!</h2>
          <p>Your item has been posted. Redirecting to the item page…</p>
          <div className="loading-spinner" style={{ marginTop: '0.75rem' }} />
        </div>
      </div>
    );
  }

  return (
    <div className="page-container">
      <Link to="/items" className="back-link">← Back to Items</Link>

      <div className="create-item-card card">
        <div className="create-item-header">
          <h1>Report an Item</h1>
          <p className="items-subtitle">
            Fill in the details below to report a lost or found item.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="create-item-form" noValidate>
          {serverError && (
            <div className="form-error-banner">{serverError}</div>
          )}

          {/* Type selector — prominent buttons at the top */}
          <div className="form-group">
            <label>Item Type <span className="required-star">*</span></label>
            <div className="type-selector" role="group" aria-label="Item type">
              <button
                type="button"
                id="type-lost"
                className={`type-btn type-btn-lost ${formData.type === 'LOST' ? 'active' : ''}`}
                onClick={() => {
                  setFormData((prev) => ({ ...prev, type: 'LOST' }));
                  setFieldErrors((prev) => ({ ...prev, type: '' }));
                }}
                disabled={submitting}
              >
                🔴 I Lost Something
              </button>
              <button
                type="button"
                id="type-found"
                className={`type-btn type-btn-found ${formData.type === 'FOUND' ? 'active' : ''}`}
                onClick={() => {
                  setFormData((prev) => ({ ...prev, type: 'FOUND' }));
                  setFieldErrors((prev) => ({ ...prev, type: '' }));
                }}
                disabled={submitting}
              >
                🟢 I Found Something
              </button>
            </div>
            {fieldErrors.type && (
              <span className="field-error">{fieldErrors.type}</span>
            )}
          </div>

          {/* Title */}
          <div className="form-group">
            <label htmlFor="title">
              Title <span className="required-star">*</span>
            </label>
            <input
              id="title"
              type="text"
              name="title"
              value={formData.title}
              onChange={handleChange}
              placeholder="e.g. Blue iPhone 14, Red leather wallet…"
              className={fieldErrors.title ? 'input-error' : ''}
              disabled={submitting}
              maxLength={100}
            />
            {fieldErrors.title && <span className="field-error">{fieldErrors.title}</span>}
          </div>

          {/* Description */}
          <div className="form-group">
            <label htmlFor="description">
              Description <span className="required-star">*</span>
            </label>
            <textarea
              id="description"
              name="description"
              value={formData.description}
              onChange={handleChange}
              placeholder="Describe the item in detail — color, brand, size, markings…"
              className={`create-textarea${fieldErrors.description ? ' input-error' : ''}`}
              disabled={submitting}
              rows={4}
              maxLength={1000}
            />
            <span className="char-count">{formData.description.length}/1000</span>
            {fieldErrors.description && (
              <span className="field-error">{fieldErrors.description}</span>
            )}
          </div>

          {/* Category + Location row */}
          <div className="form-row-2">
            <div className="form-group">
              <label htmlFor="category">
                Category <span className="required-star">*</span>
              </label>
              <select
                id="category"
                name="category"
                value={formData.category}
                onChange={handleChange}
                className={`filter-select full-width${fieldErrors.category ? ' input-error' : ''}`}
                disabled={submitting}
              >
                <option value="">Select a category…</option>
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
              {fieldErrors.category && (
                <span className="field-error">{fieldErrors.category}</span>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="location">
                Location <span className="required-star">*</span>
              </label>
              <input
                id="location"
                type="text"
                name="location"
                value={formData.location}
                onChange={handleChange}
                placeholder="e.g. Library 2nd Floor, Main Gate…"
                className={fieldErrors.location ? 'input-error' : ''}
                disabled={submitting}
              />
              {fieldErrors.location && (
                <span className="field-error">{fieldErrors.location}</span>
              )}
            </div>
          </div>

          {/* Date */}
          <div className="form-group" style={{ maxWidth: '240px' }}>
            <label htmlFor="date">
              Date <span className="required-star">*</span>
            </label>
            <input
              id="date"
              type="date"
              name="date"
              value={formData.date}
              onChange={handleChange}
              className={fieldErrors.date ? 'input-error' : ''}
              disabled={submitting}
              max={today()}
            />
            {fieldErrors.date && <span className="field-error">{fieldErrors.date}</span>}
          </div>

          {/* Submit */}
          <div className="create-item-actions">
            <button
              type="submit"
              className="btn-primary create-submit-btn"
              id="create-item-submit"
              disabled={submitting}
            >
              {submitting ? (
                <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', justifyContent: 'center' }}>
                  <span
                    style={{
                      width: '16px', height: '16px',
                      border: '2px solid rgba(255,255,255,0.4)',
                      borderTopColor: '#fff',
                      borderRadius: '50%',
                      animation: 'spin 0.8s linear infinite',
                      display: 'inline-block'
                    }}
                  />
                  Submitting…
                </span>
              ) : (
                `Submit ${formData.type ? (formData.type === 'LOST' ? 'Lost' : 'Found') : ''} Item Report`
              )}
            </button>
            <Link to="/items" className="btn-ghost" style={{ textAlign: 'center', textDecoration: 'none', padding: '0.65rem 1.25rem' }}>
              Cancel
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateItemPage;
