import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getOverview } from '../../api/admin.js';
import ErrorState from '../../components/ErrorState.jsx';
import Loader from '../../components/Loader.jsx';

const STAT_CARDS = [
  {
    key: 'pendingListings',
    label: 'Pending approvals',
    to: '/admin/listings?status=pending',
    actionLabel: 'Review pending',
    highlightWhenPositive: true,
  },
  {
    key: 'activeListings',
    label: 'Active listings',
    to: '/admin/listings?status=active',
    actionLabel: 'View active',
  },
  {
    key: 'totalListings',
    label: 'Total listings',
    to: '/admin/listings?status=all',
    actionLabel: 'Browse all listings',
  },
  {
    key: 'totalUsers',
    label: 'Registered users',
    to: '/admin/users',
    actionLabel: 'Manage users',
  },
  {
    key: 'owners',
    label: 'Owners',
    to: '/admin/users?role=owner',
    actionLabel: 'View owners',
  },
  {
    key: 'seekers',
    label: 'Seekers',
    to: '/admin/users?role=seeker',
    actionLabel: 'View seekers',
  },
];

export default function OverviewPage() {
  const [counts, setCounts] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [apiError, setApiError] = useState(null);
  const [retryCounter, setRetryCounter] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function loadOverview() {
      setIsLoading(true);
      setApiError(null);

      try {
        const { data } = await getOverview();
        if (!cancelled) {
          setCounts(data || null);
        }
      } catch (error) {
        if (!cancelled) {
          setApiError(error);
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    loadOverview();

    return () => {
      cancelled = true;
    };
  }, [retryCounter]);

  return (
    <section aria-labelledby="admin-overview-heading" className="space-y-6">
      <div className="space-y-2">
        <span className="inline-block bg-ink px-2 py-0.5 font-mono text-kicker uppercase text-cream">
          Platform summary
        </span>
        <h1
          id="admin-overview-heading"
          className="font-display text-display-lg uppercase text-ink"
        >
          Admin overview
        </h1>
      </div>

      {isLoading ? <Loader count={2} label="Loading platform counts…" /> : null}

      {!isLoading && apiError ? (
        <ErrorState
          kicker="OVERVIEW ERROR"
          title="Unable to load admin overview"
          message={apiError.message || 'Could not fetch summary counts.'}
          onRetry={() => setRetryCounter((n) => n + 1)}
        />
      ) : null}

      {!isLoading && !apiError && counts ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {STAT_CARDS.map((card) => {
            const value = Number(counts[card.key] ?? 0);
            const isHighlighted = card.highlightWhenPositive && value > 0;

            return (
              <article
                key={card.key}
                className={`border-[3px] border-ink p-5 shadow-sm flex flex-col justify-between gap-4 ${
                  isHighlighted ? 'bg-yellow' : 'bg-cream'
                }`}
              >
                <div className="space-y-2">
                  <p className="font-mono text-label uppercase text-ink-2">
                    {card.label}
                  </p>
                  <p className="font-display text-stat text-ink tabular-nums">
                    {value}
                  </p>
                </div>

                <Link
                  to={card.to}
                  className="inline-flex min-h-[44px] items-center self-start font-mono text-label uppercase text-ink underline decoration-2 underline-offset-4"
                >
                  {card.actionLabel}
                </Link>
              </article>
            );
          })}
        </div>
      ) : null}
    </section>
  );
}
