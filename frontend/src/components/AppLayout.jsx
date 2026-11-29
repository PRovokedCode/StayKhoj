import { Link, Outlet } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';
import AppHeader from './AppHeader.jsx';
import CompareTray from './CompareTray.jsx';

export default function AppLayout() {
  const { isAuthenticated } = useAuth();

  return (
    <div className="min-h-screen bg-cream text-ink flex flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:inline-block focus:bg-yellow focus:px-4 focus:py-2 focus:font-mono focus:text-label focus:uppercase focus:text-ink focus:border-[3px] focus:border-ink"
      >
        Skip to main content
      </a>

      <AppHeader />

      <main
        id="main-content"
        className="flex-1 mx-auto w-full max-w-[1200px] px-4 py-8 sm:px-6 lg:px-8"
      >
        <Outlet />
      </main>

      <CompareTray />

      <footer className="border-t-[3px] border-ink bg-cream text-ink">
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-4 px-4 py-6 sm:px-6 lg:px-8">
          <Link
            to="/"
            translate="no"
            className="inline-flex min-h-[44px] items-center gap-2 font-display text-display-sm uppercase text-ink"
          >
            <img
              src="/logo-mark.png"
              alt=""
              width="28"
              height="32"
              className="h-8 w-auto shrink-0"
            />
            <span>StayKhoj</span>
          </Link>
          <div className="flex flex-wrap items-center gap-6 font-mono text-label uppercase">
            <Link
              to="/"
              className="inline-flex min-h-[44px] items-center text-ink underline decoration-2 underline-offset-4"
            >
              Search PGs
            </Link>
            {isAuthenticated ? (
              <Link
                to="/profile"
                className="inline-flex min-h-[44px] items-center text-ink underline decoration-2 underline-offset-4"
              >
                Profile
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="inline-flex min-h-[44px] items-center text-ink underline decoration-2 underline-offset-4"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className="inline-flex min-h-[44px] items-center text-ink underline decoration-2 underline-offset-4"
                >
                  Sign up
                </Link>
              </>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
}
