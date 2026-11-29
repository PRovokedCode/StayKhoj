import { Link } from 'react-router-dom';
import { getHomePathForRole, useAuth } from '../auth/AuthContext.jsx';

export default function NotFoundPage() {
  const { user } = useAuth();
  const homePath = user ? getHomePathForRole(user.role) : '/';

  return (
    <section
      aria-labelledby="not-found-heading"
      className="mx-auto max-w-[600px] nb-card p-4 sm:p-6 space-y-4"
    >
      <span className="inline-block border-2 border-ink bg-yellow px-2 py-0.5 font-mono text-kicker uppercase text-ink">
        Not found
      </span>
      <h1
        id="not-found-heading"
        className="font-display text-display-md uppercase text-ink"
      >
        Page not found
      </h1>
      <p className="max-w-[70ch] text-body text-ink-2">
        This URL does not match any page on StayKhoj.
      </p>
      <div className="pt-2">
        <Link to={homePath} className="nb-btn bg-green-dark text-cream">
          Back to StayKhoj
        </Link>
      </div>
    </section>
  );
}
