import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { useTheme } from "../context/ThemeContext";

function Navbar() {
  const { isAuthenticated, isAdmin, user, logout } = useAuth();
  const { count } = useCart();
  const { isDark, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = () => {
    const nextPath = isAdmin ? "/admin/login" : "/user/login";
    logout();
    setMenuOpen(false);
    navigate(nextPath);
  };

  const closeMenu = () => setMenuOpen(false);

  return (
    <header className="navbar-wrap">
      <nav className="navbar">
        <Link className="brand" to={isAdmin ? "/admin/home" : "/"}>
          <span className="brand-mark" aria-hidden="true">
            <span className="brand-dot" />
          </span>
          Eventora
        </Link>

        <button
          className="nav-menu-toggle"
          type="button"
          onClick={() => setMenuOpen((current) => !current)}
          aria-expanded={menuOpen}
          aria-label="Toggle navigation menu"
        >
          <span />
          <span />
          <span />
        </button>

        <div className={`nav-links ${menuOpen ? "open" : ""}`}>
          {isAdmin ? (
            <>
              <NavLink to="/admin/home" end onClick={closeMenu}>Dashboard</NavLink>
              <NavLink to="/admin/events/manage" onClick={closeMenu}>Events</NavLink>
              <NavLink to="/admin/bookings" onClick={closeMenu}>Bookings</NavLink>
              <NavLink to="/admin/payments" onClick={closeMenu}>Payments</NavLink>
              <Link to="/admin/bookings#booked-details" onClick={closeMenu}>Check-in</Link>
            </>
          ) : (
            <>
              <NavLink to="/discover" end onClick={closeMenu}>Home</NavLink>
              <NavLink to="/events" onClick={closeMenu}>Events</NavLink>
              {isAuthenticated && <NavLink to="/cart" onClick={closeMenu}>Cart ({count})</NavLink>}
              {isAuthenticated && <NavLink to="/dashboard" onClick={closeMenu}>My Bookings</NavLink>}
            </>
          )}
        </div>

        <div className={`nav-actions ${menuOpen ? "open" : ""}`}>
          <button
            className="theme-toggle"
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
            title={isDark ? "Light mode" : "Dark mode"}
          >
            <span aria-hidden="true" />
          </button>
          <div className="auth-actions">
          {isAuthenticated ? (
            <>
              <span className="welcome">Hi, {user?.name?.split(" ")[0]}</span>
              <button className="btn ghost" onClick={handleLogout}>
                Logout
              </button>
            </>
          ) : (
            <>
              <Link className="btn ghost" to="/user/login" onClick={closeMenu}>
                User Login
              </Link>
              <Link className="btn ghost" to="/admin/login" onClick={closeMenu}>
                Admin
              </Link>
              <Link className="btn primary" to="/user/register" onClick={closeMenu}>
                Join Now
              </Link>
            </>
          )}
          </div>
        </div>
      </nav>
    </header>
  );
}

export default Navbar;
