import React from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Search, MessageSquare, LayoutDashboard, User, LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';

const Navbar = () => {
  const { isAuthenticated, logout } = useAuth();
  const { unreadCount } = useSocket();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <nav className="navbar">
      <div className="nav-container">
        <Link to="/" className="nav-logo">
          <Search size={20} className="nav-icon" />
          <span>Lost & Found</span>
        </Link>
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
      </div>
    </nav>
  );
};

export default Navbar;
