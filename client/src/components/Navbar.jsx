import React, { useState, useEffect } from 'react';
import { Link, NavLink, useNavigate, useLocation } from 'react-router-dom';
import { 
  Search, 
  MessageSquare, 
  LayoutDashboard, 
  User, 
  LogOut, 
  Menu, 
  X, 
  Home, 
  Compass, 
  LogIn, 
  UserPlus 
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';

const Navbar = () => {
  const { isAuthenticated, logout } = useAuth();
  const { unreadCount } = useSocket();
  const navigate = useNavigate();
  const location = useLocation();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Close mobile menu whenever route changes
  useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [location.pathname]);

  // Prevent background scrolling when mobile menu is open
  useEffect(() => {
    if (isMobileMenuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isMobileMenuOpen]);

  const handleLogout = () => {
    setIsMobileMenuOpen(false);
    logout();
    navigate('/');
  };

  return (
    <>
      <nav className="navbar">
        <div className="nav-container">
          <Link to="/" className="nav-logo" onClick={() => setIsMobileMenuOpen(false)}>
            <Search size={20} className="nav-icon" />
            <span>Lost & Found</span>
          </Link>

          {/* Desktop Navigation Links */}
          <div className="nav-links">
            <NavLink to="/" end className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}>
              Home
            </NavLink>
            <NavLink to="/items" className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}>
              Browse Items
            </NavLink>

            {isAuthenticated ? (
              <>
                <NavLink to="/messages" className={({ isActive }) => (isActive ? 'nav-link active nav-messages-link' : 'nav-link nav-messages-link')}>
                  <MessageSquare size={16} />
                  <span>Messages</span>
                  {unreadCount > 0 && <span className="nav-badge">{unreadCount}</span>}
                </NavLink>
                <NavLink to="/dashboard" className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}>
                  <LayoutDashboard size={16} />
                  <span>Dashboard</span>
                </NavLink>
                <NavLink to="/profile" className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}>
                  <User size={16} />
                  <span>Profile</span>
                </NavLink>
                <button
                  onClick={handleLogout}
                  className="nav-link nav-logout-btn"
                  id="logout-btn"
                  aria-label="Logout"
                >
                  <LogOut size={16} />
                  <span>Logout</span>
                </button>
              </>
            ) : (
              <>
                <NavLink to="/login" className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}>
                  Login
                </NavLink>
                <NavLink to="/register" className={({ isActive }) => (isActive ? 'nav-link active nav-register' : 'nav-link nav-register')}>
                  Register
                </NavLink>
              </>
            )}
          </div>

          {/* Mobile Hamburger Toggle Button */}
          <button
            type="button"
            className="nav-mobile-toggle"
            onClick={() => setIsMobileMenuOpen((prev) => !prev)}
            aria-label={isMobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={isMobileMenuOpen}
          >
            {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>

        {/* Mobile Dropdown Menu Panel */}
        <div className={`nav-mobile-menu ${isMobileMenuOpen ? 'open' : ''}`}>
          <div className="nav-mobile-content">
            <NavLink
              to="/"
              end
              className={({ isActive }) => (isActive ? 'nav-mobile-link active' : 'nav-mobile-link')}
              onClick={() => setIsMobileMenuOpen(false)}
            >
              <Home size={18} />
              <span>Home</span>
            </NavLink>
            <NavLink
              to="/items"
              className={({ isActive }) => (isActive ? 'nav-mobile-link active' : 'nav-mobile-link')}
              onClick={() => setIsMobileMenuOpen(false)}
            >
              <Compass size={18} />
              <span>Browse Items</span>
            </NavLink>

            {isAuthenticated ? (
              <>
                <NavLink
                  to="/messages"
                  className={({ isActive }) => (isActive ? 'nav-mobile-link active' : 'nav-mobile-link')}
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  <div className="nav-mobile-item-left">
                    <MessageSquare size={18} />
                    <span>Messages</span>
                  </div>
                  {unreadCount > 0 && <span className="nav-badge mobile-nav-badge">{unreadCount}</span>}
                </NavLink>
                <NavLink
                  to="/dashboard"
                  className={({ isActive }) => (isActive ? 'nav-mobile-link active' : 'nav-mobile-link')}
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  <LayoutDashboard size={18} />
                  <span>Dashboard</span>
                </NavLink>
                <NavLink
                  to="/profile"
                  className={({ isActive }) => (isActive ? 'nav-mobile-link active' : 'nav-mobile-link')}
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  <User size={18} />
                  <span>Profile</span>
                </NavLink>
                <div className="nav-mobile-divider" />
                <button
                  type="button"
                  onClick={handleLogout}
                  className="nav-mobile-link nav-mobile-logout"
                  aria-label="Logout"
                >
                  <LogOut size={18} />
                  <span>Logout</span>
                </button>
              </>
            ) : (
              <>
                <div className="nav-mobile-divider" />
                <NavLink
                  to="/login"
                  className={({ isActive }) => (isActive ? 'nav-mobile-link active' : 'nav-mobile-link')}
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  <LogIn size={18} />
                  <span>Login</span>
                </NavLink>
                <NavLink
                  to="/register"
                  className="nav-mobile-btn-register"
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  <UserPlus size={18} />
                  <span>Register</span>
                </NavLink>
              </>
            )}
          </div>
        </div>
      </nav>

      {/* Backdrop Overlay when mobile menu is open */}
      {isMobileMenuOpen && (
        <div
          className="nav-backdrop"
          onClick={() => setIsMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}
    </>
  );
};

export default Navbar;
