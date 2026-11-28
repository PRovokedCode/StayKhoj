import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext.jsx";
import { ROLE_LABELS, ROLES } from "../constants/enums.js";

function navLinkClass({ isActive }) {
  return `inline-flex min-h-[44px] items-center px-2 font-mono text-label uppercase text-ink ${
    isActive ? "underline decoration-[3px] underline-offset-4" : ""
  }`.trim();
}

function MenuIcon({ isOpen }) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="square"
      strokeLinejoin="miter"
      aria-hidden="true"
    >
      {isOpen ? (
        <>
          <line x1="4" y1="4" x2="16" y2="16" />
          <line x1="16" y1="4" x2="4" y2="16" />
        </>
      ) : (
        <>
          <line x1="3" y1="5" x2="17" y2="5" />
          <line x1="3" y1="10" x2="17" y2="10" />
          <line x1="3" y1="15" x2="17" y2="15" />
        </>
      )}
    </svg>
  );
}

export default function AppHeader() {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  function closeMenu() {
    setIsMobileMenuOpen(false);
  }

  function handleLogout() {
    closeMenu();
    navigate('/login', { replace: true, state: null });
    logout();
  }

  const roleBadge =
    user?.role === ROLES.OWNER
      ? { text: "Owner", bg: "bg-cream-2 text-ink" }
      : user?.role === ROLES.ADMIN
        ? { text: "Admin", bg: "bg-yellow text-ink" }
        : null;

  function renderNavItems(isMobile = false) {
    const itemWrapClass = isMobile
      ? "flex flex-col items-stretch gap-3"
      : "flex items-center gap-4";

    return (
      <div className={itemWrapClass}>
        {!isAuthenticated ? (
          <>
            <NavLink to="/login" onClick={closeMenu} className={navLinkClass}>
              Login
            </NavLink>
            <NavLink
              to="/register"
              onClick={closeMenu}
              className={navLinkClass}
            >
              Sign up
            </NavLink>
          </>
        ) : null}

        {isAuthenticated && user?.role === ROLES.SEEKER ? (
          <>
            <NavLink
              to="/shortlist"
              onClick={closeMenu}
              className={navLinkClass}
            >
              My Shortlist
            </NavLink>
            <NavLink
              to="/inquiries/sent"
              onClick={closeMenu}
              className={navLinkClass}
            >
              My Inquiries
            </NavLink>
            <NavLink to="/profile" onClick={closeMenu} className={navLinkClass}>
              Profile
            </NavLink>
          </>
        ) : null}

        {isAuthenticated && user?.role === ROLES.OWNER ? (
          <>
            <NavLink
              to="/owner/listings"
              onClick={closeMenu}
              className={navLinkClass}
            >
              Dashboard
            </NavLink>
            <NavLink
              to="/owner/profile"
              onClick={closeMenu}
              className={navLinkClass}
            >
              Profile
            </NavLink>
          </>
        ) : null}

        {isAuthenticated && user?.role === ROLES.ADMIN ? (
          <>
            <NavLink to="/admin" onClick={closeMenu} className={navLinkClass}>
              Admin
            </NavLink>
            <NavLink to="/profile" onClick={closeMenu} className={navLinkClass}>
              Profile
            </NavLink>
          </>
        ) : null}

        {isAuthenticated ? (
          <>
            <span className="inline-flex min-h-[44px] items-center font-mono text-label uppercase text-ink-2">
              {user?.name} ({ROLE_LABELS[user?.role] || user?.role})
            </span>
            <button
              type="button"
              onClick={handleLogout}
              className="nb-btn bg-cream text-ink"
            >
              Logout
            </button>
          </>
        ) : null}
      </div>
    );
  }

  return (
    <header className="border-b-[3px] border-ink bg-cream text-ink">
      <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <Link
            to="/"
            onClick={closeMenu}
            translate="no"
            className="inline-flex min-h-[44px] items-center gap-2.5 font-display text-display-sm uppercase text-ink"
          >
            <img
              src="/logo-mark.png"
              alt=""
              width="35"
              height="40"
              className="h-10 w-auto shrink-0"
            />
            <span>StayKhoj</span>
          </Link>
          {roleBadge ? (
            <span
              className={`inline-block rounded-pill border-2 border-ink px-3 py-1 font-mono text-label uppercase ${roleBadge.bg}`}
            >
              {roleBadge.text}
            </span>
          ) : null}
        </div>

        <nav aria-label="Primary" className="hidden md:flex items-center">
          {renderNavItems(false)}
        </nav>

        <button
          type="button"
          onClick={() => setIsMobileMenuOpen((prev) => !prev)}
          aria-expanded={isMobileMenuOpen}
          aria-controls="mobile-nav-panel"
          aria-label={isMobileMenuOpen ? "Close menu" : "Open menu"}
          className="nb-btn md:hidden bg-cream text-ink px-3"
        >
          <MenuIcon isOpen={isMobileMenuOpen} />
        </button>
      </div>

      {isMobileMenuOpen ? (
        <nav
          id="mobile-nav-panel"
          aria-label="Mobile navigation"
          className="border-t-[3px] border-ink bg-cream-2 px-4 py-4 md:hidden"
        >
          {renderNavItems(true)}
        </nav>
      ) : null}
    </header>
  );
}
