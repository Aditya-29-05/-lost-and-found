import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { CheckCircle2, ArrowLeft, PlusCircle, CheckCircle, Camera, X } from 'lucide-react';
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

const ALLOWED_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB

const today = () => new Date().toISOString().split('T')[0];

const CreateItemPage = () => {
  const { isAuthenticated, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const fileInputRef = useRef(null);

  // Support preselected type via navigation state
  const preselectedType = location.state?.type || '';

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    type: preselectedType,
    category: '',
    location: '',
    date: today()
  });

  const [selectedFiles, setSelectedFiles] = useState([]);
  const [filePreviews, setFilePreviews] = useState([]);
  const [imageError, setImageError] = useState('');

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

  // Clean up object URLs on unmount or file changes
  useEffect(() => {
    return () => {
      filePreviews.forEach((preview) => URL.revokeObjectURL(preview.url));
    };
  }, [filePreviews]);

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

  const handleFileChange = (e) => {
    setImageError('');
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    if (selectedFiles.length + files.length > 5) {
      setImageError('You can upload a maximum of 5 images per item.');
      return;
    }

    const validNewFiles = [];
    const newPreviews = [];

    for (const file of files) {
      if (!ALLOWED_TYPES.includes(file.type.toLowerCase())) {
        setImageError(`"${file.name}" is not a supported image. Only JPG, PNG, and WEBP are allowed.`);
        return;
      }
      if (file.size > MAX_FILE_SIZE) {
        setImageError(`"${file.name}" is larger than 5MB. Please choose a smaller image.`);
        return;
      }
      validNewFiles.push(file);
      newPreviews.push({
        name: file.name,
        size: (file.size / (1024 * 1024)).toFixed(2),
        url: URL.createObjectURL(file)
      });
    }

    setSelectedFiles((prev) => [...prev, ...validNewFiles]);
    setFilePreviews((prev) => [...prev, ...newPreviews]);

    // Reset input so user can re-select the same file if desired
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleRemoveFile = (index) => {
    URL.revokeObjectURL(filePreviews[index].url);
    setSelectedFiles((prev) => prev.filter((_, i) => i !== index));
    setFilePreviews((prev) => prev.filter((_, i) => i !== index));
    setImageError('');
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
    if (submitting) return; // Prevent double submission

    setServerError('');
    setFieldErrors({});
    setImageError('');

    const errors = validate();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setSubmitting(true);
    try {
      // Build FormData payload to support file upload
      const submitData = new FormData();
      submitData.append('title', formData.title.trim());
      submitData.append('description', formData.description.trim());
      submitData.append('type', formData.type);
      submitData.append('category', formData.category);
      submitData.append('location', formData.location.trim());
      submitData.append('date', formData.date);

      // Append image files
      selectedFiles.forEach((file) => {
        submitData.append('images', file);
      });

      const response = await api.post('/items', submitData);
      const createdItem = response.data.data;

      setSuccess(true);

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
          <CheckCircle2 size={40} className="success-icon text-success" />
          <h2>Item Reported Successfully!</h2>
          <p>Your item and images have been saved. Redirecting to the item page…</p>
          <div className="loading-spinner" style={{ marginTop: '0.75rem' }} />
        </div>
      </div>
    );
  }

  return (
    <div className="page-container">
      <Link to="/items" className="back-link">
        <ArrowLeft size={14} />
        <span>Back to Items</span>
      </Link>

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

          {/* Type selector */}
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
                <PlusCircle size={16} />
                <span>I Lost Something</span>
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
                <CheckCircle size={16} />
                <span>I Found Something</span>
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

          {/* ── Image Upload Section ────────────────────────────────────────── */}
          <div className="form-group">
            <label>
              Item Images <span className="optional">(optional, up to 5 images, max 5MB each)</span>
            </label>

            <div className="image-upload-dropzone">
              <input
                ref={fileInputRef}
                type="file"
                id="images-input"
                name="images"
                accept=".jpg,.jpeg,.png,.webp"
                multiple
                onChange={handleFileChange}
                disabled={submitting || selectedFiles.length >= 5}
                className="hidden-file-input"
              />
              <label htmlFor="images-input" className="upload-dropzone-label">
                <Camera size={26} className="upload-icon text-muted" />
                <span className="upload-prompt-text">
                  {selectedFiles.length >= 5
                    ? 'Maximum 5 images reached'
                    : 'Click to select or drag images (JPG, PNG, WEBP)'}
                </span>
                <span className="upload-subtext">Max 5MB per image</span>
              </label>
            </div>

            {imageError && <span className="field-error">{imageError}</span>}

            {/* Selected Image Previews */}
            {filePreviews.length > 0 && (
              <div className="upload-previews-grid">
                {filePreviews.map((file, idx) => (
                  <div key={idx} className="preview-card">
                    <img src={file.url} alt={file.name} className="preview-img" />
                    <div className="preview-info">
                      <span className="preview-name">{file.name}</span>
                      <span className="preview-size">{file.size} MB</span>
                    </div>
                    <button
                      type="button"
                      className="preview-remove-btn"
                      onClick={() => handleRemoveFile(idx)}
                      disabled={submitting}
                      aria-label={`Remove ${file.name}`}
                    >
                      <X size={14} />
                    </button>
                  </div>
                ))}
              </div>
            )}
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
                  {selectedFiles.length > 0 ? 'Uploading images & submitting…' : 'Submitting…'}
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
