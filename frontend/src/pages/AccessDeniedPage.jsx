import { Link } from "react-router-dom";
import { getHomePathForRole, useAuth } from "../auth/AuthContext.jsx";

export default function AccessDeniedPage() {
  const { user } = useAuth();
  const homePath = user ? getHomePathForRole(user.role) : "/";

  return (
    <section
      aria-labelledby="access-denied-heading"
      className="mx-auto max-w-[600px] border border-frame-ink bg-surface"
    >
      <div className="border-b border-frame-ink bg-tint-salmon px-lg py-md">
        <h1
          id="access-denied-heading"
          className="font-display text-heading-1 uppercase text-ink"
        >
          Access denied
        </h1>
      </div>
      <div className="space-y-lg p-lg">
        <p className="text-body text-ink">
          You do not have permission to view this page with your current account
          role.
        </p>
        <div className="flex flex-wrap gap-md">
          <Link
            to={homePath}
            className="inline-flex min-h-[44px] tablet:min-h-0 items-center border border-frame-ink bg-frame-ink px-lg py-s font-ui text-button uppercase text-on-primary focus-visible:outline-2 focus-visible:outline-frame-ink focus-visible:outline-offset-2"
          >
            Go to your home page
          </Link>
        </div>
      </div>
    </section>
  );
}
