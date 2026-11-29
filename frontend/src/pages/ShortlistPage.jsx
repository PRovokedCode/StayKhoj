import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getShortlist } from '../api/shortlist.js';
import EmptyState from '../components/EmptyState.jsx';
import ErrorState from '../components/ErrorState.jsx';
import ListingCard from '../components/ListingCard.jsx';
import Loader from '../components/Loader.jsx';
import Pagination from '../components/Pagination.jsx';
import { PAGINATION } from '../constants/config.js';
import { LISTING_STATUSES } from '../constants/enums.js';

export default function ShortlistPage() {
  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState({
    page: 1,
    limit: PAGINATION.DEFAULT_LIMIT,
    total: 0,
    totalPages: 0,
  });
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [apiError, setApiError] = useState(null);
  const [retryCounter, setRetryCounter] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function loadShortlist() {
      setIsLoading(true);
      setApiError(null);

      try {
        const { data, meta: responseMeta } = await getShortlist({
          page,
          limit: PAGINATION.DEFAULT_LIMIT,
        });
        if (!cancelled) {
          const activeItems = (Array.isArray(data) ? data : []).filter(
            (entry) => entry?.listing?.status === LISTING_STATUSES.ACTIVE,
          );
          setItems(activeItems);
          setMeta(
            responseMeta || {
              page,
              limit: PAGINATION.DEFAULT_LIMIT,
              total: activeItems.length,
              totalPages: activeItems.length > 0 ? 1 : 0,
            },
          );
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

    loadShortlist();

    return () => {
      cancelled = true;
    };
  }, [page, retryCounter]);

  function handleShortlistChanged(listingId, isSaved) {
    if (!isSaved) {
      setItems((prev) =>
        prev.filter((entry) => entry.listing._id !== listingId),
      );
      setMeta((prev) => {
        const nextTotal = Math.max(0, (prev.total || 1) - 1);
        return {
          ...prev,
          total: nextTotal,
          totalPages: nextTotal === 0 ? 0 : Math.ceil(nextTotal / prev.limit),
        };
      });
    }
  }

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <span className="inline-block bg-ink px-2 py-0.5 font-mono text-kicker uppercase text-cream">
          Saved PGs
        </span>
        <h1 className="font-display text-display-lg uppercase text-ink">
          My Shortlist
        </h1>
      </div>

      {isLoading ? <Loader count={2} label="Loading saved PGs…" /> : null}

      {!isLoading && apiError ? (
        <ErrorState
          kicker="SHORTLIST ERROR"
          title="Unable to load your shortlist"
          message={apiError.message || 'Could not fetch saved listings.'}
          onRetry={() => setRetryCounter((n) => n + 1)}
        />
      ) : null}

      {!isLoading && !apiError && items.length === 0 ? (
        <EmptyState
          kicker="EMPTY SHORTLIST"
          title="No saved PGs yet"
          message="Save PGs while browsing search results or listing details to revisit and compare them here."
          actions={
            <Link to="/search" className="nb-btn bg-green-dark text-cream">
              Browse PGs
            </Link>
          }
        />
      ) : null}

      {!isLoading && !apiError && items.length > 0 ? (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {items.map((entry) => (
              <ListingCard
                key={entry._id}
                listing={entry.listing}
                onShortlistChanged={handleShortlistChanged}
              />
            ))}
          </div>

          <Pagination
            page={meta.page}
            totalPages={meta.totalPages}
            total={meta.total}
            onPageChange={setPage}
          />
        </>
      ) : null}
    </div>
  );
}
