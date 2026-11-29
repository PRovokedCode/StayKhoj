import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getListingById } from '../api/listings.js';
import CompareTable from '../components/CompareTable.jsx';
import EmptyState from '../components/EmptyState.jsx';
import ErrorState from '../components/ErrorState.jsx';
import FormAlert from '../components/FormAlert.jsx';
import Loader from '../components/Loader.jsx';
import { MAX_COMPARE_ITEMS } from '../constants/config.js';
import { LISTING_STATUSES } from '../constants/enums.js';
import { useCompare } from '../context/CompareContext.jsx';

export default function ComparePage() {
  const {
    compareItems,
    compareNotice,
    removeFromCompare,
    removeUnavailableItems,
    clearCompare,
  } = useCompare();

  const [entries, setEntries] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [apiError, setApiError] = useState(null);
  const [retryCounter, setRetryCounter] = useState(0);

  useEffect(() => {
    if (compareItems.length === 0) {
      return undefined;
    }

    let cancelled = false;

    async function loadComparedListings() {
      setIsLoading(true);
      setApiError(null);

      const results = await Promise.allSettled(
        compareItems.map(async (item) => {
          const { data } = await getListingById(item.id);
          return {
            listing: data,
            distanceKm: item.distanceKm ?? null,
          };
        }),
      );

      if (cancelled) {
        return;
      }

      const validEntries = [];
      const unavailableIds = [];
      let unexpectedError = null;

      results.forEach((result, index) => {
        const targetId = compareItems[index].id;
        if (result.status === 'fulfilled') {
          const listing = result.value.listing;
          if (listing && listing.status === LISTING_STATUSES.ACTIVE) {
            validEntries.push(result.value);
          } else {
            unavailableIds.push(targetId);
          }
        } else {
          const err = result.reason;
          if (err?.code === 'NOT_FOUND' || err?.status === 404) {
            unavailableIds.push(targetId);
          } else {
            unexpectedError = err;
          }
        }
      });

      if (unavailableIds.length > 0) {
        removeUnavailableItems(unavailableIds);
      }

      if (unexpectedError && validEntries.length === 0) {
        setApiError(unexpectedError);
      } else {
        setEntries(validEntries);
      }

      setIsLoading(false);
    }

    loadComparedListings();

    return () => {
      cancelled = true;
    };
  }, [compareItems, removeUnavailableItems, retryCounter]);

  const hasItems = compareItems.length > 0;
  const visibleEntries = hasItems ? entries : [];
  const showLoading = hasItems && isLoading;
  const visibleError = hasItems ? apiError : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <span className="inline-block bg-ink px-2 py-0.5 font-mono text-kicker uppercase text-cream">
            Side-by-side ({compareItems.length}/{MAX_COMPARE_ITEMS})
          </span>
          <h1 className="font-display text-display-lg uppercase text-ink">
            Compare PGs
          </h1>
        </div>

        {compareItems.length > 0 ? (
          <div className="flex flex-wrap items-center gap-3">
            {compareItems.length < MAX_COMPARE_ITEMS ? (
              <Link to="/search" className="nb-btn bg-cream text-ink">
                Add another PG
              </Link>
            ) : null}
            <button
              type="button"
              onClick={clearCompare}
              className="nb-btn bg-cream text-ink"
            >
              Clear all
            </button>
          </div>
        ) : null}
      </div>

      {compareNotice ? (
        <FormAlert variant="warning">{compareNotice}</FormAlert>
      ) : null}

      {showLoading ? <Loader count={2} label="Loading compared PGs…" /> : null}

      {!showLoading && visibleError ? (
        <ErrorState
          kicker="COMPARE ERROR"
          title="Unable to load compared listings"
          message={
            visibleError.message || 'Could not load one or more selected PGs.'
          }
          onRetry={() => setRetryCounter((n) => n + 1)}
        />
      ) : null}

      {!showLoading && !visibleError && visibleEntries.length === 0 ? (
        <EmptyState
          kicker="COMPARE"
          title="No PGs selected to compare"
          message={`Select up to ${MAX_COMPARE_ITEMS} PGs from search results or your shortlist to compare rent, deposit, distance, and amenities side by side.`}
          actions={
            <Link to="/search" className="nb-btn bg-green-dark text-cream">
              Browse PGs
            </Link>
          }
        />
      ) : null}

      {!showLoading && !visibleError && visibleEntries.length > 0 ? (
        <div className="space-y-3">
          <p className="font-mono text-label uppercase text-ink-2">
            Yellow cells highlight the best rent, distance, and rating.
          </p>
          <CompareTable entries={visibleEntries} onRemove={removeFromCompare} />
        </div>
      ) : null}
    </div>
  );
}
