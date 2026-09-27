import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, PlusCircle, CheckCircle, X, AlertTriangle, SearchX } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import ItemCard from '../components/ItemCard';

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

const DEFAULT_FILTERS = {
  search: '',
  type: '',
  category: '',
  status: '',
  location: ''
};

const ItemsPage = () => {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 9,
    totalItems: 0,
    totalPages: 1
  });

  // Debounce search so we don't hit backend on every keystroke
  const searchTimer = useRef(null);
  const [debouncedSearch, setDebouncedSearch] = useState('');

  const fetchItems = useCallback(async (currentFilters, page) => {
    setLoading(true);
    setError('');
    try {
      const params = { page, limit: 9 };
      if (currentFilters.search) params.search = currentFilters.search;
      if (currentFilters.type) params.type = currentFilters.type;
      if (currentFilters.category) params.category = currentFilters.category;
      if (currentFilters.status) params.status = currentFilters.status;
      if (currentFilters.location) params.location = currentFilters.location;

      const response = await api.get('/items', { params });
      const { data, pagination: pg } = response.data;

      setItems(data || []);
      setPagination({
        page: pg.page,
        limit: pg.limit,
        totalItems: pg.totalItems,
        totalPages: pg.totalPages
      });
    } catch (err) {
      setError(
        err.response?.data?.message ||
          'Failed to load items. Please check your connection and try again.'
      );
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, []);

  // Initial load and whenever filters/page change
  useEffect(() => {
    fetchItems({ ...filters, search: debouncedSearch }, pagination.page);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch, filters.type, filters.category, filters.status, filters.location, pagination.page]);

  // Debounce the search input
  const handleSearchChange = (e) => {
    const value = e.target.value;
    setFilters((prev) => ({ ...prev, search: value }));
    clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => {
      setDebouncedSearch(value);
      setPagination((prev) => ({ ...prev, page: 1 })); // reset to page 1
    }, 400);
  };

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters((prev) => ({ ...prev, [name]: value }));
    setPagination((prev) => ({ ...prev, page: 1 })); // reset to page 1
  };

  const handleClearFilters = () => {
    clearTimeout(searchTimer.current);
    setFilters(DEFAULT_FILTERS);
    setDebouncedSearch('');
    setPagination((prev) => ({ ...prev, page: 1 }));
  };

  const hasActiveFilters =
    filters.search || filters.type || filters.category || filters.status || filters.location;

  const handlePrev = () => {
    if (pagination.page > 1) {
      setPagination((prev) => ({ ...prev, page: prev.page - 1 }));
    }
  };

  const handleNext = () => {
    if (pagination.page < pagination.totalPages) {
      setPagination((prev) => ({ ...prev, page: prev.page + 1 }));
    }
  };

  return (
    <div className="page-container">
      {/* Page heading */}
      <div className="items-page-header">
        <div>
          <h1>Lost &amp; Found Items</h1>
          <p className="items-subtitle">
            Browse reported lost and found items from the community.
          </p>
        </div>
        <div className="report-btns">
          <button
            id="report-lost-btn"
            className="btn-report btn-report-lost"
            onClick={() => navigate('/items/create', { state: { type: 'LOST' } })}
            aria-label="Report a lost item"
          >
            <PlusCircle size={16} />
            <span>Report Lost Item</span>
          </button>
          <button
            id="report-found-btn"
            className="btn-report btn-report-found"
            onClick={() => navigate('/items/create', { state: { type: 'FOUND' } })}
            aria-label="Report a found item"
          >
            <CheckCircle size={16} />
            <span>Report Found Item</span>
          </button>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="filters-panel card">
        <div className="filter-row">
          <div className="filter-search">
            <input
              id="items-search"
              type="text"
              placeholder="Search by title, description or location…"
              value={filters.search}
              onChange={handleSearchChange}
              className="filter-input"
              aria-label="Search items"
            />
          </div>

          <select
            id="filter-type"
            name="type"
            value={filters.type}
            onChange={handleFilterChange}
            className="filter-select"
            aria-label="Filter by type"
          >
            <option value="">All Types</option>
            <option value="LOST">Lost</option>
            <option value="FOUND">Found</option>
          </select>

          <select
            id="filter-category"
            name="category"
            value={filters.category}
            onChange={handleFilterChange}
            className="filter-select"
            aria-label="Filter by category"
          >
            <option value="">All Categories</option>
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>

          <select
            id="filter-status"
            name="status"
            value={filters.status}
            onChange={handleFilterChange}
            className="filter-select"
            aria-label="Filter by status"
          >
            <option value="">All Statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="RESOLVED">Resolved</option>
            <option value="CLAIMED">Claimed</option>
          </select>

          {hasActiveFilters && (
            <button
              id="clear-filters-btn"
              className="btn-ghost"
              onClick={handleClearFilters}
              aria-label="Clear all filters"
            >
              <X size={15} />
              <span>Clear</span>
            </button>
          )}
        </div>

        {pagination.totalItems > 0 && !loading && (
          <p className="results-count">
            {pagination.totalItems} result{pagination.totalItems !== 1 ? 's' : ''}
            {hasActiveFilters ? ' matching your filters' : ''}
          </p>
        )}
      </div>

      {/* Content */}
      {loading && (
        <div className="card loading-card">
          <div className="loading-spinner" aria-label="Loading" />
          <p className="loading-text">Loading items…</p>
        </div>
      )}

      {!loading && error && (
        <div className="error-card card">
          <AlertTriangle size={24} className="text-danger" />
          <p>{error}</p>
          <button
            className="btn-outline"
            onClick={() => fetchItems({ ...filters, search: debouncedSearch }, pagination.page)}
          >
            Retry
          </button>
        </div>
      )}

      {!loading && !error && items.length === 0 && (
        <div className="empty-state card">
          <SearchX size={36} className="empty-icon text-muted" />
          <h2>No items found</h2>
          <p>
            {hasActiveFilters
              ? 'No items match your current filters. Try adjusting your search.'
              : 'No items have been reported yet.'}
          </p>
          {hasActiveFilters && (
            <button className="btn-outline" onClick={handleClearFilters}>
              Clear Filters
            </button>
          )}
        </div>
      )}

      {!loading && !error && items.length > 0 && (
        <>
          <div className="items-grid">
            {items.map((item) => (
              <ItemCard key={item._id} item={item} />
            ))}
          </div>

          {/* Pagination */}
          {pagination.totalPages > 1 && (
            <div className="pagination">
              <button
                id="pagination-prev"
                className="btn-outline"
                onClick={handlePrev}
                disabled={pagination.page <= 1}
                aria-label="Previous page"
              >
                ← Previous
              </button>
              <span className="pagination-info">
                Page {pagination.page} of {pagination.totalPages}
              </span>
              <button
                id="pagination-next"
                className="btn-outline"
                onClick={handleNext}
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
  );
};

export default ItemsPage;
