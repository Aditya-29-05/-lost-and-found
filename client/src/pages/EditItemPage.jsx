import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  AlertOctagon,
  SearchX,
  Lock,
  AlertTriangle,
  PlusCircle,
  CheckCircle,
  Camera,
  X,
  ArrowLeft
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

const CATEGORIES = [
  'Electronics', 'Clothing', 'Accessories', 'Documents',
  'Bags', 'Keys', 'Jewellery', 'Books', 'Sports', 'Other'
];

const ALLOWED_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB

const isValidObjectId = (id) => /^[a-f\d]{24}$/i.test(id);

const toDateInputValue = (dateStr) => {
  if (!dateStr) return '';
  try {
    return new Date(dateStr).toISOString().split('T')[0];
  } catch {
    return '';
  }
};

const EditItemPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated, loading: authLoading } = useAuth();
  const fileInputRef = useRef(null);

  const [item, setItem] = useState(null);
  const [fetchLoading, setFetchLoading] = useState(true);
  const [fetchError, setFetchError] = useState('');
  const [notFound, setNotFound] = useState(false);
  const [invalidId, setInvalidId] = useState(false);
  const [unauthorized, setUnauthorized] = useState(false);

  const [formData, setFormData] = useState({
    title: '', description: '', type: '', category: '',
    location: '', date: '', status: ''
  });

  // Existing images saved on Cloudinary
  const [existingImages, setExistingImages] = useState([]);
  // Newly selected files to upload
  const [newFiles, setNewFiles] = useState([]);
  const [newFilePreviews, setNewFilePreviews] = useState([]);
  const [imageError, setImageError] = useState('');

  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Redirect if not authenticated once auth resolves
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      navigate('/login', { replace: true, state: { from: `/items/${id}/edit` } });
    }
  }, [authLoading, isAuthenticated, navigate, id]);

  // Clean up object URLs
  useEffect(() => {
    return () => {
      newFilePreviews.forEach((preview) => URL.revokeObjectURL(preview.url));
    };
  }, [newFilePreviews]);

  // Fetch existing item data
  useEffect(() => {
    if (authLoading || !isAuthenticated) return;

    setFetchError('');
    setNotFound(false);
    setInvalidId(false);
    setUnauthorized(false);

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

        // Client-side ownership check
        const ownerId = fetchedItem.user?._id || fetchedItem.user;
        const isOwner = user?._id === ownerId;
        const isAdmin = user?.role === 'ADMIN';

        if (!isOwner && !isAdmin) {
          setUnauthorized(true);
          setFetchLoading(false);
          return;
        }

        setItem(fetchedItem);
        setFormData({
          title: fetchedItem.title || '',
          description: fetchedItem.description || '',
          type: fetchedItem.type || '',
          category: fetchedItem.category || '',
          location: fetchedItem.location || '',
          date: toDateInputValue(fetchedItem.date),
          status: fetchedItem.status || 'ACTIVE'
        });
        setExistingImages(fetchedItem.images || []);
      } catch (err) {
        if (err.response?.status === 404) setNotFound(true);
        else if (err.response?.status === 400) setInvalidId(true);
        else setFetchError(err.response?.data?.message || 'Failed to load item.');
      } finally {
        setFetchLoading(false);
      }
    };

    fetchItem();
  }, [id, authLoading, isAuthenticated, user]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) setFieldErrors((prev) => ({ ...prev, [name]: '' }));
    setServerError('');
  };

  const handleFileChange = (e) => {
    setImageError('');
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const totalImagesCount = existingImages.length + newFiles.length + files.length;
    if (totalImagesCount > 5) {
      setImageError('You can have a maximum of 5 images per item.');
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

    setNewFiles((prev) => [...prev, ...validNewFiles]);
    setNewFilePreviews((prev) => [...prev, ...newPreviews]);

    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleRemoveExistingImage = (index) => {
    setExistingImages((prev) => prev.filter((_, i) => i !== index));
  };

  const handleRemoveNewFile = (index) => {
    URL.revokeObjectURL(newFilePreviews[index].url);
    setNewFiles((prev) => prev.filter((_, i) => i !== index));
    setNewFilePreviews((prev) => prev.filter((_, i) => i !== index));
    setImageError('');
  };

  const validate = () => {
    const errors = {};
    if (!formData.title.trim()) errors.title = 'Title is required';
    else if (formData.title.trim().length < 3) errors.title = 'Title must be at least 3 characters';
    if (!formData.description.trim()) errors.description = 'Description is required';
    else if (formData.description.trim().length < 5) errors.description = 'Description must be at least 5 characters';
    if (!formData.type) errors.type = 'Please select LOST or FOUND';
    if (!formData.category) errors.category = 'Category is required';
    if (!formData.location.trim()) errors.location = 'Location is required';
    if (!formData.date) errors.date = 'Date is required';
    if (!formData.status) errors.status = 'Status is required';
    return errors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;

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
      // Build FormData to send updated fields, kept existingImages, and new image files
      const submitData = new FormData();
      submitData.append('title', formData.title.trim());
      submitData.append('description', formData.description.trim());
      submitData.append('type', formData.type);
      submitData.append('category', formData.category);
      submitData.append('location', formData.location.trim());
      submitData.append('date', formData.date);
      submitData.append('status', formData.status);

      // Pass existingImages as JSON string
      submitData.append('existingImages', JSON.stringify(existingImages));

      // Append new image files
      newFiles.forEach((file) => {
        submitData.append('images', file);
      });

      await api.put(`/items/${id}`, submitData);
      navigate(`/items/${id}`);
    } catch (err) {
      if (err.response?.status === 403) {
        setServerError('You are not authorized to edit this item.');
      } else {
        setServerError(err.response?.data?.message || 'Failed to update item. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  // ── Loading states ──────────────────────────────────────────────────────────
  if (authLoading || fetchLoading) {
    return (
      <div className="page-container">
        <div className="card loading-card">
          <div className="loading-spinner" aria-label="Loading" />
          <p className="loading-text">{authLoading ? 'Checking authentication…' : 'Loading item…'}</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) return null;

  // ── Error states ────────────────────────────────────────────────────────────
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

  if (unauthorized) return (
    <div className="page-container">
      <div className="error-card card">
        <Lock size={28} className="text-danger" />
        <h2>Access Denied</h2>
        <p>You can only edit items that you own.</p>
        <button className="btn-outline" onClick={() => navigate(`/items/${id}`)}>
          <ArrowLeft size={14} />
          <span>View Item</span>
        </button>
      </div>
    </div>
  );

  if (fetchError) return (
    <div className="page-container">
      <div className="error-card card">
        <AlertTriangle size={28} className="text-danger" />
        <h2>Something went wrong</h2>
        <p>{fetchError}</p>
        <button className="btn-outline" onClick={() => window.location.reload()}>Retry</button>
      </div>
    </div>
  );

  if (!item) return null;

  const totalCurrentImages = existingImages.length + newFiles.length;

  // ── Edit form ───────────────────────────────────────────────────────────────
  return (
    <div className="page-container">
      <Link to={`/items/${id}`} className="back-link">
        <ArrowLeft size={14} />
        <span>Back to Item</span>
      </Link>

      <div className="create-item-card card">
        <div className="create-item-header">
          <h1>Edit Item</h1>
          <p className="items-subtitle">Update the details and images of your reported item.</p>
        </div>

        <form onSubmit={handleSubmit} className="create-item-form" noValidate>
          {serverError && <div className="form-error-banner">{serverError}</div>}

          {/* Type selector */}
          <div className="form-group">
            <label>Item Type <span className="required-star">*</span></label>
            <div className="type-selector" role="group" aria-label="Item type">
              <button
                type="button"
                id="edit-type-lost"
                className={`type-btn type-btn-lost ${formData.type === 'LOST' ? 'active' : ''}`}
                onClick={() => { setFormData((p) => ({ ...p, type: 'LOST' })); setFieldErrors((p) => ({ ...p, type: '' })); }}
                disabled={submitting}
              >
                <PlusCircle size={16} />
                <span>Lost Item</span>
              </button>
              <button
                type="button"
                id="edit-type-found"
                className={`type-btn type-btn-found ${formData.type === 'FOUND' ? 'active' : ''}`}
                onClick={() => { setFormData((p) => ({ ...p, type: 'FOUND' })); setFieldErrors((p) => ({ ...p, type: '' })); }}
                disabled={submitting}
              >
                <CheckCircle size={16} />
                <span>Found Item</span>
              </button>
            </div>
            {fieldErrors.type && <span className="field-error">{fieldErrors.type}</span>}
          </div>

          {/* Status */}
          <div className="form-group">
            <label htmlFor="edit-status">Status <span className="required-star">*</span></label>
            <select
              id="edit-status"
              name="status"
              value={formData.status}
              onChange={handleChange}
              className={`filter-select full-width${fieldErrors.status ? ' input-error' : ''}`}
              disabled={submitting}
            >
              <option value="ACTIVE">Active</option>
              <option value="RESOLVED">Resolved</option>
              <option value="CLAIMED">Claimed</option>
            </select>
            {fieldErrors.status && <span className="field-error">{fieldErrors.status}</span>}
          </div>

          {/* Title */}
          <div className="form-group">
            <label htmlFor="edit-title">Title <span className="required-star">*</span></label>
            <input
              id="edit-title"
              type="text"
              name="title"
              value={formData.title}
              onChange={handleChange}
              placeholder="Descriptive item title…"
              className={fieldErrors.title ? 'input-error' : ''}
              disabled={submitting}
              maxLength={100}
            />
            {fieldErrors.title && <span className="field-error">{fieldErrors.title}</span>}
          </div>

          {/* Description */}
          <div className="form-group">
            <label htmlFor="edit-description">Description <span className="required-star">*</span></label>
            <textarea
              id="edit-description"
              name="description"
              value={formData.description}
              onChange={handleChange}
              className={`create-textarea${fieldErrors.description ? ' input-error' : ''}`}
              disabled={submitting}
              rows={4}
              maxLength={1000}
            />
            <span className="char-count">{formData.description.length}/1000</span>
            {fieldErrors.description && <span className="field-error">{fieldErrors.description}</span>}
          </div>

          {/* Category + Location */}
          <div className="form-row-2">
            <div className="form-group">
              <label htmlFor="edit-category">Category <span className="required-star">*</span></label>
              <select
                id="edit-category"
                name="category"
                value={formData.category}
                onChange={handleChange}
                className={`filter-select full-width${fieldErrors.category ? ' input-error' : ''}`}
                disabled={submitting}
              >
                <option value="">Select a category…</option>
                {CATEGORIES.map((cat) => <option key={cat} value={cat}>{cat}</option>)}
              </select>
              {fieldErrors.category && <span className="field-error">{fieldErrors.category}</span>}
            </div>

            <div className="form-group">
              <label htmlFor="edit-location">Location <span className="required-star">*</span></label>
              <input
                id="edit-location"
                type="text"
                name="location"
                value={formData.location}
                onChange={handleChange}
                className={fieldErrors.location ? 'input-error' : ''}
                disabled={submitting}
              />
              {fieldErrors.location && <span className="field-error">{fieldErrors.location}</span>}
            </div>
          </div>

          {/* Date */}
          <div className="form-group" style={{ maxWidth: '240px' }}>
            <label htmlFor="edit-date">Date <span className="required-star">*</span></label>
            <input
              id="edit-date"
              type="date"
              name="date"
              value={formData.date}
              onChange={handleChange}
              className={fieldErrors.date ? 'input-error' : ''}
              disabled={submitting}
            />
            {fieldErrors.date && <span className="field-error">{fieldErrors.date}</span>}
          </div>

          {/* ── Image Management Section ────────────────────────────────────── */}
          <div className="form-group">
            <label>
              Item Images <span className="optional">(max 5 images total)</span>
            </label>

            {/* Existing Images */}
            {existingImages.length > 0 && (
              <div className="existing-images-section">
                <span className="existing-images-title">Current Images:</span>
                <div className="upload-previews-grid">
                  {existingImages.map((imgUrl, idx) => (
                    <div key={idx} className="preview-card">
                      <img src={imgUrl} alt={`Current ${idx + 1}`} className="preview-img" />
                      <button
                        type="button"
                        className="preview-remove-btn"
                        onClick={() => handleRemoveExistingImage(idx)}
                        disabled={submitting}
                        aria-label={`Remove image ${idx + 1}`}
                        title="Remove image"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Add New Images Input */}
            {totalCurrentImages < 5 && (
              <div className="image-upload-dropzone" style={{ marginTop: '0.75rem' }}>
                <input
                  ref={fileInputRef}
                  type="file"
                  id="edit-images-input"
                  name="images"
                  accept=".jpg,.jpeg,.png,.webp"
                  multiple
                  onChange={handleFileChange}
                  disabled={submitting}
                  className="hidden-file-input"
                />
                <label htmlFor="edit-images-input" className="upload-dropzone-label">
                  <Camera size={26} className="upload-icon text-muted" />
                  <span className="upload-prompt-text">
                    Add more images ({5 - totalCurrentImages} remaining)
                  </span>
                  <span className="upload-subtext">JPG, PNG, WEBP (Max 5MB)</span>
                </label>
              </div>
            )}

            {imageError && <span className="field-error">{imageError}</span>}

            {/* New Files Previews */}
            {newFilePreviews.length > 0 && (
              <div style={{ marginTop: '0.75rem' }}>
                <span className="existing-images-title">New Images to Upload:</span>
                <div className="upload-previews-grid">
                  {newFilePreviews.map((file, idx) => (
                    <div key={idx} className="preview-card">
                      <img src={file.url} alt={file.name} className="preview-img" />
                      <div className="preview-info">
                        <span className="preview-name">{file.name}</span>
                        <span className="preview-size">{file.size} MB</span>
                      </div>
                      <button
                        type="button"
                        className="preview-remove-btn"
                        onClick={() => handleRemoveNewFile(idx)}
                        disabled={submitting}
                        aria-label={`Remove ${file.name}`}
                      >
                        <X size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="create-item-actions">
            <button
              type="submit"
              id="edit-item-submit"
              className="btn-primary create-submit-btn"
              disabled={submitting}
            >
              {submitting ? (
                <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', justifyContent: 'center' }}>
                  <span style={{ width: '16px', height: '16px', border: '2px solid rgba(255,255,255,0.4)', borderTopColor: '#fff', borderRadius: '50%', animation: 'spin 0.8s linear infinite', display: 'inline-block' }} />
                  {newFiles.length > 0 ? 'Uploading & saving…' : 'Saving…'}
                </span>
              ) : 'Save Changes'}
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

export default EditItemPage;
