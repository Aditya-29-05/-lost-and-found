import React from 'react';
import { Link } from 'react-router-dom';
import { Search } from 'lucide-react';

const Footer = () => {
  return (
    <footer className="footer">
      <div className="footer-container">
        <div className="footer-brand">
          <div className="footer-logo">
            <Search size={18} />
            <span>Lost & Found</span>
          </div>
          <p className="footer-desc">
            A simple community utility helping individuals report and recover lost belongings safely.
          </p>
        </div>

        <div className="footer-links-group">
          <h4>Navigation</h4>
          <Link to="/items">Browse Items</Link>
          <Link to="/items/create?type=LOST">Report Lost Item</Link>
          <Link to="/items/create?type=FOUND">Report Found Item</Link>
          <Link to="/messages">Messages</Link>
        </div>

        <div className="footer-links-group">
          <h4>Legal & Safety</h4>
          <Link to="/privacy">Privacy Policy</Link>
          <Link to="/terms">Terms & Conditions</Link>
        </div>
      </div>

      <div className="footer-bottom">
        <p>&copy; {new Date().getFullYear()} Lost & Found. Community-driven utility platform.</p>
      </div>
    </footer>
  );
};

export default Footer;
