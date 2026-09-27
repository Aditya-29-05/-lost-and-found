import React from 'react';
import { Link } from 'react-router-dom';
import { Search, PlusCircle, CheckCircle, ShieldCheck, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const HomePage = () => {
  const { isAuthenticated } = useAuth();

  return (
    <div className="page-container home-page">
      <div className="hero-card">
        <span className="badge-pill">Community Recovery Platform</span>
        <h1 className="hero-title">Report, recover, and return lost belongings.</h1>
        <p className="hero-subtitle">
          A straightforward platform connecting people who have misplaced items with community members who found them.
        </p>

        <div className="hero-actions">
          <Link to="/items" className="btn-primary">
            <Search size={18} />
            <span>Search & Browse Items</span>
          </Link>
          <Link to={isAuthenticated ? "/items/create?type=LOST" : "/login"} className="btn-outline">
            <PlusCircle size={18} />
            <span>Report Lost Item</span>
          </Link>
          <Link to={isAuthenticated ? "/items/create?type=FOUND" : "/login"} className="btn-secondary">
            <CheckCircle size={18} />
            <span>Report Found Item</span>
          </Link>
        </div>
      </div>

      <div className="features-grid">
        <div className="feature-card card">
          <div className="feature-icon-wrapper">
            <Search size={22} className="text-primary" />
          </div>
          <h3>Filter & Search</h3>
          <p>Browse listings by category, location, date, and status to quickly locate missing items.</p>
        </div>

        <div className="feature-card card">
          <div className="feature-icon-wrapper">
            <ShieldCheck size={22} className="text-primary" />
          </div>
          <h3>Claim Verification</h3>
          <p>Submit proof of ownership directly to the finder to confirm authenticity before return.</p>
        </div>

        <div className="feature-card card">
          <div className="feature-icon-wrapper">
            <CheckCircle size={22} className="text-primary" />
          </div>
          <h3>Direct Real-Time Chat</h3>
          <p>Safely coordinate item retrieval through in-app messaging tied directly to each item.</p>
        </div>
      </div>

      <div className="cta-banner card">
        <div className="cta-content">
          <h3>Found something that isn't yours?</h3>
          <p>Help a fellow community member by creating a quick listing with details and a photo.</p>
        </div>
        <Link to={isAuthenticated ? "/items/create?type=FOUND" : "/login"} className="btn-primary">
          <span>Create Found Report</span>
          <ArrowRight size={16} />
        </Link>
      </div>
    </div>
  );
};

export default HomePage;

